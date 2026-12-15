/* Vista: formato de textos, fechas y dinero para mostrar en pantalla. */

import {APP,REGLAS} from '../config/app.js';

export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fdate=iso=>new Date(iso).toLocaleDateString(APP.idioma,{day:'numeric',month:'short',year:'numeric'});
export const first=n=>(n||'').split(' ')[0];
export const Q=n=>APP.moneda+' '+Math.round(n).toLocaleString(APP.idioma);

/* Etiqueta de existencias según cuántas quedan. */
export const etiquetaStock=n=>n===0?['bad','Agotado']:n<=REGLAS.stockBajo?['warn','Quedan '+n]:['ok','Disponible'];
