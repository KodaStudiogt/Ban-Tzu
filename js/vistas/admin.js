/* Vista: panel del sistema (ERP). Aquí están el marco y los módulos inicio, producción, pedidos, inventario, finanzas (gastos),
   clientes y equipo; los demás están en js/vistas/erp/. Cada rol ve solo sus módulos (js/modelos/permisos.js).
   Recibe los datos ya leídos por el controlador (ver datos() en js/controladores/admin.js). */

import {$} from './dom.js';
import {esc,fdate,Q,etiquetaStock} from './formato.js';
import {P,CATS,STEPS,prod,precioNormal,descuentoDe,conDescuento} from '../modelos/catalogo.js';
import {hydrateThumbs} from './miniaturas.js';
import {REGLAS,CATEGORIAS_GASTO,TIPOS_MOVIMIENTO} from '../config/app.js';
import {hoyISO} from '../modelos/validaciones.js';
import {ROLES,esEquipo,puede,vePrecios} from '../modelos/permisos.js';
import {alertas} from '../modelos/erp.js';
import {mesDe,mesActual,nombreMes,mesCorto,ultimosMeses,mesLocal,sumar,ab,opciones,vacio,Qc,dia} from './erp/ayudas.js';
import {vistaCotizaciones} from './erp/cotizaciones.js';
import {vistaCobros} from './erp/cobros.js';
import {vistaMateriales} from './erp/materiales.js';
import {vistaEntregas} from './erp/entregas.js';
import {vistaReportes} from './erp/reportes.js';

export const MODULOS=[
  ['resumen','Inicio'],['cotizaciones','Cotizaciones'],['pedidos','Pedidos'],['produccion','Producción'],['entregas','Entregas'],['cobros','Cobros'],
  ['inventario','Inventario'],['materiales','Materiales'],['gastos','Finanzas'],['reportes','Reportes'],['clientes','Clientes'],['equipo','Equipo'],
];
export const modulosDe=rol=>MODULOS.filter(([k])=>puede(rol,k));

export function pintarAdmin(user,mod,d){
  const v=$('#v-admin');
  v.innerHTML=`<div class="adm">
   <header class="a-top">
    <div class="a-marca"><svg viewBox="0 0 36 26" aria-hidden="true"><path d="M2 20 Q16 6 34 3 L34 8 Q18 11 5 24Z" fill="#fffaf2"/><path d="M8 24 Q20 11 34 9 L34 14 Q22 16 12 25Z" fill="#c9ae80"/><path d="M15 25 Q26 16 34 15 L34 20 Q27 21 19 26Z" fill="#e2d6c3"/></svg><div><b>Bán-Tzu</b><small>Sistema de administración</small></div></div>
    <div class="a-der"><span class="a-user"><b>${esc(user.name)}</b><small>${esc(ROLES[user.role]||'')}</small></span><button class="a-btn" data-m="_store">Ver la tienda</button><button class="a-btn" data-m="_out">Cerrar sesión</button></div>
   </header>
   <nav class="a-mods" aria-label="Módulos del sistema">${modulosDe(user.role).map(([k,l])=>`<button class="${k===mod?'on':''}" data-m="${k}" ${k===mod?'aria-current="page"':''}>${l}</button>`).join('')}</nav>
   <main class="amain" id="amain"></main>
   <footer class="a-pie">Bán-Tzu X KodaStudio</footer></div>`;
  $('#amain').innerHTML=ADM[mod](d);
  /* en celular la pestaña abierta puede quedar fuera de la fila: se corre hasta verla */
  const on=v.querySelector('.a-mods .on');if(on)on.parentElement.scrollLeft=on.offsetLeft-60;
  hydrateThumbs($('#amain'));
}
export const leerEquipo=()=>({email:$('#tE').value,rol:$('#tR').value});
export const leerGasto=()=>({fecha:$('#gF').value,categoria:$('#gC').value,descripcion:$('#gD').value,proveedor:$('#gP').value,monto:$('#gM').value});
export const leerPrecio=()=>({pid:$('#pP').value,precio:$('#pN').value,descuento:$('#pD').value});
/* Pone en el formulario de precio el precio normal y el descuento vigentes del mueble elegido. */
export function llenarPrecio(pid){const p=prod(pid);$('#pN').value=precioNormal(p);$('#pD').value=descuentoDe(p);pintarVistaPrecio()}
/* Muestra cómo quedará el precio antes de guardar. */
export function pintarVistaPrecio(){
  const n=Number($('#pN').value),d=Number($('#pD').value||0),out=$('#pVista');
  if(!(n>0)||!Number.isInteger(d)||d<0||d>90){out.textContent='';return}
  out.innerHTML=d?`Precio en la tienda: <b>${Q(conDescuento(n,d))}</b> <s>${Q(n)}</s> · sello −${d}%`:`Precio en la tienda: <b>${Q(n)}</b> · sin descuento`;
}
export const leerMovimiento=()=>({pid:$('#mP').value,tipo:$('#mT').value,cantidad:$('#mC').value,nota:$('#mN').value});

