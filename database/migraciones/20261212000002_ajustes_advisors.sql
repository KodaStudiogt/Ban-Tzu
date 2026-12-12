-- Bán-Tzu · Ajuste pedido por los advisors de seguridad de Supabase: search_path fijo en bt_precio_unitario.
-- Los demás avisos son a propósito: las funciones security definer revisan dentro si el usuario es admin,
-- y bt_es_admin() debe poder ejecutarla anon porque la usa la política de lectura pública de productos (devuelve false).
alter function public.bt_precio_unitario(public.bt_productos, int) set search_path = '';
