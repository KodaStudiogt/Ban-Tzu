/* Vista: vitrina de la portada. El mueble se fabrica pieza por pieza en el taller (0 a 100 %), se asienta en su lugar,
   abre sus puertas y se cambia con el selector. */

import {$,$$} from './dom.js';
import {esc,Q} from './formato.js';
import {prod,matOf,TINT,WOODS} from '../modelos/catalogo.js';
import {mount,setMat,toggleDoors} from './motor3d.js';

export const PORTADA=['zambra','mabel','santaelena','kala'];
/* Etapas reales de fabricación, con el porcentaje en que empieza cada una. */
export const ETAPAS=[[0,'Corte del tablero'],[20,'Tallado CNC'],[45,'Ensamble'],[75,'Puertas y espejo'],[100,'Listo para tu casa']];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

export const estadoPuertas=on=>{const b=$('#hotDoors');b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=on?'Cerrar puertas':'Abrir puertas'};
export function pintarSelector(){
  $('#picker').innerHTML=PORTADA.map(id=>`<button>${esc(prod(id).n.replace(/^\S+ /,''))}</button>`).join('');
}
/* Pinta el avance: número, etapa y la barra de cinco tramos. */
export function pintarAvance(pct){
  const n=Math.round(pct),i=ETAPAS.reduce((k,[d],j)=>n>=d?j:k,0);
  $('#obraN').textContent=n;
  const f=$('#obraF');if(f.textContent!==ETAPAS[i][1])f.textContent=ETAPAS[i][1];
  $$('#obra .obra-bar li').forEach((li,j)=>li.classList.toggle('on',j<=i));
  $('#taller').classList.toggle('listo',n>=100);
}
/* Monta el mueble i, lo arma pieza por pieza y devuelve {hm: modelo 3D, p: producto, dura: milisegundos hasta quedar listo}. */
export function mostrarMueble(i){
  $$('#picker button').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)});
  const p=prod(PORTADA[i]),taller=$('#taller');
  taller.style.setProperty('--tint',TINT[p.id]);taller.classList.remove('listo');
  const card=$('#heroCard');card.classList.add('swap');setTimeout(()=>card.classList.remove('swap'),260);
  const hm=mount($('#hmodel'),p.m,{...matOf(p),k:innerWidth<700?.56:.42,build:!reduce,ry:24,speed:.12});
  /* Cada pieza cae a su lugar exacto en orden: base, costados, techo, entrepaños, puertas y cajones. */
  const n=hm.el.querySelectorAll('.bx').length,paso=Math.max(8,Math.min(70,2600/n));
  hm.el.style.setProperty('--paso',paso+'ms');
  estadoPuertas(false);
  card.innerHTML=`${p.seal?`<span class="pill">${esc(p.seal)}</span>`:''}<h2>${esc(p.n)}</h2><small>${esc(p.dim)}</small>
    <div class="acab"><p>Acabado</p><div class="acab-sw" role="group" aria-label="Acabado del mueble">${WOODS.map(([n,c],j)=>`<button style="--c:${c}" data-c="${c}" aria-pressed="${j===(p.w??0)}" aria-label="${n}" title="${n}"></button>`).join('')}</div><span class="acab-n">${esc(WOODS[p.w??0][0])}</span></div>
    <p class="hc-price"><span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}</p>
    <button class="btn" id="heroSee">Personalizar</button>`;
  /* La paleta de acabados pinta el mueble del taller al momento. */
  card.querySelectorAll('.acab-sw button').forEach((b,j)=>b.onclick=()=>{
    setMat(hm.el,{...matOf(p),wood:b.dataset.c});
    card.querySelectorAll('.acab-sw button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    card.querySelector('.acab-n').textContent=WOODS[j][0];
  });
  return{hm,p,dura:reduce?0:Math.round(n*paso+1300)};
}
export {toggleDoors};
