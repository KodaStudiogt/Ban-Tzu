/* Controlador: animaciones de la página.
   - Pantalla de carga: el logo completo al centro, cuenta hasta 100 y la cortina sube.
   - Titular de la portada: las letras salen juntas del centro y se acomodan en su lugar.
   - Títulos: cada letra sube desde una máscara al entrar en pantalla. Párrafos: las palabras aparecen en orden.
   - Columnas: el recuadro se dibuja desde el centro, se encienden las esquinas y luego aparece el texto.
   - Al bajar: zoom suave de imágenes, retícula que enmarca el titular del cierre y logo que gira.
   - Menú y botones: el texto gira al pasar el mouse. Cambio de página con cortina.
   Todo se dispara al entrar en pantalla o con el scroll: con la página quieta no corre nada. */

import {$,$$} from '../vistas/dom.js';
import {partir,girable} from '../vistas/partir.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const raiz=document.documentElement;
const fit=(v,a,b,c,d)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return c+(d-c)*t};

/* ---------- Pantalla de carga ---------- */
function precarga(listo){
  const pc=$('#precarga');
  if(!pc||reduce){pc?.remove();listo();return}
  const n=$('#pcN'),t0=performance.now(),MIN=900;
  let cargado=document.readyState==='complete';
  if(!cargado)addEventListener('load',()=>{cargado=true},{once:true});
  const paso=t=>{
    const e=t-t0,meta=cargado?1:.86,v=Math.min(meta,e/MIN)*100;
    n.textContent=Math.round(v);pc.style.setProperty('--v',v/100);
    if(v<100&&e<2600){requestAnimationFrame(paso);return}
    n.textContent='100';pc.classList.add('fin');listo();
    setTimeout(()=>pc.remove(),1300);
  };
  requestAnimationFrame(paso);
}

/* ---------- Titular de la portada ---------- */
function prepararTitular(){
  const h=$('#titulo');if(!h)return;
  const partes=[...h.children].map(s=>partir(s,'letras'));
  if(reduce)return;
  const medir=()=>{
    const r=h.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    partes.forEach((letras,k)=>letras.forEach((c,j)=>{
      const q=c.parentNode.getBoundingClientRect(),az=((j*37+k*11)%17)/17;
      c.style.setProperty('--dx',(cx-(q.left+q.width/2))*.85+'px');c.style.setProperty('--dy',(cy-(q.top+q.height/2))*.6+'px');
      c.style.setProperty('--az',az.toFixed(2));c.style.setProperty('--j',(k===1?letras.length-1-j:j));
    }));
  };
  medir();document.fonts?.ready.then(medir);
}

/* ---------- Aparecer al entrar en pantalla ---------- */
function prepararRevelados(){
  $$('[data-anim="titulo"]').forEach(e=>partir(e,'letras'));
  $$('[data-anim="parrafo"]').forEach(e=>partir(e,'palabras'));
  $$('[data-anim="cuadro"]').forEach(e=>{
    const m=document.createElement('span');m.className='marco';m.setAttribute('aria-hidden','true');
    m.innerHTML='<i></i><i></i><i></i><i></i>';e.prepend(m);
    const t=e.querySelector(':scope>h3')||e.querySelector(':scope>b');if(t)partir(t,'letras');
    e.querySelectorAll(':scope>p,:scope>span:not(.marco)').forEach(p=>partir(p,'palabras'));
  });
  if(reduce){$$('[data-anim]').forEach(e=>e.classList.add('visto'));return}
  const io=new IntersectionObserver(es=>es.forEach(en=>{
    const e=en.target;
    if(en.isIntersecting)e.classList.add('visto');
    else if(en.boundingClientRect.top>innerHeight)e.classList.remove('visto'); /* si quedó abajo, se repite al volver */
  }),{rootMargin:'0px 0px -18% 0px'});
  $$('[data-anim]').forEach(e=>io.observe(e));
}

