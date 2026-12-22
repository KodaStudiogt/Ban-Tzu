/* Controlador: panel del comprador. */

import {estado} from './estado.js';
import {$,$$} from '../vistas/dom.js';
import {pintarCuenta} from '../vistas/cuenta.js';
import {prod} from '../modelos/catalogo.js';
import {Store} from '../modelos/almacen.js';
import {nav} from './navegacion.js';
import {RUTAS} from '../config/app.js';
import {abrirProducto} from './producto.js';
import {cerrarSesion} from './autenticacion.js';

export function mostrarPanelComprador(){
  const {user}=estado;
  pintarCuenta(user,Store.mine(user.email),Store.favs(user.email).map(prod).filter(Boolean),Store.entregas());
  $$('#v-account .fv').forEach(f=>f.onclick=()=>abrirProducto(prod(f.dataset.id)));
  const g=$('#acGo');if(g)g.onclick=()=>nav(RUTAS.catalogo);
  $('#acOut').onclick=cerrarSesion;
}
