/* Modelo: reglas del ERP que se calculan a partir de los datos (no tocan el DOM ni el almacén):
   estado de una cotización, saldos, alertas, reportes y validaciones de los formularios.
   La base de datos vuelve a validar todo; aquí solo se dan mensajes claros antes de enviar. */

import {METODOS_PAGO,CATEGORIAS_MATERIAL,ESTADOS_ENTREGA,REGLAS,TELEFONO_PAIS} from '../config/app.js';
import {hoyISO} from './validaciones.js';
import {P,prod,CATS} from './catalogo.js';

const texto=(v,n)=>(v||'').trim().slice(0,n);
const dinero=v=>Math.round(Number(v)*100)/100;
const fechaOk=f=>/^\d{4}-\d{2}-\d{2}$/.test(f||'');
const sumar=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);
/* Fecha AAAA-MM-DD a tantos días de hoy, en la zona del navegador. */
export function enDias(n){const d=new Date();d.setDate(d.getDate()+n);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
const dias=iso=>Math.floor((Date.now()-new Date(iso))/864e5);

/* ---------- cotizaciones y cobros ---------- */
export const ESTADOS_COTIZACION={enviada:['s2','Enviada'],aceptada:['ok','Aceptada'],vencida:['bad','Vencida']};
export const pedidoDe=(cot,orders)=>orders.find(o=>o.cotizacion===cot.id);
export const estadoCotizacion=(cot,orders)=>pedidoDe(cot,orders)?'aceptada':cot.vence<hoyISO()?'vencida':'enviada';
export const pagado=(o,pagos)=>dinero(sumar(pagos.filter(p=>p.pedido===o.id),p=>p.monto));
export const saldo=(o,pagos)=>dinero(o.total-pagado(o,pagos));

/* Número para wa.me: solo dígitos, con el código de Guatemala si viene de 8 dígitos. Vacío si no parece un teléfono. */
export function telefonoWa(t){const n=String(t||'').replace(/\D/g,'');return n.length===8?TELEFONO_PAIS+n:n.length>=10&&n.length<=15?n:''}

/* ---------- alertas de Inicio ---------- */
/* Devuelve [{tipo, modulo, texto}], lo más urgente primero. */
export function alertas({orders,pagos,entregas,materiales,cotizaciones,stock}){
  const A=[],hoy=hoyISO(),entregaDe=o=>entregas.find(e=>e.pedido===o.id);
  for(const o of orders){
    const e=entregaDe(o),s=saldo(o,pagos);
    if(o.status===3&&s>0)A.push({tipo:'bad',modulo:'cobros',texto:`${o.id} ya se entregó y falta cobrar`,monto:s});
    if(o.status<3&&e&&e.fecha<hoy)A.push({tipo:'bad',modulo:'entregas',texto:`La entrega de ${o.id} era el`,fecha:e.fecha});
    else if(o.status<2&&dias(o.date)>REGLAS.diasAtraso)A.push({tipo:'bad',modulo:'produccion',texto:`${o.id} lleva ${dias(o.date)} días sin terminarse`});
  }
  for(const m of materiales)if(m.existencia<=m.minimo)A.push({tipo:'warn',modulo:'materiales',texto:`${m.nombre}: quedan ${m.existencia} ${m.unidad} (mínimo ${m.minimo})`});
  for(const p of P){const n=stock(p.id);if(n<=REGLAS.stockBajo)A.push({tipo:'warn',modulo:'inventario',texto:n?`${p.n}: quedan ${n}`:`${p.n}: agotado`})}
  for(const c of cotizaciones)if(estadoCotizacion(c,orders)==='enviada'&&c.vence<=enDias(3))A.push({tipo:'warn',modulo:'cotizaciones',texto:`La cotización de ${c.cliente} vence el`,fecha:c.vence});
  return A.sort((a,b)=>(a.tipo==='bad'?0:1)-(b.tipo==='bad'?0:1));
}

/* ---------- reportes ---------- */
const mesDe=iso=>{if(iso.length===10)return iso.slice(0,7);const d=new Date(iso);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
export const EN_LINEA='Tienda en línea';
export const REPORTES={mes:'Ventas y utilidad por mes',mueble:'Ventas por mueble',vendedor:'Ventas por vendedor'};
/* {columnas:[...], filas:[[...]], dinero:[índices de columnas en quetzales]} del año indicado. */
export function reporte(tipo,anio,{orders,gastos}){
  const os=orders.filter(o=>mesDe(o.date).startsWith(anio)),gs=gastos.filter(g=>g.fecha.startsWith(anio));
  if(tipo==='mes'){
    const meses=[...new Set([...os.map(o=>mesDe(o.date)),...gs.map(g=>mesDe(g.fecha))])].sort();
    return{columnas:['Mes','Pedidos','Ventas','Gastos','Utilidad'],dinero:[2,3,4],filas:meses.map(m=>{
      const x=os.filter(o=>mesDe(o.date)===m),v=dinero(sumar(x,o=>o.total)),g=dinero(sumar(gs.filter(y=>mesDe(y.fecha)===m),y=>y.monto));return[m,x.length,v,g,dinero(v-g)]})};
  }
  const grupos=new Map(),anotar=(k,n,q)=>{const g=grupos.get(k)||[0,0];grupos.set(k,[g[0]+n,g[1]+q])};
  if(tipo==='mueble')for(const o of os)for(const i of o.items)anotar(i.pid,i.qty,i.price*i.qty);
  else for(const o of os)anotar(o.vendedor||EN_LINEA,1,o.total);
  const filas=[...grupos].sort((a,b)=>b[1][1]-a[1][1]);
  return tipo==='mueble'?{columnas:['Mueble','Sección','Unidades','Ventas'],dinero:[3],filas:filas.map(([k,[n,q]])=>[prod(k)?.n||k,CATS[prod(k)?.c]||'',n,dinero(q)])}
    :{columnas:['Vendedor','Pedidos','Ventas'],dinero:[2],filas:filas.map(([k,[n,q]])=>[k,n,dinero(q)])};
}
/* CSV que Excel abre bien: con BOM para las tildes y sin dejar que un texto escrito por alguien se ejecute como fórmula. */
export function aCSV({columnas,filas}){
  const celda=v=>{if(typeof v==='number')return String(v);let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return `"${t.replace(/"/g,'""')}"`};
  return '\ufeff'+[columnas,...filas].map(f=>f.map(celda).join(',')).join('\r\n');
}

/* ---------- validaciones ---------- */
export function validarLinea({pid,cantidad,precio,cm,madera,tela}){
  const p=prod(pid),q=Number(cantidad),u=dinero(precio),m=cm===''||cm==null?0:Number(cm);
  if(!p)return{error:'Elige un mueble.'};
  if(!Number.isInteger(q)||q<1||q>999)return{error:'La cantidad va de 1 a 999.'};
  if(!(u>0)||u>1e6)return{error:'Escribe un precio mayor que cero.'};
  if(m&&(!Number.isInteger(m)||m<30||m>900))return{error:'El ancho va de 30 a 900 cm.'};
  return{linea:{pid,qty:q,price:u,cm:m,wood:madera||null,fab:tela||null}};
}
export function validarCotizacion({cliente,telefono,correo,vence,nota,items}){
  cliente=texto(cliente,120);correo=texto(correo,254).toLowerCase();
  if(cliente.length<3)return{error:'Escribe el nombre del cliente.'};
  if(correo&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo))return{error:'Ese correo no es válido.'};
  if(!fechaOk(vence)||vence<hoyISO())return{error:'La vigencia no puede ser una fecha pasada.'};
  if(!items?.length)return{error:'Agrega al menos un mueble a la cotización.'};
  return{cot:{cliente,telefono:texto(telefono,30),correo,vence,nota:texto(nota,500),items}};
}
export function validarPago({pedido,monto,metodo,fecha,nota},falta){
  const m=dinero(monto);
  if(!pedido)return{error:'Elige un pedido.'};
  if(!(m>0))return{error:'Escribe un monto mayor que cero.'};
  if(m>falta)return{error:`El saldo pendiente es de Q ${falta.toLocaleString('es-GT')}.`};
  if(!(metodo in METODOS_PAGO))return{error:'Elige cómo pagó.'};
  if(!fechaOk(fecha)||fecha>hoyISO())return{error:'La fecha no puede ser futura.'};
  return{pago:{pedido,monto:m,metodo,fecha,nota:texto(nota,200)}};
}
export function validarProveedor({nombre,telefono}){
  nombre=texto(nombre,120);if(nombre.length<2)return{error:'Escribe el nombre del proveedor.'};
  return{proveedor:{nombre,telefono:texto(telefono,30)}};
}
export function validarMaterial({nombre,categoria,unidad,minimo,proveedor}){
  nombre=texto(nombre,120);unidad=texto(unidad,20);const m=dinero(minimo||0);
  if(nombre.length<2)return{error:'Escribe el nombre del material.'};
  if(!(categoria in CATEGORIAS_MATERIAL))return{error:'Elige una categoría.'};
  if(!unidad)return{error:'Escribe la unidad: plancha, par, metro…'};
  if(!(m>=0))return{error:'El mínimo no puede ser negativo.'};
  return{material:{nombre,categoria,unidad,minimo:m,proveedor:Number(proveedor)||null}};
}
export function validarCompra({material,proveedor,cantidad,costo,fecha}){
  const q=dinero(cantidad),c=dinero(costo);
  if(!Number(material))return{error:'Elige un material.'};
  if(!(q>0))return{error:'Escribe una cantidad mayor que cero.'};
  if(!(c>0))return{error:'Escribe un costo mayor que cero.'};
  if(!fechaOk(fecha)||fecha>hoyISO())return{error:'La fecha no puede ser futura.'};
  return{compra:{material:Number(material),proveedor:Number(proveedor)||null,cantidad:q,costo:c,fecha}};
}
export function validarUso({material,tipo,cantidad,nota}){
  const q=dinero(cantidad);
  if(!Number(material))return{error:'Elige un material.'};
  if(tipo!=='salida'&&tipo!=='ajuste')return{error:'Elige el tipo de movimiento.'};
  if(cantidad===''||!(q>=0)||(tipo==='salida'&&!q))return{error:'Escribe una cantidad mayor que cero.'};
  return{uso:{material:Number(material),tipo,cantidad:q,nota:texto(nota,200)}};
}
export function validarEntrega({pedido,fecha,direccion,responsable,instalacion,estado}){
  direccion=texto(direccion,300);responsable=texto(responsable,120);
  if(!pedido)return{error:'Elige un pedido.'};
  if(!fechaOk(fecha))return{error:'Elige la fecha de entrega.'};
  if(direccion.length<5)return{error:'Escribe la dirección completa.'};
  if(responsable.length<2)return{error:'Escribe quién entrega.'};
  if(!(estado in ESTADOS_ENTREGA))return{error:'Elige el estado de la entrega.'};
  return{entrega:{pedido,fecha,direccion,responsable,instalacion:!!instalacion,estado}};
}
