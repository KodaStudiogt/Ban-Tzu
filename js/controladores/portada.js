/* Controlador: portada. Muestra un mueble 3D, abre sus puertas solas al poco rato y deja cambiar de mueble. */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarSelector,mostrarMueble,estadoPuertas,toggleDoors} from '../vistas/vitrina.js';
import {abrirProducto} from './producto.js';

let temporizador=null;
function elegir(i){
  clearTimeout(temporizador);
  const {hm,p}=mostrarMueble(i);estado.hm=hm;
  $('#heroSee').onclick=()=>abrirProducto(p);
  temporizador=setTimeout(()=>estadoPuertas(toggleDoors(estado.hm,true)),1700);
}
const alternar=()=>{clearTimeout(temporizador);estadoPuertas(toggleDoors(estado.hm))};

export function iniciarPortada(){
  pintarSelector();$$('#picker button').forEach((b,i)=>b.onclick=()=>elegir(i));
  elegir(0);
  $('#hotDoors').onclick=alternar;
  const s=$('.hero2-stage');let down=null;
  s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){estado.hm.hover=true;estado.hm.base=estado.hm.ry}});
  s.addEventListener('pointermove',e=>{const hm=estado.hm;if(!hm.hover)return;const r=s.getBoundingClientRect();hm.tx=hm.base+((e.clientX-r.left)/r.width-.5)*160;hm.rxT=-20+((e.clientY-r.top)/r.height-.5)*-20});
  s.addEventListener('pointerleave',()=>{estado.hm.hover=false});
  $('#hmodel').addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  $('#hmodel').addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6)alternar();down=null});
}
