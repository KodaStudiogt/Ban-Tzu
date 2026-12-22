/* Controlador: ingresar, crear cuenta y cerrar sesión. */

import {estado} from './estado.js';
import {$,$$,toast} from '../vistas/dom.js';
import {first} from '../vistas/formato.js';
import {dialogoCuenta,prepararDialogo,pintarPestana,recordarCorreo,mostrarError,mostrarAviso,leerIngreso,leerRegistro,alternarOjo} from '../vistas/autenticacion.js';
import {dialogoCarrito} from '../vistas/carrito.js';
import {hoja} from '../vistas/producto.js';
import {Store} from '../modelos/almacen.js';
import {esEquipo} from '../modelos/permisos.js';
import {cargar} from '../modelos/carrito.js';
import {RUTAS} from '../config/app.js';
import {nav,actualizarBarra,actualizarMenu} from './navegacion.js';
import {abrirCarrito} from './carrito.js';
import {actualizarStockCatalogo} from './catalogo.js';

export function abrirCuenta(tab='in',msg){
  prepararDialogo(tab,msg);
  if(dialogoCarrito.open)dialogoCarrito.close();if(hoja.open)hoja.close();
  if(!dialogoCuenta.open)dialogoCuenta.showModal();
}

/* Después de ingresar (un solo acceso para todos): el equipo va directo al sistema (ERP); el cliente a la tienda o a lo que estaba haciendo. */
function despuesDeIngresar(u,creada){
  estado.user=u;estado.cart=cargar();dialogoCuenta.close();actualizarBarra();actualizarMenu();actualizarStockCatalogo();
  toast(creada?`Cuenta creada. ¡Bienvenido, ${first(u.name)}!`:esEquipo(u.role)?`Entrando al sistema ERP, ${first(u.name)}`:`Hola de nuevo, ${first(u.name)}`);
  if(esEquipo(u.role)){estado.pendingNav=null;estado.pendingCheckout=false;estado.admMod='resumen';estado.cotLineas=[];return nav(RUTAS.admin)}
  if(estado.pendingCheckout){estado.pendingCheckout=false;return abrirCarrito()}
  if(estado.pendingNav){const n=estado.pendingNav;estado.pendingNav=null;return nav(n===RUTAS.admin?RUTAS.cuenta:n)}
  nav(RUTAS.catalogo);
}

export async function cerrarSesion(){
  await Store.logout();estado.user=null;
  /* los datos del panel no se quedan en la página después de salir */
  $('#v-admin').innerHTML=$('#v-account').innerHTML='';actualizarBarra();actualizarMenu();actualizarStockCatalogo();nav(RUTAS.inicio);toast('Cerraste sesión');
}

/* Desactiva el botón mientras responde el servidor, para no mandar dos veces. */
async function enviando(form,texto,fn){
  const b=form.querySelector('[type=submit]'),antes=b.textContent;b.disabled=true;b.textContent=texto;
  try{return await fn()}finally{b.disabled=false;b.textContent=antes}
}

export function iniciarAutenticacion(){
  $('#tabIn').onclick=()=>pintarPestana('in');$('#tabReg').onclick=()=>pintarPestana('reg');$('#aClose').onclick=()=>dialogoCuenta.close();
  if(Store.modo!=='local')$$('.demo-hint').forEach(h=>{h.hidden=true});
  $('#fIn').onsubmit=e=>{e.preventDefault();enviando(e.target,'Ingresando…',async()=>{
    const {email,pass,recordar}=leerIngreso();const r=await Store.login(email,pass);
    if(r.error){mostrarError('#eIn',r.error);return}
    recordarCorreo(email,recordar);despuesDeIngresar(r.user,false);
  })};
  $('#fReg').onsubmit=e=>{e.preventDefault();enviando(e.target,'Creando tu cuenta…',async()=>{
    const r=await Store.register(leerRegistro());
    if(r.error){mostrarError('#eReg',r.error);return}
    if(r.pendiente){mostrarAviso('#eReg',r.mensaje);return}
    despuesDeIngresar(r.user,true);
  })};
  $('#bOlv').onclick=()=>{pintarPestana('olv');$('#oE').value=$('#inE').value;$('#oE').focus()};
  $$('[data-volver]').forEach(b=>b.onclick=()=>pintarPestana('in'));
  $('#fOlv').onsubmit=e=>{e.preventDefault();enviando(e.target,'Enviando…',async()=>{
    const r=await Store.recuperar($('#oE').value);
    if(r.error){mostrarError('#eOlv',r.error);return}
    mostrarAviso('#eOlv',r.mensaje);
  })};
  $('#fNueva').onsubmit=e=>{e.preventDefault();enviando(e.target,'Guardando…',async()=>{
    const r=await Store.nuevaContrasena($('#nP').value);
    if(r.error){mostrarError('#eNueva',r.error);return}
    despuesDeIngresar(r.user,false);toast('Contraseña actualizada');
  })};
  if(Store.alRecuperar)Store.alRecuperar(()=>abrirCuenta('nueva'));
  $('#inP').addEventListener('keyup',e=>{$('#capsIn').hidden=!(e.getModifierState&&e.getModifierState('CapsLock'))});
  document.addEventListener('click',e=>{const b=e.target.closest('.eye');if(b)alternarOjo(b)});
}
