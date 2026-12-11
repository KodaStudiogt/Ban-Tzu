/* Controlador: filtros por sección y carrusel del inventario (clic, teclado y arrastre con mouse). */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarFiltros,pintarCarrusel,aplicarFiltro,refrescarStock,anchoPaso} from '../vistas/inventario.js';
import {Store} from '../modelos/almacen.js';
import {abrirProducto} from './producto.js';

function mostrarFiltros(){
  pintarFiltros(estado.filtro);
  $$('#chips .chip').forEach(b=>b.onclick=()=>{estado.filtro=b.dataset.k;mostrarFiltros();aplicarFiltro(estado.filtro)});
}
export const actualizarStockCarrusel=()=>refrescarStock(Store.stock);

export function iniciarInventario(){
  mostrarFiltros();
  const rail=$('#rail');let moved=0;
  pintarCarrusel(Store.stock).forEach(({card,p})=>{
    card.onclick=()=>{if(moved>6){moved=0;return}abrirProducto(p)};
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrirProducto(p)}};
  });
  /* arrastrar con el mouse */
  let dn=false,sx=0,sl=0;
  rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dn=true;sx=e.clientX;sl=rail.scrollLeft;moved=0});
  addEventListener('pointermove',e=>{if(!dn)return;const d=e.clientX-sx;moved=Math.max(moved,Math.abs(d));if(moved>6)rail.classList.add('drag');rail.scrollLeft=sl-d});
  addEventListener('pointerup',()=>{if(dn){dn=false;rail.classList.remove('drag')}});
  $('#rPrev').onclick=()=>rail.scrollBy({left:-anchoPaso(),behavior:'smooth'});
  $('#rNext').onclick=()=>rail.scrollBy({left:anchoPaso(),behavior:'smooth'});
  rail.addEventListener('keydown',e=>{if(e.key==='ArrowRight')rail.scrollBy({left:anchoPaso(),behavior:'smooth'});if(e.key==='ArrowLeft')rail.scrollBy({left:-anchoPaso(),behavior:'smooth'})});
}
