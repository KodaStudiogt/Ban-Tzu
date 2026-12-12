/* Controlador: página de inicio (información de la empresa).
   Las tarjetas de cada línea de muebles abren el catálogo ya filtrado por esa sección. */

import {estado} from './estado.js';
import {$$} from '../vistas/dom.js';
import {nav} from './navegacion.js';
import {RUTAS} from '../config/app.js';

export function iniciarInicio(){
  $$('[data-cat]').forEach(a=>a.onclick=e=>{e.preventDefault();estado.filtro=a.dataset.cat;nav(RUTAS.catalogo)});
}
