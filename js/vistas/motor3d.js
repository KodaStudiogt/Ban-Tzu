/* Vista: motor 3D de muebles con CSS puro (cajas, modelos, rotación y sombreado). Sin librerías.
   Muebles reales de Bán-Tzu: cuerpo, puertas que abren (--door) y cajones que salen. */
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};

let _i=0,HH=0;
function B(w,h,d,x,y,z,m){
  const F=[['f',w,h,`translateZ(${d/2}px)`],['k',w,h,`rotateY(180deg) translateZ(${d/2}px)`],
    ['r',d,h,`rotateY(90deg) translateZ(${w/2}px)`],['l',d,h,`rotateY(-90deg) translateZ(${w/2}px)`],
    ['t',w,d,`rotateX(90deg) translateZ(${h/2}px)`]];
  /* Sin cara de abajo: la cámara siempre mira desde arriba (rx entre -55 y -4), así que nunca se ve y son menos capas que pintar. */
  return `<div class="bx m-${m}" style="--i:${_i++};transform:translate3d(${x}px,${-(y-HH/2)}px,${z}px)">`+
    F.map(([c,fw,fh,t])=>`<i class="fc ${c}" style="width:${fw}px;height:${fh}px;margin:${-fh/2}px 0 0 ${-fw/2}px;transform:${t}"></i>`).join('')+`</div>`;
}
const G=(x,z,a,inner)=>`<div class="gp" style="transform:translate3d(${x}px,0,${z}px) rotateY(${a}deg)${a===180?';--f:var(--pk);--k:var(--pf);--r:var(--pl);--l:var(--pr)':''}">${inner}</div>`;
const SH=(w,d)=>`<i class="shd" style="width:${w}px;height:${d}px;margin:${-d/2}px 0 0 ${-w/2}px;transform:rotateX(90deg) translateZ(${-HH/2-.5}px)"></i>`;
/* ---- Muebles reales de Ban-Tzu: cuerpo + puertas que abren + cajones que salen ---- */
const T=3;
/* puerta con bisagra: x0 = posición de la bisagra, hing = 'L' o 'R'. Se abre con la variable --door (0 cerrada, 1 abierta). */
const DOOR=(w,h,x0,y,zd,hing,ins=1,raise=1)=>{
  const cx=hing==='L'?w/2:-w/2,dir=hing==='L'?-1:1,kx=hing==='L'?w-5:-(w-5);
  const iw=ins===2?Math.max(5,(w-12)*.36):Math.max(6,w-14),ix=ins===2?cx+(hing==='L'?1:-1)*(w-12-iw)/2:cx;
  return `<div class="gp dr" style="--dir:${dir};transform:translate3d(${x0}px,0,${zd}px) rotateY(calc(var(--door)*var(--dir)*var(--abre,104deg)))">`+
    B(w-.8,h,3,cx,y,0,'w')+(raise&&w>12&&h>14?B(w-6,h-7,1.5,cx,y,2,'p'):'')+
    (ins?B(iw,Math.max(6,h-16),1.2,ix,y,3,'o'):'')+B(2.4,Math.min(14,h*.3),2.4,kx,y,3.8,'k')+`</div>`;
};
const DRAW=(w,h,x,y,zf,depth)=>`<div class="gp dw" style="transform:translateZ(calc(var(--door)*16px))">`+
  B(w-.6,h,3,x,y,zf,'p')+B(Math.min(14,w*.4),2.2,2.4,x,y,zf+2.2,'k')+B(w-6,h-3,depth,x,y,zf-depth/2-1,'w')+`</div>`;
