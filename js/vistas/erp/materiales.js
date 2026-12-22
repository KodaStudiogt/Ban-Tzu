/* Vista del ERP: materia prima y proveedores. */

import {$} from '../dom.js';
import {esc,fdate} from '../formato.js';
import {ab,opciones,vacio,Qc,sumar} from './ayudas.js';
import {hoyISO} from '../../modelos/validaciones.js';
import {usaMateriales} from '../../modelos/permisos.js';
import {CATEGORIAS_MATERIAL,TIPOS_MATERIAL} from '../../config/app.js';

export function vistaMateriales(d){
  const ms=d.materiales,prov=id=>d.proveedores.find(p=>p.id===id)?.nombre||'—',mat=id=>ms.find(m=>m.id===id);
  const om=ms.map(m=>`<option value="${m.id}">${esc(m.nombre)} (hay ${m.existencia} ${esc(m.unidad)})</option>`).join('');
  const op=(sel='Sin proveedor')=>`<option value="">${sel}</option>`+d.proveedores.map(p=>`<option value="${p.id}">${esc(p.nombre)}</option>`).join('');
  const bajo=ms.filter(m=>m.existencia<=m.minimo).length;
  return ab('Materiales','Materia prima del taller y sus proveedores. Cada compra suma existencias y se anota sola en Finanzas.')+`
  <div class="akpi"><div class="kpi"><small>Valor de los materiales</small><strong>${Qc(Math.round(sumar(ms,m=>m.existencia*m.costo)*100)/100)}</strong></div>
   <div class="kpi c"><small>En el mínimo o por debajo</small><strong>${bajo}</strong></div><div class="kpi"><small>Proveedores</small><strong>${d.proveedores.length}</strong></div></div>
  <div class="pan tw"><h2>Existencias</h2>${ms.length?`<table class="tbl"><tr><th>Material</th><th>Categoría</th><th class="r">Hay</th><th class="r">Mínimo</th><th class="r">Último costo</th><th>Proveedor</th><th>Estado</th></tr>
   ${ms.map(m=>{const [t,l]=!m.existencia?['bad','Agotado']:m.existencia<=m.minimo?['warn','Comprar']:['ok','Bien'];return `<tr><td><b>${esc(m.nombre)}</b></td><td>${esc(CATEGORIAS_MATERIAL[m.categoria]||m.categoria)}</td><td class="r">${m.existencia} ${esc(m.unidad)}</td><td class="r">${m.minimo}</td><td class="r">${m.costo?Qc(m.costo):'—'}</td><td>${esc(prov(m.proveedor))}</td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table>`:vacio('Empieza por crear un material, y luego registra su primera compra.')}</div>
  <div class="tres">
  ${ms.length?`<form class="pan" id="fCompra"><h2>Registrar compra</h2>
   <label for="bM">Material</label><select class="in" id="bM" required>${om}</select>
   <label for="bP">Proveedor</label><select class="in" id="bP">${op()}</select>
   <label for="bC">Cantidad</label><input class="in" id="bC" type="number" min="0.01" step="0.01" inputmode="decimal" required>
   <label for="bQ">Costo por unidad (Q)</label><input class="in" id="bQ" type="number" min="0.01" step="0.01" inputmode="decimal" required>
   <label for="bF">Fecha</label><input class="in" id="bF" type="date" max="${hoyISO()}" value="${hoyISO()}" required>
   <p class="err" id="eCompra" role="alert"></p><button class="btn deep" type="submit">Guardar compra</button></form>`:''}
  ${ms.length&&usaMateriales(d.rol)?`<form class="pan" id="fUso"><h2>Usar o contar</h2>
   <label for="uM">Material</label><select class="in" id="uM" required>${om}</select>
   <label for="uT">Movimiento</label><select class="in" id="uT">${opciones(TIPOS_MATERIAL,'salida',['compra'])}</select>
   <label for="uC">Cantidad</label><input class="in" id="uC" type="number" min="0" step="0.01" inputmode="decimal" required>
   <label for="uN">Nota (opcional)</label><input class="in" id="uN" maxlength="200" placeholder="Ej.: pedido BT-1010">
   <p class="err" id="eUso" role="alert"></p><button class="btn deep" type="submit">Guardar movimiento</button></form>`:''}
  <form class="pan" id="fMat"><h2>Nuevo material</h2>
   <label for="mtN">Nombre</label><input class="in" id="mtN" maxlength="120" required placeholder="Ej.: Melamina nogal 15 mm">
   <label for="mtC">Categoría</label><select class="in" id="mtC">${opciones(CATEGORIAS_MATERIAL,'melamina')}</select>
   <label for="mtU">Unidad</label><input class="in" id="mtU" maxlength="20" required placeholder="plancha, par, metro…">
   <label for="mtX">Mínimo antes de avisar</label><input class="in" id="mtX" type="number" min="0" step="0.01" inputmode="decimal" value="0">
   <label for="mtP">Proveedor habitual</label><select class="in" id="mtP">${op()}</select>
   <p class="err" id="eMat" role="alert"></p><button class="btn deep" type="submit">Crear material</button></form>
  <form class="pan" id="fProv"><h2>Nuevo proveedor</h2>
   <label for="vN">Nombre</label><input class="in" id="vN" maxlength="120" required>
   <label for="vT">Teléfono (opcional)</label><input class="in" id="vT" type="tel" maxlength="30">
   <p class="err" id="eProv" role="alert"></p><button class="btn deep" type="submit">Crear proveedor</button>
   ${d.proveedores.length?`<ul class="lista">${d.proveedores.map(p=>`<li><b>${esc(p.nombre)}</b> <small>${esc(p.telefono)}</small></li>`).join('')}</ul>`:''}</form></div>
  <div class="pan tw"><h2>Últimos movimientos</h2>${d.movsMaterial.length?`<table class="tbl"><tr><th>Fecha</th><th>Material</th><th>Tipo</th><th class="r">Cantidad</th><th class="r">Queda</th><th>Nota</th></tr>
   ${d.movsMaterial.slice(0,30).map(x=>`<tr><td>${fdate(x.fecha)}</td><td>${esc(mat(x.material)?.nombre||'')}</td><td><span class="tag mv-${x.tipo==='compra'?'entrada':x.tipo}">${TIPOS_MATERIAL[x.tipo]||esc(x.tipo)}</span></td><td class="r">${x.cantidad>0?'+':''}${x.cantidad}</td><td class="r">${x.final}</td><td>${esc(x.nota)}</td></tr>`).join('')}</table>`:vacio('Todavía no hay movimientos.')}</div>`;
}
export const leerCompra=()=>({material:$('#bM').value,proveedor:$('#bP').value,cantidad:$('#bC').value,costo:$('#bQ').value,fecha:$('#bF').value});
export const leerUso=()=>({material:$('#uM').value,tipo:$('#uT').value,cantidad:$('#uC').value,nota:$('#uN').value});
export const leerMaterial=()=>({nombre:$('#mtN').value,categoria:$('#mtC').value,unidad:$('#mtU').value,minimo:$('#mtX').value,proveedor:$('#mtP').value});
export const leerProveedor=()=>({nombre:$('#vN').value,telefono:$('#vT').value});
