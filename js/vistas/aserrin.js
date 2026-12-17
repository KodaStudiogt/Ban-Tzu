/* Vista: aserrín y virutas de madera sobre las secciones de taller (.cielo).
   Las partículas no se animan solas: se desplazan y giran al ritmo del scroll, en capas a distinta profundidad,
   y solo se redibujan mientras la sección está en pantalla. Con la página quieta no gastan CPU. */

const COLORES=['#f6e3bf','#ecd0a0','#d9b27c','#c4935c','#a8703f'];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Generador con semilla: el polvo queda igual en cada visita. */
function azar(semilla){let s=semilla>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}

function crearParticulas(r,n){
  const L=[];
  for(let i=0;i<n;i++){
    const z=.25+r()*.75,viruta=r()<.2;
    L.push({x:r(),y:r(),z,viruta,c:COLORES[Math.floor(r()*COLORES.length)],
      t:viruta?5+r()*9:1.2+r()*2.6,      /* tamaño en px */
      a:r()*Math.PI*2,g:(r()-.5)*.006,   /* ángulo y giro por px de scroll */
      o:viruta?.9:.55+r()*.4,d:(r()-.5)*.25}); /* opacidad y deriva lateral */
  }
  return L;
}

function pintar(lienzo,ctx,parts,desde){
  const w=lienzo.clientWidth,h=lienzo.clientHeight,dpr=Math.min(1.25,devicePixelRatio||1);
  if(lienzo.width!==Math.round(w*dpr)||lienzo.height!==Math.round(h*dpr)){lienzo.width=Math.round(w*dpr);lienzo.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  for(const p of parts){
    /* cuanto más cerca (z alto), más rápido sube al bajar la página: efecto de profundidad */
    const y=((p.y*h-desde*p.z*.55)%h+h)%h,x=((p.x*w+desde*p.d*p.z)%w+w)%w,ang=p.a+desde*p.g;
    ctx.globalAlpha=p.o;
    if(p.viruta){
      /* viruta: un rizo de madera, dos arcos con el canto más claro */
      const t=p.t*p.z*1.6;ctx.save();ctx.translate(x,y);ctx.rotate(ang);
      ctx.lineCap='round';ctx.strokeStyle=p.c;ctx.lineWidth=Math.max(1.2,t*.28);
      ctx.beginPath();ctx.arc(0,0,t,.3,Math.PI*1.5);ctx.stroke();
      ctx.strokeStyle='#f8ead0';ctx.lineWidth=Math.max(.6,t*.1);ctx.beginPath();ctx.arc(0,0,t*.82,.6,Math.PI*1.3);ctx.stroke();
      ctx.restore();
    }else{
      ctx.fillStyle=p.c;const t=p.t*(.5+p.z);ctx.fillRect(x,y,t,t*.7);
    }
  }
  ctx.globalAlpha=1;
}

export function iniciarAserrin(){
  document.querySelectorAll('.cielo').forEach((sec,k)=>{
    const lienzo=document.createElement('canvas');lienzo.className='aserrin';lienzo.setAttribute('aria-hidden','true');
    sec.prepend(lienzo);
    const ctx=lienzo.getContext('2d'),area=()=>sec.clientWidth*sec.clientHeight;
    const parts=crearParticulas(azar(7+k*31),Math.round(Math.min(260,Math.max(120,area()/5200))));
    let visible=false,pendiente=false;
    const dibujar=()=>{pendiente=false;if(!visible)return;pintar(lienzo,ctx,parts,reduce?0:scrollY-sec.offsetTop)};
    const pedir=()=>{if(!pendiente&&visible){pendiente=true;requestAnimationFrame(dibujar)}};
    new IntersectionObserver(es=>{visible=es[0].isIntersecting;pedir()}).observe(sec);
    addEventListener('scroll',pedir,{passive:true});addEventListener('resize',pedir);
  });
}
