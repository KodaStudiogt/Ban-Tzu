/* Vista: hoja de producto (modelo 3D, madera, tela, medida, precio y cantidad). */

import {$,$$} from './dom.js';
import {Q,etiquetaStock} from './formato.js';
import {unitPrice,oldPrice,sizeOf,matOf} from '../modelos/catalogo.js';
import {M,mount} from './motor3d.js';

export const hoja=$('#sheet');

/* Pinta la hoja y devuelve el modelo 3D montado. */
export function pintarHoja(p,stock,esFavorito){
  $('#sName').textContent=p.n;$('#sDim').textContent=p.dim;
  const[t,l]=etiquetaStock(stock);$('#sStock').className='stk '+t;$('#sStock').textContent=l;
  $('#sAdd').disabled=t==='bad';$('#sAdd').textContent=t==='bad'?'Agotado por ahora':'Agregar al carrito';
  $('#qN').textContent=1;
  const vm=mount($('#sStage'),p.m,{...matOf(p),k:.76,speed:.5,ry:30,build:true});vm.vis=true;
  $('#fsF').hidden=!vm.uses.includes('f');
  marcarFavorito(esFavorito);
  return vm;
}
export function desmontarModelo(vm){M.delete(vm);vm.el.remove();$('#sStage').__m=null}
export function pintarMuestras(id,lista,elegido){
  $(id).innerHTML=lista.map(([n,c])=>`<button aria-pressed="${c===elegido}" data-c="${c}"><i style="background:${c}"></i>${n}</button>`).join('');
}
export function marcarMuestra(id,boton){$$(id+' button').forEach(x=>x.setAttribute('aria-pressed',x===boton))}
export function pintarMedidas(sz,cm){
  $('#fsS').hidden=!sz;if(!sz)return;
  $('#szL').textContent=sz.label;
  $('#swS').innerHTML=sz.presets.map(([n,c])=>`<button data-cm="${c}" aria-pressed="false">${n}<small>&nbsp;${c} cm</small></button>`).join('');
  const r=$('#szR');r.min=sz.min;r.max=sz.max;r.value=cm;
  $('#szN').textContent=`Medidas de ${sz.min} a ${sz.max} cm. El precio cambia según la medida; lo confirmamos contigo al cotizar.`;
}
export function pintarPrecio(p,cm,vm){
  const u=unitPrice(p,cm),o=oldPrice(p,cm);
  $('#sPrice').innerHTML=Q(u)+(o?` <span class="old">${Q(o)}</span>`:'');
  const sz=sizeOf(p);if(!sz)return;
  $('#szO').textContent=cm+' cm';$('#szR').value=cm;
  $$('#swS button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.cm===cm));
  if(vm)vm.sx=cm/sz.base;
}
export const pintarCantidad=n=>{$('#qN').textContent=n};
export const marcarFavorito=on=>$('#sFav').setAttribute('aria-pressed',!!on);
