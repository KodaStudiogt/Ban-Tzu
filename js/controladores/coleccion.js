/* Controlador: galería con profundidad de la colección (sección #inicio de la portada).
   - El scroll mueve la cámara entre los muebles, pero la galería no salta con él: lo sigue con suavidad y con un tope de
     velocidad (como mucho ~1,2 muebles por segundo), así cada mueble se alcanza a ver completo aunque se baje rápido.
   - Al soltar la rueda o el dedo, la página se acomoda sola en el mueble más cercano.
   - La velocidad inclina un poco las láminas y el mouse mueve la escena (paralaje).
   Solo trabaja mientras la galería está en pantalla y algo se mueve; quieta, no gasta nada. */

import {$,$$} from '../vistas/dom.js';
import {COLECCION} from '../modelos/coleccion.js';
import {prod} from '../modelos/catalogo.js';
import {pintarColeccion,colocar,mostrarMueble,otraVista,pintarVelocidad} from '../vistas/coleccion.js';
import {abrirProducto} from './producto.js';
import {desplazarA,desplazando} from './desplazamiento.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N=COLECCION.length;
const VEL_MAX=1.2,SALTO_MAX=7,RETARDO=.22; /* muebles por segundo (normal y al saltar desde el mapa) y suavidad */

export function iniciarColeccion(){
  const sec=$('#inicio');if(!sec)return;
  const planos=pintarColeccion(),escena=$('#profEscena');
  let acomodando=false,yPrev=scrollY,dir=0,visible=false,pendiente=false,v=null,vel=0,tPrev=0,frente=-1,salto=false,mx=0,my=0,tocando=false,quieto=0;

  /* Medidas de la sección: se leen al cambiar el tamaño, no en cada cuadro. */
  let top=0,paso=1;
  const medir=()=>{top=sec.getBoundingClientRect().top+scrollY;paso=Math.max(1,(sec.offsetHeight-innerHeight)/(N-.5))};
  const meta=()=>Math.max(0,Math.min(N-1,(scrollY-top)/paso));
  const yDe=i=>top+i*paso;

  const pintar=ts=>{
    pendiente=false;if(!visible)return;
    const ahora=ts||performance.now(),dt=Math.min(.05,Math.max(.001,(ahora-tPrev)/1000));tPrev=ahora;
    const m=meta();
    if(v==null||reduce){v=m;vel=0}
    else{
      const antes=v,d=(m-v)*(1-Math.exp(-dt/RETARDO)),tope=(salto?SALTO_MAX:VEL_MAX)*dt;
      v+=Math.max(-tope,Math.min(tope,d));
      vel+=((v-antes)/dt-vel)*.2;
      if(Math.abs(m-v)<.0015&&Math.abs(vel)<.01){v=m;vel=0;salto=false}else pedir();
    }
    colocar(planos,v,vel,innerWidth);
    escena.style.transform=`rotateX(${(my*-3).toFixed(2)}deg) rotateY(${(mx*4).toFixed(2)}deg)`;
    pintarVelocidad(vel);
    const i=Math.round(v);
    if(i!==frente){frente=i;mostrarMueble(i,!!COLECCION[i].sala);conectar(i)}
    /* precarga la foto del mueble que viene */
    const sig=planos[Math.min(N-1,i+2)]?.querySelector('img');if(sig&&sig.loading==='lazy')sig.loading='eager';
  };
  const pedir=()=>{if(!pendiente&&visible){pendiente=true;requestAnimationFrame(pintar)}};

  function conectar(i){
    const m=COLECCION[i],b=$('#profSala'),o=$('#profVista');
    if(b)b.onclick=()=>abrirProducto(prod(m.sala));
    if(o)o.onclick=()=>otraVista(planos,i);
  }
  /* Ir a un mueble desde el mapa: salto rápido, la galería vuela hasta él. */
  $$('#profMapa button').forEach(b=>b.onclick=()=>{medir();salto=true;desplazarA(yDe(+b.dataset.i),true)});
  planos.forEach((pl,i)=>pl.onclick=()=>{if(i!==frente){medir();salto=true;desplazarA(yDe(i),true)}});

  /* Acomodarse en el mueble más cercano cuando la página se queda quieta. */
  const acomodar=()=>{
    if(reduce||!visible||tocando||desplazando())return;
    const p=(scrollY-top)/paso;if(p<-.02||p>N-1+.02)return;
    /* hacia el lado al que iba: si ya pasó un 20 % del siguiente mueble, sigue hasta él; si no, vuelve */
    const k=dir>0?Math.ceil(p-.2):dir<0?Math.floor(p+.2):Math.round(p);
    const y=yDe(Math.max(0,Math.min(N-1,k)));
    if(Math.abs(scrollY-y)>2){acomodando=true;desplazarA(y)}
  };
  const alMover=()=>{const dy=scrollY-yPrev;if(Math.abs(dy)>1&&!acomodando)dir=Math.sign(dy);yPrev=scrollY;pedir();clearTimeout(quieto);quieto=setTimeout(()=>{if(acomodando&&!desplazando())acomodando=false;acomodar()},180)};

  addEventListener('scroll',alMover,{passive:true});
  addEventListener('resize',()=>{medir();pedir()});
  addEventListener('touchstart',()=>{tocando=true},{passive:true});
  addEventListener('touchend',()=>{tocando=false;clearTimeout(quieto);quieto=setTimeout(acomodar,220)},{passive:true});
  sec.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduce)return;mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;pedir()});
  sec.addEventListener('pointerleave',()=>{mx=my=0;pedir()});
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){medir();tPrev=performance.now();pedir()}else v=null}).observe(sec);
  addEventListener('hashchange',()=>setTimeout(()=>{medir();pedir()},60));
  medir();
}
