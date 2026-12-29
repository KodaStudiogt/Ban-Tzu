/* Vista: diálogo del carrito. */

import {$} from './dom.js';
import {esc,Q} from './formato.js';
import {WOODS,DOORS,prod} from '../modelos/catalogo.js';
import {precioLinea,total} from '../modelos/carrito.js';
import {hydrateThumbs} from './miniaturas.js';

export const dialogoCarrito=$('#cartD');
const cuerpo=()=>$('#cartBody');

export function pintarVacio(){
  cuerpo().innerHTML=`<div class="empty"><h3>Tu carrito está vacío</h3><p>Elige un mueble del catálogo y agrégalo aquí.</p><button class="btn deep" id="cEmpty">Ver el catálogo</button></div>`;
}
export function pintarCarrito(cart,user){
  const body=cuerpo();
  body.innerHTML=cart.map((c,i)=>{const p=prod(c.pid),w=WOODS.find(x=>x[1]===c.wood),f=DOORS.find(x=>x[1]===c.fab);
    return `<div class="ci"><span class="th" data-pid="${p.id}" data-wood="${esc(c.wood)}" data-fab="${esc(c.fab)}"></span>
    <div><b>${esc(p.n)}</b><small>${c.cm?Number(c.cm)+' cm · ':''}${w?w[0]:''}${f&&p.m!=='tocador'?' · puertas '+f[0].toLowerCase():''}</small>
    <div class="qty"><button data-i="${i}" data-d="-1" aria-label="Menos">−</button><b>${Number(c.qty)}</b><button data-i="${i}" data-d="1" aria-label="Más">+</button></div></div>
    <div><div class="pr">${Q(precioLinea(c)*c.qty)}</div><button class="rm" data-i="${i}" data-rm="1">Quitar</button></div></div>`}).join('')+
    `<div class="tot"><span>Total</span><b>${Q(total(cart))}</b></div>
     <button class="btn deep" id="cGo">${user?'Confirmar pedido':'Crea tu cuenta para pedir'}</button>
     <p class="demo-hint">${user?'Te contactaremos para coordinar pago y entrega.':'Con tu cuenta puedes seguir tu pedido paso a paso.'}</p>`;
  hydrateThumbs(body);
}
export function pintarPedidoRecibido(o){
  cuerpo().innerHTML=`<div class="ok-box"><h3>¡Pedido recibido!</h3><p>Tu pedido <b>${o.id}</b> por ${Q(o.total)} ya está en nuestro sistema.<br>Síguelo desde tu panel.</p><br><button class="btn deep" id="cSee">Ver mis compras</button></div>`;
}
