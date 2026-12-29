-- Bán-Tzu · Auditoría de seguridad del 29 dic 2026.
-- 1) Permisos de tabla mínimos: la RLS ya bloqueaba, pero si algún día se apaga por error, los permisos siguen cerrando.
-- 2) bt_crear_pedido con topes: sin pedidos vacíos ni gigantes, y máximo 5 pedidos cada 10 minutos por comprador.
-- 3) Madera, tela y teléfono con forma y largo limitados: esos textos se muestran en pantalla.

-- ---------- 1. permisos ----------
revoke all on public.bt_productos, public.bt_existencias, public.bt_perfiles, public.bt_pedidos, public.bt_pedido_items,
  public.bt_favoritos, public.bt_gastos, public.bt_movimientos_inventario, public.bt_cambios_precio from anon, authenticated;

grant select on public.bt_productos, public.bt_existencias to anon, authenticated;
grant insert, update, delete on public.bt_productos to authenticated;              -- RLS: solo admin
grant select on public.bt_perfiles, public.bt_pedidos, public.bt_pedido_items, public.bt_gastos,
  public.bt_movimientos_inventario, public.bt_cambios_precio, public.bt_favoritos to authenticated;
grant update (nombre, telefono) on public.bt_perfiles to authenticated;            -- nunca el rol
grant update (estado) on public.bt_pedidos to authenticated;                       -- RLS: admin y ventas
grant insert, delete on public.bt_favoritos, public.bt_gastos to authenticated;

-- Las columnas identity no necesitan permiso sobre la secuencia: nadie de fuera tiene por qué moverla.
do $$ declare s regclass; begin
  for s in select c.oid::regclass from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where c.relkind = 'S' and n.nspname = 'public' and starts_with(c.relname, 'bt_')
  loop execute format('revoke all on sequence %s from anon, authenticated', s); end loop;
end $$;

revoke execute on function public.bt_precio_unitario(public.bt_productos, int) from public, anon, authenticated;

-- ---------- 3. textos ----------
alter table public.bt_pedido_items
  add constraint bt_pedido_items_madera_forma check (char_length(madera) <= 30 and madera !~ '[<>"''&`]'),
  add constraint bt_pedido_items_tela_forma   check (char_length(tela) <= 30 and tela !~ '[<>"''&`]');
alter table public.bt_cotizacion_items
  add constraint bt_cotizacion_items_madera_forma check (char_length(madera) <= 30 and madera !~ '[<>"''&`]'),
  add constraint bt_cotizacion_items_tela_forma   check (char_length(tela) <= 30 and tela !~ '[<>"''&`]');
alter table public.bt_perfiles add constraint bt_perfiles_telefono_largo check (char_length(telefono) <= 30);

-- El registro manda nombre y teléfono desde el navegador: se recortan aquí para que un valor largo no impida crear la cuenta.
create or replace function public.bt_crear_perfil_cliente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_user_meta_data->>'app','') <> 'ban-tzu' then return new; end if;
  insert into public.bt_perfiles (id, nombre, telefono, rol)
  values (new.id,
          left(coalesce(nullif(new.raw_user_meta_data->>'nombre',''), split_part(new.email,'@',1)), 120),
          left(nullif(new.raw_user_meta_data->>'telefono',''), 30),
          'cliente');
  return new;
end $$;

-- ---------- 2. pedidos ----------
-- Igual que antes, más los topes del principio.
create or replace function public.bt_crear_pedido(items jsonb) returns public.bt_pedidos
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_pedido  public.bt_pedidos;
  v_item    jsonb;
  v_prod    public.bt_productos;
  v_cm      int;
  v_qty     int;
  v_total   numeric(12,2) := 0;
begin
  if v_usuario is null then raise exception 'Necesitas iniciar sesión'; end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'El carrito está vacío'; end if;
  if jsonb_array_length(items) > 30 then raise exception 'Un pedido admite hasta 30 muebles distintos'; end if;

  -- Uno a la vez por comprador, para que el tope no se salte con peticiones simultáneas.
  perform pg_advisory_xact_lock(hashtextextended('bt_pedido:' || v_usuario::text, 0));
  if (select count(*) from public.bt_pedidos where usuario_id = v_usuario and cotizacion_id is null
        and creado_en > now() - interval '10 minutes') >= 5
  then raise exception 'Hiciste varios pedidos seguidos. Espera unos minutos y vuelve a probar'; end if;

  perform 1 from public.bt_existencias e
    join (select i->>'producto_id' as pid, sum((i->>'cantidad')::int) as pedidas
            from jsonb_array_elements(items) i group by 1) x on x.pid = e.producto_id
    where e.cantidad >= x.pedidas for update of e;
  if exists (
    select 1 from (select i->>'producto_id' as pid, sum((i->>'cantidad')::int) as pedidas
                     from jsonb_array_elements(items) i group by 1) x
    left join public.bt_existencias e on e.producto_id = x.pid
    where e.producto_id is null or e.cantidad < x.pedidas
  ) then raise exception 'No hay existencias suficientes'; end if;

  insert into public.bt_pedidos (usuario_id, total) values (v_usuario, 0) returning * into v_pedido;

  for v_item in select * from jsonb_array_elements(items) loop
    v_qty := (v_item->>'cantidad')::int;
    if v_qty is null or v_qty <= 0 then raise exception 'Cantidad inválida'; end if;
    select * into v_prod from public.bt_productos where id = v_item->>'producto_id' and publicado;
    if not found then raise exception 'Mueble no disponible: %', v_item->>'producto_id'; end if;
    v_cm := nullif(v_item->>'medida_cm','')::int;
    if v_prod.medida_base is not null and v_cm is not null and v_cm <> 0
       and (v_cm < v_prod.medida_min or v_cm > v_prod.medida_max) then
      raise exception 'Medida fuera de rango para %', v_prod.nombre;
    end if;
    insert into public.bt_pedido_items (pedido_id, producto_id, madera, tela, medida_cm, cantidad, precio_unitario)
    values (v_pedido.id, v_prod.id, v_item->>'madera', v_item->>'tela', v_cm, v_qty, public.bt_precio_unitario(v_prod, v_cm));
    v_total := v_total + public.bt_precio_unitario(v_prod, v_cm) * v_qty;
    update public.bt_existencias set cantidad = cantidad - v_qty, actualizado_en = now() where producto_id = v_prod.id;
  end loop;

  update public.bt_pedidos set total = v_total where id = v_pedido.id returning * into v_pedido;
  return v_pedido;
end $$;
