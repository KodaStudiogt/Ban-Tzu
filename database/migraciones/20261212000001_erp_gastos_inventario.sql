-- Bán-Tzu · ERP básico: gastos, movimientos de inventario y equipo.
-- Solo el administrador ve y escribe estos datos (RLS). Las existencias se mueven SOLO con
-- bt_mover_existencias(), que deja registro de cada entrada, salida o ajuste; las ventas se registran solas.

-- ---------- tipos ----------
create type public.bt_categoria_gasto as enum
  ('materia_prima','mano_de_obra','servicios','alquiler','transporte','publicidad','mantenimiento','otros');
create type public.bt_tipo_movimiento as enum ('entrada','salida','ajuste','venta');

-- ---------- tablas ----------
create table public.bt_gastos (
  id           bigint generated always as identity primary key,
  fecha        date not null default current_date,
  categoria    public.bt_categoria_gasto not null,
  descripcion  text not null check (char_length(descripcion) between 3 and 200),
  proveedor    text check (proveedor is null or char_length(proveedor) <= 120),
  monto        numeric(12,2) not null check (monto > 0),
  creado_por   uuid not null default auth.uid() references public.bt_perfiles(id),
  creado_en    timestamptz not null default now()
);

create table public.bt_movimientos_inventario (
  id                bigint generated always as identity primary key,
  producto_id       text not null references public.bt_productos(id) on delete cascade,
  tipo              public.bt_tipo_movimiento not null,
  cantidad          int not null check (cantidad <> 0),   -- con signo: + entra, − sale
  existencia_final  int not null check (existencia_final >= 0),
  nota              text check (nota is null or char_length(nota) <= 200),
  pedido_id         bigint references public.bt_pedidos(id) on delete set null,
  creado_por        uuid references public.bt_perfiles(id) default auth.uid(),
  creado_en         timestamptz not null default now()
);

create index bt_gastos_fecha_idx on public.bt_gastos(fecha desc);
create index bt_gastos_creado_por_idx on public.bt_gastos(creado_por);
create index bt_movimientos_producto_idx on public.bt_movimientos_inventario(producto_id, creado_en desc);
create index bt_movimientos_pedido_idx on public.bt_movimientos_inventario(pedido_id);
create index bt_movimientos_creado_por_idx on public.bt_movimientos_inventario(creado_por);

-- ---------- funciones ----------
-- Mueve existencias y deja el registro. entrada suma, salida resta, ajuste fija el conteo físico.
create function public.bt_mover_existencias(p_producto text, p_tipo public.bt_tipo_movimiento, p_cantidad int, p_nota text default null)
returns public.bt_movimientos_inventario
language plpgsql security definer set search_path = '' as $$
declare
  v_actual int;
  v_nueva  int;
  v_mov    public.bt_movimientos_inventario;
begin
  if not public.bt_es_admin() then raise exception 'Solo el administrador puede mover existencias'; end if;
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

-- Cada mueble vendido con bt_crear_pedido() queda como movimiento 'venta'.
create function public.bt_registrar_venta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.bt_movimientos_inventario (producto_id, tipo, cantidad, existencia_final, pedido_id, creado_por)
  select new.producto_id, 'venta', -new.cantidad, greatest(e.cantidad - new.cantidad, 0), new.pedido_id, auth.uid()
    from public.bt_existencias e where e.producto_id = new.producto_id;
  return new;
end $$;

create trigger bt_al_vender after insert on public.bt_pedido_items
  for each row execute function public.bt_registrar_venta();

-- Lista de usuarios con su correo (el correo vive en auth.users). Solo admin.
create function public.bt_listar_usuarios()
returns table (id uuid, nombre text, telefono text, rol public.bt_rol_usuario, correo text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.bt_es_admin() then raise exception 'Solo el administrador puede ver los usuarios'; end if;
  return query select p.id, p.nombre, p.telefono, p.rol, u.email::text, p.creado_en
                 from public.bt_perfiles p join auth.users u on u.id = p.id order by p.creado_en;
end $$;

-- Da o quita acceso de administrador a una cuenta ya registrada. Nadie se quita el rol a sí mismo.
create function public.bt_cambiar_rol(p_correo text, p_rol public.bt_rol_usuario)
returns public.bt_perfiles
language plpgsql security definer set search_path = '' as $$
declare
  v_id     uuid;
  v_perfil public.bt_perfiles;
begin
  if not public.bt_es_admin() then raise exception 'Solo el administrador puede cambiar roles'; end if;
  select u.id into v_id from auth.users u join public.bt_perfiles p on p.id = u.id
   where lower(u.email) = lower(trim(p_correo));
  if v_id is null then raise exception 'Ese correo no tiene cuenta en Bán-Tzu. Pídele que se registre primero.'; end if;
  if v_id = auth.uid() and p_rol <> 'admin' then raise exception 'No puedes quitarte tu propio acceso'; end if;
  update public.bt_perfiles set rol = p_rol where id = v_id returning * into v_perfil;
  return v_perfil;
end $$;

-- ---------- seguridad (RLS) ----------
alter table public.bt_gastos enable row level security;
alter table public.bt_movimientos_inventario enable row level security;

create policy bt_gastos_admin on public.bt_gastos for all to authenticated
  using ((select public.bt_es_admin())) with check ((select public.bt_es_admin()));
-- movimientos: el admin los lee; se escriben solo con las funciones de arriba.
create policy bt_movimientos_ver on public.bt_movimientos_inventario for select to authenticated
  using ((select public.bt_es_admin()));
revoke insert, update, delete on public.bt_movimientos_inventario from anon, authenticated;
revoke all on public.bt_gastos from anon;
revoke update on public.bt_gastos from authenticated;

-- las existencias ya no se editan directo: solo con bt_mover_existencias()
drop policy existencias_admin on public.bt_existencias;
revoke insert, update, delete on public.bt_existencias from anon, authenticated;

-- de un pedido el admin solo cambia el estado (el total y el cliente no se tocan)
revoke update on public.bt_pedidos from anon, authenticated;
grant update (estado) on public.bt_pedidos to authenticated;

revoke execute on function public.bt_mover_existencias(text, public.bt_tipo_movimiento, int, text) from public, anon;
grant execute on function public.bt_mover_existencias(text, public.bt_tipo_movimiento, int, text) to authenticated;
revoke execute on function public.bt_listar_usuarios() from public, anon;
grant execute on function public.bt_listar_usuarios() to authenticated;
revoke execute on function public.bt_cambiar_rol(text, public.bt_rol_usuario) from public, anon;
grant execute on function public.bt_cambiar_rol(text, public.bt_rol_usuario) to authenticated;
revoke execute on function public.bt_registrar_venta() from public, anon, authenticated;
