/* Vista: piezas que comparten todos los módulos del ERP (encabezado, opciones, meses, avisos vacíos). */

import {esc,Q} from '../formato.js';
import {APP} from '../../config/app.js';
import {hoyISO} from '../../modelos/validaciones.js';

export const mesDe=iso=>String(iso).slice(0,7);
export const mesActual=()=>hoyISO().slice(0,7);
const enMes=(m,f)=>{const [a,n]=m.split('-').map(Number);return new Date(a,n-1,15).toLocaleDateString(APP.idioma,f)};
export const nombreMes=m=>enMes(m,{month:'long',year:'numeric'});
export const mesCorto=m=>enMes(m,{month:'short'});
export const ultimosMeses=n=>{const r=[],d=new Date();d.setDate(15);for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,15);r.push(`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`)}return r};
/* Fecha de pedido en la zona del navegador como AAAA-MM. */
export const mesLocal=iso=>{const d=new Date(iso);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
export const sumar=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);
export const ab=(t,s,b='')=>`<div class="abar"><div><h1>${t}</h1><p>${s}</p></div>${b}</div>`;
export const opciones=(obj,sel,excluir=[])=>Object.entries(obj).filter(([k])=>!excluir.includes(k)).map(([k,l])=>`<option value="${k}" ${k===sel?'selected':''}>${esc(l)}</option>`).join('');
export const vacio=t=>`<p class="empty">${t}</p>`;
/* Dinero con centavos solo cuando los hay (los abonos y compras sí los usan). */
export const Qc=n=>Number.isInteger(n)?Q(n):APP.moneda+' '+n.toLocaleString(APP.idioma,{minimumFractionDigits:2,maximumFractionDigits:2});
/* Fecha AAAA-MM-DD sin que la zona horaria la corra un día. */
export const dia=f=>new Date(f+'T12:00:00').toLocaleDateString(APP.idioma,{day:'numeric',month:'short',year:'numeric'});
/* Enlace de WhatsApp al número dado, con el mensaje ya escrito. */
export const wa=(tel,texto)=>`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
