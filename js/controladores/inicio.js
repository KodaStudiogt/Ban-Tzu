/* Controlador: página de inicio (portada 3D, "Nuestra sala", cómo se compra, fábrica y videos).
   Aquí se arma todo lo de la portada una sola vez; las demás partes viven en sus propios controladores. */

import {iniciarPortada} from './portada.js';
import {iniciarCatalogo} from './catalogo.js';
import {iniciarBusquedaFoto} from './busqueda-foto.js';
import {iniciarEfectos} from './efectos.js';
import {iniciarVuelo} from './vuelo.js';
import {iniciarAserrin} from '../vistas/aserrin.js';

export function iniciarInicio(){
  iniciarAserrin();iniciarPortada();iniciarVuelo();iniciarCatalogo();iniciarBusquedaFoto();iniciarEfectos();
}