/* fila de puertas repartidas entre a y b; las del lado izquierdo abren desde la izquierda y las del derecho desde la derecha */
const ROW=(a,b,k,h,y,zd,ins=1)=>{let s='';const w=(b-a)/k;for(let i=0;i<k;i++){const l=a+i*w,hg=(l+w/2)<0?'L':'R';s+=DOOR(w,h,hg==='L'?l:l+w,y,zd,hg,ins)}return s};
const SHELL=(W,H,D,y0)=>B(T,H,D,-W/2+T/2,y0+H/2,0,'w')+B(T,H,D,W/2-T/2,y0+H/2,0,'w')+B(W,T,D+3,0,y0+H-T/2,1,'w')+B(W-2*T,T,D-2,0,y0+T/2,0,'w')+B(W-2*T,H-2*T,2,0,y0+H/2,-D/2+1,'d');

function wardrobe(o){
  const W=o.W||120,H=o.H||190,D=o.D||52,n=o.n||2,nd=o.dr||0,y0=7,z0=D/2,inW=W-2*T,nt=o.top||n,ins=o.strip?2:1;
  const topH=H>=170?46:0,lowH=H-topH-T;HH=H+16;_i=0;
  let h=SH(W+20,D+30)+B(W-8,y0,D-8,0,y0/2,0,'d')+SHELL(W,H,D,y0)+B(W+6,5,D+6,0,y0+H+2.5,0,'w');
  if(topH)h+=B(inW,2,D-6,0,y0+H-topH-T,-2,'w');
  h+=B(inW,1.6,1.6,0,y0+H-topH-18,-4,'k');
  const reg=nd?[[-W/2+T,-30],[30,W/2-T]]:[[-W/2+T,W/2-T]];
  reg.forEach(([a,b])=>{h+=ROW(a,b,n/reg.length,lowH-T,y0+T+(lowH-T)/2,z0+1.5,ins)});
  if(topH)h+=ROW(-W/2+T,W/2-T,nt,topH-2,y0+H-T-(topH-2)/2-1,z0+1.5,0);
  if(nd){
    for(let i=0;i<nd;i++)h+=DRAW(58,17,0,y0+T+9+i*19,z0+1.5,D-10);
    const base=T+nd*19+2,hc=lowH-base;
    if(hc>20){const yc=y0+base+hc/2;h+=B(58,hc,3,0,yc,z0+1.5,'w')+B(46,hc-14,1.2,0,yc,z0+3.1,'o')}
  }
  return{R:H+22,W:W+6,D:D+6,H:HH,html:h};
}
function alacena(o){
  const W=90,y0=7,D=48,H1=84,Hu=118;HH=y0+H1+Hu+14;_i=0;
  let h=SH(W+20,D+30)+B(W-8,y0,D-8,0,y0/2,0,'d')+SHELL(W,H1,D,y0)+
    B(W+4,3,D+4,0,y0+H1+1.5,2,'w')+DRAW(W/2-T-1,13,-W/4,y0+H1-T-7,D/2+1.5,D-10)+DRAW(W/2-T-1,13,W/4,y0+H1-T-7,D/2+1.5,D-10)+
    ROW(-W/2+T,W/2-T,2,H1-T-16,y0+T+(H1-T-16)/2,D/2+1.5);
  const yu=y0+H1+3,Du=D-14,hw=W/2;
  h+=SHELL(W,Hu,Du,yu)+B(W+6,5,Du+4,0,yu+Hu+2.5,0,'w');
  /* columna izquierda: nicho abierto con microondas y celosía arriba */
  h+=B(2,Hu-2*T,Du-4,0,yu+Hu/2,0,'w')+B(hw-2*T,2,Du-6,-hw/2,yu+T+52,-1,'w');
  h+=B(34,26,26,-hw/2,yu+T+13+2,-3,'d')+B(25,18,1,-hw/2-3,yu+T+15,Du/2-9,'v')+B(5,18,1.2,-hw/2+9,yu+T+15,Du/2-8.6,'k');
  for(let i=0;i<6;i++){h+=B(1.4,Hu-T-62,1.4,-hw+T+5+i*6.5,yu+Hu-T-(Hu-T-62)/2-2,Du/2-3,'p')}
  for(let i=0;i<3;i++)h+=B(hw-2*T,1.4,1.4,-hw/2,yu+Hu-T-8-i*14,Du/2-3,'p');
  /* columna derecha: una sola puerta alta de vidrio con marco */
  h+=DOOR(hw-T,Hu-T,W/2-T,yu+Hu/2,Du/2+1.5,'R');
  return{R:222,W:W+6,D:D+6,H:HH,html:h};
}
function trinchante(o){
  const W=132,y0=7,D=44,H1=82,Hh=104,Dh=30,niche=o.hutch!=='full',nl=o.low||4;HH=y0+H1+Hh+16;_i=0;
  let h=SH(W+20,D+30)+B(W-8,y0,D-8,0,y0/2,0,'d')+SHELL(W,H1,D,y0)+B(W+6,3,D+6,0,y0+H1+1.5,2,'w');
  for(let i=0;i<4;i++)h+=DRAW((W-2*T)/4-.5,13,-W/2+T+((W-2*T)/4)*(i+.5),y0+H1-T-7,D/2+1.5,D-10);
  h+=ROW(-W/2+T,W/2-T,nl,H1-T-16,y0+T+(H1-T-16)/2,D/2+1.5);
  const y2=y0+H1+3,Wh=W-14;
  h+=SHELL(Wh,Hh,Dh,y2)+B(Wh+6,5,Dh+4,0,y2+Hh+2.5,0,'w')+B(Wh-2*T,2,Dh-6,0,y2+Hh*.42,-1,'w');
  if(niche){
    /* franja luminosa abajo y cuatro puertas talladas arriba */
    const hn=Hh*.42-T;
    h+=B(Wh-2*T,hn,1,0,y2+T+hn/2,-Dh/2+3,'m')+B(Wh-2*T-8,2.4,Dh-10,0,y2+Hh*.42-3,-1,'l')+B(Wh-2*T,2,Dh-6,0,y2+T+1,-1,'w');
    h+=ROW(-Wh/2+T,Wh/2-T,4,Hh*.58-T,y2+Hh*.42+(Hh*.58-T)/2,Dh/2+1.5);
  }else h+=ROW(-Wh/2+T,Wh/2-T,4,Hh-T,y2+Hh/2,Dh/2+1.5);
  return{R:196,W:W+6,D:D+6,H:HH,html:h};
}
function tocador(o){
  const W=112,y0=7,D=42,H=74;HH=y0+H+90;_i=0;
  let h=SH(W+20,D+30)+B(W+4,4,D+4,0,y0+H-2,2,'w');
  [-1,1].forEach(s=>{
    h+=B(T,H-4,D-4,s*(W/2-T/2),y0+(H-4)/2,0,'w')+B(T,H-4,D-4,s*(W/2-34),y0+(H-4)/2,0,'w')+B(34,T,D-4,s*(W/2-17),y0+T/2,0,'w');
    for(let i=0;i<3;i++)h+=DRAW(30,19,s*(W/2-17.5),y0+11+i*21,D/2-1,D-12);
  });
  h+=B(W-2*34,H-4,2,0,y0+(H-4)/2,-D/2+3,'w')+B(W-2*34,6,D-8,0,y0+H-8,0,'w');
  const mh=84,my=y0+H+mh/2+2;
  h+=B(W-6,mh,4,0,my,-D/2+4,'w')+B(W-18,mh-14,1.4,0,my,-D/2+6.4,'m');
  for(let i=0;i<8;i++)h+=B(4.5,4.5,4.5,-W/2+12+i*(W-24)/7,my+mh/2-4,-D/2+8,'l');
  for(let i=0;i<4;i++)h+=B(4.5,4.5,4.5,-W/2+7,my-mh/2+10+i*18,-D/2+8,'l')+B(4.5,4.5,4.5,W/2-7,my-mh/2+10+i*18,-D/2+8,'l');
  return{R:176,W:W+6,D:D+6,H:HH,html:h};
}
const MODELS={ropero:wardrobe,alacena,trinchante,tocador};

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Modo liviano para celulares modestos (pocos núcleos o poca memoria, ahorro de datos o menos movimiento):
   la vitrina gira a 30 cuadros por segundo en vez de 60 y las caras se pintan sin texturas ni bordes (ver escena3d.css). */
