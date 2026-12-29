-- Prueba de seguridad (RLS) y de crear_pedido. Los errores marcados son los ESPERADOS:
-- sin stock, agotado, medida mala, insert directo, subir rol, tocar stock, fav ajeno, anon pedidos, anon crear, cliente gasto,
-- cliente mueve stock, cliente lista usuarios, cliente cambia rol, salida de más, quitarse el rol, descuento de más
-- y cliente cambia precio deben fallar (17). "cliente cambia producto" no da error: RLS no deja tocar ninguna fila.
\set ON_ERROR_STOP 0
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','admin@ban-tzu.gt','{"nombre":"Admin","app":"ban-tzu"}'),
 ('00000000-0000-0000-0000-00000000000b','lucia@correo.com','{"nombre":"Lucía Hernández","telefono":"5555 1010","app":"ban-tzu"}'),
 ('00000000-0000-0000-0000-00000000000c','pedro@correo.com','{"nombre":"Pedro","app":"ban-tzu"}');
update public.bt_perfiles set rol='admin' where id='00000000-0000-0000-0000-00000000000a';
select nombre, rol from public.bt_perfiles order by nombre;
-- comprador
set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
select 'pedido ok', id, total from public.bt_crear_pedido('[{"producto_id":"aldea","cantidad":1,"medida_cm":250},{"producto_id":"koda","cantidad":2,"precio":1}]');
select 'stock aldea', cantidad from public.bt_existencias where producto_id='aldea';
select 'sin stock'; select public.bt_crear_pedido('[{"producto_id":"ceiba","cantidad":5}]');
select 'agotado'; select public.bt_crear_pedido('[{"producto_id":"ropero","cantidad":1}]');
select 'medida mala'; select public.bt_crear_pedido('[{"producto_id":"aldea","cantidad":1,"medida_cm":999}]');
select 'insert directo'; insert into public.bt_pedidos(usuario_id,total) values ('00000000-0000-0000-0000-00000000000b',1);
select 'subir rol'; update public.bt_perfiles set rol='admin' where id='00000000-0000-0000-0000-00000000000b';
update public.bt_perfiles set telefono='1234' where id='00000000-0000-0000-0000-00000000000b';
select 'perfiles visibles', count(*) from public.bt_perfiles;
select 'tocar stock'; update public.bt_existencias set cantidad=99 where producto_id='koda'; select cantidad from public.bt_existencias where producto_id='koda';
insert into public.bt_favoritos values ('00000000-0000-0000-0000-00000000000b','cedro'); 
select 'fav ajeno'; insert into public.bt_favoritos values ('00000000-0000-0000-0000-00000000000c','cedro');
-- otro comprador
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
select 'pedro ve pedidos', count(*) from public.bt_pedidos; select 'pedro ve items', count(*) from public.bt_pedido_items;
-- anon
reset role; set role anon; set request.jwt.claim.sub='';
select 'anon productos', count(*) from public.bt_productos; select 'anon pedidos', count(*) from public.bt_pedidos;
select 'anon crear'; select public.bt_crear_pedido('[{"producto_id":"koda","cantidad":1}]');
-- admin
reset role; set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select 'admin ve pedidos', count(*) from public.bt_pedidos; update public.bt_pedidos set estado='en_fabricacion'; select estado from public.bt_pedidos;
select 'admin entrada', existencia_final from public.bt_mover_existencias('koda','entrada',5,'Lote de diciembre');
select 'admin ajuste', existencia_final from public.bt_mover_existencias('koda','ajuste',7,'Conteo físico');
select 'salida de más'; select public.bt_mover_existencias('koda','salida',50);
insert into public.bt_gastos(categoria,descripcion,monto) values ('materia_prima','Madera de cedro',2500.50);
select 'admin gastos', count(*), sum(monto) from public.bt_gastos;
select 'movimientos', tipo, cantidad, existencia_final from public.bt_movimientos_inventario order by id;
select 'usuarios', count(*) from public.bt_listar_usuarios();
select 'nuevo admin', rol from public.bt_cambiar_rol('pedro@correo.com','admin');
select 'quitarse el rol'; select public.bt_cambiar_rol('admin@ban-tzu.gt','cliente');
select 'precio con descuento', precio_base, precio_anterior, sello from public.bt_cambiar_precio('cedro',4500,20);
select 'precio sin descuento', precio_base, precio_anterior, sello from public.bt_cambiar_precio('ceiba',10000,0);
select 'descuento de más'; select public.bt_cambiar_precio('cedro',4500,95);
select 'historial precios', count(*) from public.bt_cambios_precio;
-- un cliente no ve ni toca el ERP
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
select 'cliente ve gastos', count(*) from public.bt_gastos; select 'cliente ve movimientos', count(*) from public.bt_movimientos_inventario;
select 'cliente gasto'; insert into public.bt_gastos(categoria,descripcion,monto) values ('otros','Intento',1);
select 'cliente mueve stock'; select public.bt_mover_existencias('koda','entrada',1);
select 'cliente lista usuarios'; select * from public.bt_listar_usuarios();
select 'cliente cambia rol'; select public.bt_cambiar_rol('lucia@correo.com','admin');
select 'cliente cambia precio'; select public.bt_cambiar_precio('koda',1,0);
select 'cliente cambia producto'; update public.bt_productos set precio_base=1 where id='koda' returning id;
select 'cliente ve historial', count(*) from public.bt_cambios_precio;
select 'precio koda', precio_base from public.bt_productos where id='koda';
