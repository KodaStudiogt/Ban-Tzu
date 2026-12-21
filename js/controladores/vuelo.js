/* Controlador: escena "El mueble justo para tu espacio". Al bajar, un mueble entra flotando desde abajo a la derecha,
   gira sobre sí mismo y abre sus puertas, mientras aparecen sus datos. Usa los mismos cuadros que la escena del proceso. */

import {$} from '../vistas/dom.js';
import {precargar,cuadro} from '../vistas/vitrina.js';

const ID='mabel',VUELTA0=36,VUELTA=24,PUERTAS=12;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const suave=x=>x<0?0:x>1?1:x*x*(3-2*x);

export function iniciarVuelo(){
  const sec=$('#vuelo');if(!sec)return;
  const lienzo=$('#vueloC'),ctx=lienzo.getContext('2d'),texto=sec.querySelector('.vuelo-t');
  let visible=false,pendiente=false,ultimo='',mostrado=null,tPrev=0;
  const pintar=()=>{
    pendiente=false;if(!visible)return;
    const r=sec.getBoundingClientRect(),rec=sec.offsetHeight-innerHeight;
    const meta=reduce?1:Math.max(0,Math.min(1,-r.top/Math.max(1,rec)));
    /* sigue al scroll con suavidad y con tope de velocidad: la entrada completa dura al menos ~1,4 s */
    const ahora=performance.now(),dt=Math.min(.05,Math.max(.001,(ahora-tPrev)/1000));tPrev=ahora;
    if(mostrado==null||reduce)mostrado=meta;
    else{const d=(meta-mostrado)*(1-Math.exp(-dt/.18)),tope=.7*dt;mostrado+=Math.max(-tope,Math.min(tope,d))}
    if(Math.abs(meta-mostrado)<.001)mostrado=meta;else pedir();
    const p=mostrado;
    /* 0–.55: entra y gira; .55–.8: abre las puertas; luego queda quieto */
    const entra=suave(p/.55),abre=suave((p-.55)/.25);
    const n=abre>0?VUELTA0+VUELTA+Math.round(abre*(PUERTAS-1)):VUELTA0+Math.min(VUELTA-1,Math.floor((.4+entra*.6)*VUELTA*.999));
    lienzo.style.transform=`translate(${(1-entra)*20}vw,${(1-entra)*22}vh) rotate(${(1-entra)*-8}deg) scale(${.6+entra*.4})`;
    /* el texto se mueve con estilos propios: una variable en la sección obligaría a recalcular todo su contenido */
    if(texto){const q=Math.min(1,p*2);texto.style.opacity=Math.min(1,.25+p*2).toFixed(3);texto.style.transform=`translateY(${((1-q)*24).toFixed(1)}px)`}
    sec.classList.toggle('datos',p>.62);
    const img=cuadro(ID,n);if(!img)return;
    const clave=n+'|'+img.src;if(clave===ultimo)return;ultimo=clave;
    ctx.clearRect(0,0,lienzo.width,lienzo.height);ctx.drawImage(img,0,0,lienzo.width,lienzo.height);
  };
  const pedir=()=>{if(!pendiente&&visible){pendiente=true;requestAnimationFrame(pintar)}};
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible)mostrado=null;if(visible){precargar(ID,pedir);pedir()}},{rootMargin:'50% 0px'}).observe(sec);
  addEventListener('scroll',pedir,{passive:true});addEventListener('resize',pedir);
}
