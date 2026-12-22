/* Modelo: módulos del ERP en el navegador (modo local, para pruebas y maqueta). Misma API y mismas reglas que
   erp-supabase.js. ctx = {get(k,d), set(k,v), user(), users(), pedidos(), guardarPedidos(os), addGasto(g)} */

import {CLAVES,REGLAS} from '../config/app.js';
import {hoyISO} from './validaciones.js';
import {validarCotizacion,validarPago,validarProveedor,validarMaterial,validarCompra,validarUso,validarEntrega,saldo,pedidoDe} from './erp.js';

export function erpLocal(ctx){
  const lista=k=>ctx.get(CLAVES[k],[]);
  const agregar=(k,x)=>{const xs=lista(k),id=xs.reduce((m,y)=>Math.max(m,y.id||0),0)+1;ctx.set(CLAVES[k],[...xs,{id,...x}]);return id};
  const cambiar=(k,id,f)=>ctx.set(CLAVES[k],lista(k).map(x=>x.id===id?{...x,...f}:x));
  const ahora=()=>new Date().toISOString();
  const recientes=k=>lista(k).slice().sort((a,b)=>b.id-a.id);
  const porNombre=k=>lista(k).slice().sort((a,b)=>a.nombre.localeCompare(b.nombre));
  const repetido=(k,n)=>lista(k).some(x=>x.nombre.toLowerCase()===n.toLowerCase());
  return{
    cotizaciones:()=>recientes('cotizaciones'),pagos:()=>recientes('pagos'),proveedores:()=>porNombre('proveedores'),materiales:()=>porNombre('materiales'),
    movimientosMaterial:()=>recientes('movsMaterial'),entregas:()=>lista('entregas').slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)),
    async crearCotizacion(d){const v=validarCotizacion(d);if(v.error)return v;
      agregar('cotizaciones',{...v.cot,total:v.cot.items.reduce((s,i)=>s+i.price*i.qty,0),vendedor:ctx.user().name,fecha:ahora()});return{ok:true}},
    async renovarCotizacion(id,vence){cambiar('cotizaciones',id,{vence});return{ok:true}},
    async convertirCotizacion(id){
      const c=lista('cotizaciones').find(x=>x.id===id),os=ctx.pedidos();
      if(pedidoDe(c,os))return{error:'Esta cotización ya es un pedido'};
      if(c.vence<hoyISO())return{error:'La cotización venció. Renuévala antes de convertirla'};
      const u=ctx.users().find(x=>c.correo&&x.email===c.correo&&x.role==='cliente');
      const o={id:REGLAS.prefijoPedido+(REGLAS.primerPedido+os.length),email:u?c.correo:'',name:c.cliente,phone:c.telefono,items:c.items,total:c.total,status:0,date:ahora(),vendedor:c.vendedor,cotizacion:c.id};
      ctx.guardarPedidos([...os,o]);return{ok:true,pedido:o.id};
    },
    async registrarPago(d){const o=ctx.pedidos().find(x=>x.id===d.pedido),v=validarPago(d,o?saldo(o,lista('pagos')):0);if(v.error)return v;return{ok:true,id:agregar('pagos',v.pago)}},
    async anularPago(id){ctx.set(CLAVES.pagos,lista('pagos').filter(p=>p.id!==id));return{ok:true}},
    async crearProveedor(d){const v=validarProveedor(d);if(v.error)return v;if(repetido('proveedores',v.proveedor.nombre))return{error:'Ya existe con ese nombre.'};agregar('proveedores',v.proveedor);return{ok:true}},
    async crearMaterial(d){const v=validarMaterial(d);if(v.error)return v;if(repetido('materiales',v.material.nombre))return{error:'Ya existe con ese nombre.'};agregar('materiales',{...v.material,existencia:0,costo:0});return{ok:true}},
    async registrarCompra(d){
      const v=validarCompra(d);if(v.error)return v;const x=v.compra,m=lista('materiales').find(y=>y.id===x.material),final=m.existencia+x.cantidad;
      cambiar('materiales',m.id,{existencia:final,costo:x.costo,proveedor:x.proveedor||m.proveedor});
      agregar('movsMaterial',{material:m.id,tipo:'compra',cantidad:x.cantidad,final,nota:'',fecha:ahora()});
      await ctx.addGasto({fecha:x.fecha,categoria:'materia_prima',descripcion:`Compra: ${m.nombre} × ${x.cantidad} ${m.unidad}`,proveedor:lista('proveedores').find(p=>p.id===x.proveedor)?.nombre||'',monto:x.cantidad*x.costo});
      return{ok:true};
    },
    async moverMaterial(d){
      const v=validarUso(d);if(v.error)return v;const x=v.uso,m=lista('materiales').find(y=>y.id===x.material),final=x.tipo==='salida'?m.existencia-x.cantidad:x.cantidad;
      if(final<0)return{error:`Solo hay ${m.existencia} en existencia`};
      if(final===m.existencia)return{error:`La existencia ya es ${final}`};
      cambiar('materiales',m.id,{existencia:final});agregar('movsMaterial',{material:m.id,tipo:x.tipo,cantidad:final-m.existencia,final,nota:x.nota,fecha:ahora()});return{ok:true};
    },
    async guardarEntrega(d){
      const v=validarEntrega(d);if(v.error)return v;const e=v.entrega;
      ctx.set(CLAVES.entregas,[...lista('entregas').filter(x=>x.pedido!==e.pedido),e]);
      if(e.estado==='entregada')ctx.guardarPedidos(ctx.pedidos().map(o=>o.id===e.pedido?{...o,status:3}:o));
      return{ok:true};
    },
  };
}
