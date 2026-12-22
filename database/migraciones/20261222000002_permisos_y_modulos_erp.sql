-- Bán-Tzu · Paso 2 de 2: permisos por rol (RLS) y módulos nuevos del ERP
-- (cotizaciones, cobros, materiales y proveedores, entregas).
-- Quién ve cada módulo (la misma tabla está en js/modelos/permisos.js):
--   admin      todo
--   ventas     pedidos, cotizaciones, cobros, entregas y clientes
--   taller     producción e inventario; nunca recibe totales ni precios de los pedidos
--   bodeguero  inventario, materiales y entregas; tampoco recibe precios de los pedidos
--   finanzas   inicio, finanzas, cobros, materiales y reportes
-- Es compatible con la app anterior: solo agrega tablas y columnas, y el admin y el cliente conservan lo que ya podían hacer.

-- ---------- permisos ----------
create function public.bt_tiene_rol(variadic p_roles public.bt_rol_usuario[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bt_perfiles where id = auth.uid() and rol = any(p_roles));
$$;
revoke execute on function public.bt_tiene_rol(public.bt_rol_usuario[]) from public, anon;
grant execute on function public.bt_tiene_rol(public.bt_rol_usuario[]) to authenticated;

create function public.bt_hoy() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Guatemala')::date $$;

-- perfiles: ventas y finanzas ven a los clientes (nombre y teléfono en pedidos y cobros), no al equipo.
drop policy perfiles_ver on public.bt_perfiles;
create policy perfiles_ver on public.bt_perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.bt_es_admin())
         or (rol = 'cliente' and (select public.bt_tiene_rol('ventas','finanzas'))));

-- productos: una política por acción y por rol de Postgres (avisos de los advisors).
-- El visitante sin sesión ya no necesita ejecutar bt_es_admin().
drop policy productos_ver on public.bt_productos;
drop policy productos_admin on public.bt_productos;
create policy productos_ver_publico on public.bt_productos for select to anon using (publicado);
create policy productos_ver on public.bt_productos for select to authenticated
  using (publicado or (select public.bt_es_admin()));
create policy productos_crear on public.bt_productos for insert to authenticated with check ((select public.bt_es_admin()));
create policy productos_editar on public.bt_productos for update to authenticated
  using ((select public.bt_es_admin())) with check ((select public.bt_es_admin()));
create policy productos_borrar on public.bt_productos for delete to authenticated using ((select public.bt_es_admin()));
revoke execute on function public.bt_es_admin() from public, anon;
grant execute on function public.bt_es_admin() to authenticated;
create index bt_favoritos_producto_idx on public.bt_favoritos(producto_id);
create index bt_pedido_items_producto_idx on public.bt_pedido_items(producto_id);

-- pedidos: ventas los atiende y finanzas los lee. Taller y bodega usan bt_pedidos_taller(), sin precios.
drop policy pedidos_ver on public.bt_pedidos;
create policy pedidos_ver on public.bt_pedidos for select to authenticated
  using (usuario_id = (select auth.uid()) or (select public.bt_tiene_rol('admin','ventas','finanzas')));
drop policy pedidos_admin on public.bt_pedidos;
create policy pedidos_estado on public.bt_pedidos for update to authenticated
  using ((select public.bt_tiene_rol('admin','ventas'))) with check ((select public.bt_tiene_rol('admin','ventas')));
drop policy pedido_items_ver on public.bt_pedido_items;
create policy pedido_items_ver on public.bt_pedido_items for select to authenticated
  using (exists (select 1 from public.bt_pedidos p where p.id = pedido_id
                 and (p.usuario_id = (select auth.uid()) or (select public.bt_tiene_rol('admin','ventas','finanzas')))));

drop policy bt_gastos_admin on public.bt_gastos;
create policy bt_gastos_equipo on public.bt_gastos for all to authenticated
  using ((select public.bt_tiene_rol('admin','finanzas'))) with check ((select public.bt_tiene_rol('admin','finanzas')));
