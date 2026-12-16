/* Vista: escena de la portada. Recorre secuencias de imágenes al ritmo del scroll (image sequence scrubbing):
   cada mueble aparece armándose, da una vuelta, abre y cierra sus puertas y se desarma para dar paso al siguiente.
   Las imágenes salen del mismo motor 3D (tests/generar-secuencias.mjs) y se dibujan en un canvas: no gasta CPU. */

import {$,$$} from './dom.js';
import {esc,Q} from './formato.js';
import {prod,TINT,WOODS} from '../modelos/catalogo.js';
const reduceMov=matchMedia('(prefers-reduced-motion:reduce)').matches;

export const PORTADA=['zambra','mabel','santaelena','kala'];
/* Una línea por mueble bajo su nombre en grande. */
const LEMA={zambra:'Cuatro puertas con espejo y cajonera al centro, para el cuarto principal.',mabel:'Vitrina con espejo y cuatro cajones para la vajilla del comedor.',santaelena:'Alacena alta con nicho para el microondas y cajón.',kala:'Dos puertas con espejo y maletero arriba, para cuartos pequeños.'};
/* Cuadros de cada secuencia: armado 0–35, vuelta 36–59, puertas 60–71 (ver el generador). */
const ARMADO=36,VUELTA=24,PUERTAS=12,TOTAL=ARMADO+VUELTA+PUERTAS;
const ruta=(id,n)=>`assets/secuencias/${id}/${String(n).padStart(2,'0')}.webp`;
/* Etapas reales de fabricación, con el porcentaje en que empieza cada una. */
export const ETAPAS=[[0,'Corte del tablero'],[20,'Tallado CNC'],[45,'Ensamble'],[75,'Puertas y espejo'],[100,'Listo para tu casa']];

/* Tramos dentro del recorrido de un mueble (t de 0 a 1). El último mueble no se desarma: la escena termina con él armado. */
export function cuadroDe(t,ultimo){
  const r=(a,b)=>(t-a)/(b-a);
  if(t<.30){const x=r(0,.30);return{n:Math.round(x*(ARMADO-1)),pct:x*100,fase:'armado'}}
  if(t<.55){const x=r(.30,.55);return{n:x>.98?ARMADO-1:ARMADO+Math.min(VUELTA-1,Math.floor(x*VUELTA)),pct:100,fase:'vuelta'}}
  if(t<.66){const x=r(.55,.66);return{n:ARMADO+VUELTA+Math.round(x*(PUERTAS-1)),pct:100,fase:'abre'}}
  if(t<.74)return{n:TOTAL-1,pct:100,fase:'abierto'};
  if(t<.82||ultimo){const x=Math.min(1,r(.74,.82));return{n:x>.98?ARMADO-1:TOTAL-1-Math.round(x*(PUERTAS-1)),pct:100,fase:'cierra'}}
  const x=r(.82,1);return{n:Math.round((1-x)*(ARMADO-1)),pct:(1-x)*100,fase:'desarma'};
}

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

let ultimo='';
export function dibujar(id,n){
  const img=cercano(id,n);if(!img)return false;
  const clave=id+n+(img===cuadros[id][n]);if(clave===ultimo)return true;ultimo=clave;
  const c=$('#secuencia'),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  return true;
}

/* Contador, etapa y barra de cinco tramos. */
export function pintarAvance(c,siguiente){
  const n=Math.round(c.pct),i=ETAPAS.reduce((k,[d],j)=>n>=d?j:k,0);
  const texto=c.fase==='armado'?ETAPAS[i][1]:c.fase==='vuelta'?'Míralo por todos lados':c.fase==='abre'||c.fase==='abierto'?'Ábrelo y míralo por dentro':
    c.fase==='cierra'?'Listo para tu casa':siguiente?`Se desarma. Sigue: ${siguiente}`:'Listo para tu casa';
  $('#obraN').textContent=n;
  const f=$('#obraF');
  if(f.textContent!==texto){f.textContent=texto;if(!reduceMov)f.animate([{transform:'translateY(.45em)',opacity:0},{transform:'none',opacity:1}],{duration:550,easing:'cubic-bezier(.16,1,.3,1)'})}
  $$('#taller .etapas li').forEach((li,j)=>li.classList.toggle('on',j===i));
  $('#taller').classList.toggle('listo',n>=100);
}

export function pintarSelector(){
  $('#picker').innerHTML=PORTADA.map(id=>`<button aria-pressed="false">${esc(prod(id).n.replace(/^\S+ /,''))}</button>`).join('');
}
/* La ficha del mueble que está en el taller. Los acabados abren la hoja de producto con ese color ya elegido. */
export function pintarFicha(i){
  const p=prod(PORTADA[i]),card=$('#heroCard');
  $$('#picker button').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)});
  $('#taller').style.setProperty('--tint',TINT[p.id]);
  $('#escenaTitulo').innerHTML=`${esc(p.n.replace(/^\S+ /,''))}<small>${esc(LEMA[p.id]||p.dim)}</small>`;$('#secuencia').setAttribute('aria-label',p.n+' armándose');
  card.classList.add('swap');setTimeout(()=>card.classList.remove('swap'),260);
  card.innerHTML=`<p class="hc-k">${esc(p.seal||'En el taller')}</p><h3>${esc(p.n)}</h3>
    <p class="hc-price"><span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}</p>
    <div class="acab-sw" role="group" aria-label="Elegir acabado y personalizar">${WOODS.map(([n,c],j)=>`<button style="--c:${c}" data-c="${c}" aria-pressed="${j===(p.w??0)}" aria-label="Personalizar en ${n}" title="${n}"></button>`).join('')}</div>
    <button class="caja clara" id="heroSee">Personalizar <i aria-hidden="true">↗</i></button>`;
  return p;
}
export {TOTAL};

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
