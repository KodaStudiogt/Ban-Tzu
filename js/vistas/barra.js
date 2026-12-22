/* Vista: barra superior y menú hamburguesa. */

import {$} from './dom.js';
import {esc} from './formato.js';

export function pintarBarra(user,piezas){
  const b=$('#cartN');b.hidden=!piezas;b.textContent=piezas;
  $('#avBtn').setAttribute('aria-label',user?'Mi cuenta':'Ingresar');
}
/* links: [[título, subtítulo], ...] */
export function pintarMenu(user,links){
  $('#drUser').innerHTML=user?`<small>Sesión iniciada</small><b>${esc(user.name)}</b>`:`<small>Bienvenido</small><b>Muebles a tu medida, hechos en Guatemala</b>`;
  $('#drLinks').innerHTML=links.map(([t,s],i)=>`<button style="--i:${i}"><em>${String(i+1).padStart(2,'0')}</em><span>${t}<small>${s}</small></span><i aria-hidden="true">→</i></button>`).join('');
  $('#drFoot').innerHTML=user?`<button class="btn line" id="dLogout">Cerrar sesión</button>`:`<button class="btn deep" id="dIn">Ingresar</button><button class="btn line" id="dReg">Crear cuenta</button>`;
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
