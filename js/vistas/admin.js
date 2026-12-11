/* Vista: panel del administrador (resumen, pedidos, inventario, clientes, equipo y ERP).
   Recibe los datos ya leídos por el controlador: d = {orders, users, stock(id)}. */

import {$} from './dom.js';
import {esc,fdate,Q,etiquetaStock} from './formato.js';
import {P,CATS,STEPS,prod} from '../modelos/catalogo.js';
import {hydrateThumbs} from './miniaturas.js';
import {REGLAS} from '../config/app.js';

export const MODS=[['resumen','Resumen'],['pedidos','Pedidos'],['inventario','Inventario'],['clientes','Clientes'],['equipo','Equipo'],['erp','ERP y punto de venta']];

export function pintarAdmin(user,mod,d){
  const v=$('#v-admin');
  v.innerHTML=`<div class="adm"><aside class="aside"><div class="lg"><img src="assets/img/logo.png" alt="Bán-Tzu"></div><h4>Módulos</h4>
   ${MODS.map(([k,l])=>`<button class="${k===mod?'on':''}" data-m="${k}">${l}${k==='erp'?'<small>pronto</small>':''}</button>`).join('')}
   <h4>Cuenta</h4><button data-m="_store">Ver la tienda</button><button data-m="_out">Cerrar sesión</button>
   <div class="me"><b>${esc(user.name)}</b>Administrador</div></aside><main class="amain" id="amain"></main></div>`;
  $('#amain').innerHTML=ADM[mod](d);
  hydrateThumbs($('#amain'));
}
export const leerEquipo=()=>({name:$('#tN').value,email:$('#tE').value,pass:$('#tP').value});

