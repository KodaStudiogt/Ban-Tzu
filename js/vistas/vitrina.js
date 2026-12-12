/* Vista: vitrina del catálogo, el mueble grande que gira arriba. Cambia según la sección elegida. */

import {$} from './dom.js';
import {mount} from './motor3d.js';

const VITRINA={
  sala:['sofa',{wood:'#c9ae80',fab:'#e6dccb'}],
  comedor:['mesa',{six:true,wood:'#c9ae80',fab:'#8b6a4f'}],
  recamara:['cama',{wood:'#a8703f',fab:'#e6dccb'}],
  oficina:['silla',{fab:'#c9ae80'}],
};

/* Monta el mueble de la sección (con «todos» muestra la sala) y devuelve el modelo 3D. */
export function mostrarVitrina(seccion){
  const[k,o]=VITRINA[seccion]||VITRINA.sala;
  return mount($('#hmodel'),k,{...o,k:innerWidth<700?1.05:.8,build:true,ry:30});
}
