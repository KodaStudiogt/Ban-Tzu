-- Bán-Tzu · Roles por sección. Paso 1 de 2: valores nuevos del tipo de rol.
-- Va aparte porque Postgres no deja usar un valor de enum en la misma transacción en que se crea.
-- 'bodeguero' ya existía y es el rol "Bodega"; 'cajero' queda reservado para el punto de venta.
alter type public.bt_rol_usuario add value if not exists 'ventas';
alter type public.bt_rol_usuario add value if not exists 'taller';
alter type public.bt_rol_usuario add value if not exists 'finanzas';
