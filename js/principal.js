/* Punto de entrada de la app Bán-Tzu.
   Estructura MVC:
   - modelos/       datos y reglas de negocio (catálogo, almacén de datos, carrito). No tocan el DOM.
   - vistas/        todo lo que pinta en pantalla (HTML, motor 3D, formato). No guardan datos ni deciden reglas.
   - controladores/ escuchan al usuario, piden datos al modelo y le dicen a la vista qué pintar.

   Para que abra rápido en celulares modestos, la página se pinta de una vez con el catálogo que ya viene en el código,
   y la conexión con la base (sesión, existencias y precios) llega después y solo actualiza lo que cambió.
   Las páginas que necesitan la sesión (#cuenta y #admin) sí esperan la conexión antes de pintarse. */

import {estado} from './controladores/estado.js';
import {Store} from './modelos/almacen.js';
import {cargar} from './modelos/carrito.js';
import {RUTAS} from './config/app.js';
import {toast} from './vistas/dom.js';
import {iniciarNavegacion,actualizarBarra,actualizarMenu,route} from './controladores/navegacion.js';
import {iniciarInicio} from './controladores/inicio.js';
import {iniciarProducto} from './controladores/producto.js';
import {iniciarCarrito} from './controladores/carrito.js';
import {iniciarAutenticacion} from './controladores/autenticacion.js';
import {actualizarCatalogo} from './controladores/catalogo.js';
import {iniciarAnimaciones} from './controladores/animaciones.js';
import {iniciarDesplazamiento} from './controladores/desplazamiento.js';


(async()=>{
  iniciarNavegacion();iniciarProducto();iniciarCarrito();iniciarAutenticacion();iniciarInicio();iniciarAnimaciones();iniciarDesplazamiento();
  estado.cart=cargar();
  const h=location.hash.slice(1),conSesion=h===RUTAS.cuenta||h===RUTAS.admin;
  if(!conSesion){actualizarBarra();actualizarMenu();route()}
  try{await Store.init()}catch(e){console.warn('No se pudo conectar con la base de datos',e);toast('No pudimos conectar con el servidor. Revisa tu internet y recarga la página.')}
  estado.user=Store.user();estado.cart=cargar();
  actualizarBarra();actualizarMenu();
  if(conSesion)route();else actualizarCatalogo();
})();
