/* Vista: barra superior y menú hamburguesa. */

import {$} from './dom.js';
import {esc} from './formato.js';

export function pintarBarra(user,piezas){
  const b=$('#cartN');b.hidden=!piezas;b.textContent=piezas;
  $('#avBtn').setAttribute('aria-label',user?'Mi cuenta':'Ingresar');
}
/* links: [[título, subtítulo], ...] */
export function pintarMenu(user,links){
  $('#drUser').innerHTML=user?`Sesión iniciada<b>${esc(user.name)}</b>`:`Bienvenido<b>Conoce Bán-Tzu</b>`;
  $('#drLinks').innerHTML=links.map(([t,s],i)=>`<button style="--i:${i}">${t}<small>${s}</small></button>`).join('');
  $('#drFoot').innerHTML=user?`<button class="btn line" id="dLogout">Cerrar sesión</button>`:`<button class="btn line" id="dIn">Ingresar</button><button class="btn tan" id="dReg">Crear cuenta</button>`;
}
export function mostrarMenu(abierto){
  $('#drawer').classList.toggle('on',abierto);$('#scrim').classList.toggle('on',abierto);
  $('#drawer').setAttribute('aria-hidden',String(!abierto));$('#burger').setAttribute('aria-expanded',String(abierto));
  if(abierto)$('#drClose').focus();
}
export function mostrarVista(v){
  document.querySelectorAll('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));
  $('#bar').hidden=v==='admin';$('#pie').hidden=v==='admin';
  document.querySelectorAll('.bar-nav a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  scrollTo(0,0);
}
