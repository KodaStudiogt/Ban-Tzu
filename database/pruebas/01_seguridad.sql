-- Prueba de seguridad (RLS) y de crear_pedido. Los errores marcados son los ESPERADOS:
-- sin stock, agotado, medida mala, insert directo, subir rol, fav ajeno y anon crear deben fallar.
\set ON_ERROR_STOP 0
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','admin@ban-tzu.gt','{"nombre":"Admin"}'),
 ('00000000-0000-0000-0000-00000000000b','lucia@correo.com','{"nombre":"Lucía Hernández","telefono":"5555 1010"}'),
 ('00000000-0000-0000-0000-00000000000c','pedro@correo.com','{"nombre":"Pedro"}');
update public.perfiles set rol='admin' where id='00000000-0000-0000-0000-00000000000a';
select nombre, rol from public.perfiles order by nombre;
-- comprador
set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
select 'pedido ok', id, total from public.crear_pedido('[{"producto_id":"aldea","cantidad":1,"medida_cm":250},{"producto_id":"koda","cantidad":2,"precio":1}]');
select 'stock aldea', cantidad from public.existencias where producto_id='aldea';
select 'sin stock'; select public.crear_pedido('[{"producto_id":"ceiba","cantidad":5}]');
select 'agotado'; select public.crear_pedido('[{"producto_id":"ropero","cantidad":1}]');
select 'medida mala'; select public.crear_pedido('[{"producto_id":"aldea","cantidad":1,"medida_cm":999}]');
select 'insert directo'; insert into public.pedidos(usuario_id,total) values ('00000000-0000-0000-0000-00000000000b',1);
select 'subir rol'; update public.perfiles set rol='admin' where id='00000000-0000-0000-0000-00000000000b';
update public.perfiles set telefono='1234' where id='00000000-0000-0000-0000-00000000000b';
select 'perfiles visibles', count(*) from public.perfiles;
select 'tocar stock'; update public.existencias set cantidad=99 where producto_id='koda'; select cantidad from public.existencias where producto_id='koda';
insert into public.favoritos values ('00000000-0000-0000-0000-00000000000b','cedro'); 
select 'fav ajeno'; insert into public.favoritos values ('00000000-0000-0000-0000-00000000000c','cedro');
-- otro comprador
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
select 'pedro ve pedidos', count(*) from public.pedidos; select 'pedro ve items', count(*) from public.pedido_items;
-- anon
reset role; set role anon; set request.jwt.claim.sub='';
select 'anon productos', count(*) from public.productos; select 'anon pedidos', count(*) from public.pedidos;
select 'anon crear'; select public.crear_pedido('[{"producto_id":"koda","cantidad":1}]');
-- admin
reset role; set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select 'admin ve pedidos', count(*) from public.pedidos; update public.pedidos set estado='en_fabricacion'; select estado from public.pedidos;
update public.existencias set cantidad=7 where producto_id='koda'; select 'admin stock', cantidad from public.existencias where producto_id='koda';
