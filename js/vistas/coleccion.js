/* Vista: "Los más elegidos", galería con profundidad (como la "Atmospheric Depth Gallery" de Codrops, hecha con CSS 3D).
   Cada mueble es una lámina, una detrás de otra. Se ve uno a la vez: al avanzar, el de enfrente crece, se abre hacia su
   lado y se desvanece al pasar junto a la cámara, mientras el siguiente llega desde el fondo.
   Por cuadro solo se escriben transform y opacity de dos láminas y la opacidad de una capa del fondo: el navegador lo
   resuelve en la tarjeta gráfica sin volver a pintar. Los textos se cambian una vez por mueble. */

import {$,$$} from './dom.js';
import {esc,Q} from './formato.js';
import {enlaceCotizar,canalCotizar} from '../modelos/contacto.js';
import {COLECCION,EDEN,fotoDe} from '../modelos/coleccion.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N=COLECCION.length;
const dos=n=>String(n).padStart(2,'0');
/* lado de cada lámina, como en la referencia: una a la izquierda, la siguiente a la derecha */
const LADO=[-.9,.8,-.7,.9,-.8,.75,-.85];

export function pintarColeccion(){
  $('#profPlanos').innerHTML=COLECCION.map((m,i)=>`<figure class="prof-plano" data-i="${i}" style="--c:${m.color}">
    <img src="${fotoDe(m.fotos[0])}" alt="${esc(m.n)}" width="700" height="700" loading="${i<2?'eager':'lazy'}" decoding="async">
    <figcaption>${dos(i+1)} · ${esc(m.tipo)}</figcaption></figure>`).join('');
  $('#profMapa').innerHTML=COLECCION.map((m,i)=>`<li><button type="button" data-i="${i}" aria-label="Ir a ${esc(m.n)}"><span>${dos(i+1)}</span></button></li>`).join('');
  $('#profTotal').textContent=dos(N);
  return $$('#profPlanos .prof-plano').map(el=>({el,oculto:false}));
}

/* Coloca las láminas para el avance c (0 = primer mueble al frente, 1 = el segundo...).
   d = c - i: entre 0 y 1 la lámina ya está pasando junto a la cámara; entre -1 y 0 viene llegando del fondo.
   e = intensidad del movimiento (0 quieto, 1 bajando rápido): la lámina "respira", crece un poco y se inclina hacia el mouse.
   mx, my = mouse de -1 a 1. deriva = hacia dónde va el scroll, de -1 a 1. */
export function colocar(planos,c,e,mx,my,deriva,ancho){
  const movil=ancho<900,abre=movil?ancho*.035:ancho*.02,P=movil?900:1400;
  for(let i=0;i<planos.length;i++){
    const pl=planos[i],d=c-i;
    if(d<=-1||d>=1){if(!pl.oculto){pl.el.style.visibility='hidden';pl.oculto=true}continue}
    /* la que sale crece hasta ~2,4 veces y ya casi transparente se quita; la que llega viene de la mitad de su tamaño */
    const sale=d>0,op=sale?Math.max(0,1-d*1.35):1+d;
    if(op<.01){if(!pl.oculto){pl.el.style.visibility='hidden';pl.oculto=true}continue}
    if(pl.oculto){pl.el.style.visibility='';pl.oculto=false}
    const z=sale?P*.58*d:P*.9*d;
    const inf=op*(1+i*.05),x=LADO[i%LADO.length]*abre+mx*abre*.12*inf,y=(my*.03-deriva*.05)*ancho*.12*inf;
    const s=1+.035*e*op,rx=-my*2.6*e*op,ry=mx*2.6*e*op;
    pl.el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)})`;
    pl.el.style.opacity=op.toFixed(3);
  }
}

/* Fondo: dos capas con el color de dos muebles seguidos; la de arriba se funde según el avance (solo opacidad).
   Los colores de las capas cambian una vez por mueble. */
let fondoDe=-1;
export function fondo(c){
  const capas=$$('#profAtm i'),i=Math.max(0,Math.min(N-1,Math.floor(c))),t=Math.min(1,c-i);
  if(i!==fondoDe){fondoDe=i;capas[0].style.setProperty('--c',COLECCION[i].color);capas[1].style.setProperty('--c',COLECCION[Math.min(N-1,i+1)].color)}
  capas[1].style.opacity=t.toFixed(3);
}

/* Texto del mueble al frente: número, nombre, punto de color y la ficha de la derecha. */
export function mostrarMueble(i,conSala){
  const m=COLECCION[i];
  $('#profN').textContent=dos(i+1);
  $('#profNom').textContent=m.n;
  $('#profPunto').style.background=m.color;
  $('#profDatos').innerHTML=`<div><dt>Tipo</dt><dd>${esc(m.tipo)}</dd></div><div><dt>Precio</dt><dd>${Q(m.p)}</dd></div>
    <div><dt>Material</dt><dd>${esc(m.mat)}</dd></div><div><dt>Detalle</dt><dd>${esc(m.det)}</dd></div><div><dt>Estilo</dt><dd>${esc(m.estilo)}</dd></div>`;
  $('#profAcc').innerHTML=(conSala?`<button class="caja clara" type="button" id="profSala">Personalizar en 3D <i aria-hidden="true">↗</i></button>`:
    `<a class="caja clara" href="${esc(enlaceCotizar(`Hola Bán-Tzu, quiero cotizar: ${m.n}`))}" target="_blank" rel="noopener">Cotizar por ${canalCotizar} <i aria-hidden="true">↗</i></a>`)+
    `<a class="caja" href="${esc(m.url)}" target="_blank" rel="noopener">Ver en ${esc(EDEN.nombre)} <i aria-hidden="true">↗</i></a>`+
    (m.fotos.length>1?`<button class="prof-vista" type="button" id="profVista">Otra vista</button>`:'');
  $$('#profMapa button').forEach((b,j)=>b.setAttribute('aria-current',j===i?'true':'false'));
  if(!reduce)for(const e of [$('#profChip'),$('#profFicha')])e.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.23,1,.32,1)'});
}

/* Cambia la foto de la lámina al frente (otra vista o abierto), con un fundido corto. */
const vistas={};
export function otraVista(planos,i){
  const m=COLECCION[i],img=planos[i].el.querySelector('img');vistas[i]=((vistas[i]||0)+1)%m.fotos.length;
  const poner=()=>{img.src=fotoDe(m.fotos[vistas[i]])};
  if(reduce){poner();return}
  img.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'}).onfinish=()=>{poner();img.decode().catch(()=>{}).finally(()=>img.animate([{opacity:0},{opacity:1}],{duration:240,fill:'forwards'}))};
}
