-- Prueba de permisos por rol y de los módulos nuevos del ERP. Corre después de 01_seguridad.sql.
-- A diferencia de 01, aquí cada comprobación se verifica sola: si algo no se cumple, el archivo falla (ON_ERROR_STOP).
\set ON_ERROR_STOP 1
reset role;
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001','ventas@x.com','{"nombre":"Vera Ventas","app":"ban-tzu"}'),
 ('00000000-0000-0000-0000-000000000002','taller@x.com','{"nombre":"Tomás Taller","app":"ban-tzu"}'),
 ('00000000-0000-0000-0000-000000000003','bodega@x.com','{"nombre":"Beto Bodega","app":"ban-tzu"}'),
 ('00000000-0000-0000-0000-000000000004','finanzas@x.com','{"nombre":"Fina Finanzas","app":"ban-tzu"}');
-- los intentos fallidos de 01 gastan números de pedido: aquí se fija para que los pedidos nuevos sean 1002 y 1003
alter table public.bt_pedidos alter column id restart with 1002;
-- ayudas de prueba
create function pg_temp.es(p text, bien boolean) returns void language plpgsql as $$
begin if bien is not true then raise exception 'FALLÓ: %', p; end if; raise notice 'ok: %', p; end $$;
create function pg_temp.falla(p text, q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok (rechazado): % — %', p, sqlerrm; return; end;
  raise exception 'FALLÓ, debía rechazarse: %', p;
end $$;
create function pg_temp.soy(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000'||n,false) $$;

set role authenticated;
select pg_temp.soy('a');
select public.bt_cambiar_rol('ventas@x.com','ventas'), public.bt_cambiar_rol('taller@x.com','taller'),
       public.bt_cambiar_rol('bodega@x.com','bodeguero'), public.bt_cambiar_rol('finanzas@x.com','finanzas');

-- ventas
select pg_temp.soy('1');
select pg_temp.es('ventas ve pedidos', (select count(*) from bt_pedidos) = 1);
select pg_temp.es('ventas no ve gastos', (select count(*) from bt_gastos) = 0);
select pg_temp.es('ventas no ve movimientos', (select count(*) from bt_movimientos_inventario) = 0);
select pg_temp.es('ventas solo lista clientes', (select bool_and(rol='cliente') from bt_listar_usuarios()));
select pg_temp.falla('ventas mueve stock', $$select bt_mover_existencias('koda','entrada',1)$$);
select pg_temp.falla('ventas cambia precio', $$select bt_cambiar_precio('koda',1,0)$$);
select pg_temp.falla('ventas cambia roles', $$select bt_cambiar_rol('ventas@x.com','admin')$$);
select pg_temp.falla('ventas edita total', $$update bt_pedidos set total=1$$);
select pg_temp.falla('cotización sin muebles', $$select bt_crear_cotizacion('Ana López','','',bt_perfiles.creado_en::date+9,'','[]') from bt_perfiles limit 1$$);
select pg_temp.falla('cotización vencida al nacer', $$select bt_crear_cotizacion('Ana López','','','2020-01-01','','[{"producto_id":"zambra","cantidad":1,"precio_unitario":100}]')$$);
select pg_temp.es('cotización', (select total=17000 and vendedor='Vera Ventas' from bt_crear_cotizacion('Ana López','5555 1','LUCIA@correo.com',current_date+10,'Con luz','[{"producto_id":"zambra","cantidad":2,"medida_cm":210,"precio_unitario":8500}]')));
select pg_temp.es('cotización de alguien sin cuenta', (select total=3000 from bt_crear_cotizacion('Sin Cuenta',null,null,current_date+10,null,'[{"producto_id":"mabel","cantidad":1,"precio_unitario":3000}]')));
select pg_temp.falla('insertar cotización directo', $$insert into bt_cotizaciones(cliente,vence,vendedor) values('Hola',current_date,'x')$$);
select pg_temp.es('convertir: precio acordado y cuenta del cliente', (select total=17000 and usuario_id::text like '%b' and vendedor='Vera Ventas' from bt_convertir_cotizacion(1)));
select pg_temp.es('convertir sin cuenta', (select usuario_id is null and cliente_nombre='Sin Cuenta' from bt_convertir_cotizacion(2)));
select pg_temp.falla('convertir dos veces', 'select bt_convertir_cotizacion(1)');
select pg_temp.es('la cotización no descuenta existencias', (select cantidad=4 from bt_existencias where producto_id='zambra'));
select pg_temp.es('anticipo', (select monto=5000 from bt_registrar_pago((select id from bt_pedidos where cotizacion_id=1),5000,'transferencia',current_date-1,'Anticipo')));
select pg_temp.falla('pago mayor que el saldo', 'select bt_registrar_pago((select id from bt_pedidos where cotizacion_id=1),12000.01,''efectivo'',current_date-1)');
select pg_temp.falla('método inválido', 'select bt_registrar_pago((select id from bt_pedidos where cotizacion_id=1),1,''cripto'',current_date-1)');
select pg_temp.falla('pago directo', $$insert into bt_pagos(pedido_id,monto,metodo,fecha) values(1001,1,'efectivo',current_date)$$);
with d as (delete from bt_pagos returning 1) select pg_temp.es('ventas no anula pagos', (select count(*) from d) = 0);
select pg_temp.es('ventas no ve materiales', (select count(*) from bt_materiales) = 0);

-- taller
select pg_temp.soy('2');
select pg_temp.es('taller no lee pedidos con precio', (select count(*) from bt_pedidos) = 0 and (select count(*) from bt_pedido_items) = 0);
select pg_temp.es('taller ve su lista sin precio ni teléfono', (select count(*)=3 and bool_and(telefono is null) and bool_and(items::text !~ 'precio') from bt_pedidos_taller()));
select pg_temp.es('taller mueve stock', (select existencia_final=5 from bt_mover_existencias('zambra','entrada',1)));
select bt_cambiar_estado(1002,'listo_para_entrega');
select pg_temp.falla('taller entrega', $$select bt_cambiar_estado(1002,'entregado')$$);
select pg_temp.falla('taller cobra', $$select bt_registrar_pago(1002,1,'efectivo',current_date-1)$$);
select pg_temp.falla('taller cotiza', $$select bt_crear_cotizacion('Ana López','','',current_date+9,'','[{"producto_id":"zambra","cantidad":1,"precio_unitario":100}]')$$);
select pg_temp.falla('taller lista usuarios', 'select * from bt_listar_usuarios()');
select pg_temp.es('taller no ve pagos, gastos, cotizaciones ni materiales', (select count(*) from bt_pagos)+(select count(*) from bt_gastos)+(select count(*) from bt_cotizaciones)+(select count(*) from bt_materiales) = 0);
select pg_temp.es('taller solo ve su perfil', (select count(*) from bt_perfiles) = 1);

-- bodega
select pg_temp.soy('3');
insert into bt_proveedores(nombre,telefono) values('Maderas del Norte','2222');
insert into bt_materiales(nombre,categoria,unidad,minimo,proveedor_id) select 'Melamina nogal 18 mm','melamina','plancha',5,id from bt_proveedores;
select pg_temp.falla('alta con existencia inventada', $$insert into bt_materiales(nombre,categoria,unidad,existencia) values('X1','mdf','plancha',99)$$);
select pg_temp.es('compra suma', (select existencia=10 and costo=350 from bt_registrar_compra(1,1,10,350,current_date-1)));
select pg_temp.es('uso resta', (select existencia=7.5 from bt_mover_material(1,'salida',2.5,'Closet')));
select pg_temp.falla('usar de más', $$select bt_mover_material(1,'salida',50)$$);
select pg_temp.falla('editar existencia directo', 'update bt_materiales set existencia=99');
select pg_temp.es('bodega no ve gastos ni pedidos', (select count(*) from bt_gastos)+(select count(*) from bt_pedidos) = 0);
select pg_temp.falla('bodega cambia estado', $$select bt_cambiar_estado(1002,'recibido')$$);
select pg_temp.es('bodega entrega', (select estado='entregada' from bt_guardar_entrega(1002,current_date,'Zona 10, Guatemala','Beto',true,'entregada')));

-- finanzas
select pg_temp.soy('4');
select pg_temp.es('la compra quedó como gasto', (select monto=3500 and proveedor='Maderas del Norte' from bt_gastos where descripcion like 'Compra:%'));
select pg_temp.es('finanzas ve pedidos y pagos', (select count(*) from bt_pedidos)=3 and (select count(*) from bt_pagos)=1);
select pg_temp.es('entregar cambió el pedido', (select estado='entregado' from bt_pedidos where id=1002));
select pg_temp.falla('finanzas mueve stock', $$select bt_mover_existencias('zambra','entrada',1)$$);
with u as (update bt_pedidos set estado='recibido' returning 1) select pg_temp.es('finanzas no cambia estados', (select count(*) from u) = 0);

-- comprador
select pg_temp.soy('b');
select pg_temp.es('comprador ve sus 2 pedidos y su entrega', (select count(*) from bt_pedidos)=2 and (select count(*) from bt_entregas)=1);
select pg_temp.es('comprador no ve nada del ERP', (select count(*) from bt_pagos)+(select count(*) from bt_cotizaciones)+(select count(*) from bt_cotizacion_items)+(select count(*) from bt_materiales)+(select count(*) from bt_proveedores)+(select count(*) from bt_movimientos_material)+(select count(*) from bt_gastos) = 0);
select pg_temp.falla('comprador ve la lista del taller', 'select * from bt_pedidos_taller()');
select pg_temp.falla('comprador entrega', $$select bt_guardar_entrega(1001,current_date,'Zona 10','Yo',false,'entregada')$$);
select pg_temp.falla('comprador compra material', 'select bt_registrar_compra(1,1,1,1,current_date-1)');

-- visitante
reset role; set role anon; select set_config('request.jwt.claim.sub','',false);
select pg_temp.es('visitante ve el catálogo', (select count(*) from bt_productos) > 8);
select pg_temp.falla('visitante lee cotizaciones', 'select * from bt_cotizaciones');
select pg_temp.falla('visitante lee entregas', 'select * from bt_entregas');
select pg_temp.falla('visitante usa bt_es_admin', 'select bt_es_admin()');
reset role;