const nav=navigator,lite=reduce||(nav.hardwareConcurrency||8)<=4||(nav.deviceMemory||8)<=4||!!(nav.connection&&nav.connection.saveData);
if(lite)document.documentElement.classList.add('lite');
const M=new Set();
const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.target.__m)e.target.__m.vis=e.isIntersecting});despertar()},{rootMargin:'160px'});

function setMat(el,o){
  const f=o.fab||'#e6dccb';
  el.style.setProperty('--wood',o.wood||'#4a2c24');el.style.setProperty('--fab',f);
  el.style.setProperty('--fab2',mix(f,'#ffffff',.2));el.style.setProperty('--dark','#1c100c');el.dataset.door=o.door||'m';
}
function mount(stage,key,o={}){
  if(stage.__m){M.delete(stage.__m);stage.__m.el.remove()}
  const def=MODELS[key](o);
  const el=document.createElement('div');el.className='mdl'+(o.build?' build':'');el.innerHTML=def.html;setMat(el,o);
  stage.appendChild(el);
  const ry0=o.ry??(20+Math.random()*60);
  const m={el,stage,R:def.R,W:def.W,D:def.D,H:def.H,uses:def.uses||'wo',k:o.k||.86,ry:ry0,rest:ry0,rx:o.rx??-20,rxT:-20,tx:ry0,pop:0,sx:o.sx||1,relief:!!o.relief,speed:o.speed??.35,hover:false,drag:false,vis:false,static:!!o.static,done:false,sc:null};
  stage.__m=m;M.add(m);io.observe(stage);despertar();return m;
}
/* Encuadre: escala para que el mueble entero quepa en su escenario, gire hacia donde gire.
   De frente ocupa su ancho; al girar, hasta la diagonal de su planta. Visto desde arriba (rx), a la altura se suma
   la profundidad que asoma por encima. Se toma el peor caso y un margen por la perspectiva y el acercamiento al pasar el mouse. */
