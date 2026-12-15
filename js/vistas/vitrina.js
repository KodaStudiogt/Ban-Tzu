/* Vista: vitrina de la portada, el mueble grande que gira, abre sus puertas y se cambia con el selector. */

import {$,$$} from './dom.js';
import {esc,Q} from './formato.js';
import {prod,matOf,TINT} from '../modelos/catalogo.js';
import {mount,toggleDoors} from './motor3d.js';

export const PORTADA=['zambra','mabel','santaelena','kala'];

export const estadoPuertas=on=>{const b=$('#hotDoors');b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=on?'Cerrar puertas':'Abrir puertas'};
export function pintarSelector(){
  $('#picker').innerHTML=PORTADA.map(id=>`<button>${esc(prod(id).n.replace(/^\S+ /,''))}</button>`).join('');
}
/* Monta el mueble i de la portada, cambia el color de fondo y devuelve {hm: modelo 3D, p: producto}. */
export function mostrarMueble(i){
  $$('#picker button').forEach((b,j)=>b.classList.toggle('on',i===j));
  const p=prod(PORTADA[i]);$('.hero2-stage').style.setProperty('--tint',TINT[p.id]);
  const card=$('#heroCard');card.classList.add('swap');setTimeout(()=>card.classList.remove('swap'),260);
  const hm=mount($('#hmodel'),p.m,{...matOf(p),k:innerWidth<700?.8:.56,build:true,ry:22,speed:.18});
  estadoPuertas(false);
  card.innerHTML=`<b>${esc(p.n)}</b><small>${esc(p.dim)}</small><span class="price">${Q(p.p)}</span><button class="btn tan sm" id="heroSee">Personalizar</button>`;
  return{hm,p};
}
export {toggleDoors};
