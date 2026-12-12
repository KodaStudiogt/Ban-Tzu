/* Controlador: carrito (cambiar cantidades, quitar y confirmar el pedido). */

import {estado} from './estado.js';
import {$,$$,toast} from '../vistas/dom.js';
import {dialogoCarrito,pintarVacio,pintarCarrito,pintarPedidoRecibido} from '../vistas/carrito.js';
import {Store} from '../modelos/almacen.js';
import {cambiarCantidad,quitar,vaciar} from '../modelos/carrito.js';
import {nav,actualizarBarra} from './navegacion.js';
import {RUTAS} from '../config/app.js';
import {abrirCuenta} from './autenticacion.js';
import {actualizarStockCatalogo} from './catalogo.js';

export function abrirCarrito(){mostrarCarrito();if(!dialogoCarrito.open)dialogoCarrito.showModal()}

async function confirmarPedido(){
  const {user,cart}=estado;
  if(!user){estado.pendingCheckout=true;dialogoCarrito.close();return abrirCuenta('reg','Crea tu cuenta para confirmar tu pedido')}
  const b=$('#cGo');b.disabled=true;b.textContent='Enviando pedido…';
  const o=await Store.place(user,cart);if(o.error){b.disabled=false;b.textContent='Confirmar pedido';toast(o.error);actualizarStockCatalogo();return}
  vaciar(cart);actualizarBarra();actualizarStockCatalogo();
  pintarPedidoRecibido(o);
  $('#cSee').onclick=()=>{dialogoCarrito.close();nav('cuenta')};
}
function mostrarCarrito(){
  const {cart}=estado;
  if(!cart.length){pintarVacio();$('#cEmpty').onclick=()=>{dialogoCarrito.close();nav(RUTAS.catalogo)};return}
  pintarCarrito(cart,estado.user);
  $$('#cartBody .qty button').forEach(b=>b.onclick=()=>{const r=cambiarCantidad(cart,+b.dataset.i,+b.dataset.d);if(r.error){toast(r.error);return}actualizarBarra();mostrarCarrito()});
  $$('#cartBody [data-rm]').forEach(b=>b.onclick=()=>{quitar(cart,+b.dataset.i);actualizarBarra();mostrarCarrito()});
  $('#cGo').onclick=confirmarPedido;
}

export function iniciarCarrito(){$('#cClose').onclick=()=>dialogoCarrito.close()}
