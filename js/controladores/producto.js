/* Controlador: hoja de producto (elegir madera, tela, medida y cantidad; favoritos; agregar al carrito). */

import {estado} from './estado.js';
import {$,$$,toast} from '../vistas/dom.js';
import {hoja,pintarHoja,desmontarModelo,pintarMuestras,marcarMuestra,pintarMedidas,pintarPrecio,pintarCantidad,marcarFavorito} from '../vistas/producto.js';
import {setMat} from '../vistas/motor3d.js';
import {WOODS,FABS,sizeOf,matOf} from '../modelos/catalogo.js';
import {Store} from '../modelos/almacen.js';
import {agregar} from '../modelos/carrito.js';
import {actualizarBarra} from './navegacion.js';
import {abrirCuenta} from './autenticacion.js';

const refrescarPrecio=()=>pintarPrecio(estado.cur.p,estado.cur.cm,estado.vm);

function muestras(id,lista,key){
  pintarMuestras(id,lista,estado.cur[key]);
  $$(id+' button').forEach(b=>b.onclick=()=>{estado.cur[key]=b.dataset.c;setMat(estado.vm.el,estado.cur);marcarMuestra(id,b)});
}
function medidas(sz){
  pintarMedidas(sz,estado.cur.cm);if(!sz)return;
  $$('#swS button').forEach(b=>b.onclick=()=>{estado.cur.cm=+b.dataset.cm;refrescarPrecio()});
  const r=$('#szR');r.oninput=()=>{estado.cur.cm=+r.value;refrescarPrecio()};
}

export function abrirProducto(p){
  const sz=sizeOf(p),{user}=estado;
  estado.cur={p,...matOf(p),cm:sz?sz.base:0};estado.qty=1;
  estado.vm=pintarHoja(p,Store.stock(p.id),!!(user&&Store.favs(user.email).includes(p.id)));
  muestras('#swW',WOODS,'wood');muestras('#swF',FABS,'fab');medidas(sz);refrescarPrecio();
  hoja.showModal();estado.vm.sc=null;
}

export function iniciarProducto(){
  hoja.addEventListener('close',()=>{if(estado.vm){desmontarModelo(estado.vm);estado.vm=null}});
  $('#sClose').onclick=()=>hoja.close();
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
  $('#qM').onclick=()=>{estado.qty=Math.max(1,estado.qty-1);pintarCantidad(estado.qty)};
  $('#qP').onclick=()=>{estado.qty=Math.min(Math.max(1,Store.stock(estado.cur.p.id)),estado.qty+1);pintarCantidad(estado.qty)};
  $('#sAdd').onclick=()=>{
    const {p,wood,fab,cm}=estado.cur,n=estado.qty;
    const r=agregar(estado.cart,p,wood,fab,n,cm);
    if(r.error)toast(r.error);else{actualizarBarra();toast(`Agregado: ${p.n} × ${n}`)}
    hoja.close();
  };
  $('#sFav').onclick=async()=>{
    const {user}=estado;
    if(!user){hoja.close();return abrirCuenta('in','Ingresa para guardar tus favoritos')}
    const on=await Store.toggleFav(user.email,estado.cur.p.id);marcarFavorito(on);toast(on?'Guardado en tus favoritos':'Quitado de tus favoritos');
  };
  /* girar el mueble arrastrando */
  const dv=$('#sv');let lx,ly;
  dv.addEventListener('pointerdown',e=>{const vm=estado.vm;if(!vm||e.target.closest('button'))return;vm.drag=true;lx=e.clientX;ly=e.clientY;dv.setPointerCapture(e.pointerId)});
  dv.addEventListener('pointermove',e=>{const vm=estado.vm;if(!vm||!vm.drag)return;vm.ry+=(e.clientX-lx)*.6;vm.rx=Math.max(-55,Math.min(-4,vm.rx-(e.clientY-ly)*.3));lx=e.clientX;ly=e.clientY});
  dv.addEventListener('pointerup',()=>{if(estado.vm)estado.vm.drag=false});
}
