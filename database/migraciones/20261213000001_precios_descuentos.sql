-- Precios y descuentos desde el ERP (Inventario).
-- El administrador cambia el precio normal de un mueble y, si quiere, un descuento de 0 a 90 %.
-- La base calcula el precio final (redondeado al quetzal), guarda el precio normal como "precio anterior"
-- para que la tienda lo muestre tachado, pone el sello "−N%" y deja el cambio en un historial.
-- Vive en el proyecto de Supabase de KodaStudio, por eso todo lleva el prefijo bt_.

create table public.bt_cambios_precio (
  id             bigint generated always as identity primary key,
  producto_id    text not null references public.bt_productos(id) on delete cascade,
  precio_antes   numeric(12,2) not null,
  precio_nuevo   numeric(12,2) not null check (precio_nuevo > 0),
  precio_normal  numeric(12,2) not null check (precio_normal > 0),
  descuento      smallint not null default 0 check (descuento between 0 and 90),
  creado_por     uuid default auth.uid() references auth.users(id) on delete set null,
  creado_en      timestamptz not null default now()
);
create index bt_cambios_precio_producto_idx on public.bt_cambios_precio (producto_id, creado_en desc);
create index bt_cambios_precio_creado_por_idx on public.bt_cambios_precio (creado_por);

alter table public.bt_cambios_precio enable row level security;
create policy bt_cambios_precio_ver on public.bt_cambios_precio for select to authenticated
  using ((select public.bt_es_admin()));
-- El historial solo lo escribe bt_cambiar_precio.
revoke all on public.bt_cambios_precio from anon;
revoke insert, update, delete on public.bt_cambios_precio from authenticated;

create function public.bt_cambiar_precio(p_producto text, p_precio numeric, p_descuento int default 0)
returns public.bt_productos
language plpgsql security definer set search_path = '' as $$
declare
  v_prod  public.bt_productos;
  v_antes numeric(12,2);
  v_final numeric(12,2);
begin
  if not public.bt_es_admin() then
    raise exception 'Solo el administrador puede cambiar precios';
  end if;
  if p_precio is null or p_precio <= 0 or p_precio > 1000000 then
    raise exception 'Escribe un precio mayor que cero';
  end if;
  p_descuento := coalesce(p_descuento, 0);
  if p_descuento < 0 or p_descuento > 90 then
    raise exception 'El descuento va de 0 a 90 %%';
  end if;

  select * into v_prod from public.bt_productos where id = p_producto for update;
  if not found then
    raise exception 'No existe el mueble %', p_producto;
  end if;

  v_antes := v_prod.precio_base;
  v_final := round(p_precio * (100 - p_descuento) / 100);
  if v_final <= 0 then
    raise exception 'Con ese descuento el precio queda en cero';
  end if;

  update public.bt_productos set
    precio_base     = v_final,
    precio_anterior = case when p_descuento > 0 then round(p_precio, 2) end,
    sello           = case when p_descuento > 0 then '−' || p_descuento || '%'
                           when sello like '−%' then null
                           else sello end
  where id = p_producto
  returning * into v_prod;

  insert into public.bt_cambios_precio (producto_id, precio_antes, precio_nuevo, precio_normal, descuento)
  values (p_producto, v_antes, v_final, round(p_precio, 2), p_descuento);
  return v_prod;
end $$;

revoke execute on function public.bt_cambiar_precio(text, numeric, int) from public, anon;
grant execute on function public.bt_cambiar_precio(text, numeric, int) to authenticated;
