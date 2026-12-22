/* Vista del ERP: reportes por año, con descarga para Excel. */

import {esc} from '../formato.js';
import {ab,opciones,vacio,Qc,nombreMes,sumar} from './ayudas.js';
import {REPORTES,reporte} from '../../modelos/erp.js';

export function vistaReportes(d){
  const {tipo,anio}=d.rep,r=reporte(tipo,anio,d),actual=String(new Date().getFullYear());
  const anios=[...new Set([actual,...d.orders.map(o=>o.date.slice(0,4)),...d.gastos.map(g=>g.fecha.slice(0,4))])].sort().reverse();
  const celda=(v,i)=>typeof v==='number'?`<td class="r">${r.dinero.includes(i)?Qc(v):v}</td>`:`<td>${esc(i===0&&tipo==='mes'?nombreMes(v):v)}</td>`;
  const total=r.columnas.map((_,i)=>i===0?'Total':typeof r.filas[0]?.[i]==='number'?Math.round(sumar(r.filas,f=>f[i])*100)/100:'');
  return ab('Reportes','Ventas y utilidad del año. La descarga se abre directo en Excel.',
   `<div class="filtros"><label class="mes">Reporte <select class="sel" id="rTipo">${opciones(REPORTES,tipo)}</select></label><label class="mes">Año <select class="sel" id="rAnio">${anios.map(a=>`<option ${a===anio?'selected':''}>${a}</option>`).join('')}</select></label><button class="btn deep" id="rBajar" ${r.filas.length?'':'disabled'}>Descargar para Excel</button></div>`)+`
  <div class="pan tw">${r.filas.length?`<table class="tbl"><tr>${r.columnas.map((c,i)=>`<th class="${typeof r.filas[0][i]==='number'?'r':''}">${c}</th>`).join('')}</tr>${r.filas.map(f=>`<tr>${f.map(celda).join('')}</tr>`).join('')}
   <tr class="total">${total.map((v,i)=>typeof v==='number'?celda(v,i):`<td>${v}</td>`).join('')}</tr></table>`:vacio('No hay datos en ese año.')}</div>
  ${tipo==='mes'?'<p class="ayuda">Utilidad = ventas (pedidos hechos en el mes) menos los gastos anotados en Finanzas.</p>':''}`;
}
