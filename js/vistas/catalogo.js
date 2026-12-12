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
export function pintarCatalogo(stockDe){
  $('#grid').innerHTML=P.map(p=>{const[t]=etiquetaStock(stockDe(p.id));return `<article class="cardp" tabindex="0" role="button" data-id="${p.id}" aria-label="${esc(p.n)}, ${Q(p.p)}. Ver en 3D">
   <div class="stage"></div>${p.seal?`<span class="stamp">${p.seal.replace('Más vendido','Más<br>vendido').replace('A medida','A<br>medida')}</span>`:''}
   <h3>${esc(p.n)}</h3><p class="dim">${esc(p.dim)}</p>
   <div class="row"><span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}${t==='bad'?`<span class="out">Agotado</span>`:`<span class="go">Ver en 3D</span>`}</div></article>`}).join('');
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
/* Refresca las etiquetas de existencias sin volver a montar los muebles. */
export function refrescarStock(stockDe){
  $$('.cardp').forEach(c=>{const[t]=etiquetaStock(stockDe(c.dataset.id));const g=c.querySelector('.go,.out');if(g){g.className=t==='bad'?'out':'go';g.textContent=t==='bad'?'Agotado':'Ver en 3D'}});
}