drop policy bt_movimientos_ver on public.bt_movimientos_inventario;
create policy bt_movimientos_ver on public.bt_movimientos_inventario for select to authenticated
  using ((select public.bt_tiene_rol('admin','taller','bodeguero')));

-- ---------- cotizaciones ----------
-- El estado no se guarda porque se deduce: con pedido = aceptada; pasada la fecha = vencida; si no, enviada.
create table public.bt_cotizaciones (
  id          bigint generated always as identity primary key,
  cliente     text not null check (char_length(cliente) between 3 and 120),
  telefono    text check (char_length(telefono) <= 30),
  correo      text check (char_length(correo) <= 254),
  vence       date not null,
  nota        text check (char_length(nota) <= 500),
  total       numeric(12,2) not null default 0 check (total >= 0),
  vendedor    text not null,
  creado_por  uuid default auth.uid() references public.bt_perfiles(id) on delete set null,
  creado_en   timestamptz not null default now()
);
create table public.bt_cotizacion_items (
  id               bigint generated always as identity primary key,
  cotizacion_id    bigint not null references public.bt_cotizaciones(id) on delete cascade,
  producto_id      text not null references public.bt_productos(id),
  madera           text,
  tela             text,
  medida_cm        int check (medida_cm between 30 and 900),
  cantidad         int not null check (cantidad between 1 and 999),
  precio_unitario  numeric(12,2) not null check (precio_unitario > 0)
);
create index bt_cotizaciones_creado_por_idx on public.bt_cotizaciones(creado_por);
create index bt_cotizacion_items_cotizacion_idx on public.bt_cotizacion_items(cotizacion_id);
create index bt_cotizacion_items_producto_idx on public.bt_cotizacion_items(producto_id);

-- Un pedido que viene de una cotización puede ser de alguien sin cuenta en la tienda (escribió por Messenger o WhatsApp).
alter table public.bt_pedidos alter column usuario_id drop not null;
alter table public.bt_pedidos
  add column cliente_nombre   text,
  add column cliente_telefono text,
  add column vendedor         text,       -- nombre de quien vendió; null = tienda en línea
  add column cotizacion_id    bigint unique references public.bt_cotizaciones(id),
  add constraint bt_pedidos_con_cliente check (usuario_id is not null or cliente_nombre is not null);

create function public.bt_crear_cotizacion(p_cliente text, p_telefono text, p_correo text, p_vence date, p_nota text, items jsonb)
returns public.bt_cotizaciones
language plpgsql security definer set search_path = '' as $$
declare v_cot public.bt_cotizaciones;
begin
  if not public.bt_tiene_rol('admin','ventas') then raise exception 'Tu cuenta no puede crear cotizaciones'; end if;
  if p_vence is null or p_vence < public.bt_hoy() then raise exception 'La vigencia no puede ser una fecha pasada'; end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'Agrega al menos un mueble'; end if;
  insert into public.bt_cotizaciones (cliente, telefono, correo, vence, nota, vendedor)
  values (trim(p_cliente), nullif(trim(p_telefono),''), lower(nullif(trim(p_correo),'')), p_vence, nullif(trim(p_nota),''),
          (select nombre from public.bt_perfiles where id = auth.uid()))
  returning * into v_cot;
  insert into public.bt_cotizacion_items (cotizacion_id, producto_id, madera, tela, medida_cm, cantidad, precio_unitario)
  select v_cot.id, i->>'producto_id', i->>'madera', i->>'tela', nullif(i->>'medida_cm','')::int,
         (i->>'cantidad')::int, (i->>'precio_unitario')::numeric
    from jsonb_array_elements(items) i;
  update public.bt_cotizaciones c
     set total = (select sum(cantidad * precio_unitario) from public.bt_cotizacion_items where cotizacion_id = c.id)
   where id = v_cot.id returning * into v_cot;
  return v_cot;
end $$;

