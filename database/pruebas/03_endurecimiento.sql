-- Prueba de la auditoría del 29 dic 2026. Corre después de 02_roles.sql; cada comprobación se verifica sola.
\set ON_ERROR_STOP 1
reset role;
create function pg_temp.es(p text, bien boolean) returns void language plpgsql as $$
begin if bien is not true then raise exception 'FALLÓ: %', p; end if; raise notice 'ok: %', p; end $$;
create function pg_temp.falla(p text, q text, patron text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm !~ patron then raise exception 'FALLÓ, se rechazó por otra razón: % — %', p, sqlerrm; end if;
    raise notice 'ok (rechazado): % — %', p, sqlerrm; return; end;
  raise exception 'FALLÓ, debía rechazarse: %', p;
end $$;

-- ninguna tabla bt_ sin RLS, ni con permisos que se salten la RLS (truncate, trigger, references)
select pg_temp.es('RLS en todas las tablas', (select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relkind='r' and starts_with(relname,'bt_')));
select pg_temp.es('sin truncate, trigger ni references', not exists (select 1 from pg_class c, unnest(array['anon','authenticated']) r, unnest(array['TRUNCATE','TRIGGER','REFERENCES']) p
  where relnamespace='public'::regnamespace and relkind='r' and starts_with(relname,'bt_') and has_table_privilege(r,c.oid,p)));
select pg_temp.es('el visitante solo lee productos y existencias', (select array_agg(relname::text order by relname) = array['bt_existencias','bt_productos'] from pg_class
  where relnamespace='public'::regnamespace and relkind='r' and starts_with(relname,'bt_') and has_table_privilege('anon',oid,'SELECT')));
select pg_temp.es('el visitante no escribe nada', not exists (select 1 from pg_class c, unnest(array['INSERT','UPDATE','DELETE']) p
  where relnamespace='public'::regnamespace and relkind='r' and starts_with(relname,'bt_') and has_table_privilege('anon',c.oid,p)));
select pg_temp.es('el visitante no ejecuta funciones', not exists (select 1 from pg_proc where pronamespace='public'::regnamespace and starts_with(proname,'bt_') and has_function_privilege('anon',oid,'EXECUTE')));

-- registro con datos demasiado largos: la cuenta se crea recortada y siempre como cliente
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000005','largo@x.com',
  jsonb_build_object('app','ban-tzu','nombre',repeat('n',500),'telefono',repeat('5',500),'rol','admin'));
select pg_temp.es('perfil recortado y cliente', (select char_length(nombre)=120 and char_length(telefono)=30 and rol='cliente' from public.bt_perfiles where id='00000000-0000-0000-0000-000000000005'));
update public.bt_existencias set cantidad=50 where producto_id='zambra';

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',false);
select pg_temp.falla('pedido nulo', 'select bt_crear_pedido(null)', 'carrito está vacío');
select pg_temp.falla('pedido gigante', $$select bt_crear_pedido((select jsonb_agg(jsonb_build_object('producto_id','zambra','cantidad',1)) from generate_series(1,31)))$$, 'hasta 30');
select pg_temp.falla('madera con código', $$select bt_crear_pedido('[{"producto_id":"zambra","cantidad":1,"madera":"\"><img src=x>"}]')$$, 'madera_forma');
select pg_temp.falla('tela con código', $$select bt_crear_pedido('[{"producto_id":"zambra","cantidad":1,"tela":"\"><b>"}]')$$, 'tela_forma');
select pg_temp.falla('teléfono largo', $$update bt_perfiles set telefono=repeat('1',31)$$, 'telefono_largo');
select pg_temp.falla('subirse el rol', $$update bt_perfiles set rol='admin'$$, 'permission denied');
select pg_temp.es('cinco pedidos seguidos', (select count(*)=5 from generate_series(1,5) n, lateral bt_crear_pedido(jsonb_build_array(jsonb_build_object('producto_id','zambra','cantidad',1,'madera','#4a2c24','tela','m','n',n)))));
select pg_temp.falla('el sexto espera', $$select bt_crear_pedido('[{"producto_id":"zambra","cantidad":1}]')$$, 'varios pedidos seguidos');
insert into bt_favoritos(usuario_id,producto_id) values ('00000000-0000-0000-0000-000000000005','zambra');
delete from bt_favoritos;
update bt_perfiles set nombre='Nombre Nuevo', telefono='5555 1234';
select pg_temp.es('edita sus datos', (select nombre='Nombre Nuevo' from bt_perfiles));

-- el administrador conserva lo que hace directo sobre las tablas
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
insert into bt_gastos(categoria,descripcion,monto) values ('otros','Prueba de permisos',1);
with d as (delete from bt_gastos where descripcion='Prueba de permisos' returning 1) select pg_temp.es('admin borra gasto', (select count(*)=1 from d));
with u as (update bt_productos set publicado=publicado where id='zambra' returning 1) select pg_temp.es('admin edita producto', (select count(*)=1 from u));
with u as (update bt_pedidos set estado='recibido' where id=1001 returning 1) select pg_temp.es('admin cambia estado', (select count(*)=1 from u));
select pg_temp.es('admin ve historial y movimientos', (select count(*) from bt_cambios_precio)>0 and (select count(*) from bt_movimientos_inventario)>0);
reset role;
