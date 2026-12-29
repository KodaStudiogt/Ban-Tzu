/* Vista: panel del comprador (pedidos, seguimiento, favoritos y datos). */

import {$} from './dom.js';
import {esc,fdate,first,Q} from './formato.js';
import {STEPS,prod} from '../modelos/catalogo.js';
import {dia} from './erp/ayudas.js';
import {hydrateThumbs} from './miniaturas.js';

export function track(status){return `<div class="track">${STEPS.map((s,i)=>`<div class="${i<=status?'done':''} ${i===status?'now':''}"><i>${i<status?'✓':i+1}</i>${s}</div>`).join('')}</div>`}
const itemsHTML=o=>o.items.map(i=>{const p=prod(i.pid);return `<div class="oi"><span class="th" data-pid="${p.id}" data-wood="${esc(i.wood)}" data-fab="${esc(i.fab)}"></span><div><b>${esc(p.n)}</b><small>${i.cm?i.cm+' cm · ':''}Cantidad ${i.qty} · ${Q(i.price*i.qty)}</small></div></div>`}).join('');

const DICHO={programada:'Entrega programada para el',en_ruta:'En camino. Fecha de entrega:',entregada:'Entregado el'};
const entrega=e=>e?`<p class="ac-ent"><b>${DICHO[e.estado]} ${dia(e.fecha)}</b>${e.instalacion?', con instalación':''}<br><small>${esc(e.direccion)}</small></p>`:'';

/* os: pedidos del usuario, del más reciente al más antiguo; fv: productos favoritos; ents: entregas de sus pedidos. */
export function pintarCuenta(user,os,fv,ents){
  const last=os[0],spent=os.reduce((s,o)=>s+o.total,0),open=os.filter(o=>o.status<3).length;
  const v=$('#v-account');
  v.innerHTML=`
  <div class="ac-head"><h1>Hola, ${esc(first(user.name))}</h1><p class="script">Tu espacio en Bán-Tzu</p></div>
  <div class="kpis"><div class="kpi d"><small>Pedidos hechos</small><strong>${os.length}</strong></div>
   <div class="kpi c"><small>En proceso</small><strong>${open}</strong></div>
   <div class="kpi"><small>Total comprado</small><strong>${Q(spent)}</strong></div></div>
  <div class="cols"><div>
   <div class="pan"><h2>Tu pedido más reciente</h2>${last?`<p><b>${last.id}</b> · ${fdate(last.date)} · <span class="tag s${last.status}">${STEPS[last.status]}</span></p>${track(last.status)}${entrega(ents.find(e=>e.pedido===last.id))}${itemsHTML(last)}`:
     `<div class="empty"><h3>Aún no tienes pedidos</h3><p>Cuando compres, aquí verás cada paso.</p><button class="btn deep" id="acGo">Ver el catálogo</button></div>`}</div>
   ${os.length>1?`<div class="pan"><h2>Historial</h2>${os.slice(1).map(o=>`<div class="ord"><div><b>${o.id}</b><br><small>${fdate(o.date)} · ${o.items.reduce((s,i)=>s+i.qty,0)} mueble(s)</small></div><div><span class="tag s${o.status}">${STEPS[o.status]}</span></div><b>${Q(o.total)}</b></div>`).join('')}</div>`:''}
  </div><div>
   <div class="pan"><h2>Favoritos</h2>${fv.length?`<div class="favs">${fv.map(p=>`<div class="fv" data-id="${p.id}"><span class="th" data-pid="${p.id}"></span><b>${esc(p.n)}</b><small>${Q(p.p)}</small></div>`).join('')}</div>`:`<p class="empty">Toca el corazón en un mueble para guardarlo aquí.</p>`}</div>
   <div class="pan"><h2>Mis datos</h2><p><b>${esc(user.name)}</b><br>${esc(user.email)}<br>${esc(user.phone||'Sin teléfono')}</p><br><button class="btn line sm" id="acOut">Cerrar sesión</button></div>
  </div></div>`;
  hydrateThumbs(v);
}
