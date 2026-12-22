/* Vista del ERP: cotizaciones. */

import {$} from '../dom.js';
import {esc,fdate} from '../formato.js';
import {ab,opciones,vacio,Qc,dia,wa} from './ayudas.js';
import {P,WOODS,DOORS,prod,unitPrice} from '../../modelos/catalogo.js';
import {ESTADOS_COTIZACION,estadoCotizacion,pedidoDe,telefonoWa,enDias} from '../../modelos/erp.js';
import {hoyISO} from '../../modelos/validaciones.js';
import {REGLAS} from '../../config/app.js';

const nombreDe=(lista,v)=>lista.find(x=>x[1]===v)?.[0]||'';
const detalle=i=>[i.cm?i.cm+' cm':'',nombreDe(WOODS,i.wood),nombreDe(DOORS,i.fab)].filter(Boolean).join(' · ');
const mensaje=c=>`Hola ${c.cliente}, esta es tu cotización de Muebles Bán-Tzu:\n${c.items.map(i=>`• ${prod(i.pid).n}${detalle(i)?' ('+detalle(i)+')':''} ×${i.qty}: ${Qc(i.price*i.qty)}`).join('\n')}\nTotal: ${Qc(c.total)}. Vigente hasta el ${dia(c.vence)}.`;

export function vistaCotizaciones(d){
  const fila=c=>{
    const e=estadoCotizacion(c,d.orders),[t,l]=ESTADOS_COTIZACION[e],tel=telefonoWa(c.telefono),o=pedidoDe(c,d.orders);
    return `<tr><td><b>COT-${c.id}</b><br><small>${fdate(c.fecha)}</small></td><td><b>${esc(c.cliente)}</b><br><small>${esc(c.telefono||c.correo||'Sin contacto')}</small></td>
     <td>${c.items.map(i=>`${esc(prod(i.pid).n)} ×${i.qty}${detalle(i)?`<br><small>${esc(detalle(i))}</small>`:''}`).join('<br>')}${c.nota?`<br><small>Nota: ${esc(c.nota)}</small>`:''}</td>
     <td class="r">${Qc(c.total)}</td><td><span class="tag ${t}">${l}</span><br><small>${o?'Pedido '+o.id:(e==='vencida'?'Venció el ':'Vence el ')+dia(c.vence)}</small></td>
     <td><div class="acc">${e==='enviada'?`<button class="btn deep sm" data-convertir="${c.id}">Convertir en pedido</button>`:''}
      ${e==='vencida'?`<button class="btn line sm" data-renovar="${c.id}">Renovar ${REGLAS.diasVigencia} días</button>`:''}
      ${tel&&e!=='aceptada'?`<a class="btn line sm" target="_blank" rel="noopener" href="${esc(wa(tel,mensaje(c)))}">Enviar por WhatsApp</a>`:''}</div></td></tr>`};
  return ab('Cotizaciones','Lo que se le ofrece a cada cliente. Cuando acepta, se convierte en pedido con un clic y pasa a producción.')+`
  <form class="pan" id="fCot"><h2>Nueva cotización</h2>
   <div class="campos"><div><label for="cN">Cliente</label><input class="in" id="cN" maxlength="120" required autocomplete="off"></div>
    <div><label for="cT">Teléfono (opcional)</label><input class="in" id="cT" type="tel" maxlength="30" autocomplete="off"></div>
    <div><label for="cE">Correo (opcional)</label><input class="in" id="cE" type="email" maxlength="254" autocomplete="off"></div>
    <div><label for="cV">Vigente hasta</label><input class="in" id="cV" type="date" min="${hoyISO()}" value="${enDias(REGLAS.diasVigencia)}" required></div></div>
   <fieldset class="linea"><legend>Agregar mueble</legend><div class="campos">
    <div><label for="lP">Mueble</label><select class="in" id="lP">${P.map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select></div>
    <div><label for="lA">Ancho (cm)</label><input class="in" id="lA" type="number" min="30" max="900" step="1" inputmode="numeric"></div>
    <div><label for="lM">Acabado</label><select class="in" id="lM"><option value="">Por definir</option>${WOODS.map(([n,v])=>`<option value="${v}">${n}</option>`).join('')}</select></div>
    <div><label for="lD">Puertas</label><select class="in" id="lD"><option value="">Por definir</option>${DOORS.map(([n,v])=>`<option value="${v}">${n}</option>`).join('')}</select></div>
    <div><label for="lC">Cantidad</label><input class="in" id="lC" type="number" min="1" step="1" value="1" inputmode="numeric"></div>
    <div><label for="lU">Precio por unidad (Q)</label><input class="in" id="lU" type="number" min="0.01" step="0.01" inputmode="decimal"></div></div>
    <button class="btn line" type="button" id="lAdd">Agregar a la cotización</button></fieldset>
   <div id="cLineas" aria-live="polite"></div>
   <label for="cO">Nota (opcional)</label><input class="in" id="cO" maxlength="500" placeholder="Ej.: incluye instalación en zona 10">
   <p class="err" id="eCot" role="alert"></p><button class="btn deep" type="submit">Guardar cotización</button></form>
  <div class="pan tw"><h2>Cotizaciones</h2>${d.cotizaciones.length?`<table class="tbl"><tr><th>Número</th><th>Cliente</th><th>Muebles</th><th class="r">Total</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr>${d.cotizaciones.map(fila).join('')}</table>`:vacio('Todavía no hay cotizaciones.')}</div>`;
}
/* Al elegir un mueble se proponen su ancho estándar y su precio; el vendedor los puede cambiar. */
export function proponerLinea(){const p=prod($('#lP').value);$('#lA').value=p.wd||'';$('#lU').value=p.p}
export function proponerPrecio(){const p=prod($('#lP').value);if(p.sz)$('#lU').value=unitPrice(p,Number($('#lA').value))}
export const leerLinea=()=>({pid:$('#lP').value,cm:$('#lA').value,madera:$('#lM').value,tela:$('#lD').value,cantidad:$('#lC').value,precio:$('#lU').value});
export const leerCotizacion=()=>({cliente:$('#cN').value,telefono:$('#cT').value,correo:$('#cE').value,vence:$('#cV').value,nota:$('#cO').value});
export function pintarLineas(lineas){
  $('#cLineas').innerHTML=lineas.length?`<table class="tbl">${lineas.map((i,n)=>`<tr><td><b>${esc(prod(i.pid).n)}</b> ×${i.qty}<br><small>${esc(detalle(i))}</small></td><td class="r">${Qc(i.price*i.qty)}</td><td><button class="btn line sm" type="button" data-quitar="${n}" aria-label="Quitar ${esc(prod(i.pid).n)}">Quitar</button></td></tr>`).join('')}
   <tr><td><b>Total</b></td><td class="r"><b>${Qc(lineas.reduce((s,i)=>s+i.price*i.qty,0))}</b></td><td></td></tr></table>`:'<p class="empty">Aún no agregas muebles.</p>';
}
