/* Controlador: desplazamiento suave con la rueda del mouse o el trackpad.
   La página no salta: cada giro de rueda suma una meta y la página la alcanza poco a poco. Dentro de las escenas
   animadas (el mueble que entra flotando y el proceso) además hay un tope de velocidad, para que aunque se baje muy
   rápido cada mueble tenga tiempo de armarse, girar y desarmarse.
   No toca el teclado, la barra de desplazamiento ni el dedo en celulares: esos se mueven como siempre.
   Solo corre mientras la página se está moviendo; quieta, no gasta nada. */

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SUAVE=.1;            /* parte del camino que avanza en cada cuadro */
const TOPE_ESCENA=26;      /* píxeles por cuadro como máximo dentro de las escenas (~1560 px/s) */

let meta=0,actual=0,corriendo=false,ultimo=0;
const escenas=[];

const maxScroll=()=>document.documentElement.scrollHeight-innerHeight;
/* Los límites de las escenas se miden una vez por movimiento (no en cada cuadro, que obligaría a recalcular el diseño). */
let tramos=[];
const medirEscenas=()=>{tramos=escenas.filter(e=>e.offsetParent).map(e=>{const top=e.getBoundingClientRect().top+scrollY;return[top-innerHeight*.5,top+e.offsetHeight-innerHeight*.8]})};
const enEscena=y=>tramos.some(([a,b])=>y>a&&y<b);

/* ¿El puntero está sobre algo que se desplaza por su cuenta (un diálogo, el carrito, una lista)? Entonces no tocamos. */
function propio(el,dy){
  for(let n=el;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement){
    if(n.tagName==='DIALOG'||n.getAttribute?.('role')==='dialog')return true;
    const s=getComputedStyle(n);
    if(/(auto|scroll)/.test(s.overflowY)&&n.scrollHeight>n.clientHeight+1){
      if(dy<0?n.scrollTop>0:n.scrollTop+n.clientHeight<n.scrollHeight-1)return true;
    }
  }
  return false;
}

function paso(){
  const d=meta-actual;
  let mov=d*SUAVE;
  if(enEscena(actual))mov=Math.max(-TOPE_ESCENA,Math.min(TOPE_ESCENA,mov));
  if(Math.abs(d)<.6){actual=meta;corriendo=false}
  else actual+=mov;
  ultimo=Math.round(actual);
  scrollTo({top:ultimo,behavior:'instant'});
  if(corriendo)requestAnimationFrame(paso);
}

export function iniciarDesplazamiento(){
  if(reduce)return;
  escenas.push(...document.querySelectorAll('#vuelo,#inicio'));
  meta=actual=scrollY;
  addEventListener('wheel',e=>{
    if(e.ctrlKey||e.defaultPrevented||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    if(document.querySelector('dialog[open]')||document.body.classList.contains('lock'))return;
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    if(propio(e.target,dy))return;
    e.preventDefault();
    if(!corriendo){meta=actual=scrollY}
    meta=Math.max(0,Math.min(maxScroll(),meta+dy));
    if(!corriendo){corriendo=true;medirEscenas();requestAnimationFrame(paso)}
  },{passive:false});
  /* Si la página se movió por otra cosa (teclado, barra, un enlace), seguimos desde ahí. */
  addEventListener('scroll',()=>{if(!corriendo||Math.abs(scrollY-ultimo)>2){if(corriendo&&Math.abs(scrollY-ultimo)>2)corriendo=false;meta=actual=scrollY}},{passive:true});
}
