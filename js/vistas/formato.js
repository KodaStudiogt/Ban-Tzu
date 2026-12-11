/* Vista: formato de textos, fechas y dinero para mostrar en pantalla. */

export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fdate=iso=>new Date(iso).toLocaleDateString('es-GT',{day:'numeric',month:'short',year:'numeric'});
export const first=n=>(n||'').split(' ')[0];
export const Q=n=>'Q '+Math.round(n).toLocaleString('es-GT');

/* Etiqueta de existencias según cuántas quedan. */
export const etiquetaStock=n=>n===0?['bad','Agotado']:n<=3?['warn','Quedan '+n]:['ok','Disponible'];
