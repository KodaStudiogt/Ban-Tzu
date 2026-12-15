/* Controlador: animaciones de la página (aparecer al bajar, sombra de la barra) y videos de fábrica.
   Los videos de Facebook e Instagram se cargan al tocar el botón de reproducir: así no pesan hasta que alguien los quiere ver. */

import {$,$$} from '../vistas/dom.js';

function aparecerAlBajar(){
  const els=$$('.inv-head,.cardp,.how h2,.steps li,.made-in>*,.vid,.foot>*');
  els.forEach((e,i)=>{e.classList.add('rv');e.style.setProperty('--d',((i%6)*70)+'ms')});
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('shown');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  els.forEach(e=>io.observe(e));
}
function videos(){
  $$('.vid').forEach(v=>{
    const poster=v.querySelector('.vid-poster');
    poster.addEventListener('click',()=>{
      if(v.dataset.on)return;v.dataset.on=1;
      const f=document.createElement('iframe');
      f.src=v.dataset.src;f.title=v.dataset.title;f.loading='lazy';
      f.allow='autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';f.allowFullscreen=true;
      poster.replaceWith(f);
    });
  });
}
/* Aviso de almacenamiento: se muestra una vez y recuerda que ya se vio. */
function aviso(){
  const n=$('#notice');if(!n)return;
  try{if(localStorage.getItem('bt_notice'))return}catch(e){}
  n.hidden=false;
  $('#noticeOk').addEventListener('click',()=>{try{localStorage.setItem('bt_notice','1')}catch(e){}n.hidden=true});
}
export function iniciarEfectos(){
  aparecerAlBajar();videos();aviso();
  const bar=$('#bar');addEventListener('scroll',()=>bar.classList.toggle('scrolled',scrollY>8),{passive:true});
}
