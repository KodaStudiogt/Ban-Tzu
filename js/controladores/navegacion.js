/* Controlador: rutas por hash, barra superior y menú hamburguesa. Cada apartado es su propia página:
   #inicio (portada), #catalogo (la sala), #como (así lo vives), #fabrica, #cuenta y #admin. */

import {estado} from './estado.js';
import {RUTAS,PAGINAS} from '../config/app.js';
import {$,$$} from '../vistas/dom.js';
import {pintarBarra,pintarMenu,mostrarMenu,mostrarVista} from '../vistas/barra.js';
import {piezas} from '../modelos/carrito.js';
import {abrirCuenta,cerrarSesion} from './autenticacion.js';
import {abrirCarrito} from './carrito.js';
import {mostrarPanelComprador} from './cuenta.js';
import {mostrarPanelAdmin} from './admin.js';
import {conTransicion} from './animaciones.js';

const esAdmin=()=>estado.user&&estado.user.role==='admin';

export function nav(name){if(location.hash==='#'+name)route();else location.hash=name}
export function route(){
  const h=location.hash.slice(1),{user}=estado;let v='home';
  if(h===RUTAS.cuenta){if(user)v=esAdmin()?'admin':'account';else{estado.pendingNav=RUTAS.cuenta;abrirCuenta('in','Ingresa para ver tus compras')}}
  if(h===RUTAS.admin){if(esAdmin())v='admin';else{estado.pendingNav=RUTAS.admin;abrirCuenta('in','Ingresa como administrador')}}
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
const irAMiPanel=()=>nav(esAdmin()?RUTAS.admin:RUTAS.cuenta);

export function actualizarBarra(){pintarBarra(estado.user,piezas(estado.cart))}
export function actualizarMenu(){
  const {user}=estado;
  const L=[['Inicio','conoce Bán-Tzu',()=>irASeccion('inicio')],['La sala','muebles en 3D',()=>irASeccion('catalogo')],['Así lo vives','cómo se compra',()=>irASeccion('como')],['Fábrica','videos del taller',()=>irASeccion('fabrica')],
    ['Carrito','tu pedido',()=>abrirCarrito()]];
  if(esAdmin())L.push(['Panel','administrador',()=>nav('admin')]);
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