-- Convierte la cotización en pedido con los precios acordados. Son muebles por fabricar: no descuentan existencias.
create function public.bt_convertir_cotizacion(p_cotizacion bigint) returns public.bt_pedidos
language plpgsql security definer set search_path = '' as $$
declare v_cot public.bt_cotizaciones; v_pedido public.bt_pedidos;
begin
  if not public.bt_tiene_rol('admin','ventas') then raise exception 'Tu cuenta no puede convertir cotizaciones'; end if;
  select * into v_cot from public.bt_cotizaciones where id = p_cotizacion for update;
  if not found then raise exception 'Cotización no encontrada'; end if;
  if exists (select 1 from public.bt_pedidos where cotizacion_id = v_cot.id) then raise exception 'Esta cotización ya es un pedido'; end if;
  if v_cot.vence < public.bt_hoy() then raise exception 'La cotización venció. Renuévala antes de convertirla'; end if;
  insert into public.bt_pedidos (usuario_id, total, cliente_nombre, cliente_telefono, vendedor, cotizacion_id)
  values ((select p.id from public.bt_perfiles p join auth.users u on u.id = p.id
            where lower(u.email) = v_cot.correo and p.rol = 'cliente' limit 1),
          v_cot.total, v_cot.cliente, v_cot.telefono, v_cot.vendedor, v_cot.id)
  returning * into v_pedido;
  insert into public.bt_pedido_items (pedido_id, producto_id, madera, tela, medida_cm, cantidad, precio_unitario)
  select v_pedido.id, producto_id, madera, tela, medida_cm, cantidad, precio_unitario
    from public.bt_cotizacion_items where cotizacion_id = v_cot.id order by id;
  return v_pedido;
end $$;

create or replace function public.bt_registrar_venta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- lo que viene de una cotización se fabrica: no sale del inventario
  if exists (select 1 from public.bt_pedidos where id = new.pedido_id and cotizacion_id is not null) then return new; end if;
  insert into public.bt_movimientos_inventario (producto_id, tipo, cantidad, existencia_final, pedido_id, creado_por)
  select new.producto_id, 'venta', -new.cantidad, greatest(e.cantidad - new.cantidad, 0), new.pedido_id, auth.uid()
    from public.bt_existencias e where e.producto_id = new.producto_id;
  return new;
end $$;

