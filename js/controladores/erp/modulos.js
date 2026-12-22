/* Controlador del ERP: cotizaciones, cobros, materiales, entregas y reportes.
   Cada función conecta los eventos de su módulo ya pintado. h = {enviar(form,idError,fn), repintar()} */

import {estado} from '../estado.js';
import {$,$$,toast} from '../../vistas/dom.js';
import {Store} from '../../modelos/almacen.js';
import {REGLAS} from '../../config/app.js';
import {validarLinea,enDias,reporte,aCSV} from '../../modelos/erp.js';
import {proponerLinea,proponerPrecio,leerLinea,leerCotizacion,pintarLineas} from '../../vistas/erp/cotizaciones.js';
import {leerPago,elegirPedido,abrirRecibo} from '../../vistas/erp/cobros.js';
import {leerCompra,leerUso,leerMaterial,leerProveedor} from '../../vistas/erp/materiales.js';
import {leerEntrega,llenarEntrega} from '../../vistas/erp/entregas.js';

/* Formulario común: guarda, avisa y vuelve a pintar el módulo. */
const formulario=(h,form,idError,fn,mensaje,despues)=>{
  const f=$(form);if(!f)return;
  f.onsubmit=e=>{e.preventDefault();$(idError).textContent='';h.enviar(f,idError,async()=>{
    const r=await fn();if(!r.error){toast(typeof mensaje==='function'?mensaje(r):mensaje);if(despues)despues(r);h.repintar()}return r;
  })};
};
/* Botón de una fila: se desactiva mientras responde el servidor. confirmar = pide un segundo toque. */
const boton=(h,atributo,fn,mensaje,confirmar)=>$$(`[data-${atributo}]`).forEach(b=>b.onclick=async()=>{
  if(confirmar&&b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Seguro?';return}
  b.disabled=true;const r=await fn(+b.dataset[atributo]);
  if(r.error){toast(r.error);b.disabled=false;return}
  toast(typeof mensaje==='function'?mensaje(r):mensaje);h.repintar();
});
const irAlForm=id=>{const f=$(id);f.scrollIntoView({block:'center'});};

export const conectar={
  cotizaciones(h){
    const pintar=()=>{pintarLineas(estado.cotLineas);$$('[data-quitar]').forEach(b=>b.onclick=()=>{estado.cotLineas.splice(+b.dataset.quitar,1);pintar()})};
    proponerLinea();pintar();
    $('#lP').onchange=proponerLinea;$('#lA').onchange=proponerPrecio;
    $('#lAdd').onclick=()=>{const v=validarLinea(leerLinea());$('#eCot').textContent=v.error||'';if(v.error)return;estado.cotLineas.push(v.linea);pintar()};
    formulario(h,'#fCot','#eCot',()=>Store.crearCotizacion({...leerCotizacion(),items:estado.cotLineas}),'Cotización guardada',()=>{estado.cotLineas=[]});
    boton(h,'convertir',id=>Store.convertirCotizacion(id),r=>`Listo: ya es el pedido ${r.pedido}`);
    boton(h,'renovar',id=>Store.renovarCotizacion(id,enDias(REGLAS.diasVigencia)),'Cotización renovada');
  },
  cobros(h){
    $('#kP').onchange=e=>elegirPedido(e.target.value);
    $$('[data-cobrar]').forEach(b=>b.onclick=()=>{elegirPedido(b.dataset.cobrar);irAlForm('#fPago');$('#kM').focus({preventScroll:true})});
    const recibo=id=>{const p=Store.pagos().find(x=>x.id===id),o=p&&Store.orders().find(x=>x.id===p.pedido);if(o)abrirRecibo(p,o,Store.pagos())};
    formulario(h,'#fPago','#ePago',()=>Store.registrarPago(leerPago()),'Pago guardado',r=>setTimeout(()=>{if(estado.admMod==='cobros'&&$('#recibo'))recibo(r.id)},0));
    $$('[data-recibo]').forEach(b=>b.onclick=()=>recibo(+b.dataset.recibo));
    boton(h,'anular',id=>Store.anularPago(id),'Pago anulado',true);
  },
  materiales(h){
    formulario(h,'#fCompra','#eCompra',()=>Store.registrarCompra(leerCompra()),'Compra guardada y anotada en Finanzas');
    formulario(h,'#fUso','#eUso',()=>Store.moverMaterial(leerUso()),'Movimiento guardado');
    formulario(h,'#fMat','#eMat',()=>Store.crearMaterial(leerMaterial()),'Material creado');
    formulario(h,'#fProv','#eProv',()=>Store.crearProveedor(leerProveedor()),'Proveedor creado');
  },
  entregas(h){
    const de=id=>Store.entregas().find(e=>e.pedido===id);
    $('#eP').onchange=e=>{const x=de(e.target.value);if(x)llenarEntrega(x.pedido,x)};
    $$('[data-editar]').forEach(b=>b.onclick=()=>{llenarEntrega(b.dataset.editar,de(b.dataset.editar));irAlForm('#fEnt')});
    formulario(h,'#fEnt','#eEnt',()=>Store.guardarEntrega(leerEntrega()),'Entrega guardada');
  },
  reportes(h){
    const r=estado.rep;
    $('#rTipo').onchange=e=>{r.tipo=e.target.value;h.repintar()};
    $('#rAnio').onchange=e=>{r.anio=e.target.value;h.repintar()};
    $('#rBajar').onclick=()=>{
      const csv=aCSV(reporte(r.tipo,r.anio,{orders:Store.orders(),gastos:Store.gastos()})),a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=`ban-tzu-${r.tipo}-${r.anio}.csv`;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  },
};
