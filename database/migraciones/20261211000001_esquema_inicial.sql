-- Bán-Tzu · Esquema inicial para Supabase (Postgres 15+).
-- Vive en el proyecto de Supabase de KodaStudio (compartido), por eso todo lleva el prefijo bt_
-- (igual que KodaStudio usa kc_). Ver database/README.md.
-- Reglas: RLS activa en todas las tablas, el registro público solo crea clientes,
-- y el precio y las existencias de un pedido se calculan en el servidor (crear_pedido).

-- ---------- tipos ----------
create type public.bt_rol_usuario as enum ('cliente','admin','cajero','bodeguero');
create type public.bt_estado_pedido as enum ('recibido','en_fabricacion','listo_para_entrega','entregado');
create type public.bt_categoria_mueble as enum ('sala','comedor','recamara','oficina');

-- ---------- tablas ----------
create table public.bt_perfiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nombre      text not null check (char_length(nombre) between 3 and 120),
  telefono    text,
  rol         public.bt_rol_usuario not null default 'cliente',
  creado_en   timestamptz not null default now()
);

create table public.bt_productos (
  id               text primary key check (id ~ '^[a-z0-9-]+$'),
  nombre           text not null,
  categoria        public.bt_categoria_mueble not null,
  modelo_3d        text not null,                      -- clave del modelo en js/vistas/motor3d.js
  precio_base      numeric(12,2) not null check (precio_base > 0),
  precio_anterior  numeric(12,2) check (precio_anterior > 0),
  dimensiones      text not null,
  sello            text,                               -- 'Nuevo', '−15%', 'Más vendido'...
  madera_def       smallint not null default 1,        -- índice en la lista de maderas
  tela_def         smallint not null default 0,        -- índice en la lista de telas
  opciones_3d      jsonb not null default '{}',
  -- medidas: null si el mueble no se hace a medida
  medida_min       int,
  medida_base      int,
  medida_max       int,
  medida_etiqueta  text,
  medida_opciones  jsonb,                              -- [["Estándar",210],["Grande",250]]
  publicado        boolean not null default true,
  creado_en        timestamptz not null default now(),
  check ((medida_base is null) or (medida_min <= medida_base and medida_base <= medida_max))
);

create table public.bt_existencias (
  producto_id     text primary key references public.bt_productos(id) on delete cascade,
  cantidad        int not null default 0 check (cantidad >= 0),
  actualizado_en  timestamptz not null default now()
);

-- Los números de pedido empiezan en 1001; la app los muestra como BT-1001.
create table public.bt_pedidos (
  id          bigint generated always as identity (start with 1001) primary key,
  usuario_id  uuid not null references public.bt_perfiles(id),
  estado      public.bt_estado_pedido not null default 'recibido',
  total       numeric(12,2) not null check (total >= 0),
  creado_en   timestamptz not null default now()
);

create table public.bt_pedido_items (
  id               bigint generated always as identity primary key,
  pedido_id        bigint not null references public.bt_pedidos(id) on delete cascade,
  producto_id      text not null references public.bt_productos(id),
  madera           text,
  tela             text,
  medida_cm        int,
  cantidad         int not null check (cantidad > 0),
  precio_unitario  numeric(12,2) not null check (precio_unitario >= 0)
);

create table public.bt_favoritos (
  usuario_id   uuid not null references public.bt_perfiles(id) on delete cascade,
  producto_id  text not null references public.bt_productos(id) on delete cascade,
  creado_en    timestamptz not null default now(),
  primary key (usuario_id, producto_id)
);

create index bt_pedidos_usuario_idx on public.bt_pedidos(usuario_id);
create index bt_pedido_items_pedido_idx on public.bt_pedido_items(pedido_id);

-- ---------- funciones ----------
-- ¿El usuario con sesión es administrador? (security definer para no chocar con la RLS de perfiles)
create function public.bt_es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bt_perfiles where id = auth.uid() and rol = 'admin');
$$;

