/* Controlador: ingresar, crear cuenta y cerrar sesión. */

import {estado} from './estado.js';
import {$,toast} from '../vistas/dom.js';
import {first} from '../vistas/formato.js';
import {dialogoCuenta,prepararDialogo,pintarPestana,mostrarError,leerIngreso,leerRegistro,alternarOjo} from '../vistas/autenticacion.js';
import {dialogoCarrito} from '../vistas/carrito.js';
import {hoja} from '../vistas/producto.js';
import {Store} from '../modelos/almacen.js';
import {nav,route,actualizarBarra,actualizarMenu} from './navegacion.js';
import {abrirCarrito} from './carrito.js';

export function abrirCuenta(tab='in',msg){
  prepararDialogo(tab,msg);
  if(dialogoCarrito.open)dialogoCarrito.close();if(hoja.open)hoja.close();
  if(!dialogoCuenta.open)dialogoCuenta.showModal();
}
function despuesDeIngresar(u,creada){
  estado.user=u;dialogoCuenta.close();actualizarBarra();actualizarMenu();
  toast(creada?`Cuenta creada. ¡Bienvenido, ${first(u.name)}!`:`Hola de nuevo, ${first(u.name)}`);
  if(u.role==='admin'){estado.pendingNav=null;estado.pendingCheckout=false;return nav('admin')}
  if(estado.pendingCheckout){estado.pendingCheckout=false;return abrirCarrito()}
  if(estado.pendingNav){const n=estado.pendingNav;estado.pendingNav=null;return nav(n==='admin'?'cuenta':n)}
  route();
}
export function cerrarSesion(){Store.logout();estado.user=null;actualizarBarra();actualizarMenu();nav('inicio');toast('Cerraste sesión')}

export function iniciarAutenticacion(){
  $('#tabIn').onclick=()=>pintarPestana('in');$('#tabReg').onclick=()=>pintarPestana('reg');$('#aClose').onclick=()=>dialogoCuenta.close();
  $('#fIn').onsubmit=async e=>{e.preventDefault();const {email,pass}=leerIngreso();const r=await Store.login(email,pass);
    if(r.error){mostrarError('#eIn',r.error);return}despuesDeIngresar(r.user,false)};
  $('#fReg').onsubmit=async e=>{e.preventDefault();const r=await Store.register(leerRegistro());
    if(r.error){mostrarError('#eReg',r.error);return}despuesDeIngresar(r.user,true)};
  document.addEventListener('click',e=>{const b=e.target.closest('.eye');if(b)alternarOjo(b)});
}
