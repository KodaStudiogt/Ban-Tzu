/* Punto de entrada de la app Bán-Tzu.
   Estructura MVC:
   - modelos/       datos y reglas de negocio (catálogo, almacén de datos, carrito). No tocan el DOM.
   - vistas/        todo lo que pinta en pantalla (HTML, motor 3D, formato). No guardan datos ni deciden reglas.
   - controladores/ escuchan al usuario, piden datos al modelo y le dicen a la vista qué pintar. */

import {estado} from './controladores/estado.js';
import {Store} from './modelos/almacen.js';
import {cargar} from './modelos/carrito.js';
import {toast} from './vistas/dom.js';
import {iniciarNavegacion,actualizarBarra,actualizarMenu,route} from './controladores/navegacion.js';
import {iniciarInicio} from './controladores/inicio.js';
import {iniciarProducto} from './controladores/producto.js';
import {iniciarCarrito} from './controladores/carrito.js';
import {iniciarAutenticacion} from './controladores/autenticacion.js';

(async()=>{
  iniciarNavegacion();iniciarProducto();iniciarCarrito();iniciarAutenticacion();
  try{await Store.init()}catch(e){console.warn('No se pudo conectar con la base de datos',e);toast('No pudimos conectar con el servidor. Revisa tu internet y recarga la página.')}
  estado.user=Store.user();estado.cart=cargar();
  actualizarBarra();actualizarMenu();iniciarInicio();route();
})();