-- Al registrarse alguien en Auth desde la app de Bán-Tzu se crea su perfil SIEMPRE como cliente.
-- El proyecto de Supabase es compartido con KodaStudio: solo se crean perfiles para registros con app = 'ban-tzu'.
create function public.bt_crear_perfil_cliente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_user_meta_data->>'app','') <> 'ban-tzu' then return new; end if;
  insert into public.bt_perfiles (id, nombre, telefono, rol)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'nombre',''), split_part(new.email,'@',1)),
          nullif(new.raw_user_meta_data->>'telefono',''),
          'cliente');
  return new;
end $$;

create trigger bt_al_crear_usuario after insert on auth.users
  for each row execute function public.bt_crear_perfil_cliente();

-- Precio por medida: misma regla que js/modelos/catalogo.js (redondeado a Q10).
create function public.bt_precio_unitario(p public.bt_productos, cm int) returns numeric
language sql immutable as $$
  select case when p.medida_base is null or cm is null or cm = 0 then p.precio_base
              else round(p.precio_base * cm / p.medida_base / 10) * 10 end;
$$;

-- Crea un pedido del usuario con sesión. Ignora cualquier precio que mande el navegador:
-- lo calcula aquí, revisa y descuenta existencias en la misma transacción.
-- items: [{"producto_id":"aldea","cantidad":1,"madera":"#a8703f","tela":"#e6dccb","medida_cm":210}, ...]
create function public.bt_crear_pedido(items jsonb) returns public.bt_pedidos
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
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'El carrito está vacío'; end if;

  -- existencias suficientes por producto (bloquea las filas hasta terminar)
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

-- ---------- seguridad (RLS) ----------
alter table public.bt_perfiles     enable row level security;
alter table public.bt_productos    enable row level security;
alter table public.bt_existencias  enable row level security;
alter table public.bt_pedidos      enable row level security;
alter table public.bt_pedido_items enable row level security;
alter table public.bt_favoritos    enable row level security;

-- perfiles: cada quien ve el suyo; el admin ve todos. Desde la app solo se editan nombre y teléfono:
-- el rol lo cambia IT con la service_role (panel de Supabase o Edge Function), nunca el propio usuario.
create policy perfiles_ver on public.bt_perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.bt_es_admin()));
create policy perfiles_editar_propio on public.bt_perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.bt_perfiles from authenticated, anon;
grant update (nombre, telefono) on public.bt_perfiles to authenticated;

-- productos y existencias: lectura pública de lo publicado; escritura solo admin.
create policy productos_ver on public.bt_productos for select to anon, authenticated
  using (publicado or (select public.bt_es_admin()));
create policy productos_admin on public.bt_productos for all to authenticated
  using ((select public.bt_es_admin())) with check ((select public.bt_es_admin()));
create policy existencias_ver on public.bt_existencias for select to anon, authenticated using (true);
create policy existencias_admin on public.bt_existencias for update to authenticated
  using ((select public.bt_es_admin())) with check ((select public.bt_es_admin()));

-- pedidos: el comprador ve los suyos; se crean SOLO con crear_pedido(); el admin cambia el estado.
create policy pedidos_ver on public.bt_pedidos for select to authenticated
  using (usuario_id = (select auth.uid()) or (select public.bt_es_admin()));
create policy pedidos_admin on public.bt_pedidos for update to authenticated
  using ((select public.bt_es_admin())) with check ((select public.bt_es_admin()));
create policy pedido_items_ver on public.bt_pedido_items for select to authenticated
  using (exists (select 1 from public.bt_pedidos p where p.id = pedido_id
                 and (p.usuario_id = (select auth.uid()) or (select public.bt_es_admin()))));

-- favoritos: cada quien maneja los suyos.
create policy favoritos_propios on public.bt_favoritos for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

-- permisos de funciones
revoke execute on function public.bt_crear_pedido(jsonb) from public, anon;
grant execute on function public.bt_crear_pedido(jsonb) to authenticated;
revoke execute on function public.bt_crear_perfil_cliente() from public, anon, authenticated;
