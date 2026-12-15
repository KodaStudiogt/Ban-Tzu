/* Controlador: portada. Arma el mueble en el taller con su contador de 0 a 100 %, abre las puertas al terminar
   y deja cambiar de mueble. */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarSelector,mostrarMueble,pintarAvance,estadoPuertas,toggleDoors} from '../vistas/vitrina.js';
import {abrirProducto} from './producto.js';

let temporizador=null,cuadro=0;
/* El contador sigue a las piezas: avanza con una curva suave y llega a 100 cuando cae la última. */
function contar(dura){
  cancelAnimationFrame(cuadro);
  if(!dura){pintarAvance(100);return}
  const t0=performance.now()+250;
  const paso=t=>{const x=Math.min(1,Math.max(0,(t-t0)/dura));pintarAvance(100*(1-Math.pow(1-x,1.6)));if(x<1)cuadro=requestAnimationFrame(paso)};
  pintarAvance(0);cuadro=requestAnimationFrame(paso);
}
function elegir(i){
  clearTimeout(temporizador);
  const {hm,p,dura}=mostrarMueble(i);estado.hm=hm;
  $('#heroSee').onclick=()=>abrirProducto(p);
  contar(dura);
  temporizador=setTimeout(()=>estadoPuertas(toggleDoors(estado.hm,true)),dura+900);
}
const alternar=()=>{clearTimeout(temporizador);estadoPuertas(toggleDoors(estado.hm))};

export function iniciarPortada(){
  pintarSelector();$$('#picker button').forEach((b,i)=>b.onclick=()=>elegir(i));
  elegir(0);
  $('#hotDoors').onclick=alternar;
  const s=$('#taller');let down=null;
  s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){estado.hm.hover=true;estado.hm.base=estado.hm.ry}});
  s.addEventListener('pointermove',e=>{const hm=estado.hm;if(!hm.hover)return;const r=s.getBoundingClientRect();hm.tx=hm.base+((e.clientX-r.left)/r.width-.5)*120;hm.rxT=-20+((e.clientY-r.top)/r.height-.5)*-16});
  s.addEventListener('pointerleave',()=>{estado.hm.hover=false});
  $('#hmodel').addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  $('#hmodel').addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6)alternar();down=null});
}