/* El taller avanza los pedidos hasta "Listo para entrega"; entregarlos es de ventas, bodega o administración. */
const selEstado=(o,rol)=>`<select class="sel" data-id="${o.id}" aria-label="Estado de ${o.id}">${STEPS.map((s,i)=>rol==='taller'&&i===3?'':`<option value="${i}" ${i===o.status?'selected':''}>${s}</option>`).join('')}</select>`;

const ADM={
 cotizaciones:vistaCotizaciones,cobros:vistaCobros,materiales:vistaMateriales,entregas:vistaEntregas,reportes:vistaReportes,
 resumen(d){
  const m=mesActual(),os=d.orders;
  const ventasMes=sumar(os.filter(o=>mesLocal(o.date)===m),o=>o.total);
  const gastosMes=sumar(d.gastos.filter(g=>mesDe(g.fecha)===m),g=>g.monto);
  const utilidad=ventasMes-gastosMes;
  const valorInv=sumar(P,p=>p.p*d.stock(p.id));
  const meses=ultimosMeses(6).map(k=>({k,v:sumar(os.filter(o=>mesLocal(o.date)===k),o=>o.total),g:sumar(d.gastos.filter(g=>mesDe(g.fecha)===k),g=>g.monto)}));
  const mx=Math.max(1,...meses.flatMap(x=>[x.v,x.g]));
  const low=P.filter(p=>d.stock(p.id)<=REGLAS.stockBajo);
  const al=alertas(d).filter(a=>puede(d.rol,a.modulo));
  const porCat=Object.entries(CATEGORIAS_GASTO).map(([k,l])=>[l,sumar(d.gastos.filter(g=>g.categoria===k&&mesDe(g.fecha)===m),g=>g.monto)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return ab('Resumen',`Cómo va ${esc(nombreMes(m))}: ventas, gastos e inventario.`)+`
  <div class="akpi">
   <div class="kpi d"><small>Ventas del mes</small><strong>${Q(ventasMes)}</strong></div>
   <div class="kpi c"><small>Gastos del mes</small><strong>${Q(gastosMes)}</strong></div>
   <div class="kpi ${utilidad<0?'neg':''}"><small>Utilidad del mes</small><strong>${Q(utilidad)}</strong></div>
   <div class="kpi"><small>Valor del inventario</small><strong>${Q(valorInv)}</strong></div>
  </div>
  <div class="pan"><h2>Alertas</h2>${al.length?`<ul class="alertas">${al.slice(0,12).map(a=>`<li><button data-m="${a.modulo}"><span class="tag ${a.tipo}">${a.tipo==='bad'?'Urgente':'Atención'}</span><span>${esc(a.texto)}${a.monto?' '+Qc(a.monto):''}${a.fecha?' '+dia(a.fecha):''}</span><i aria-hidden="true">→</i></button></li>`).join('')}</ul>${al.length>12?`<p class="ayuda">Y ${al.length-12} más.</p>`:''}`:vacio('Todo en orden: sin atrasos, saldos vencidos ni existencias bajas.')}</div>
  <div class="two"><div class="pan"><h2>Ventas y gastos, últimos 6 meses</h2>
   <div class="bars2" role="img" aria-label="Ventas y gastos por mes">${meses.map(x=>`<div><span class="v" style="height:${x.v/mx*100}%" title="Ventas ${Q(x.v)}"></span><span class="g" style="height:${x.g/mx*100}%" title="Gastos ${Q(x.g)}"></span><em>${esc(mesCorto(x.k))}</em></div>`).join('')}</div>
   <p class="ley"><i class="v"></i>Ventas <i class="g"></i>Gastos</p></div>
  <div class="pan"><h2>Gastos del mes por categoría</h2>${porCat.length?`<table class="tbl">${porCat.map(([l,v])=>`<tr><td>${esc(l)}</td><td class="r">${Q(v)}</td></tr>`).join('')}</table>`:vacio('Aún no hay gastos este mes.')}</div></div>
  <div class="two"><div class="pan"><h2>Pedidos por atender</h2>${(()=>{const ab=os.filter(o=>o.status<3);return ab.length?`<table class="tbl">${ab.slice(0,6).map(o=>`<tr><td><b>${o.id}</b></td><td>${esc(o.name)}</td><td><span class="tag s${o.status}">${STEPS[o.status]}</span></td><td class="r">${Q(o.total)}</td></tr>`).join('')}</table>`:vacio('No hay pedidos pendientes.')})()}</div>
  <div class="pan"><h2>Por reponer</h2>${low.length?`<table class="tbl">${low.map(p=>{const[t,l]=etiquetaStock(d.stock(p.id));return `<tr><td>${esc(p.n)}</td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table>`:vacio('Todo con buen stock.')}</div></div>`},

 produccion(d){
  const os=d.orders.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const col=i=>os.filter(o=>o.status===i);
  const dias=o=>Math.max(0,Math.floor((Date.now()-new Date(o.date))/864e5));
  const entregadosMes=col(3).filter(o=>mesLocal(o.date)===mesActual()).length;
  const tarjeta=o=>`<article class="kcard"><header><b>${o.id}</b><small>${o.status<3?(dias(o)?`hace ${dias(o)} d`:'hoy'):fdate(o.date)}</small></header>
   <p class="kn">${esc(o.name)}</p><ul>${o.items.map(i=>`<li>${esc(prod(i.pid)?.n||i.pid)}${i.cm?' · '+i.cm+' cm':''} ×${i.qty}</li>`).join('')}</ul>
   <footer>${o.total==null?'':`<b>${Q(o.total)}</b>`}${d.rol==='taller'&&o.status===3?'':selEstado(o,d.rol)}</footer></article>`;
  return ab('Producción','Cada pedido pasa por el taller. Cambia su estado y el comprador lo ve en su panel.')+`
  <div class="akpi">
   <div class="kpi"><small>Recibidos (por empezar)</small><strong>${col(0).length}</strong></div>
   <div class="kpi c"><small>En fabricación</small><strong>${col(1).length}</strong></div>
   <div class="kpi"><small>Listos para entrega</small><strong>${col(2).length}</strong></div>
   <div class="kpi d"><small>Entregados este mes</small><strong>${entregadosMes}</strong></div>
  </div>
  <div class="kanban">${STEPS.map((s,i)=>{const xs=i===3?col(3).slice(-6).reverse():col(i);return `<section class="kcol k${i}"><h2>${s}<b>${col(i).length}</b></h2>${xs.length?xs.map(tarjeta).join(''):'<p class="empty">Sin pedidos</p>'}</section>`}).join('')}</div>`},

 inventario(d){
  const movs=d.movimientos.slice(0,30);
  const cps=(d.cambiosPrecio||[]).slice(0,10);
  const pr=vePrecios(d.rol);
  return ab('Inventario',pr?'Existencias y precios de cada mueble. Cada movimiento y cada cambio de precio queda registrado; las ventas se descuentan solas.':'Existencias de cada mueble. Cada movimiento queda registrado; las ventas se descuentan solas.')+`
  <div class="two"><div class="pan tw"><table class="tbl"><tr><th>Mueble</th><th>Sección</th>${pr?'<th>Precio</th>':''}<th>Existencias</th><th>Estado</th></tr>
   ${P.map(p=>{const[t,l]=etiquetaStock(d.stock(p.id));return `<tr><td><div class="pn"><span class="th" data-pid="${p.id}"></span><div><b>${esc(p.n)}</b><small>BT-${1000+P.indexOf(p)}</small></div></div></td><td>${CATS[p.c]}</td>${pr?`<td class="pr"><b>${Q(p.p)}</b>${p.old?`<s>${Q(p.old)}</s><span class="tag mv-entrada">−${descuentoDe(p)}%</span>`:''}</td>`:''}
   <td><input class="num" type="number" min="0" step="1" value="${d.stock(p.id)}" data-id="${p.id}" aria-label="Existencias de ${esc(p.n)}"></td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table></div>
  <div><form class="pan" id="fMov"><h2>Registrar movimiento</h2>
   <label for="mP">Mueble</label><select class="in" id="mP" required>${P.map(p=>`<option value="${p.id}">${esc(p.n)} (hay ${d.stock(p.id)})</option>`).join('')}</select>
   <label for="mT">Tipo</label><select class="in" id="mT">${opciones(TIPOS_MOVIMIENTO,'entrada',['venta'])}</select>
   <label for="mC">Cantidad</label><input class="in" id="mC" type="number" min="0" step="1" inputmode="numeric" required>
   <label for="mN">Nota (opcional)</label><input class="in" id="mN" maxlength="200" placeholder="Ej.: lote del taller, mueble dañado…">
   <p class="err" id="eMov" role="alert"></p><button class="btn deep" type="submit">Guardar movimiento</button></form>
  ${pr?`<form class="pan" id="fPrecio"><h2>Precio y descuento</h2>
   <label for="pP">Mueble</label><select class="in" id="pP" required>${P.map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select>
   <label for="pN">Precio normal (Q)</label><input class="in" id="pN" type="number" min="1" step="1" inputmode="decimal" required value="${precioNormal(P[0])}">
   <label for="pD">Descuento (%)</label><input class="in" id="pD" type="number" min="0" step="1" inputmode="numeric" value="${descuentoDe(P[0])}">
   <p class="vista" id="pVista" aria-live="polite"></p>
   <p class="err" id="ePrecio" role="alert"></p><button class="btn deep" type="submit">Guardar precio</button></form>`:''}</div></div>
  <div class="pan tw"><h2>Últimos movimientos</h2>${movs.length?`<table class="tbl"><tr><th>Fecha</th><th>Mueble</th><th>Tipo</th><th class="r">Cantidad</th><th class="r">Queda</th><th>Nota</th></tr>
   ${movs.map(x=>`<tr><td>${fdate(x.fecha)}</td><td>${esc(prod(x.pid)?.n||x.pid)}</td><td><span class="tag mv-${x.tipo}">${TIPOS_MOVIMIENTO[x.tipo]||x.tipo}</span></td><td class="r">${x.cantidad>0?'+':''}${x.cantidad}</td><td class="r">${x.final}</td><td>${esc(x.nota||(x.pedido?'Pedido '+x.pedido:''))}</td></tr>`).join('')}</table>`:vacio('Todavía no hay movimientos. Registra una entrada o confirma una venta.')}</div>
  ${pr?`<div class="pan tw"><h2>Últimos cambios de precio</h2>${cps.length?`<table class="tbl"><tr><th>Fecha</th><th>Mueble</th><th class="r">Antes</th><th class="r">Ahora</th><th>Descuento</th></tr>
   ${cps.map(x=>`<tr><td>${fdate(x.fecha)}</td><td>${esc(prod(x.pid)?.n||x.pid)}</td><td class="r">${Q(x.antes)}</td><td class="r"><b>${Q(x.nuevo)}</b></td><td>${x.descuento?`−${x.descuento}% sobre ${Q(x.normal)}`:'Sin descuento'}</td></tr>`).join('')}</table>`:vacio('Todavía no se ha cambiado ningún precio.')}</div>`:''}`},

 gastos(d){
  const m=d.mes||mesActual();
  const meses=[...new Set([mesActual(),...d.gastos.map(g=>mesDe(g.fecha))])].sort().reverse();
  const delMes=d.gastos.filter(g=>mesDe(g.fecha)===m),total=sumar(delMes,g=>g.monto);
  const porCat=Object.entries(CATEGORIAS_GASTO).map(([k,l])=>[l,sumar(delMes.filter(g=>g.categoria===k),g=>g.monto)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return ab('Gastos','Lo que se paga para fabricar y vender: materiales, sueldos, servicios y más.',
   `<label class="mes">Mes <select class="sel" id="gMes">${meses.map(k=>`<option value="${k}" ${k===m?'selected':''}>${esc(nombreMes(k))}</option>`).join('')}</select></label>`)+`
  <div class="akpi"><div class="kpi c"><small>Total de ${esc(nombreMes(m))}</small><strong>${Q(total)}</strong></div>
   <div class="kpi"><small>Gastos registrados</small><strong>${delMes.length}</strong></div>
   <div class="kpi"><small>Categoría más alta</small><strong class="txt">${porCat[0]?esc(porCat[0][0]):'—'}</strong></div></div>
  <div class="two"><div class="pan tw"><h2>Detalle</h2>${delMes.length?`<table class="tbl"><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th class="r">Monto</th><th><span class="sr">Acciones</span></th></tr>
   ${delMes.map(g=>`<tr><td>${fdate(g.fecha+'T12:00:00')}</td><td>${esc(CATEGORIAS_GASTO[g.categoria]||g.categoria)}</td><td><b>${esc(g.descripcion)}</b>${g.proveedor?`<br><small>${esc(g.proveedor)}</small>`:''}</td><td class="r">${Q(g.monto)}</td>
   <td><button class="btn line sm" data-del="${g.id}" aria-label="Borrar gasto ${esc(g.descripcion)}">Borrar</button></td></tr>`).join('')}</table>`:vacio('No hay gastos en este mes.')}</div>
  <form class="pan" id="fGasto"><h2>Nuevo gasto</h2>
   <label for="gF">Fecha</label><input class="in" id="gF" type="date" value="${hoyISO()}" max="${hoyISO()}" required>
   <label for="gC">Categoría</label><select class="in" id="gC" required><option value="">Elige una…</option>${opciones(CATEGORIAS_GASTO,'')}</select>
   <label for="gD">Descripción</label><input class="in" id="gD" maxlength="200" required placeholder="Ej.: tablones de cedro">
   <label for="gP">Proveedor (opcional)</label><input class="in" id="gP" maxlength="120">
   <label for="gM">Monto (Q)</label><input class="in" id="gM" type="number" min="0.01" step="0.01" inputmode="decimal" required>
   <p class="err" id="eGasto" role="alert"></p><button class="btn deep" type="submit">Guardar gasto</button></form></div>`},

 pedidos(d){
  const os=d.orders.slice().sort((a,b)=>b.date.localeCompare(a.date));
  return ab('Pedidos','Lo que piden los compradores en la tienda. Si cambias el estado, ellos lo ven en su panel.')+`<div class="pan tw">${os.length?`<table class="tbl"><tr><th>Pedido</th><th>Cliente</th><th>Muebles</th><th>Total</th><th>Fecha</th><th>Vendedor</th><th>Estado</th></tr>
   ${os.map(o=>`<tr><td><b>${o.id}</b></td><td>${esc(o.name)}<br><small>${esc(o.phone||o.email)}</small></td><td>${o.items.map(i=>esc(prod(i.pid)?.n||i.pid)+(i.cm?' ('+i.cm+' cm)':'')+' ×'+i.qty).join('<br>')}</td><td>${Q(o.total)}</td><td>${fdate(o.date)}</td><td>${esc(o.vendedor||'Tienda en línea')}</td>
   <td>${selEstado(o,d.rol)}</td></tr>`).join('')}</table>`:vacio('Todavía no hay pedidos.')}</div>`},

 clientes(d){
  const cs=d.users.filter(u=>u.role==='cliente'),os=d.orders;
  return ab('Clientes','Personas que se registraron en la tienda.')+`<div class="pan tw">${cs.length?`<table class="tbl"><tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Pedidos</th><th>Total comprado</th><th>Registro</th></tr>
   ${cs.map(c=>{const m=os.filter(o=>o.email===c.email);return `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.email)}</td><td>${esc(c.phone||'—')}</td><td>${m.length}</td><td>${Q(sumar(m,o=>o.total))}</td><td>${fdate(c.created)}</td></tr>`}).join('')}</table>`:vacio('Aún no hay clientes registrados.')}</div>`},

 equipo(d){
  const t=d.users.filter(u=>esEquipo(u.role)).sort((a,b)=>Object.keys(ROLES).indexOf(a.role)-Object.keys(ROLES).indexOf(b.role));
  return ab('Equipo','Quién entra al sistema y qué secciones ve. Para dar acceso, la persona primero crea su cuenta en la tienda.')+`<div class="two"><div class="pan tw"><h2>Con acceso</h2><table class="tbl"><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th><span class="sr">Acciones</span></th></tr>${t.map(u=>`<tr><td><b>${esc(u.name)}</b><br><small>desde ${fdate(u.created)}</small></td><td>${esc(u.email)}</td><td><span class="tag s0">${ROLES[u.role]}</span></td><td>${u.email===d.yo?'<small>Tu cuenta</small>':`<button class="btn line sm" data-quitar-acceso="${esc(u.email)}" aria-label="Quitar acceso a ${esc(u.name)}">Quitar acceso</button>`}</td></tr>`).join('')}</table></div>
  <form class="pan" id="fTeam"><h2>Dar acceso o cambiar el rol</h2><label for="tE">Correo de la cuenta</label><input class="in" id="tE" type="email" required autocomplete="off">
  <label for="tR">Rol</label><select class="in" id="tR" required><option value="">Elige uno…</option>${opciones(ROLES,'',['cliente'])}</select>
  <p class="err" id="eTeam" role="alert"></p><button class="btn deep" type="submit">Guardar acceso</button>
  <dl class="roles">${Object.entries(ROLES).filter(([k])=>k!=='cliente').map(([k,l])=>`<dt>${l}</dt><dd>${k==='admin'?'Todas las secciones':modulosDe(k).map(m=>m[1]).join(', ')}</dd>`).join('')}</dl></form></div>`},
};

/* Actualiza solo la etiqueta de una fila del inventario (sin volver a pintar todo el panel). */
export function pintarEstadoFila(input,n){
  const[t,l]=etiquetaStock(n),tag=input.closest('tr').querySelector('.tag');
  tag.className='tag '+t;tag.textContent=l;input.value=n;
}
