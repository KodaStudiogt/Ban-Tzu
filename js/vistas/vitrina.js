/* Vista: piezas de la portada que usan el catálogo.
   - Cuadros de la secuencia de imágenes del mueble que entra flotando (js/controladores/vuelo.js). Las imágenes salen del
     mismo motor 3D (tests/generar-secuencias.mjs) y se dibujan en un canvas.
   - Galería de la sala: una imagen grande y miniaturas. */

import {$} from './dom.js';
import {esc,Q} from './formato.js';

const reduceMov=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Cuadros de cada secuencia: armado 0–35, vuelta 36–59, puertas 60–71 (ver el generador). */
const ARMADO=36,VUELTA=24,PUERTAS=12,TOTAL=ARMADO+VUELTA+PUERTAS;
const ruta=(id,n)=>`assets/secuencias/${id}/${String(n).padStart(2,'0')}.webp`;
/* Carga de cuadros: primero uno de cada cuatro (la escena ya se puede recorrer), después el resto. */
const cuadros={};
export function precargar(id,listo){
  if(cuadros[id])return;
  const L=cuadros[id]=new Array(TOTAL).fill(null);
  const orden=[...Array(TOTAL).keys()].sort((a,b)=>(a%4===0?0:1)-(b%4===0?0:1)||a-b);
  let i=0;const sig=()=>{if(i>=orden.length)return;const n=orden[i++],img=new Image();img.decoding='async';
    img.onload=()=>{L[n]=img;if(listo)listo();sig()};img.onerror=sig;img.src=ruta(id,n)};
  for(let k=0;k<4;k++)sig(); /* cuatro descargas a la vez */
}
/* El cuadro pedido o, mientras llega, el más cercano que ya esté cargado. */
export function cuadro(id,n){return cercano(id,n)}
function cercano(id,n){const L=cuadros[id];if(!L)return null;for(let d=0;d<TOTAL;d++){if(L[n-d])return L[n-d];if(L[n+d])return L[n+d]}return null}

/* Galería: una imagen grande del mueble elegido y miniaturas de la sala. */
export function pintarGaleria(lista){
  $('#galMinis').innerHTML=lista.map((p,j)=>`<button aria-pressed="${j===0}" aria-label="${esc(p.n)}"><img src="assets/img/muebles/${p.id}.webp" alt="" width="64" height="64" loading="lazy"></button>`).join('');
}
export function mostrarEnGaleria(p){
  const img=$('#galImg'),nueva=`assets/img/muebles/${p.id}.webp`,cambia=!img.src.endsWith(nueva);
  img.src=nueva;img.alt=p.n;
  /* la imagen nueva entra con una cortina de izquierda a derecha */
  if(cambia&&!reduceMov)img.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:700,easing:'cubic-bezier(.76,0,.24,1)'});
  $('#galPie').innerHTML=`<b>${esc(p.n)}</b><span>${Q(p.p)}</span>`;
}
