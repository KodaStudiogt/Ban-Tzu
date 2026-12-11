/* Controlador: panel del administrador (cambiar estado de pedidos, existencias y cuentas del equipo). */

import {estado} from './estado.js';
import {$,$$,toast} from '../vistas/dom.js';
import {pintarAdmin,leerEquipo,pintarEstadoFila} from '../vistas/admin.js';
import {STEPS} from '../modelos/catalogo.js';
import {Store} from '../modelos/almacen.js';
import {nav} from './navegacion.js';
import {cerrarSesion} from './autenticacion.js';
import {actualizarStockCarrusel} from './inventario.js';

export function mostrarPanelAdmin(){
  const mod=estado.admMod;
  pintarAdmin(estado.user,mod,{orders:Store.orders(),users:Store.users(),stock:Store.stock});
  $$('#v-admin .aside button').forEach(b=>b.onclick=()=>{const m=b.dataset.m;if(m==='_out')return cerrarSesion();if(m==='_store')return nav('inicio');estado.admMod=m;mostrarPanelAdmin()});
  if(mod==='pedidos')$$('.sel').forEach(s=>s.onchange=()=>{Store.setStatus(s.dataset.id,+s.value);toast(`Pedido ${s.dataset.id}: ${STEPS[+s.value]}`);mostrarPanelAdmin()});
  if(mod==='equipo')$('#fTeam').onsubmit=async e=>{e.preventDefault();const r=await Store.createTeam(leerEquipo());
    if(r.error){$('#eTeam').textContent=r.error;return}toast('Cuenta del equipo creada: '+r.user.email);mostrarPanelAdmin()};
  /* Al cambiar existencias solo se actualiza la fila: volver a pintar todo el panel durante el blur del campo rompía el DOM. */
  if(mod==='inventario')$$('.num').forEach(n=>n.onchange=()=>{Store.setStock(n.dataset.id,+n.value);pintarEstadoFila(n,Store.stock(n.dataset.id));toast('Inventario actualizado');actualizarStockCarrusel()});
}
