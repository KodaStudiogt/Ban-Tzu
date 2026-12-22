/* Controlador: "Los más elegidos", galería con profundidad (sección #inicio de la portada).
   - El scroll del navegador marca hasta dónde avanza la cámara; la galería lo sigue con suavidad (un poco en cada cuadro,
     como la referencia), sin topes de velocidad ni saltos que peleen con el dedo o la rueda.
   - La velocidad hace que la lámina "respire" (crece un poco y se inclina hacia el mouse) y la empuja hacia donde va el scroll.
   - El mouse mueve la lámina de enfrente (paralaje).
   Solo trabaja mientras la galería está en pantalla y algo se mueve; quieta, no gasta nada. */

import {$,$$} from '../vistas/dom.js';
import {COLECCION} from '../modelos/coleccion.js';
import {prod} from '../modelos/catalogo.js';
import {pintarColeccion,colocar,fondo,mostrarMueble,otraVista} from '../vistas/coleccion.js';
import {abrirProducto} from './producto.js';
import {desplazarA} from './desplazamiento.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N=COLECCION.length;
const RETARDO=.16;   /* segundos: cuánto tarda la cámara en alcanzar al scroll (más alto = más flotado) */
const VEL_REF=2.2;   /* muebles por segundo que cuentan como "bajando rápido" */

export function iniciarColeccion(){
  const sec=$('#inicio');if(!sec)return;
  const planos=pintarColeccion();
  let visible=false,pendiente=false,c=null,vel=0,e=0,der=0,tPrev=0,frente=-1;
  let mx=0,my=0,pmx=0,pmy=0;

  /* Medidas de la sección: se leen al cambiar el tamaño, no en cada cuadro. */
  let top=0,paso=1;
  const medir=()=>{top=sec.getBoundingClientRect().top+scrollY;paso=Math.max(1,(sec.offsetHeight-innerHeight)/(N-1))};
  const meta=()=>Math.max(0,Math.min(N-1,(scrollY-top)/paso));
  const yDe=i=>top+i*paso;

  const pintar=ts=>{
    pendiente=false;if(!visible)return;
    const ahora=ts||performance.now(),dt=Math.min(.05,Math.max(.001,(ahora-tPrev)/1000));tPrev=ahora;
    /* con movimiento reducido no hay recorrido: cada mueble aparece quieto en su lugar */
    const k=reduce?Math.round(meta()):meta(),a=1-Math.exp(-dt/RETARDO);
    if(c==null||reduce){c=k;vel=0}
    else{const antes=c;c+=(k-c)*a;if(Math.abs(k-c)<.0005)c=k;vel+=((c-antes)/dt-vel)*Math.min(1,dt*8)}
    /* intensidad y deriva siguen a la velocidad con suavidad; el mouse también */
    const objetivo=reduce?0:Math.min(1,Math.abs(vel)/VEL_REF);
    e+=(objetivo-e)*Math.min(1,dt*9);der+=((reduce?0:Math.max(-1,Math.min(1,vel/VEL_REF)))-der)*Math.min(1,dt*3);
    pmx+=(mx-pmx)*Math.min(1,dt*5);pmy+=(my-pmy)*Math.min(1,dt*5);
    colocar(planos,c,e,pmx,pmy,der,innerWidth);fondo(c);
    const i=Math.round(c);
    if(i!==frente){frente=i;mostrarMueble(i,!!COLECCION[i].sala);conectar(i);precargarDesde(i)}
    const quieto=c===k&&e<.002&&Math.abs(der)<.002&&Math.abs(mx-pmx)<.001&&Math.abs(my-pmy)<.001;
    if(!quieto)pedir();else{vel=0}
  };
  const pedir=()=>{if(!pendiente&&visible){pendiente=true;requestAnimationFrame(pintar)}};

  /* deja lista la foto de los dos muebles que vienen */
  const precargarDesde=i=>{for(let j=i;j<=Math.min(N-1,i+2);j++){const img=planos[j].el.querySelector('img');if(img.loading==='lazy')img.loading='eager'}};

  function conectar(i){
    const m=COLECCION[i],b=$('#profSala'),o=$('#profVista');
    if(b)b.onclick=()=>abrirProducto(prod(m.sala));
    if(o)o.onclick=()=>otraVista(planos,i);
  }
  /* Ir a un mueble desde el mapa o tocando su lámina: el navegador baja hasta él y la galería lo sigue. */
  $$('#profMapa button').forEach(b=>b.onclick=()=>{medir();desplazarA(yDe(+b.dataset.i))});
  planos.forEach(({el},i)=>el.onclick=()=>{
    if(i!==frente){medir();desplazarA(yDe(i));return}
    const m=COLECCION[i];if(m.sala)abrirProducto(prod(m.sala));else otraVista(planos,i);
  });

  addEventListener('scroll',pedir,{passive:true});
  addEventListener('resize',()=>{medir();pedir()});
  sec.addEventListener('pointermove',ev=>{if(ev.pointerType!=='mouse'||reduce)return;mx=ev.clientX/innerWidth*2-1;my=ev.clientY/innerHeight*2-1;pedir()});
  sec.addEventListener('pointerleave',()=>{mx=my=0;pedir()});
  new IntersectionObserver(es=>{
    visible=es[0].isIntersecting;sec.classList.toggle('activa',visible);
    /* en celular las burbujas taparían los botones de la ficha; aquí ya hay uno para cotizar */
    $('.burbujas').classList.toggle('aparte',visible);
    if(visible){medir();tPrev=performance.now();pedir()}else{c=null;e=der=0}
  }).observe(sec);
  addEventListener('hashchange',()=>setTimeout(()=>{medir();pedir()},60));
  medir();
}
