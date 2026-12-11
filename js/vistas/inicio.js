/* Vista: portada con el mueble 3D que se elige por sección. */

import {$,$$} from './dom.js';
import {mount} from './motor3d.js';

export const HERO=[['Sala','sofa',{wood:'#c9ae80',fab:'#e6dccb'}],['Comedor','mesa',{six:true,wood:'#c9ae80',fab:'#8b6a4f'}],['Recámara','cama',{wood:'#a8703f',fab:'#e6dccb'}],['Oficina','silla',{fab:'#c9ae80'}]];

export function pintarSelector(){$('#picker').innerHTML=HERO.map(([l])=>`<button>${l}</button>`).join('')}
/* Marca la sección elegida y monta su mueble; devuelve el modelo 3D. */
export function mostrarHero(i){
  $$('#picker button').forEach((b,j)=>b.classList.toggle('on',i===j));
  const[,k,o]=HERO[i];return mount($('#hmodel'),k,{...o,k:innerWidth<700?1.05:.8,build:true,ry:30});
}
