/* Vista: hoja de producto (modelo 3D, madera, tela, medida, precio y cantidad). */

import {$,$$} from './dom.js';
import {Q,etiquetaStock} from './formato.js';
import {unitPrice,oldPrice,sizeOf,matOf,TINT} from '../modelos/catalogo.js';
import {M,mount,despertar} from './motor3d.js';

export const estadoPuertas=on=>{const b=$('#sOpen');b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=on?'Cerrar puertas':'Abrir puertas'};

export const hoja=$('#sheet');

/* Pinta la hoja y devuelve el modelo 3D montado. */
export function pintarHoja(p,stock,esFavorito){
  $('#sName').textContent=p.n;$('#sDim').textContent=p.dim;
  const[t,l]=etiquetaStock(stock);$('#sStock').className='stk '+t;$('#sStock').textContent=l;
  $('#sAdd').disabled=t==='bad';$('#sAdd').textContent=t==='bad'?'Agotado por ahora':'Agregar al carrito';
  $('#qN').textContent=1;
  $('#sv').style.setProperty('--tint',TINT[p.id]);
  /* El mueble se arma completo de una vez y queda oculto mientras el diálogo se abre; revelarModelo() lo muestra al terminar.
     Antes cada pieza caía por separado con su propia animación al mismo tiempo que se abría el diálogo, y eso lo trababa. */
  $('#sStage').classList.remove('lista');
  const vm=mount($('#sStage'),p.m,{...matOf(p),k:.94,speed:0,ry:24});vm.vis=true;
  $('#fsF').hidden=!vm.uses.includes('o');estadoPuertas(false);$('#wallI').value='';
  marcarFavorito(esFavorito);
  return vm;
}
export const revelarModelo=()=>$('#sStage').classList.add('lista');
export function desmontarModelo(vm){M.delete(vm);vm.el.remove();$('#sStage').__m=null}
export function pintarMuestras(id,lista,elegido,icono){
  $(id).innerHTML=lista.map(([n,c])=>`<button aria-pressed="${c===elegido}" data-c="${c}"><i ${icono?`class="dp dp-${c}"`:`style="background:${c}"`}></i>${n}</button>`).join('');
}
/* ¿Cabe en tu espacio? Compara el ancho del mueble con el de la pared. */
export function pintarEncaje(pared,ancho){
  const bar=$('#fitBar'),r=$('#fitR');
  if(!pared||pared<30){bar.hidden=true;r.textContent='';r.className='fit-r';return}
  const sobra=pared-ancho,pct=Math.min(100,Math.round(ancho/pared*100));
  bar.hidden=false;$('#fitFill').style.width=pct+'%';bar.classList.toggle('no',sobra<0);
  r.className='fit-r '+(sobra<0?'no':sobra<10?'tight':'yes');
  r.textContent=sobra<0?`No cabe: el mueble mide ${ancho} cm y te faltan ${-sobra} cm. Prueba una medida menor.`:
    sobra<10?`Cabe justo: sobran ${sobra} cm. Revisa zócalos y puertas al abrir.`:`Sí cabe: el mueble mide ${ancho} cm y te sobran ${sobra} cm.`;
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
  if(vm){vm.sx=cm/sz.base;vm.sc=null;vm.applied=false;despertar()}
  pintarEncaje(+$('#wallI').value,cm);
}
export const pintarCantidad=n=>{$('#qN').textContent=n};
export const marcarFavorito=on=>$('#sFav').setAttribute('aria-pressed',!!on);
