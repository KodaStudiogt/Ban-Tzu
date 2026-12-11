/* Modelo: reglas del carrito (agregar, cambiar cantidad, quitar y totales).
   El carrito es una lista de líneas {pid, qty, wood, fab, cm, price}; se guarda con Store.setCart. */

import {prod,unitPrice} from './catalogo.js';
import {Store} from './almacen.js';

export const precioLinea=c=>c.price??unitPrice(prod(c.pid),c.cm);
export const total=cart=>cart.reduce((s,c)=>s+precioLinea(c)*c.qty,0);
export const piezas=cart=>cart.reduce((s,c)=>s+c.qty,0);

/* Cargar el carrito guardado, sin productos que ya no existan. */
export const cargar=()=>Store.cart().filter(c=>prod(c.pid));

export function agregar(cart,p,wood,fab,n,cm){
  const max=Store.stock(p.id);
  const have=cart.filter(c=>c.pid===p.id).reduce((s,c)=>s+c.qty,0);
  if(have+n>max)return{error:`Solo hay ${max} disponibles de ${p.n}`};
  const ex=cart.find(c=>c.pid===p.id&&c.wood===wood&&c.fab===fab&&(c.cm||0)===(cm||0));
  if(ex)ex.qty+=n;else cart.push({pid:p.id,qty:n,wood,fab,cm:cm||0,price:unitPrice(p,cm)});
  Store.setCart(cart);return{ok:true};
}
export function cambiarCantidad(cart,i,d){
  const c=cart[i],max=Store.stock(c.pid);
  if(d>0&&c.qty>=max)return{error:`Solo hay ${max} disponibles`};
  c.qty=Math.max(1,c.qty+d);Store.setCart(cart);return{ok:true};
}
export function quitar(cart,i){cart.splice(i,1);Store.setCart(cart)}
export function vaciar(cart){cart.length=0;Store.setCart([])}
