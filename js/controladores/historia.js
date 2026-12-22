/* Controlador: "Del tablero a tu casa". El closet Zambra en 3D se arma por piezas al llegar (estructura, puertas y
   cajones), abre las puertas para enseñar el interior y las vuelve a cerrar. Mientras se baja, gira despacio.
   Tocarlo abre o cierra las puertas. Se monta hasta que está por verse y con la página quieta no gasta CPU. */

import {$,$$} from '../vistas/dom.js';
import {mount,alVer,toggleDoors,aplicar} from '../vistas/motor3d.js';
import {P} from '../modelos/catalogo.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Desde dónde entra cada pieza: los costados llegan de su lado y lo demás baja desde arriba. */
function prepararPiezas(el){
  [...el.children].forEach((c,j)=>{
    const x=parseFloat(c.style.transform.slice(12))||0,lado=c.classList.contains('bx')&&Math.abs(x)>30;
    c.style.setProperty('--j',j);
    c.style.setProperty('--dx',lado?Math.sign(x)*90+'px':'0px');
    c.style.setProperty('--dy',lado?'0px':'-80px');
  });
}

export function iniciarHistoria(){
  const caja=$('#histMueble');if(!caja)return;
  const stage=$('.stage',caja),p=P.find(x=>x.id==='zambra');
  let m=null,relojes=[],visible=false,pendiente=false;
  const parar=()=>{relojes.forEach(clearTimeout);relojes=[]};
  const girar=()=>{
    pendiente=false;if(!m||!visible||reduce)return;
    const r=caja.getBoundingClientRect(),t=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));
    m.ry=34-t*62;aplicar(m);
  };
  const pedir=()=>{if(!pendiente&&visible){pendiente=true;requestAnimationFrame(girar)}};
  const armar=()=>{
    if(!m||m.el.classList.contains('armar'))return;
    m.el.classList.add('armar');
    if(!reduce)relojes=[setTimeout(()=>toggleDoors(m,true),1900),setTimeout(()=>toggleDoors(m,false),4600)];
  };
  alVer(caja,()=>{
    m=mount(stage,p.m,{...p.o,door:p.door,static:true,ry:reduce?28:34,k:.95});
    prepararPiezas(m.el);girar();
    /* se arma cuando ya se ve buena parte; si vuelve a quedar abajo de la pantalla, se repite al regresar */
    new IntersectionObserver(es=>{
      const e=es[es.length-1];
      if(e.intersectionRatio>=.55)armar();
      else if(!e.isIntersecting&&e.boundingClientRect.top>0){parar();toggleDoors(m,false);m.el.classList.remove('armar')}
    },{threshold:[0,.55]}).observe(caja);
  });
  new IntersectionObserver(es=>{visible=es[es.length-1].isIntersecting;pedir()}).observe(caja);
  addEventListener('scroll',pedir,{passive:true});addEventListener('resize',pedir);
  caja.onclick=()=>{if(!m)return;parar();armar();parar();toggleDoors(m)};
}
