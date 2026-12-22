/* Controlador: rutas por hash, barra superior y menú hamburguesa. Cada apartado es su propia página:
   #inicio (portada), #catalogo (la sala), #fabrica (el taller), #cuenta y #admin. */

import {estado} from './estado.js';
import {RUTAS,PAGINAS} from '../config/app.js';
import {$,$$} from '../vistas/dom.js';
import {pintarBarra,pintarMenu,mostrarMenu,mostrarVista} from '../vistas/barra.js';
import {esEquipo} from '../modelos/permisos.js';
import {piezas} from '../modelos/carrito.js';
import {abrirCuenta,cerrarSesion} from './autenticacion.js';
import {abrirCarrito} from './carrito.js';
import {mostrarPanelComprador} from './cuenta.js';
import {mostrarPanelAdmin} from './admin.js';
import {conTransicion} from './animaciones.js';

/* Cualquier rol del equipo entra al ERP; adentro cada uno ve solo sus módulos. */
const delEquipo=()=>!!estado.user&&esEquipo(estado.user.role);

export function nav(name){if(location.hash==='#'+name)route();else location.hash=name}
export function route(){
  const h=location.hash.slice(1),{user}=estado;let v='home';
  if(h===RUTAS.cuenta){if(user)v=delEquipo()?'admin':'account';else{estado.pendingNav=RUTAS.cuenta;abrirCuenta('in','Ingresa para ver tus compras')}}
  if(h===RUTAS.admin){if(delEquipo())v='admin';else{estado.pendingNav=RUTAS.admin;abrirCuenta('in','Sistema de Bán-Tzu')}}
  if(PAGINAS[h])v=PAGINAS[h];
  const cambiar=()=>{
    mostrarVista(v);
    if(v==='account')mostrarPanelComprador();
    if(v==='admin')mostrarPanelAdmin();
  };
  /* Si cambia de página, con cortina; si es la misma, directo. */
  const antes=document.querySelector('.view.on');
  if(antes&&antes.id!=='v-'+v)conTransicion(cambiar);else cambiar();
}
export const irASeccion=k=>nav(RUTAS[k]||RUTAS.inicio);
const irAMiPanel=()=>nav(delEquipo()?RUTAS.admin:RUTAS.cuenta);

export function actualizarBarra(){pintarBarra(estado.user,piezas(estado.cart))}
export function actualizarMenu(){
  const {user}=estado;
  const L=[['Inicio','conoce Bán-Tzu',()=>irASeccion('inicio')],['La sala','muebles en 3D',()=>irASeccion('catalogo')],['El taller','cómo los fabricamos',()=>irASeccion('fabrica')],
    ['Carrito','tu pedido',()=>abrirCarrito()]];
  if(delEquipo())L.push(['Sistema ERP','tu panel de trabajo',()=>nav('admin')]);
  else L.push(['Mis compras','tu panel',()=>nav('cuenta')]);
  pintarMenu(user,L);
  $$('#drLinks button').forEach((b,i)=>b.onclick=()=>{mostrarMenu(false);setTimeout(L[i][2],180)});
  if(user)$('#dLogout').onclick=()=>{mostrarMenu(false);cerrarSesion()};
  else{$('#dIn').onclick=()=>{mostrarMenu(false);abrirCuenta('in')};$('#dReg').onclick=()=>{mostrarMenu(false);abrirCuenta('reg')}}
}

export function iniciarNavegacion(){
  addEventListener('hashchange',route);
  $$('[data-scroll]').forEach(b=>b.onclick=()=>irASeccion(b.dataset.scroll));
  $('#burger').onclick=()=>mostrarMenu(true);$('#drClose').onclick=()=>mostrarMenu(false);$('#scrim').onclick=()=>mostrarMenu(false);
  addEventListener('keydown',e=>{if(e.key==='Escape')mostrarMenu(false)});
  $('#avBtn').onclick=()=>estado.user?irAMiPanel():abrirCuenta('in');
  $('#cartBtn').onclick=()=>abrirCarrito();
}
