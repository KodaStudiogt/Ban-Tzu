/* Controlador: partes sueltas de la portada. Galería de la sala (imagen grande y miniaturas), el titular que se
   enfoca al llegar y el enlace "Baja para explorar", que lleva a la galería de la colección. */

import {$,$$} from '../vistas/dom.js';
import {pintarGaleria,mostrarEnGaleria} from '../vistas/vitrina.js';
import {P} from '../modelos/catalogo.js';
import {desplazarA} from './desplazamiento.js';

export function iniciarPortada(){
  const lista=P.filter(p=>p.stock!==0).slice(0,6);
  pintarGaleria(lista);mostrarEnGaleria(lista[0]);
  $$('#galMinis button').forEach((b,j)=>b.onclick=()=>{
    $$('#galMinis button').forEach(x=>x.setAttribute('aria-pressed',x===b));mostrarEnGaleria(lista[j]);
  });
  new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('visto')}),{threshold:.5}).observe($('#mundo .enfoca'));
  $('.explora').onclick=e=>{e.preventDefault();desplazarA($('#vuelo').offsetTop,true)};
}