function encuadre(m,w,h){
  const W=(m.W||m.R*.7)*m.sx,D=m.D||m.R*.3,H=m.H||m.R,planta=Math.hypot(W,D);
  const a=Math.min(40,Math.abs(m.rx)+8)*Math.PI/180,alto=H*Math.cos(a)+planta*Math.sin(a);
  /* a lo ancho, más margen: las puertas abiertas sobresalen a los lados */
  const zoom=m.relief?1.12:1;
  return Math.min(w*m.k/(planta*1.2*zoom),h*m.k/(alto*1.08*zoom));
}
function apply(m){
  if(m.sc==null){const w=m.stage.clientWidth,h=m.stage.clientHeight;if(!w||!h)return;m.sc=encuadre(m,w,h);m.stage.style.perspective=Math.max(w,h)*3.2+'px'}
  const ry=m.ry;
  m.el.style.transform=`translate3d(0,${(-16*m.pop).toFixed(1)}px,${(110*m.pop).toFixed(1)}px) scale(${m.sc}) rotateX(${m.rx}deg) rotateY(${ry}deg) scale3d(${m.sx},1,1)`;
  /* Sombreado por cara. Se redondea a pasos de 0.04 y solo se escribe si cambió: cambiar estas variables obliga a repintar
     todas las caras, así que hacerlo en cada cuadro era lo que más trababa la página. */
  const dk=a=>{const p=(a+ry)*Math.PI/180,lit=-.45*Math.sin(p)+.9*Math.cos(p);return(Math.round(11.5*(1-Math.min(1,Math.max(0,(lit+.2)/1.1))))*.04).toFixed(2)};
  const sh=[dk(0),dk(90),dk(180),dk(270)];
  if(!m.sh||sh.some((v,i)=>v!==m.sh[i])){const s=m.el.style;['--pf','--pr','--pk','--pl'].forEach((k,i)=>s.setProperty(k,sh[i]));m.sh=sh}
  if(m.static)m.done=true;
}
/* Ciclo de animación. Solo corre mientras algún mueble visible se está moviendo; cuando todos quedan quietos se duerme
   y deja el CPU libre. Lo despiertan el puntero, el teclado, el tamaño de la ventana y los muebles nuevos. */
