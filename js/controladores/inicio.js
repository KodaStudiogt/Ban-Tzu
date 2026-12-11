/* Controlador: portada (elegir sección y girar el mueble con el mouse). */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarSelector,mostrarHero} from '../vistas/inicio.js';

export function iniciarPortada(){
  pintarSelector();
  $$('#picker button').forEach((b,i)=>b.onclick=()=>{estado.hm=mostrarHero(i)});
  estado.hm=mostrarHero(0);
  const s=$('.show');
  s.addEventListener('pointerenter',e=>{const hm=estado.hm;if(e.pointerType==='mouse'){hm.hover=true;hm.base=hm.ry}});
  s.addEventListener('pointermove',e=>{const hm=estado.hm;if(!hm.hover)return;const r=s.getBoundingClientRect();hm.tx=hm.base+((e.clientX-r.left)/r.width-.5)*220;hm.rxT=-20+((e.clientY-r.top)/r.height-.5)*-20});
  s.addEventListener('pointerleave',()=>{estado.hm.hover=false});
}
