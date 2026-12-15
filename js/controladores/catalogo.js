/* Controlador: "Nuestra sala" (carrusel con filtros por sección). Se arma una vez al iniciar; los muebles 3D se montan al ir viéndolos. */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarFiltros,pintarCatalogo,aplicarFiltro,refrescarTarjetas} from '../vistas/catalogo.js';
import {Store} from '../modelos/almacen.js';
import {abrirProducto} from './producto.js';

let listo=false;

function elegir(filtro){
  estado.filtro=filtro;pintarFiltros(filtro);aplicarFiltro(filtro);
  $$('#chips .chip').forEach(b=>b.onclick=()=>elegir(b.dataset.k));
}
/* Repinta precios, sellos y existencias de las tarjetas sin volver a armar los muebles 3D. */
export const actualizarCatalogo=()=>{if(listo)refrescarTarjetas(Store.stock)};
export const actualizarStockCatalogo=actualizarCatalogo;

export function iniciarCatalogo(){
  const rail=$('#rail');let moved=0;
  pintarFiltros(estado.filtro);$$('#chips .chip').forEach(b=>b.onclick=()=>elegir(b.dataset.k));
  pintarCatalogo(Store.stock).forEach(({card,p})=>{
    card.onclick=()=>{if(moved>6){moved=0;return}abrirProducto(p)};
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrirProducto(p)}};
  });
  /* arrastrar con el mouse */
  let dn=false,sx=0,sl=0;
  rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dn=true;sx=e.clientX;sl=rail.scrollLeft;moved=0});
  addEventListener('pointermove',e=>{if(!dn)return;const d=e.clientX-sx;moved=Math.max(moved,Math.abs(d));if(moved>6)rail.classList.add('drag');rail.scrollLeft=sl-d});
  addEventListener('pointerup',()=>{if(dn){dn=false;rail.classList.remove('drag')}});
  const paso=()=>($('.cardp:not([hidden])')?.offsetWidth||320)*1.2;
  $('#rPrev').onclick=()=>rail.scrollBy({left:-paso(),behavior:'smooth'});
  $('#rNext').onclick=()=>rail.scrollBy({left:paso(),behavior:'smooth'});
  rail.addEventListener('keydown',e=>{if(e.key==='ArrowRight')rail.scrollBy({left:paso(),behavior:'smooth'});if(e.key==='ArrowLeft')rail.scrollBy({left:-paso(),behavior:'smooth'})});
  listo=true;
}