let impar=false,corriendo=false;
function despertar(){if(!corriendo){corriendo=true;requestAnimationFrame(tick)}}
function tick(){
  impar=!impar;
  if(lite&&impar){requestAnimationFrame(tick);return}
  const paso=lite?2:1;let trabajo=false;
  for(const m of M){
    if(!m.el.isConnected){M.delete(m);continue}
    if(!m.vis)continue;
    const pendiente=!m.applied||m.sc==null;
    if(m.static){if(!m.done){apply(m);trabajo=true}continue}
    if(m.relief){
      const ty=m.hover?m.tx:m.rest,tx=m.hover?m.rxT:-20,tp=m.hover?1:0;
      const d=Math.abs(ty-m.ry)+Math.abs(tx-m.rx)+Math.abs(tp-m.pop);
      if(d<.02&&!pendiente)continue;
      const a=.13*paso;m.ry+=(ty-m.ry)*a;m.rx+=(tx-m.rx)*a;m.pop+=(tp-m.pop)*a;m.applied=true;apply(m);trabajo=true;continue;
    }
    let cambio=pendiente||m.drag;
    if(m.hover){const d=Math.abs(m.tx-m.ry)+Math.abs(m.rxT-m.rx);if(d>.02){m.ry+=(m.tx-m.ry)*.1*paso;m.rx+=(m.rxT-m.rx)*.1*paso;cambio=true}}
    else if(!m.drag){
      if(!reduce&&m.speed){m.ry+=m.speed*paso;cambio=true}
      if(Math.abs(-20-m.rx)>.02){m.rx+=(-20-m.rx)*.05*paso;cambio=true}
    }
    if(cambio){m.applied=true;apply(m);trabajo=true}
  }
  if(trabajo)requestAnimationFrame(tick);else corriendo=false;
}
['pointermove','pointerdown','pointerup','pointerover','pointerout','keydown','focusin','focusout','wheel','touchmove'].forEach(t=>addEventListener(t,despertar,{passive:true,capture:true}));
addEventListener('resize',()=>{M.forEach(m=>{m.sc=null;m.done=false;m.applied=false});despertar()});
function follow(target,m,span){
  target.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){m.hover=true;m.base=m.relief?m.rest:m.ry}});
  target.addEventListener('pointermove',e=>{if(!m.hover)return;const r=target.getBoundingClientRect();
    m.tx=m.base+((e.clientX-r.left)/r.width-.5)*span;m.rxT=-20+((e.clientY-r.top)/r.height-.5)*-20});
  target.addEventListener('pointerleave',()=>{m.hover=false});
  if(m.relief){target.addEventListener('focus',()=>{m.hover=true;m.tx=m.rest;m.rxT=-26});target.addEventListener('blur',()=>{m.hover=false})}
}

/* Llama fn una sola vez, cuando el elemento está por entrar a la pantalla. Así los muebles del catálogo
   se arman al ir bajando, y no todos de golpe al abrir la página. */
const pendientes=new Map();
const ioLazy=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const fn=pendientes.get(e.target);
  pendientes.delete(e.target);ioLazy.unobserve(e.target);if(fn)fn()}),{rootMargin:'300px'});
function alVer(el,fn){pendientes.set(el,fn);ioLazy.observe(el)}

/* Abre o cierra las puertas y cajones de un mueble. */
function toggleDoors(m,force){if(!m)return false;const on=force??!m.el.classList.contains('open');m.el.classList.toggle('open',on);return on}

export {M,mount,follow,setMat,alVer,lite,toggleDoors,despertar,apply as aplicar};
