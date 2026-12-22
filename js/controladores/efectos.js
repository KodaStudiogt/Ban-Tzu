/* Controlador: sombra de la barra al bajar y videos de fábrica.
   Los videos de Facebook e Instagram se cargan al tocar el botón de reproducir: así no pesan hasta que alguien los quiere ver. */

import {$,$$} from '../vistas/dom.js';
import {hayWhatsApp,enlaceCotizar,canalCotizar} from '../modelos/contacto.js';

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
/* Botones de contacto: WhatsApp solo aparece cuando hay número (js/config/app.js); "Cotizar" va al canal disponible. */
function contacto(){
  $$('[data-cotizar]').forEach(a=>{a.href=enlaceCotizar()});
  $$('[data-canal]').forEach(e=>{e.textContent=canalCotizar});
  if(hayWhatsApp)$$('[data-wa]').forEach(a=>{a.href=enlaceCotizar();a.hidden=false});
}
/* Aviso de almacenamiento: barra delgada abajo. Se muestra una vez y recuerda que ya se vio; mientras está, lo que vive
   en el borde inferior (burbujas, textos de la portada, mapa de la galería) sube con la variable --aviso. */
function aviso(){
  const n=$('#notice');if(!n)return;
  try{if(localStorage.getItem('bt_notice'))return}catch(e){}
  n.hidden=false;
  const alto=()=>document.documentElement.style.setProperty('--aviso',n.hidden?'0px':n.offsetHeight+'px');
  alto();new ResizeObserver(alto).observe(n); // también cambia cuando llega la tipografía
  $('#noticeOk').addEventListener('click',()=>{try{localStorage.setItem('bt_notice','1')}catch(e){}n.hidden=true;alto()});
}
export function iniciarEfectos(){
  videos();contacto();aviso();
  /* Sombra de la barra al bajar. Con un vigía de 8 px arriba en lugar de leer scrollY en cada evento de scroll:
     leerlo obliga al navegador a recalcular estilos en cada cuadro mientras la página se mueve. */
  const bar=$('#bar'),vigia=document.createElement('div');
  vigia.setAttribute('aria-hidden','true');vigia.style.cssText='position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
  document.body.prepend(vigia);
  new IntersectionObserver(([e])=>bar.classList.toggle('scrolled',!e.isIntersecting)).observe(vigia);
}
