/* Vista: motor 3D de muebles con CSS puro (cajas, modelos, rotación y sombreado). Sin librerías. */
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
const chair=()=>B(40,5,40,0,42,0,'f')+[[-17,-17],[17,-17],[-17,17],[17,17]].map(([x,z])=>B(4,40,4,x,20,z,'w')).join('')+B(40,38,4,0,64,-18,'w');

const MODELS={
 sofa(){HH=84;_i=0;return{R:240,uses:'wf',html:SH(230,120)+
  [[-88,-34],[88,-34],[-88,34],[88,34]].map(([x,z])=>B(8,10,8,x,5,z,'w')).join('')+
  B(200,22,84,0,21,0,'f')+B(200,42,20,0,53,-32,'f')+B(20,40,84,-90,30,0,'f')+B(20,40,84,90,30,0,'f')+
  B(76,14,62,-40,39,8,'g')+B(76,14,62,40,39,8,'g')+B(76,30,12,-40,57,-18,'g')+B(76,30,12,40,57,-18,'g')}},
 esq(){HH=84;_i=0;return{R:270,uses:'wf',html:SH(260,200)+
  [[-88,-34],[88,-34],[-88,34]].map(([x,z])=>B(8,10,8,x,5,z,'w')).join('')+B(8,10,8,98,5,100,'w')+B(8,10,8,30,5,100,'w')+
  B(200,22,84,0,21,0,'f')+B(200,42,20,0,53,-32,'f')+B(20,40,84,-90,30,0,'f')+
  B(80,22,60,60,21,72,'f')+B(80,40,6,60,31,102,'f')+B(76,14,62,-40,39,8,'g')+B(66,14,50,60,39,72,'g')+B(76,14,62,40,39,8,'g')+
  B(76,30,12,-40,57,-18,'g')+B(76,30,12,40,57,-18,'g')}},
 centro(){HH=46;_i=0;return{R:160,uses:'w',html:SH(150,100)+
  [[-50,-26],[50,-26],[-50,26],[50,26]].map(([x,z])=>B(8,38,8,x,19,z,'w')).join('')+B(120,6,70,0,41,0,'w')+B(96,4,48,0,12,0,'w')}},
 mesa(o={}){HH=92;_i=0;const n=o.six?[-70,0,70]:[-45,45];
  return{R:270,uses:'wf',html:SH(260,230)+
  [[-92,-45],[92,-45],[-92,45],[92,45]].map(([x,z])=>B(12,72,12,x,36,z,'w')).join('')+B(210,8,110,0,76,0,'w')+B(150,6,70,0,66,0,'w')+
  n.map(x=>G(x,-76,0,chair())+G(x,76,180,chair())).join('')}},
 cama(){HH=96;_i=0;return{R:270,uses:'wf',html:SH(210,250)+
  [[-80,-100],[80,-100],[-80,100],[80,100]].map(([x,z])=>B(10,10,10,x,5,z,'w')).join('')+
  B(176,18,216,0,19,0,'w')+B(166,20,200,0,38,6,'f')+B(180,80,10,0,50,-108,'w')+B(180,30,8,0,25,108,'w')+
  B(168,6,120,0,51,38,'g')+B(56,10,34,-40,53,-82,'g')+B(56,10,34,40,53,-82,'g')}},
 ropero(){HH=196;_i=0;return{R:230,uses:'w',html:SH(150,80)+
  B(112,4,46,0,2,0,'d')+B(120,180,52,0,94,0,'w')+B(128,8,58,0,188,0,'w')+B(2,172,2,0,94,27,'d')+B(3,22,3,-9,94,28,'d')+B(3,22,3,9,94,28,'d')}},
 escr(){HH=130;_i=0;return{R:240,uses:'w',html:SH(230,120)+
  B(190,6,84,0,78,0,'w')+B(54,72,76,-68,36,0,'w')+B(8,72,76,92,36,0,'w')+
  B(46,1.5,1.5,-68,26,38.5,'d')+B(46,1.5,1.5,-68,50,38.5,'d')+B(12,3,2,-68,14,39,'d')+B(12,3,2,-68,38,39,'d')+B(12,3,2,-68,62,39,'d')+
  B(8,18,8,20,90,-22,'d')+B(76,44,4,20,122,-22,'d')+B(40,2,26,20,82,10,'d')}},
 silla(){HH=112;_i=0;return{R:160,uses:'f',html:SH(90,90)+
  B(60,4,8,0,6,0,'d')+B(8,4,60,0,6,0,'d')+B(7,26,7,0,21,0,'d')+B(52,8,50,0,38,0,'f')+B(48,46,7,0,70,-22,'f')+B(30,14,6,0,100,-22,'f')+
  B(4,22,34,-30,52,0,'d')+B(4,22,34,30,52,0,'d')+B(8,3,30,-30,64,0,'d')+B(8,3,30,30,64,0,'d')}},
};

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Modo liviano para celulares modestos (pocos núcleos o poca memoria, ahorro de datos o menos movimiento):
   la vitrina gira a 30 cuadros por segundo en vez de 60 y las caras se pintan sin texturas ni bordes (ver escena3d.css). */