-- ---------- pedidos para taller y bodega (sin precios) ----------
create function public.bt_pedidos_taller()
returns table (id bigint, estado public.bt_estado_pedido, creado_en timestamptz, cliente text, telefono text, items jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.bt_tiene_rol('admin','taller','bodeguero') then raise exception 'Tu cuenta no puede ver la producción'; end if;
  return query
    select o.id, o.estado, o.creado_en, coalesce(o.cliente_nombre, p.nombre),
           -- el teléfono solo le sirve a quien entrega
           case when public.bt_tiene_rol('admin','bodeguero') then coalesce(o.cliente_telefono, p.telefono) end,
           (select jsonb_agg(jsonb_build_object('producto_id', i.producto_id, 'cantidad', i.cantidad, 'medida_cm', i.medida_cm,
                                                'madera', i.madera, 'tela', i.tela) order by i.id)
              from public.bt_pedido_items i where i.pedido_id = o.id)
      from public.bt_pedidos o left join public.bt_perfiles p on p.id = o.usuario_id
     order by o.creado_en desc;
end $$;

-- El taller avanza sus pedidos hasta "listo para entrega"; la entrega la confirma quien entrega.
create function public.bt_cambiar_estado(p_pedido bigint, p_estado public.bt_estado_pedido) returns void
language plpgsql security definer set search_path = '' as $$
declare v_antes public.bt_estado_pedido;
begin
  if not public.bt_tiene_rol('admin','ventas','taller') then raise exception 'Tu cuenta no puede cambiar el estado'; end if;
  select estado into v_antes from public.bt_pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido no encontrado'; end if;
  if public.bt_tiene_rol('taller') and 'entregado' in (v_antes, p_estado) then
    raise exception 'El taller no puede marcar ni cambiar pedidos entregados';
  end if;
  update public.bt_pedidos set estado = p_estado where id = p_pedido;
end $$;

-- ---------- cobros: anticipos y saldos ----------
create table public.bt_pagos (
  id          bigint generated always as identity primary key,
  pedido_id   bigint not null references public.bt_pedidos(id),
  monto       numeric(12,2) not null check (monto > 0),
  metodo      text not null check (metodo in ('efectivo','transferencia','tarjeta')),
  fecha       date not null,
  nota        text check (char_length(nota) <= 200),
  creado_por  uuid default auth.uid() references public.bt_perfiles(id) on delete set null,
  creado_en   timestamptz not null default now()
);
create index bt_pagos_pedido_idx on public.bt_pagos(pedido_id);
create index bt_pagos_creado_por_idx on public.bt_pagos(creado_por);

create function public.bt_registrar_pago(p_pedido bigint, p_monto numeric, p_metodo text, p_fecha date, p_nota text default null)
returns public.bt_pagos
language plpgsql security definer set search_path = '' as $$
declare v_saldo numeric(12,2); v_pago public.bt_pagos;
begin
  if not public.bt_tiene_rol('admin','ventas','finanzas') then raise exception 'Tu cuenta no puede registrar pagos'; end if;
  select total into v_saldo from public.bt_pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido no encontrado'; end if;
  v_saldo := v_saldo - coalesce((select sum(monto) from public.bt_pagos where pedido_id = p_pedido), 0);
  if p_monto is null or p_monto <= 0 then raise exception 'Escribe un monto mayor que cero'; end if;
  if p_monto > v_saldo then raise exception 'El saldo pendiente es de Q %', v_saldo; end if;
  if p_fecha is null or p_fecha > public.bt_hoy() then raise exception 'La fecha no puede ser futura'; end if;
  insert into public.bt_pagos (pedido_id, monto, metodo, fecha, nota)
  values (p_pedido, p_monto, p_metodo, p_fecha, nullif(trim(p_nota),'')) returning * into v_pago;
  return v_pago;
end $$;

-- ---------- materiales y proveedores ----------
create table public.bt_proveedores (
  id         bigint generated always as identity primary key,
  nombre     text not null unique check (char_length(nombre) between 2 and 120),
  telefono   text check (char_length(telefono) <= 30),
  creado_en  timestamptz not null default now()
);
create table public.bt_materiales (
  id            bigint generated always as identity primary key,
  nombre        text not null unique check (char_length(nombre) between 2 and 120),
  categoria     text not null check (categoria in ('melamina','mdf','herrajes','vidrio_espejo','otros')),
  unidad        text not null check (char_length(unidad) between 1 and 20),
  existencia    numeric(12,2) not null default 0 check (existencia >= 0),
  minimo        numeric(12,2) not null default 0 check (minimo >= 0),
  costo         numeric(12,2) not null default 0 check (costo >= 0),   -- el de la última compra
  proveedor_id  bigint references public.bt_proveedores(id) on delete set null,
  creado_en     timestamptz not null default now()
);
create table public.bt_movimientos_material (
  id                bigint generated always as identity primary key,
  material_id       bigint not null references public.bt_materiales(id) on delete cascade,
  tipo              text not null check (tipo in ('compra','salida','ajuste')),
  cantidad          numeric(12,2) not null check (cantidad <> 0),   -- con signo
  existencia_final  numeric(12,2) not null check (existencia_final >= 0),
  costo_unitario    numeric(12,2),                                  -- solo compras
  proveedor_id      bigint references public.bt_proveedores(id) on delete set null,
  gasto_id          bigint references public.bt_gastos(id) on delete set null,
  nota              text check (char_length(nota) <= 200),
  creado_por        uuid default auth.uid() references public.bt_perfiles(id) on delete set null,
  creado_en         timestamptz not null default now()
);
create index bt_materiales_proveedor_idx on public.bt_materiales(proveedor_id);
create index bt_mov_material_material_idx on public.bt_movimientos_material(material_id, creado_en desc);
create index bt_mov_material_proveedor_idx on public.bt_movimientos_material(proveedor_id);
create index bt_mov_material_gasto_idx on public.bt_movimientos_material(gasto_id);
create index bt_mov_material_creado_por_idx on public.bt_movimientos_material(creado_por);

-- Una compra suma existencias, actualiza el costo y queda como gasto de materia prima en Finanzas, todo o nada.
create function public.bt_registrar_compra(p_material bigint, p_proveedor bigint, p_cantidad numeric, p_costo numeric, p_fecha date)
returns public.bt_materiales
language plpgsql security definer set search_path = '' as $$
declare v_mat public.bt_materiales; v_prov text; v_gasto bigint;
begin
  if not public.bt_tiene_rol('admin','bodeguero','finanzas') then raise exception 'Tu cuenta no puede registrar compras'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'Escribe una cantidad mayor que cero'; end if;
  if p_costo is null or p_costo <= 0 then raise exception 'Escribe un costo mayor que cero'; end if;
  if p_fecha is null or p_fecha > public.bt_hoy() then raise exception 'La fecha no puede ser futura'; end if;
  select nombre into v_prov from public.bt_proveedores where id = p_proveedor;
  update public.bt_materiales
     set existencia = existencia + p_cantidad, costo = p_costo, proveedor_id = coalesce(p_proveedor, proveedor_id)
   where id = p_material returning * into v_mat;
  if not found then raise exception 'Material no encontrado'; end if;
  insert into public.bt_gastos (fecha, categoria, descripcion, proveedor, monto)
  values (p_fecha, 'materia_prima', left('Compra: ' || v_mat.nombre || ' × ' || trim_scale(p_cantidad) || ' ' || v_mat.unidad, 200), v_prov, round(p_cantidad * p_costo, 2))
  returning id into v_gasto;
  insert into public.bt_movimientos_material (material_id, tipo, cantidad, existencia_final, costo_unitario, proveedor_id, gasto_id)
  values (p_material, 'compra', p_cantidad, v_mat.existencia, p_costo, p_proveedor, v_gasto);
  return v_mat;
end $$;

-- salida = material usado en el taller; ajuste = conteo físico.
create function public.bt_mover_material(p_material bigint, p_tipo text, p_cantidad numeric, p_nota text default null)
returns public.bt_materiales
language plpgsql security definer set search_path = '' as $$
declare v_actual numeric(12,2); v_nueva numeric(12,2); v_mat public.bt_materiales;
begin
  if not public.bt_tiene_rol('admin','bodeguero') then raise exception 'Tu cuenta no puede mover materiales'; end if;
  if p_tipo is null or p_tipo not in ('salida','ajuste') then raise exception 'Tipo de movimiento inválido'; end if;
  if p_cantidad is null or p_cantidad < 0 or (p_tipo = 'salida' and p_cantidad = 0) then raise exception 'Cantidad inválida'; end if;
  select existencia into v_actual from public.bt_materiales where id = p_material for update;
  if not found then raise exception 'Material no encontrado'; end if;
  v_nueva := case p_tipo when 'salida' then v_actual - p_cantidad else p_cantidad end;
  if v_nueva < 0 then raise exception 'Solo hay % en existencia', trim_scale(v_actual); end if;
  if v_nueva = v_actual then raise exception 'La existencia ya es %', trim_scale(v_actual); end if;
  update public.bt_materiales set existencia = v_nueva where id = p_material returning * into v_mat;
  insert into public.bt_movimientos_material (material_id, tipo, cantidad, existencia_final, nota)
  values (p_material, p_tipo, v_nueva - v_actual, v_nueva, nullif(trim(p_nota),''));
  return v_mat;
end $$;

-- ---------- entregas e instalación ----------
create table public.bt_entregas (
  pedido_id    bigint primary key references public.bt_pedidos(id) on delete cascade,
  fecha        date not null,
  direccion    text not null check (char_length(direccion) between 5 and 300),
  responsable  text not null check (char_length(responsable) between 2 and 120),
  instalacion  boolean not null default false,
  estado       text not null default 'programada' check (estado in ('programada','en_ruta','entregada')),
  creado_en    timestamptz not null default now()
);

-- Programa o actualiza la entrega. Al marcarla como entregada, el pedido pasa a "entregado".
create function public.bt_guardar_entrega(p_pedido bigint, p_fecha date, p_direccion text, p_responsable text, p_instalacion boolean, p_estado text)
returns public.bt_entregas
language plpgsql security definer set search_path = '' as $$
declare v_ent public.bt_entregas;
begin
  if not public.bt_tiene_rol('admin','ventas','bodeguero') then raise exception 'Tu cuenta no puede programar entregas'; end if;
  insert into public.bt_entregas (pedido_id, fecha, direccion, responsable, instalacion, estado)
  values (p_pedido, p_fecha, trim(p_direccion), trim(p_responsable), coalesce(p_instalacion,false), p_estado)
  on conflict (pedido_id) do update set fecha = excluded.fecha, direccion = excluded.direccion, responsable = excluded.responsable,
    instalacion = excluded.instalacion, estado = excluded.estado
  returning * into v_ent;
  if p_estado = 'entregada' then update public.bt_pedidos set estado = 'entregado' where id = p_pedido; end if;
  return v_ent;
end $$;

-- ---------- funciones que ya existían, ahora por rol ----------
create or replace function public.bt_mover_existencias(p_producto text, p_tipo public.bt_tipo_movimiento, p_cantidad int, p_nota text default null)
returns public.bt_movimientos_inventario
language plpgsql security definer set search_path = '' as $$
declare
  v_actual int;
  v_nueva  int;
  v_mov    public.bt_movimientos_inventario;
begin
  if not public.bt_tiene_rol('admin','taller','bodeguero') then raise exception 'Tu cuenta no puede mover existencias'; end if;
  if p_tipo = 'venta' then raise exception 'Las ventas se registran solas al crear el pedido'; end if;
  if p_cantidad is null or p_cantidad < 0 or (p_tipo <> 'ajuste' and p_cantidad = 0) then raise exception 'Cantidad inválida'; end if;

  select cantidad into v_actual from public.bt_existencias where producto_id = p_producto for update;
  if not found then raise exception 'Mueble no encontrado: %', p_producto; end if;

  v_nueva := case p_tipo when 'entrada' then v_actual + p_cantidad
                         when 'salida'  then v_actual - p_cantidad
                         else p_cantidad end;
  if v_nueva < 0 then raise exception 'Solo hay % en existencia', v_actual; end if;
  if v_nueva = v_actual then raise exception 'La existencia ya es %', v_actual; end if;

  update public.bt_existencias set cantidad = v_nueva, actualizado_en = now() where producto_id = p_producto;
  insert into public.bt_movimientos_inventario (producto_id, tipo, cantidad, existencia_final, nota)
  values (p_producto, p_tipo, v_nueva - v_actual, v_nueva, nullif(trim(p_nota), ''))
  returning * into v_mov;
  return v_mov;
end $$;

-- El admin ve a todos; ventas solo a los clientes.
create or replace function public.bt_listar_usuarios()
returns table (id uuid, nombre text, telefono text, rol public.bt_rol_usuario, correo text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.bt_tiene_rol('admin','ventas') then raise exception 'Tu cuenta no puede ver los usuarios'; end if;
  return query select p.id, p.nombre, p.telefono, p.rol, u.email::text, p.creado_en
                 from public.bt_perfiles p join auth.users u on u.id = p.id
                where p.rol = 'cliente' or public.bt_es_admin() order by p.creado_en;
end $$;

-- ---------- RLS de las tablas nuevas ----------
alter table public.bt_cotizaciones         enable row level security;
alter table public.bt_cotizacion_items     enable row level security;
alter table public.bt_pagos                enable row level security;
alter table public.bt_proveedores          enable row level security;
alter table public.bt_materiales           enable row level security;
alter table public.bt_movimientos_material enable row level security;
alter table public.bt_entregas             enable row level security;

revoke all on public.bt_cotizaciones, public.bt_cotizacion_items, public.bt_pagos, public.bt_proveedores,
  public.bt_materiales, public.bt_movimientos_material, public.bt_entregas from anon, authenticated;
grant select on public.bt_cotizaciones, public.bt_cotizacion_items, public.bt_pagos, public.bt_proveedores,
  public.bt_materiales, public.bt_movimientos_material, public.bt_entregas to authenticated;
-- lo único que se escribe sin función: renovar vigencia, anular un pago (admin) y dar de alta materiales y proveedores
grant update (vence) on public.bt_cotizaciones to authenticated;
grant delete on public.bt_pagos to authenticated;
grant insert (nombre, telefono) on public.bt_proveedores to authenticated;
grant insert (nombre, categoria, unidad, minimo, proveedor_id) on public.bt_materiales to authenticated;

create policy bt_cotizaciones_ver on public.bt_cotizaciones for select to authenticated using ((select public.bt_tiene_rol('admin','ventas')));
create policy bt_cotizaciones_renovar on public.bt_cotizaciones for update to authenticated
  using ((select public.bt_tiene_rol('admin','ventas'))) with check ((select public.bt_tiene_rol('admin','ventas')));
create policy bt_cotizacion_items_ver on public.bt_cotizacion_items for select to authenticated using ((select public.bt_tiene_rol('admin','ventas')));
create policy bt_pagos_ver on public.bt_pagos for select to authenticated using ((select public.bt_tiene_rol('admin','ventas','finanzas')));
create policy bt_pagos_anular on public.bt_pagos for delete to authenticated using ((select public.bt_es_admin()));
create policy bt_proveedores_ver on public.bt_proveedores for select to authenticated using ((select public.bt_tiene_rol('admin','bodeguero','finanzas')));
create policy bt_proveedores_crear on public.bt_proveedores for insert to authenticated with check ((select public.bt_tiene_rol('admin','bodeguero','finanzas')));
create policy bt_materiales_ver on public.bt_materiales for select to authenticated using ((select public.bt_tiene_rol('admin','bodeguero','finanzas')));
create policy bt_materiales_crear on public.bt_materiales for insert to authenticated with check ((select public.bt_tiene_rol('admin','bodeguero','finanzas')));
create policy bt_mov_material_ver on public.bt_movimientos_material for select to authenticated using ((select public.bt_tiene_rol('admin','bodeguero','finanzas')));
-- el comprador ve la entrega de sus propios pedidos
create policy bt_entregas_ver on public.bt_entregas for select to authenticated
  using ((select public.bt_tiene_rol('admin','ventas','bodeguero'))
         or exists (select 1 from public.bt_pedidos p where p.id = pedido_id and p.usuario_id = (select auth.uid())));

revoke execute on function
  public.bt_hoy(),
  public.bt_crear_cotizacion(text,text,text,date,text,jsonb), public.bt_convertir_cotizacion(bigint),
  public.bt_pedidos_taller(), public.bt_cambiar_estado(bigint,public.bt_estado_pedido),
  public.bt_registrar_pago(bigint,numeric,text,date,text),
  public.bt_registrar_compra(bigint,bigint,numeric,numeric,date), public.bt_mover_material(bigint,text,numeric,text),
  public.bt_guardar_entrega(bigint,date,text,text,boolean,text) from public, anon;
grant execute on function
  public.bt_crear_cotizacion(text,text,text,date,text,jsonb), public.bt_convertir_cotizacion(bigint),
  public.bt_pedidos_taller(), public.bt_cambiar_estado(bigint,public.bt_estado_pedido),
  public.bt_registrar_pago(bigint,numeric,text,date,text),
  public.bt_registrar_compra(bigint,bigint,numeric,numeric,date), public.bt_mover_material(bigint,text,numeric,text),
  public.bt_guardar_entrega(bigint,date,text,text,boolean,text) to authenticated;