/* ---------- Efectos ligados al scroll ---------- */
function prepararScroll(){
  if(reduce)return;
  const fijos=[];
  const agregar=(el,fn)=>{if(el)fijos.push({el,fn,vis:false})};
  /* posición de un elemento al pasar: 0 cuando asoma abajo, 1 cuando sale arriba */
  const paso=r=>fit(innerHeight-r.top,0,innerHeight+r.height,0,1);
  agregar($('.portada'),(r,el)=>{
    const s=Math.max(0,-r.top);
    el.querySelector('.explora').style.opacity=fit(s,0,180,.9,0);
    el.querySelector('#titulo').style.transform=`translate3d(0,${(s*.35).toFixed(1)}px,0)`;
    el.querySelector('.portada-p').style.transform=`translate3d(0,${(s*.2).toFixed(1)}px,0)`;
  });
  agregar($('.historia-img img'),(r,el)=>{el.style.transform=`scale(${fit(paso(r),0,.7,1.14,1).toFixed(3)})`});
  agregar($('#galImg'),(r,el)=>{el.style.transform=`scale(${fit(paso(r),0,.8,1.12,1).toFixed(3)})`});
  /* Cierre: el fondo se acerca y la retícula se abre desde el centro hasta enmarcar el titular.
     Se mueven directamente el fondo y cada línea (transform y opacity). Antes se cambiaban variables CSS en toda la
     sección, y eso obligaba al navegador a recalcular el estilo de cada letra del titular en cada cuadro: por eso se trababa. */
  const cierre=$('.cierre');
  if(cierre){
    const fondo=cierre.querySelector('.cierre-fondo'),ret=cierre.querySelector('.reticula'),[v1,v2,h1,h2]=ret?[...ret.children]:[],tit=cierre.querySelector('#cTitulo');
    let caja=null; /* posición del titular dentro de la sección: se mide al entrar en pantalla y al cambiar el tamaño, no en cada cuadro */
    const medirCaja=()=>{const r=cierre.getBoundingClientRect(),t=tit.getBoundingClientRect();
      caja={w:r.width,h:r.height,x1:t.left-r.left-24,x2:t.right-r.left+24,y1:t.top-r.top-16,y2:t.bottom-r.top+16}};
    addEventListener('resize',()=>{caja=null});document.fonts?.ready.then(()=>{caja=null});
    agregar(cierre,r=>{
      if(!caja)medirCaja();
      const p=paso(r),g=fit(p,.1,.5,0,1),{w,h,x1,x2,y1,y2}=caja,cx=w/2,cy=h/2;
      fondo.style.transform=`scale(${fit(p,0,.55,1.6,1).toFixed(3)})`;
      if(!ret)return;
      ret.style.opacity=g.toFixed(3);
      v1.style.transform=`translate3d(${(cx+(x1-cx)*g).toFixed(0)}px,0,0)`;v2.style.transform=`translate3d(${(cx+(x2-cx)*g).toFixed(0)}px,0,0)`;
      h1.style.transform=`translate3d(0,${(cy+(y1-cy)*g).toFixed(0)}px,0)`;h2.style.transform=`translate3d(0,${(cy+(y2-cy)*g).toFixed(0)}px,0)`;
    });
  }
  agregar($('#mundo .enfoca svg'),(r,el)=>{el.style.transform=`rotate(${(scrollY*.12).toFixed(1)}deg)`});

  const io=new IntersectionObserver(es=>es.forEach(en=>{const f=fijos.find(x=>x.el===en.target);if(f)f.vis=en.isIntersecting;pedir()}));
  fijos.forEach(f=>io.observe(f.el));
  let pendiente=false;
  /* primero se leen todas las posiciones y después se escribe: leer y escribir intercalado obliga a recalcular el diseño */
  const pintar=()=>{pendiente=false;const L=fijos.filter(f=>f.vis).map(f=>[f,f.el.getBoundingClientRect()]);for(const [f,r] of L)f.fn(r,f.el)};
  const pedir=()=>{if(!pendiente){pendiente=true;requestAnimationFrame(pintar)}};
  addEventListener('scroll',pedir,{passive:true});addEventListener('resize',pedir);addEventListener('hashchange',()=>setTimeout(pedir,60));
}

/* ---------- Texto que gira en menú y botones ---------- */
function prepararGiros(){
  $$('.bar-nav a,.bar-cot,.explora,.historia-t .caja,#heroQuote,.foot-in nav a,.made-links a').forEach(girable);
}

/* ---------- Cambio de página ---------- */
/* Envuelve el cambio de vista en una transición: la página que sale sube y la nueva entra con una cortina. */
export function conTransicion(cambiar){
  if(reduce||!document.startViewTransition||!raiz.classList.contains('listo')){cambiar();return}
  document.startViewTransition(cambiar);
}

export function iniciarAnimaciones(){
  prepararTitular();prepararRevelados();prepararGiros();prepararScroll();
  precarga(()=>raiz.classList.add('listo'));
}
