/* Vista: página del catálogo (filtros por sección y cuadrícula de tarjetas con su mueble 3D). */

import {$,$$} from './dom.js';
import {esc,Q,etiquetaStock} from './formato.js';
import {P,CATS,prod,matOf} from '../modelos/catalogo.js';
import {M,mount,follow,alVer} from './motor3d.js';

export function pintarFiltros(filtro){
  const L=[['todos','Todos'],...Object.entries(CATS)];
  $('#chips').innerHTML=L.map(([k,l])=>`<button class="chip ${k===filtro?'on':''}" data-k="${k}" aria-pressed="${k===filtro}">${l}</button>`).join('');
}
/* stockDe: id -> existencias. Devuelve las tarjetas con su producto para que el controlador les ponga eventos.
   El mueble de cada tarjeta se arma cuando la tarjeta está por verse (alVer), no todos al abrir la página. */
const sello=p=>p.seal?`<span class="stamp">${esc(p.seal).replace('Más vendido','Más<br>vendido').replace('A medida','A<br>medida')}</span>`:'';
const fila=(p,t)=>`<span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}${t==='bad'?`<span class="out">Agotado</span>`:`<span class="go">Ver en 3D</span>`}`;
const etiqueta=p=>`${p.n}, ${Q(p.p)}. Ver en 3D`;
export function pintarCatalogo(stockDe){
  $('#grid').innerHTML=P.map(p=>{const[t]=etiquetaStock(stockDe(p.id));return `<article class="cardp" tabindex="0" role="button" data-id="${p.id}" aria-label="${esc(etiqueta(p))}">
   <div class="stage"></div>${sello(p)}
   <h3>${esc(p.n)}</h3><p class="dim">${esc(p.dim)}</p>
   <div class="row">${fila(p,t)}</div></article>`}).join('');
  return $$('.cardp').map(card=>{
    const p=prod(card.dataset.id),stage=card.querySelector('.stage');
    alVer(stage,()=>{const m=mount(stage,p.m,{...matOf(p),k:.95,relief:true,ry:36,rx:-20});follow(card,m,70)});
    return{card,p};
  });
}
export function aplicarFiltro(filtro){
  $$('.cardp').forEach(c=>c.hidden=filtro!=='todos'&&prod(c.dataset.id).c!==filtro);
  requestAnimationFrame(()=>{M.forEach(m=>{m.sc=null;m.applied=false;m.done=false})});
}
/* Refresca precio, sello y existencias de cada tarjeta sin volver a montar los muebles. Solo toca lo que cambió. */
export function refrescarTarjetas(stockDe){
  $$('.cardp').forEach(c=>{
    const p=prod(c.dataset.id),[t]=etiquetaStock(stockDe(p.id)),row=c.querySelector('.row'),html=fila(p,t);
    if(row.dataset.h!==html){row.innerHTML=html;row.dataset.h=html;c.setAttribute('aria-label',etiqueta(p))}
    const st=c.querySelector('.stamp'),nuevo=sello(p);
    if((st?st.outerHTML:'')!==nuevo){if(st)st.remove();if(nuevo)c.querySelector('.stage').insertAdjacentHTML('afterend',nuevo)}
  });
}