const nav=navigator,lite=reduce||(nav.hardwareConcurrency||8)<=4||(nav.deviceMemory||8)<=4||!!(nav.connection&&nav.connection.saveData);
if(lite)document.documentElement.classList.add('lite');
const M=new Set();
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.target.__m)e.target.__m.vis=e.isIntersecting}),{rootMargin:'160px'});

function setMat(el,o){
  const f=o.fab||'#e6dccb';
  el.style.setProperty('--wood',o.wood||'#a8703f');el.style.setProperty('--fab',f);
  el.style.setProperty('--fab2',mix(f,'#ffffff',.2));el.style.setProperty('--dark','#241713');
}
function mount(stage,key,o={}){
  if(stage.__m){M.delete(stage.__m);stage.__m.el.remove()}
  const def=MODELS[key](o);
  const el=document.createElement('div');el.className='mdl'+(o.build?' build':'');el.innerHTML=def.html;setMat(el,o);
  stage.appendChild(el);
  const ry0=o.ry??(20+Math.random()*60);
  const m={el,stage,R:def.R,uses:def.uses,k:o.k||.62,ry:ry0,rest:ry0,rx:o.rx??-20,rxT:-20,tx:ry0,pop:0,sx:o.sx||1,relief:!!o.relief,speed:o.speed??.35,hover:false,drag:false,vis:false,static:!!o.static,done:false,sc:null};
  stage.__m=m;M.add(m);io.observe(stage);return m;
}
function apply(m){
  if(m.sc==null){const w=m.stage.clientWidth,h=m.stage.clientHeight;if(!w||!h)return;m.sc=Math.min(w,h)*m.k/m.R;m.stage.style.perspective=Math.max(w,h)*3.2+'px'}
  const ry=m.ry;
  m.el.style.transform=`translate3d(0,${(-16*m.pop).toFixed(1)}px,${(110*m.pop).toFixed(1)}px) scale(${m.sc}) rotateX(${m.rx}deg) rotateY(${ry}deg) scale3d(${m.sx},1,1)`;
  /* Sombreado por cara. Se redondea a pasos de 0.04 y solo se escribe si cambió: cambiar estas variables obliga a repintar
     todas las caras, así que hacerlo en cada cuadro era lo que más trababa la página. */
  const dk=a=>{const p=(a+ry)*Math.PI/180,lit=-.45*Math.sin(p)+.9*Math.cos(p);return(Math.round(11.5*(1-Math.min(1,Math.max(0,(lit+.2)/1.1))))*.04).toFixed(2)};
  const sh=[dk(0),dk(90),dk(180),dk(270)];
  if(!m.sh||sh.some((v,i)=>v!==m.sh[i])){const s=m.el.style;['--pf','--pr','--pk','--pl'].forEach((k,i)=>s.setProperty(k,sh[i]));m.sh=sh}
  if(m.static)m.done=true;
}
let impar=false;
(function tick(){
  impar=!impar;
  if(lite&&impar){requestAnimationFrame(tick);return}
  const paso=lite?2:1;
  for(const m of M){
    if(!m.el.isConnected){M.delete(m);continue}
    if(!m.vis)continue;
    if(m.static){if(!m.done)apply(m);continue}
    if(m.relief){
      const ty=m.hover?m.tx:m.rest,tx=m.hover?m.rxT:-20,tp=m.hover?1:0;
      const d=Math.abs(ty-m.ry)+Math.abs(tx-m.rx)+Math.abs(tp-m.pop);
      if(d<.02&&m.applied&&!m.hover)continue;
      const a=.13*paso;m.ry+=(ty-m.ry)*a;m.rx+=(tx-m.rx)*a;m.pop+=(tp-m.pop)*a;m.applied=true;apply(m);continue;
    }
    if(m.hover){m.ry+=(m.tx-m.ry)*.1*paso;m.rx+=(m.rxT-m.rx)*.1*paso}
    else if(!m.drag){if(!reduce)m.ry+=m.speed*paso;m.rx+=(-20-m.rx)*.05*paso}
    apply(m);
  }
  requestAnimationFrame(tick);
})();
addEventListener('resize',()=>M.forEach(m=>{m.sc=null;m.done=false;m.applied=false}));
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

export {M,mount,follow,setMat,alVer,lite};
