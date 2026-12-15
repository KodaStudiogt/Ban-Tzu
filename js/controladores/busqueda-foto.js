/* Controlador: "Busca por foto". Compara las proporciones y el tono de una foto con los muebles del catálogo.
   Todo se calcula en el dispositivo; la foto no se envía a ningún servidor. La coincidencia es aproximada. */

import {$,$$,toast} from '../vistas/dom.js';
import {esc,Q} from '../vistas/formato.js';
import {P,WOODS,prod} from '../modelos/catalogo.js';
import {hydrateThumbs} from '../vistas/miniaturas.js';
import {abrirProducto} from './producto.js';

/* Proporción alto/ancho de cada mueble, tomada de sus fotos. */
const RATIO={zambra:1.0,kala:1.58,toliman:1.96,soloma:1.22,tocador:1.47,santaelena:2.2,mabel:1.44,galicia:1.44};
let lista=[],orden='m';

const lum=hex=>{const n=parseInt(hex.slice(1),16);return(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255};

/* Mide el mueble de la foto: recuadro que lo contiene (lo que difiere del fondo) y su tono medio. */
function analizar(img){
  const L=64,k=L/Math.max(img.naturalWidth,img.naturalHeight),w=Math.max(8,Math.round(img.naturalWidth*k)),h=Math.max(8,Math.round(img.naturalHeight*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,at=(i,j)=>(j*w+i)*4;
  let br=0,bg=0,bb=0,n=0;
  for(let i=0;i<w;i++)for(const j of[0,h-1]){const o=at(i,j);br+=d[o];bg+=d[o+1];bb+=d[o+2];n++}
  for(let j=0;j<h;j++)for(const i of[0,w-1]){const o=at(i,j);br+=d[o];bg+=d[o+1];bb+=d[o+2];n++}
  br/=n;bg/=n;bb/=n;
  let x0=w,x1=0,y0=h,y1=0,cnt=0,ls=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=at(i,j),dist=Math.hypot(d[o]-br,d[o+1]-bg,d[o+2]-bb);
    if(dist>48){cnt++;ls+=(.2126*d[o]+.7152*d[o+1]+.0722*d[o+2])/255;if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}}
  if(cnt<w*h*.06||x1<=x0||y1<=y0)return{ratio:img.naturalHeight/img.naturalWidth,tone:.4};
  return{ratio:(y1-y0+1)/(x1-x0+1),tone:ls/cnt};
}
function comparar(f){
  return P.map(p=>{
    const r=RATIO[p.id]||1.4,tone=lum(WOODS[p.w??0][1])+(p.door==='p'?.06:.22);
    const sr=1-Math.min(1,Math.abs(Math.log(f.ratio/r))/Math.log(2)),st=1-Math.min(1,Math.abs(f.tone-tone)/.5);
    return{p,pct:Math.round(52+(.7*sr+.3*st)*44)};
  });
}
function pintar(){
  const L=[...lista].sort((a,b)=>orden==='m'?b.pct-a.pct:orden==='p'?a.p.p-b.p.p:b.p.p-a.p.p);
  $('#phRes').innerHTML=L.map(({p,pct})=>`<button class="ph-it" data-id="${p.id}"><span class="th" data-pid="${p.id}"></span><div><b>${esc(p.n)}</b><small>${esc(p.dim)}</small><span class="price">${Q(p.p)}</span></div><em class="ph-m">${pct}% de coincidencia</em></button>`).join('');
  hydrateThumbs($('#phRes'));
  $$('#phRes .ph-it').forEach(b=>b.onclick=()=>{$('#photoD').close();abrirProducto(prod(b.dataset.id))});
}
const marcarOrden=()=>$$('#phSort button').forEach(x=>x.classList.toggle('on',x.dataset.s===orden));

export function iniciarBusquedaFoto(){
  $('#phOpen').onclick=()=>$('#photoD').showModal();
  $('#phClose').onclick=()=>$('#photoD').close();
  $$('#phSort button').forEach(b=>b.onclick=()=>{orden=b.dataset.s;marcarOrden();pintar()});
  $('#phFile').onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const url=URL.createObjectURL(f),img=$('#phImg');
    img.onload=()=>{lista=comparar(analizar(img));orden='m';marcarOrden();
      $('#phFrame').hidden=false;$('#phSort').hidden=false;$('#phNote').hidden=false;pintar();URL.revokeObjectURL(url)};
    img.onerror=()=>toast('No pudimos leer esa imagen. Prueba con otra foto.');
    img.src=url;
  };
}
