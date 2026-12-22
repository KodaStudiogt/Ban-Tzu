/* Modelo: módulos del ERP en Supabase (cotizaciones, cobros, materiales y entregas). Lo usa almacen-supabase.js.
   Misma API que erp-local.js. Cada consulta que el rol no puede hacer se omite; la RLS es la que protege los datos.
   ctx = {sb(), mensaje(e), pedidos(), recargarPedidos(), recargarGastos()} */

import {REGLAS} from '../config/app.js';
import {prod} from './catalogo.js';
import {puede} from './permisos.js';
import {validarCotizacion,validarPago,validarProveedor,validarMaterial,validarCompra,validarUso,validarEntrega,saldo} from './erp.js';

export function erpSupabase(ctx){
  const vacio=()=>({cotizaciones:[],pagos:[],proveedores:[],materiales:[],movsMaterial:[],entregas:[]});
  let c=vacio();
  const cod=id=>REGLAS.prefijoPedido+id,num=codigo=>Number(String(codigo).slice(REGLAS.prefijoPedido.length));
  const leer=async(q,fn)=>{const {data,error}=await q;return error?[]:data.map(fn)};

  async function cargarCotizaciones(){
    c.cotizaciones=await leer(ctx.sb().from('bt_cotizaciones').select('*,bt_cotizacion_items(producto_id,madera,tela,medida_cm,cantidad,precio_unitario)').order('id',{ascending:false}),
      r=>({id:r.id,cliente:r.cliente,telefono:r.telefono||'',correo:r.correo||'',vence:r.vence,nota:r.nota||'',total:Number(r.total),vendedor:r.vendedor,fecha:r.creado_en,
        items:r.bt_cotizacion_items.filter(i=>prod(i.producto_id)).map(i=>({pid:i.producto_id,qty:i.cantidad,price:Number(i.precio_unitario),cm:i.medida_cm||0,wood:i.madera,fab:i.tela}))}));
  }
  async function cargarPagos(){
    c.pagos=await leer(ctx.sb().from('bt_pagos').select('*').order('id',{ascending:false}),
      r=>({id:r.id,pedido:cod(r.pedido_id),monto:Number(r.monto),metodo:r.metodo,fecha:r.fecha,nota:r.nota||''}));
  }
  async function cargarMateriales(){
    const sb=ctx.sb();
    [c.proveedores,c.materiales,c.movsMaterial]=await Promise.all([
      leer(sb.from('bt_proveedores').select('*').order('nombre'),r=>({id:r.id,nombre:r.nombre,telefono:r.telefono||''})),
      leer(sb.from('bt_materiales').select('*').order('nombre'),r=>({id:r.id,nombre:r.nombre,categoria:r.categoria,unidad:r.unidad,existencia:Number(r.existencia),minimo:Number(r.minimo),costo:Number(r.costo),proveedor:r.proveedor_id})),
      leer(sb.from('bt_movimientos_material').select('*').order('id',{ascending:false}).limit(100),r=>({id:r.id,material:r.material_id,tipo:r.tipo,cantidad:Number(r.cantidad),final:Number(r.existencia_final),nota:r.nota||'',fecha:r.creado_en})),
    ]);
  }
  async function cargarEntregas(){
    c.entregas=await leer(ctx.sb().from('bt_entregas').select('*').order('fecha'),
      r=>({pedido:cod(r.pedido_id),fecha:r.fecha,direccion:r.direccion,responsable:r.responsable,instalacion:r.instalacion,estado:r.estado}));
  }
  /* rol = null: sin sesión, se limpia todo. El comprador solo carga las entregas de sus pedidos. */
  async function cargar(rol){
    c=vacio();if(!rol)return;
    await Promise.all([
      puede(rol,'cotizaciones')&&cargarCotizaciones(),puede(rol,'cobros')&&cargarPagos(),
      puede(rol,'materiales')&&cargarMateriales(),(rol==='cliente'||puede(rol,'entregas'))&&cargarEntregas(),
    ]);
  }
  const rpc=async(fn,args,despues)=>{const {data,error}=await ctx.sb().rpc(fn,args);if(error)return{error:ctx.mensaje(error)};await despues();return{ok:true,data}};
  const escribir=async(q,despues)=>{const {error}=await q;if(error)return{error:ctx.mensaje(error)};await despues();return{ok:true}};

  return{cargar,api:{
    cotizaciones:()=>c.cotizaciones,pagos:()=>c.pagos,proveedores:()=>c.proveedores,materiales:()=>c.materiales,movimientosMaterial:()=>c.movsMaterial,entregas:()=>c.entregas,
    async crearCotizacion(d){
      const v=validarCotizacion(d);if(v.error)return v;const x=v.cot;
      return rpc('bt_crear_cotizacion',{p_cliente:x.cliente,p_telefono:x.telefono,p_correo:x.correo,p_vence:x.vence,p_nota:x.nota,
        items:x.items.map(i=>({producto_id:i.pid,cantidad:i.qty,precio_unitario:i.price,medida_cm:i.cm||null,madera:i.wood,tela:i.fab}))},cargarCotizaciones);
    },
    renovarCotizacion:(id,vence)=>escribir(ctx.sb().from('bt_cotizaciones').update({vence}).eq('id',id),cargarCotizaciones),
    async convertirCotizacion(id){const r=await rpc('bt_convertir_cotizacion',{p_cotizacion:id},ctx.recargarPedidos);return r.error?r:{ok:true,pedido:cod(r.data.id)}},
    async registrarPago(d){
      const o=ctx.pedidos().find(x=>x.id===d.pedido),v=validarPago(d,o?saldo(o,c.pagos):0);if(v.error)return v;const p=v.pago;
      const r=await rpc('bt_registrar_pago',{p_pedido:num(p.pedido),p_monto:p.monto,p_metodo:p.metodo,p_fecha:p.fecha,p_nota:p.nota},cargarPagos);
      return r.error?r:{ok:true,id:r.data.id};
    },
    anularPago:id=>escribir(ctx.sb().from('bt_pagos').delete().eq('id',id),cargarPagos),
    async crearProveedor(d){const v=validarProveedor(d);if(v.error)return v;return escribir(ctx.sb().from('bt_proveedores').insert({nombre:v.proveedor.nombre,telefono:v.proveedor.telefono||null}),cargarMateriales)},
    async crearMaterial(d){const v=validarMaterial(d);if(v.error)return v;const {proveedor,...m}=v.material;return escribir(ctx.sb().from('bt_materiales').insert({...m,proveedor_id:proveedor}),cargarMateriales)},
    async registrarCompra(d){const v=validarCompra(d);if(v.error)return v;const x=v.compra;
      return rpc('bt_registrar_compra',{p_material:x.material,p_proveedor:x.proveedor,p_cantidad:x.cantidad,p_costo:x.costo,p_fecha:x.fecha},()=>Promise.all([cargarMateriales(),ctx.recargarGastos()]))},
    async moverMaterial(d){const v=validarUso(d);if(v.error)return v;const x=v.uso;
      return rpc('bt_mover_material',{p_material:x.material,p_tipo:x.tipo,p_cantidad:x.cantidad,p_nota:x.nota},cargarMateriales)},
    async guardarEntrega(d){const v=validarEntrega(d);if(v.error)return v;const x=v.entrega;
      return rpc('bt_guardar_entrega',{p_pedido:num(x.pedido),p_fecha:x.fecha,p_direccion:x.direccion,p_responsable:x.responsable,p_instalacion:x.instalacion,p_estado:x.estado},
        ()=>Promise.all([cargarEntregas(),ctx.recargarPedidos()]))},
  }};
}
