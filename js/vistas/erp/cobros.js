/* Vista del ERP: anticipos, abonos, saldos por cobrar y recibo. */

import {$} from '../dom.js';
import {esc} from '../formato.js';
import {ab,opciones,vacio,Qc,dia,sumar} from './ayudas.js';
import {prod} from '../../modelos/catalogo.js';
import {pagado,saldo} from '../../modelos/erp.js';
import {hoyISO} from '../../modelos/validaciones.js';
import {METODOS_PAGO} from '../../config/app.js';

export function vistaCobros(d){
  const xs=d.orders.map(o=>({o,s:saldo(o,d.pagos)})).filter(x=>x.s>0).sort((a,b)=>a.o.date.localeCompare(b.o.date));
  const mes=hoyISO().slice(0,7),nombre=id=>d.orders.find(o=>o.id===id)?.name||'';
  return ab('Cobros','Anticipos y abonos de cada pedido, y lo que falta por cobrar.')+`
  <div class="akpi"><div class="kpi c"><small>Por cobrar</small><strong>${Qc(sumar(xs,x=>x.s))}</strong></div>
   <div class="kpi"><small>Pedidos con saldo</small><strong>${xs.length}</strong></div>
   <div class="kpi d"><small>Cobrado este mes</small><strong>${Qc(sumar(d.pagos.filter(p=>p.fecha.startsWith(mes)),p=>p.monto))}</strong></div></div>
  <div class="two"><div class="pan tw"><h2>Saldos pendientes</h2>${xs.length?`<table class="tbl"><tr><th>Pedido</th><th>Cliente</th><th class="r">Total</th><th class="r">Pagado</th><th class="r">Saldo</th><th><span class="sr">Acciones</span></th></tr>
   ${xs.map(({o,s})=>`<tr><td><b>${o.id}</b></td><td>${esc(o.name)}<br><small>${esc(o.phone)}</small></td><td class="r">${Qc(o.total)}</td><td class="r">${Qc(pagado(o,d.pagos))}</td><td class="r"><b>${Qc(s)}</b></td><td><button class="btn line sm" data-cobrar="${o.id}">Cobrar</button></td></tr>`).join('')}</table>`:vacio('No hay saldos pendientes.')}</div>
  <form class="pan" id="fPago"><h2>Registrar pago</h2>
   <label for="kP">Pedido</label><select class="in" id="kP" required><option value="">Elige uno…</option>${xs.map(({o,s})=>`<option value="${o.id}" data-saldo="${s}">${o.id} · ${esc(o.name)} (debe ${Qc(s)})</option>`).join('')}</select>
   <label for="kM">Monto (Q)</label><input class="in" id="kM" type="number" min="0.01" step="0.01" inputmode="decimal" required>
   <label for="kF">Forma de pago</label><select class="in" id="kF">${opciones(METODOS_PAGO,'efectivo')}</select>
   <label for="kD">Fecha</label><input class="in" id="kD" type="date" max="${hoyISO()}" value="${hoyISO()}" required>
   <label for="kN">Nota (opcional)</label><input class="in" id="kN" maxlength="200" placeholder="Ej.: anticipo del 50 %, boleta 1234">
   <p class="err" id="ePago" role="alert"></p><button class="btn deep" type="submit">Guardar pago</button></form></div>
  <div class="pan tw"><h2>Pagos recibidos</h2>${d.pagos.length?`<table class="tbl"><tr><th>Recibo</th><th>Fecha</th><th>Pedido</th><th>Forma</th><th class="r">Monto</th><th>Nota</th><th><span class="sr">Acciones</span></th></tr>
   ${d.pagos.map(p=>`<tr><td><b>R-${p.id}</b></td><td>${dia(p.fecha)}</td><td>${p.pedido}<br><small>${esc(nombre(p.pedido))}</small></td><td>${METODOS_PAGO[p.metodo]||esc(p.metodo)}</td><td class="r">${Qc(p.monto)}</td><td>${esc(p.nota)}</td>
    <td><div class="acc"><button class="btn line sm" data-recibo="${p.id}">Recibo</button>${d.rol==='admin'?`<button class="btn line sm" data-anular="${p.id}" aria-label="Anular recibo R-${p.id}">Anular</button>`:''}</div></td></tr>`).join('')}</table>`:vacio('Todavía no se ha registrado ningún pago.')}</div>
  <dialog class="recibo" id="recibo" aria-labelledby="rT"></dialog>`;
}
export const leerPago=()=>({pedido:$('#kP').value,monto:$('#kM').value,metodo:$('#kF').value,fecha:$('#kD').value,nota:$('#kN').value});
export function elegirPedido(id){const s=$('#kP');s.value=id;$('#kM').value=s.selectedOptions[0]?.dataset.saldo||''}

/* Recibo para imprimir o guardar como PDF. El saldo es el que quedó después de ese pago. */
export function abrirRecibo(p,o,pagos){
  const queda=saldo(o,pagos.filter(x=>x.id<=p.id)),dl=$('#recibo');
  dl.innerHTML=`<img src="assets/img/logo.png" alt="Muebles Bán-Tzu" width="720" height="411"><h2 id="rT">Recibo R-${p.id}</h2>
   <dl><dt>Fecha</dt><dd>${dia(p.fecha)}</dd><dt>Recibimos de</dt><dd>${esc(o.name)}</dd><dt>Pedido</dt><dd>${o.id}: ${o.items.map(i=>`${esc(prod(i.pid)?.n||i.pid)} ×${i.qty}`).join(', ')}</dd>
   <dt>Forma de pago</dt><dd>${METODOS_PAGO[p.metodo]||esc(p.metodo)}</dd>${p.nota?`<dt>Nota</dt><dd>${esc(p.nota)}</dd>`:''}<dt>Total del pedido</dt><dd>${Qc(o.total)}</dd><dt>Monto recibido</dt><dd><b>${Qc(p.monto)}</b></dd><dt>Saldo pendiente</dt><dd><b>${Qc(queda)}</b></dd></dl>
   <p>Comprobante interno de pago. No sustituye a la factura (FEL).</p>
   <div class="acc"><button class="btn deep" type="button" id="rImp">Imprimir</button><button class="btn line" type="button" id="rCer">Cerrar</button></div>`;
  $('#rImp').onclick=()=>print();$('#rCer').onclick=()=>dl.close();dl.showModal();
}
