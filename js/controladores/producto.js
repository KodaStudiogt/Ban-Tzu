/* Controlador: hoja de producto (elegir madera, tela, medida y cantidad; favoritos; agregar al carrito). */

import {estado} from './estado.js';
import {$,$$,toast} from '../vistas/dom.js';
import {hoja,pintarHoja,revelarModelo,desmontarModelo,pintarMuestras,marcarMuestra,pintarMedidas,pintarPrecio,pintarCantidad,marcarFavorito,estadoPuertas,pintarEncaje} from '../vistas/producto.js';
import {setMat,toggleDoors,despertar} from '../vistas/motor3d.js';
import {Q} from '../vistas/formato.js';
import {hayWhatsApp,enlaceCotizar} from '../modelos/contacto.js';
import {WOODS,DOORS,sizeOf,matOf,unitPrice} from '../modelos/catalogo.js';
import {Store} from '../modelos/almacen.js';
import {agregar} from '../modelos/carrito.js';
import {actualizarBarra} from './navegacion.js';
import {abrirCuenta} from './autenticacion.js';
import {soltarTarjetas} from '../vistas/catalogo.js';

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

const refrescarPrecio=()=>pintarPrecio(estado.cur.p,estado.cur.cm,estado.vm);

function muestras(id,lista,key,icono){
  pintarMuestras(id,lista,estado.cur[key],icono);
  $$(id+' button').forEach(b=>b.onclick=()=>{estado.cur[key]=b.dataset.c;setMat(estado.vm.el,estado.cur);marcarMuestra(id,b)});
}
function medidas(sz){
  pintarMedidas(sz,estado.cur.cm);if(!sz)return;
  $$('#swS button').forEach(b=>b.onclick=()=>{estado.cur.cm=+b.dataset.cm;refrescarPrecio()});
  const r=$('#szR');r.oninput=()=>{estado.cur.cm=+r.value;refrescarPrecio()};
}

let temporizador=null,revelar=null;
/* wood (opcional): abre la hoja con ese acabado ya elegido. */
export function abrirProducto(p,wood){
  clearTimeout(temporizador);clearTimeout(revelar);
  /* el mueble 3D de la tarjeta que se tocó deja de dibujarse detrás del diálogo */
  soltarTarjetas();
  const sz=sizeOf(p),{user}=estado;
  estado.cur={p,...matOf(p),cm:sz?sz.base:0};estado.qty=1;
  estado.vm=pintarHoja(p,Store.stock(p.id),!!(user&&Store.favs(user.email).includes(p.id)));
  if(wood){estado.cur.wood=wood;setMat(estado.vm.el,{...matOf(p),wood})}
  muestras('#swW',WOODS,'wood');muestras('#swF',DOORS,'door',true);medidas(sz);refrescarPrecio();
  hoja.showModal();estado.vm.sc=null;despertar();
  /* primero se abre el diálogo y, ya quieto, aparece el mueble; las puertas se abren un momento después */
  revelar=setTimeout(revelarModelo,reduce?0:260);
  temporizador=setTimeout(()=>{if(estado.vm)estadoPuertas(toggleDoors(estado.vm,true))},reduce?600:1300);
}

export function iniciarProducto(){
  hoja.addEventListener('close',()=>{if(hoja.open)return;clearTimeout(temporizador);clearTimeout(revelar);if(estado.vm){desmontarModelo(estado.vm);estado.vm=null}});
  $('#sClose').onclick=()=>hoja.close();
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
  $('#qM').onclick=()=>{estado.qty=Math.max(1,estado.qty-1);pintarCantidad(estado.qty)};
  $('#qP').onclick=()=>{estado.qty=Math.min(Math.max(1,Store.stock(estado.cur.p.id)),estado.qty+1);pintarCantidad(estado.qty)};
  $('#sAdd').onclick=()=>{
    const {p,wood,door,cm}=estado.cur,n=estado.qty;
    const r=agregar(estado.cart,p,wood,door,n,cm);
    if(r.error)toast(r.error);else{actualizarBarra();toast(`Agregado: ${p.n} × ${n}`)}
    hoja.close();
  };
  $('#sFav').onclick=async()=>{
    const {user}=estado;
    if(!user){hoja.close();return abrirCuenta('in','Ingresa para guardar tus favoritos')}
    const on=await Store.toggleFav(user.email,estado.cur.p.id);marcarFavorito(on);toast(on?'Guardado en tus favoritos':'Quitado de tus favoritos');
  };
  /* girar el mueble arrastrando */
  const dv=$('#sv');let lx,ly;
  let mv=0;
  dv.addEventListener('pointerdown',e=>{const vm=estado.vm;if(!vm||e.target.closest('button'))return;vm.drag=true;mv=0;lx=e.clientX;ly=e.clientY;dv.setPointerCapture(e.pointerId)});
  dv.addEventListener('pointermove',e=>{const vm=estado.vm;if(!vm||!vm.drag)return;mv+=Math.abs(e.clientX-lx)+Math.abs(e.clientY-ly);vm.ry+=(e.clientX-lx)*.6;vm.rx=Math.max(-55,Math.min(-4,vm.rx-(e.clientY-ly)*.3));lx=e.clientX;ly=e.clientY});
  dv.addEventListener('pointerup',()=>{const vm=estado.vm;if(!vm||!vm.drag)return;vm.drag=false;if(mv<6&&vm.uses.includes('o')){clearTimeout(temporizador);estadoPuertas(toggleDoors(vm))}});
  $('#sOpen').onclick=()=>{clearTimeout(temporizador);estadoPuertas(toggleDoors(estado.vm))};
  $('#wallI').oninput=()=>pintarEncaje(+$('#wallI').value,estado.cur.cm||estado.cur.p.wd||0);
  $('#sQuote').onclick=()=>{
    const {p,wood,door,cm}=estado.cur,w=WOODS.find(x=>x[1]===wood),d=DOORS.find(x=>x[1]===door),u=unitPrice(p,cm);
    const msg=`Hola Bán-Tzu, quiero cotizar: ${p.n}${cm?' de '+cm+' cm de ancho':''}, acabado ${w?w[0]:''}${estado.vm.uses.includes('o')&&d?', puertas de '+d[0].toLowerCase():''}, cantidad ${estado.qty}. Precio de referencia en la web: ${Q(u*estado.qty)}.`;
    if(hayWhatsApp){window.open(enlaceCotizar(msg),'_blank','noopener');return}
    /* Messenger no acepta el mensaje en el enlace: se copia para pegarlo en el chat */
    (navigator.clipboard?navigator.clipboard.writeText(msg):Promise.reject()).then(()=>toast('Copiamos tu configuración. Pégala en el chat de Messenger.'),()=>toast('Abrimos Messenger. Cuéntanos qué mueble quieres.'));
    window.open(enlaceCotizar(),'_blank','noopener');
  };
}
