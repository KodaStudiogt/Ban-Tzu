/* Controlador: página del catálogo (vitrina 3D, filtros por sección y tarjetas). Se arma la primera vez que se abre. */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarFiltros,pintarCatalogo,aplicarFiltro,refrescarTarjetas} from '../vistas/catalogo.js';
import {mostrarVitrina} from '../vistas/vitrina.js';
import {Store} from '../modelos/almacen.js';
import {abrirProducto} from './producto.js';

let listo=false,vitrina=null;

/* Marca la sección, filtra las tarjetas y cambia el mueble de la vitrina. */
function elegir(filtro){
  estado.filtro=filtro;pintarFiltros(filtro);aplicarFiltro(filtro);
  $$('#chips .chip').forEach(b=>b.onclick=()=>elegir(b.dataset.k));
  const s=filtro==='todos'?'sala':filtro;
  if(s!==vitrina){vitrina=s;estado.hm=mostrarVitrina(s)}
}
/* Repinta precios, sellos y existencias de las tarjetas sin volver a armar los muebles 3D. */
export const actualizarCatalogo=()=>{if(listo)refrescarTarjetas(Store.stock)};
export const actualizarStockCatalogo=actualizarCatalogo;

function armar(){
  pintarCatalogo(Store.stock).forEach(({card,p})=>{
    card.onclick=()=>abrirProducto(p);
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrirProducto(p)}};
  });
  /* girar la vitrina siguiendo el mouse */
  const s=$('.show');
  s.addEventListener('pointerenter',e=>{const hm=estado.hm;if(e.pointerType==='mouse'){hm.hover=true;hm.base=hm.ry}});
  s.addEventListener('pointermove',e=>{const hm=estado.hm;if(!hm.hover)return;const r=s.getBoundingClientRect();hm.tx=hm.base+((e.clientX-r.left)/r.width-.5)*220;hm.rxT=-20+((e.clientY-r.top)/r.height-.5)*-20});
  s.addEventListener('pointerleave',()=>{estado.hm.hover=false});
  listo=true;
}
/* Se llama cada vez que se entra a #catalogo. */
export function abrirCatalogo(){
  if(!listo)armar();
  elegir(estado.filtro);
}
