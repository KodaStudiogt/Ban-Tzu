/* Vista: "Nuestra sala", el carrusel de muebles con filtros por sección. Cada tarjeta lleva su mueble 3D con puertas que abren. */

import {$,$$} from './dom.js';
import {esc,Q,etiquetaStock} from './formato.js';
import {P,CATS,TINT,prod,matOf} from '../modelos/catalogo.js';
import {M,mount,follow,alVer,toggleDoors,despertar} from './motor3d.js';

export function pintarFiltros(filtro){
  const L=[['todos','Todos'],...Object.entries(CATS)];
  $('#chips').innerHTML=L.map(([k,l])=>`<button class="chip ${k===filtro?'on':''}" data-k="${k}" aria-pressed="${k===filtro}">${l}</button>`).join('');
}
const sello=p=>p.seal?`<span class="stamp">${esc(p.seal)}</span>`:'';
const fila=(p,t)=>`<span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}${t==='bad'?`<span class="out">Agotado</span>`:`<span class="go">Abrir y personalizar</span>`}`;
const etiqueta=p=>`${p.n}, ${Q(p.p)}. Abrir y personalizar`;

/* stockDe: id -> existencias. Devuelve las tarjetas con su producto para que el controlador les ponga eventos.
   Cada tarjeta muestra una imagen fija del mueble (assets/img/muebles, ver tests/generar-miniaturas.mjs): dibujar
   ocho muebles 3D a la vez era lo que trababa la página al bajar. El 3D real se monta solo al pasar el mouse o
   enfocar la tarjeta, abre sus puertas, y al salir se desmonta y vuelve la imagen. */
/* Desmonta ya los muebles 3D de las tarjetas (al abrir la hoja de un mueble, para que no se sigan dibujando detrás). */
const sueltas=new Set();
export const soltarTarjetas=()=>sueltas.forEach(f=>f());
export function pintarCatalogo(stockDe){
  $('#rail').innerHTML=P.map(p=>{const[t]=etiquetaStock(stockDe(p.id));return `<article class="cardp" style="--tint:${TINT[p.id]}" tabindex="0" role="button" data-id="${p.id}" aria-label="${esc(etiqueta(p))}">
   <div class="stage"><img class="foto" src="assets/img/muebles/${p.id}.webp" alt="" width="300" height="250" loading="lazy" decoding="async"></div>${sello(p)}
   <h3>${esc(p.n)}</h3><p class="dim">${esc(p.dim)}</p>
   <div class="row">${fila(p,t)}</div></article>`}).join('');
  return $$('.cardp').map(card=>{
    const p=prod(card.dataset.id),stage=card.querySelector('.stage'),foto=stage.querySelector('.foto');
    let m=null,quitar=0;
    /* si falta la imagen de un mueble nuevo, la tarjeta usa el 3D de siempre */
    foto.addEventListener('error',()=>{foto.remove();alVer(stage,()=>{const x=mount(stage,p.m,{...matOf(p),k:.94,relief:true,ry:30,rx:-18});follow(card,x,60)})},{once:true});
    const entrar=()=>{
      clearTimeout(quitar);
      if(!m&&foto.isConnected){m=mount(stage,p.m,{...matOf(p),k:.94,relief:true,ry:30,rx:-18});m.vis=true;follow(card,m,60);m.hover=true;m.base=m.rest;m.tx=m.rest;card.classList.add('vivo')}
      if(m)requestAnimationFrame(()=>toggleDoors(m,true));
    };
    const quitarYa=()=>{clearTimeout(quitar);if(!m)return;card.classList.remove('vivo');m.el.remove();M.delete(m);stage.__m=null;m=null};
    const salir=()=>{
      if(!m)return;toggleDoors(m,false);m.hover=false;
      quitar=setTimeout(quitarYa,1100);
    };
    sueltas.add(quitarYa);
    card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')entrar()});
    card.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')salir()});
    card.addEventListener('focus',entrar);card.addEventListener('blur',salir);
    return{card,p};
  });
}
export function aplicarFiltro(filtro){
  $$('.cardp').forEach(c=>c.hidden=filtro!=='todos'&&prod(c.dataset.id).c!==filtro);
  $('#rail').scrollLeft=0;
  requestAnimationFrame(()=>{M.forEach(m=>{m.sc=null;m.applied=false;m.done=false});despertar()});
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