const ab=(t,s,b='')=>`<div class="abar"><div><h1>${t}</h1><p>${s}</p></div>${b}</div>`;
const ADM={
 resumen(d){
  const os=d.orders,sales=os.reduce((s,o)=>s+o.total,0),clients=d.users.filter(u=>u.role==='cliente');
  const days=[...Array(7)].map((_,i)=>{const d=new Date(Date.now()-(6-i)*864e5);const k=d.toDateString();return{l:'DLMMJVS'[d.getDay()],v:os.filter(o=>new Date(o.date).toDateString()===k).reduce((s,o)=>s+o.total,0)}});
  const mx=Math.max(1,...days.map(d=>d.v));
  const low=P.filter(p=>d.stock(p.id)<=REGLAS.stockBajo);
  return ab('Resumen','Así va el negocio hoy.')+`<div class="akpi"><div class="kpi d"><small>Ventas registradas</small><strong>${Q(sales)}</strong></div><div class="kpi c"><small>Pedidos nuevos</small><strong>${os.filter(o=>o.status===0).length}</strong></div><div class="kpi"><small>Pedidos en total</small><strong>${os.length}</strong></div><div class="kpi"><small>Clientes registrados</small><strong>${clients.length}</strong></div></div>
  <div class="two"><div class="pan"><h2>Ventas de los últimos 7 días</h2><div class="bars">${days.map(d=>`<div><span style="height:${d.v/mx*100}%"></span>${d.l}</div>`).join('')}</div></div>
  <div class="pan"><h2>Por reponer</h2>${low.length?`<table class="tbl">${low.map(p=>{const[t,l]=etiquetaStock(d.stock(p.id));return `<tr><td>${esc(p.n)}</td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table>`:'<p class="empty">Todo con buen stock.</p>'}</div></div>`},
 pedidos(d){
  const os=d.orders.slice().sort((a,b)=>b.date.localeCompare(a.date));
  return ab('Pedidos','Lo que piden los compradores. Si cambias el estado, ellos lo ven en su panel.')+`<div class="pan tw"><table class="tbl"><tr><th>Pedido</th><th>Cliente</th><th>Muebles</th><th>Total</th><th>Fecha</th><th>Estado</th></tr>
   ${os.map(o=>`<tr><td><b>${o.id}</b></td><td>${esc(o.name)}<br><small>${esc(o.phone||o.email)}</small></td><td>${o.items.map(i=>esc(prod(i.pid).n)+(i.cm?' ('+i.cm+' cm)':'')+' ×'+i.qty).join('<br>')}</td><td>${Q(o.total)}</td><td>${fdate(o.date)}</td>
   <td><select class="sel" data-id="${o.id}" aria-label="Estado de ${o.id}">${STEPS.map((s,i)=>`<option value="${i}" ${i===o.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`},
 inventario(d){
  return ab('Inventario','Existencias de cada mueble. Lo conectaremos al ERP más adelante.')+`<div class="pan tw"><table class="tbl"><tr><th>Mueble</th><th>Sección</th><th>Precio</th><th>Existencias</th><th>Estado</th></tr>
   ${P.map(p=>{const[t,l]=etiquetaStock(d.stock(p.id));return `<tr><td><div class="pn"><span class="th" data-pid="${p.id}"></span><div><b>${esc(p.n)}</b><small>BT-${1000+P.indexOf(p)}</small></div></div></td><td>${CATS[p.c]}</td><td>${Q(p.p)}</td>
   <td><input class="num" type="number" min="0" value="${d.stock(p.id)}" data-id="${p.id}" aria-label="Existencias de ${esc(p.n)}"></td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table></div>`},
 clientes(d){
  const cs=d.users.filter(u=>u.role==='cliente'),os=d.orders;
  return ab('Clientes','Personas que se registraron en la app.')+`<div class="pan tw"><table class="tbl"><tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Pedidos</th><th>Total comprado</th><th>Registro</th></tr>
   ${cs.map(c=>{const m=os.filter(o=>o.email===c.email);return `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.email)}</td><td>${esc(c.phone||'—')}</td><td>${m.length}</td><td>${Q(m.reduce((s,o)=>s+o.total,0))}</td><td>${fdate(c.created)}</td></tr>`}).join('')}</table></div>`},
 equipo(d){
  const t=d.users.filter(u=>u.role==='admin');
  return ab('Equipo','Las cuentas del equipo se crean aquí, no desde el registro público.')+`<div class="two"><div class="pan tw"><h2>Cuentas del equipo</h2><table class="tbl"><tr><th>Nombre</th><th>Correo</th><th>Desde</th></tr>${t.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td>${esc(u.email)}</td><td>${fdate(u.created)}</td></tr>`).join('')}</table></div>
  <form class="pan" id="fTeam"><h2>Nueva cuenta</h2><label for="tN">Nombre completo</label><input class="in" id="tN" required><label for="tE">Correo</label><input class="in" id="tE" type="email" required>
  <label for="tP">Contraseña temporal</label><div class="pw"><input class="in" id="tP" type="password" required><button type="button" class="eye" aria-label="Mostrar contraseña" aria-pressed="false"><svg class="on" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="off" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A16 16 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></div>
  <p class="err" id="eTeam" role="alert"></p><button class="btn deep" type="submit">Crear cuenta del equipo</button></form></div>`},
 erp(d){
  return ab('ERP y punto de venta','Aquí se conectará el sistema completo.')+`<div class="note"><h2>Pendiente de integrar</h2><p>El ERP se enchufa a este panel más adelante. El punto de venta se integrará después, con las máquinas, para que cada venta descuente solo del inventario.</p></div>
  <div class="erp">${[['Inventario y bodegas','Entradas, salidas y traslados entre bodegas.'],['Compras y proveedores','Órdenes de compra y cuentas por pagar.'],['Contabilidad','Facturación, ingresos y gastos.'],['Punto de venta','Cajas y máquinas que descuentan del inventario.']].map(([t,d])=>`<div><h3>${t}</h3><p>${d}</p><span class="tag warn">Pendiente</span></div>`).join('')}</div>`},
};


/* Actualiza solo la etiqueta de una fila del inventario (sin volver a pintar todo el panel). */
export function pintarEstadoFila(input,n){
  const[t,l]=etiquetaStock(n),tag=input.closest('tr').querySelector('.tag');
  tag.className='tag '+t;tag.textContent=l;input.value=n;
}
