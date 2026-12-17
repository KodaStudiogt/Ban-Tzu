/* Controlador: escena de la portada. Convierte el scroll en el cuadro de la secuencia de imágenes, actualiza el
   contador y la ficha, y arma solo el primer mueble al abrir la página. Solo trabaja mientras la escena se ve. */

import {$,$$} from '../vistas/dom.js';
import {PORTADA,cuadroDe,precargar,dibujar,pintarAvance,pintarSelector,pintarFicha,pintarGaleria,mostrarEnGaleria} from '../vistas/vitrina.js';
import {prod,P} from '../modelos/catalogo.js';
import {abrirProducto} from './producto.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let actual=-1,auto=reduce?.3:0,pendiente=false,visible=true;

/* Avance de la escena: 0 arriba, PORTADA.length al final. */
function avance(){
  const e=$('#inicio'),r=e.getBoundingClientRect(),recorrido=e.offsetHeight-innerHeight;
  if(reduce||recorrido<=0)return Math.max(0,Math.min(PORTADA.length-.01,Math.floor(-r.top/Math.max(1,recorrido)*PORTADA.length)))+.3;
  return Math.max(0,Math.min(PORTADA.length-.0001,-r.top/recorrido*PORTADA.length));
}
/* La escena no salta al ritmo del scroll: lo sigue con suavidad y con un tope de velocidad, así cada mueble tiene
   tiempo de armarse, girar y desarmarse aunque se baje muy rápido. */
const VEL=1.1,RETARDO=.18; /* como mucho 1,1 muebles por segundo; alcanza al scroll en ~0,2 s */
let mostrado=null,tPrev=0;
function pintar(ts){
  pendiente=false;if(!visible||!$('#v-home').classList.contains('on')){mostrado=null;return}
  let meta=avance();if(meta<.30&&auto>meta)meta=auto; /* el primer mueble se arma solo al llegar */
  const ahora=ts||performance.now(),dt=Math.min(.05,Math.max(.001,(ahora-tPrev)/1000));tPrev=ahora;
  if(mostrado==null||reduce)mostrado=meta;
  else{let d=(meta-mostrado)*(1-Math.exp(-dt/RETARDO));const tope=VEL*dt;mostrado+=Math.max(-tope,Math.min(tope,d))}
  if(Math.abs(meta-mostrado)<.002)mostrado=meta;else pedir();
  const v=mostrado;
  const i=Math.floor(v),t=v-i,id=PORTADA[i],ult=i===PORTADA.length-1;
  if(i!==actual){actual=i;const p=pintarFicha(i);conectarFicha(p);precargar(id,pedir);if(PORTADA[i+1])precargar(PORTADA[i+1],pedir)}
  const c=cuadroDe(t,ult);
  dibujar(id,c.n);
  pintarAvance(c,ult?'':prod(PORTADA[i+1]).n);
  $('#baja').classList.toggle('fuera',v>.2);
  $('#taller').classList.toggle('lejos',v>.34);
}
const pedir=()=>{if(!pendiente){pendiente=true;requestAnimationFrame(pintar)}};

function conectarFicha(p){
  $('#heroSee').onclick=()=>abrirProducto(p);
  $$('#heroCard .acab-sw button').forEach(b=>b.onclick=()=>abrirProducto(p,b.dataset.c));
}
/* Ir a un mueble: baja hasta el momento en que ese mueble ya está armado. */
function irA(i){
  const e=$('#inicio'),recorrido=e.offsetHeight-innerHeight,y=e.offsetTop+recorrido*(i+.32)/PORTADA.length;
  scrollTo({top:y,behavior:reduce?'auto':'smooth'});
}

/* Galería de la sala y titular que se enfoca al llegar. */
function iniciarGaleria(){
  const lista=P.filter(p=>p.stock!==0).slice(0,6);
  pintarGaleria(lista);mostrarEnGaleria(lista[0]);
  $$('#galMinis button').forEach((b,j)=>b.onclick=()=>{
    $$('#galMinis button').forEach(x=>x.setAttribute('aria-pressed',x===b));mostrarEnGaleria(lista[j]);
  });
  new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('visto')}),{threshold:.5}).observe($('#mundo .enfoca'));
  $('.explora').onclick=e=>{e.preventDefault();scrollTo({top:$('#inicio').offsetTop,behavior:reduce?'auto':'smooth'})};
}

export function iniciarPortada(){
  iniciarGaleria();
  pintarSelector();$$('#picker button').forEach((b,i)=>b.onclick=()=>irA(i));
  precargar(PORTADA[0],pedir);
  addEventListener('scroll',pedir,{passive:true});addEventListener('resize',pedir);addEventListener('hashchange',()=>setTimeout(pedir,50));
  /* el primer mueble se arma solo, en unos 2,6 segundos, la primera vez que la escena aparece en pantalla */
  let armado=reduce;
  const armar=()=>{armado=true;const t0=performance.now()+200,paso=t=>{auto=Math.min(.30,Math.max(0,(t-t0)/2600*.30));pedir();if(auto<.30)requestAnimationFrame(paso)};requestAnimationFrame(paso)};
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){if(!armado)armar();pedir()}},{rootMargin:'0px 0px -40% 0px'}).observe($('#inicio'));

  pedir();
}
