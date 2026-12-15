/* Vista: "Nuestra sala", el carrusel de muebles con filtros por sección. Cada tarjeta lleva su mueble 3D con puertas que abren. */

import {$,$$} from './dom.js';
import {esc,Q,etiquetaStock} from './formato.js';
import {P,CATS,TINT,prod,matOf} from '../modelos/catalogo.js';
import {M,mount,follow,alVer,toggleDoors} from './motor3d.js';

export function pintarFiltros(filtro){
  const L=[['todos','Todos'],...Object.entries(CATS)];
  $('#chips').innerHTML=L.map(([k,l])=>`<button class="chip ${k===filtro?'on':''}" data-k="${k}" aria-pressed="${k===filtro}">${l}</button>`).join('');
}
const sello=p=>p.seal?`<span class="stamp">${esc(p.seal)}</span>`:'';
const fila=(p,t)=>`<span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}${t==='bad'?`<span class="out">Agotado</span>`:`<span class="go">Abrir y personalizar</span>`}`;
const etiqueta=p=>`${p.n}, ${Q(p.p)}. Abrir y personalizar`;

/* stockDe: id -> existencias. Devuelve las tarjetas con su producto para que el controlador les ponga eventos.
   El mueble de cada tarjeta se arma cuando la tarjeta está por verse (alVer), no todos al abrir la página. */
export function pintarCatalogo(stockDe){
  $('#rail').innerHTML=P.map(p=>{const[t]=etiquetaStock(stockDe(p.id));return `<article class="cardp" style="--tint:${TINT[p.id]}" tabindex="0" role="button" data-id="${p.id}" aria-label="${esc(etiqueta(p))}">
   <div class="stage"></div>${sello(p)}
   <h3>${esc(p.n)}</h3><p class="dim">${esc(p.dim)}</p>
   <div class="row">${fila(p,t)}</div></article>`}).join('');
  return $$('.cardp').map(card=>{
    const p=prod(card.dataset.id),stage=card.querySelector('.stage');
    alVer(stage,()=>{
      const m=mount(stage,p.m,{...matOf(p),k:.8,relief:true,ry:30,rx:-18});follow(card,m,60);
      card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')toggleDoors(m,true)});
      card.addEventListener('pointerleave',()=>toggleDoors(m,false));
    });
    return{card,p};
  });
}
export function aplicarFiltro(filtro){
  $$('.cardp').forEach(c=>c.hidden=filtro!=='todos'&&prod(c.dataset.id).c!==filtro);
  $('#rail').scrollLeft=0;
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
