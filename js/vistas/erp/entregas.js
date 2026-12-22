/* Vista del ERP: entregas e instalación. */

import {$} from '../dom.js';
import {esc} from '../formato.js';
import {ab,opciones,vacio,dia,wa} from './ayudas.js';
import {STEPS,prod} from '../../modelos/catalogo.js';
import {telefonoWa} from '../../modelos/erp.js';
import {hoyISO} from '../../modelos/validaciones.js';
import {ESTADOS_ENTREGA} from '../../config/app.js';

const TONO={programada:'s2',en_ruta:'warn',entregada:'ok'};
const aviso=(o,e)=>`Hola ${o.name}, ${e.estado==='en_ruta'?`tu pedido ${o.id} de Muebles Bán-Tzu va en camino`:`programamos la entrega${e.instalacion?' e instalación':''} de tu pedido ${o.id} de Muebles Bán-Tzu para el ${dia(e.fecha)}`}. Dirección: ${e.direccion}.`;

export function vistaEntregas(d){
  const de=id=>d.orders.find(o=>o.id===id),pend=d.orders.filter(o=>o.status<3),sin=pend.filter(o=>!d.entregas.some(e=>e.pedido===o.id));
  const abiertas=d.entregas.filter(e=>e.estado!=='entregada'),hechas=d.entregas.filter(e=>e.estado==='entregada').slice(-10).reverse();
  const fila=e=>{const o=de(e.pedido),tel=o&&telefonoWa(o.phone),tarde=e.estado!=='entregada'&&e.fecha<hoyISO();
    return `<tr><td>${dia(e.fecha)}${tarde?'<br><span class="tag bad">Atrasada</span>':''}</td><td><b>${e.pedido}</b><br><small>${esc(o?.name||'')}</small></td><td>${o?o.items.map(i=>`${esc(prod(i.pid)?.n||i.pid)} ×${i.qty}`).join('<br>'):''}</td><td>${esc(e.direccion)}</td><td>${esc(e.responsable)}${e.instalacion?'<br><small>Con instalación</small>':''}</td><td><span class="tag ${TONO[e.estado]}">${ESTADOS_ENTREGA[e.estado]}</span></td>
    <td>${e.estado==='entregada'?'':`<div class="acc"><button class="btn line sm" data-editar="${e.pedido}">Editar</button>${tel?`<a class="btn line sm" target="_blank" rel="noopener" href="${esc(wa(tel,aviso(o,e)))}">Avisar por WhatsApp</a>`:''}</div>`}</td></tr>`};
  const tabla=xs=>`<table class="tbl"><tr><th>Fecha</th><th>Pedido</th><th>Muebles</th><th>Dirección</th><th>Responsable</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr>${xs.map(fila).join('')}</table>`;
  return ab('Entregas','Fecha, dirección y responsable de cada entrega. El comprador ve la fecha en su cuenta; también puedes avisarle por WhatsApp.')+`
  <div class="akpi"><div class="kpi"><small>Entregas programadas</small><strong>${abiertas.length}</strong></div><div class="kpi c"><small>Para hoy</small><strong>${abiertas.filter(e=>e.fecha===hoyISO()).length}</strong></div><div class="kpi d"><small>Pedidos sin fecha de entrega</small><strong>${sin.length}</strong></div></div>
  <div class="pan tw"><h2>Por entregar</h2>${abiertas.length?tabla(abiertas):vacio('No hay entregas programadas.')}</div>
  <form class="pan" id="fEnt"><h2>Programar o cambiar una entrega</h2><div class="campos">
   <div><label for="eP">Pedido</label><select class="in" id="eP" required><option value="">Elige uno…</option>${pend.map(o=>`<option value="${o.id}">${o.id} · ${esc(o.name)} (${STEPS[o.status]})</option>`).join('')}</select></div>
   <div><label for="eF">Fecha</label><input class="in" id="eF" type="date" required></div>
   <div><label for="eR">Responsable</label><input class="in" id="eR" maxlength="120" required></div>
   <div><label for="eS">Estado</label><select class="in" id="eS">${opciones(ESTADOS_ENTREGA,'programada')}</select></div>
   <div class="ancho"><label for="eD">Dirección</label><input class="in" id="eD" maxlength="300" required></div></div>
   <label class="chk"><input type="checkbox" id="eI"><span>Incluye instalación</span></label>
   <p class="err" id="eEnt" role="alert"></p><button class="btn deep" type="submit">Guardar entrega</button></form>
  ${hechas.length?`<div class="pan tw"><h2>Últimas entregadas</h2>${tabla(hechas)}</div>`:''}`;
}
export const leerEntrega=()=>({pedido:$('#eP').value,fecha:$('#eF').value,direccion:$('#eD').value,responsable:$('#eR').value,instalacion:$('#eI').checked,estado:$('#eS').value});
export function llenarEntrega(pedido,e){
  $('#eP').value=pedido;$('#eF').value=e?.fecha||'';$('#eD').value=e?.direccion||'';$('#eR').value=e?.responsable||'';$('#eI').checked=!!e?.instalacion;$('#eS').value=e?.estado||'programada';
}
