/* Vista: galería con profundidad de la colección (inspirada en una "depth gallery").
   Cada mueble es una lámina en el espacio 3D, una detrás de otra; al bajar, la cámara avanza entre ellas.
   Solo se tocan transform y opacity de cada lámina (y una sola vez el texto al cambiar de mueble), así el navegador
   lo resuelve en la tarjeta gráfica sin recalcular la página. */

import {$,$$} from './dom.js';
import {esc,Q} from './formato.js';
import {COLECCION,EDEN,fotoDe} from '../modelos/coleccion.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N=COLECCION.length;
const dos=n=>String(n).padStart(2,'0');

export function pintarColeccion(){
  $('#profPlanos').innerHTML=COLECCION.map((m,i)=>`<figure class="prof-plano" data-i="${i}">
    <img src="${fotoDe(m.fotos[0])}" alt="${esc(m.n)}" width="700" height="700" loading="${i<2?'eager':'lazy'}" decoding="async">
    <figcaption>${dos(i+1)} · ${esc(m.n)}</figcaption></figure>`).join('');
  $('#profMapa').innerHTML=COLECCION.map((m,i)=>`<li><button type="button" data-i="${i}" aria-label="Ir a ${esc(m.n)}"><span>${dos(i+1)}</span></button></li>`).join('');
  $('#profTotal').textContent=dos(N);
  return $$('#profPlanos .prof-plano');
}

/* Coloca cada lámina según el avance v (0 = primer mueble al frente) y la velocidad.
   d = distancia en láminas: negativa ya pasó junto a la cámara, positiva espera al fondo. */
const GAP=1150;
export function colocar(planos,v,vel,ancho){
  const lado=ancho<900?0:1,base=ancho<900?0:-.07*ancho,abre=ancho<900?.06*ancho:.16*ancho;
  const giro=Math.max(-6,Math.min(6,vel*5));
  for(let i=0;i<planos.length;i++){
    const pl=planos[i],d=i-v;
    if(d<-.75||d>3.4){if(!pl.oculto){pl.style.visibility='hidden';pl.oculto=true}continue}
    if(pl.oculto){pl.style.visibility='';pl.oculto=false}
    const s=i%2?1:-1,cerca=Math.min(1,Math.abs(d));
    const x=base+(d>0?s*abre*cerca:-s*abre*.6*cerca)*(lado||1);
    const y=d>0?-cerca*ancho*.012:cerca*ancho*.02;
    const op=d<0?Math.max(0,1+d*1.6):d>1.4?Math.max(0,1-(d-1.4)*.55):1;
    pl.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(-d*GAP).toFixed(1)}px) rotateX(${giro.toFixed(2)}deg) rotateY(${(d>0?-s*4*cerca:0).toFixed(2)}deg)`;
    pl.style.opacity=op.toFixed(3);
  }
}

/* Texto del mueble al frente: número, nombre, punto de color y la ficha de la derecha. */
let fondoA=true;
export function mostrarMueble(i,conSala){
  const m=COLECCION[i];
  $('#profN').textContent=dos(i+1);
  $('#profNom').textContent=m.n;
  $('#profPunto').style.background=m.color;
  $('#profDatos').innerHTML=`<div><dt>Tipo</dt><dd>${esc(m.tipo)}</dd></div><div><dt>Precio</dt><dd>${Q(m.p)}</dd></div>
    <div><dt>Material</dt><dd>${esc(m.mat)}</dd></div><div><dt>Detalle</dt><dd>${esc(m.det)}</dd></div><div><dt>Estilo</dt><dd>${esc(m.estilo)}</dd></div>`;
  $('#profAcc').innerHTML=(conSala?`<button class="caja clara" type="button" id="profSala">Personalizar en 3D <i aria-hidden="true">↗</i></button>`:
    `<a class="caja clara" href="https://m.me/mueblesbantzugt" target="_blank" rel="noopener">Cotizar por Messenger <i aria-hidden="true">↗</i></a>`)+
    `<a class="caja" href="${esc(m.url)}" target="_blank" rel="noopener">Ver en ${esc(EDEN.nombre)} <i aria-hidden="true">↗</i></a>`+
    (m.fotos.length>1?`<button class="prof-vista" type="button" id="profVista">Otra vista</button>`:'');
  $$('#profMapa button').forEach((b,j)=>b.setAttribute('aria-current',j===i?'true':'false'));
  /* el fondo cambia de tono con un fundido entre dos capas (solo opacidad) */
  const capas=$$('#profAtm i'),nueva=capas[fondoA?1:0],vieja=capas[fondoA?0:1];fondoA=!fondoA;
  nueva.style.color=m.color;nueva.style.opacity='1';vieja.style.opacity='0';
  if(!reduce)for(const e of [$('#profChip'),$('#profDatos'),$('#profAcc')])e.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'});
}

/* Cambia la foto de la lámina al frente (otra vista o abierto), con un fundido corto. */
const vistas={};
export function otraVista(planos,i){
  const m=COLECCION[i],img=planos[i].querySelector('img');vistas[i]=((vistas[i]||0)+1)%m.fotos.length;
  const poner=()=>{img.src=fotoDe(m.fotos[vistas[i]])};
  if(reduce){poner();return}
  img.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).onfinish=()=>{poner();img.decode().catch(()=>{}).finally(()=>img.animate([{opacity:0},{opacity:1}],{duration:260,fill:'forwards'}))};
}

let velTxt='';
export function pintarVelocidad(vel){const t=Math.abs(vel).toFixed(2);if(t!==velTxt){velTxt=t;$('#profVel').textContent=t}}
