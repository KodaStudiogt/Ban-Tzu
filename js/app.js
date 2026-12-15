/* Interfaz de la app Ban-Tzu: inicio, inventario 3D, carrito, cuenta del comprador y panel del administrador. */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fdate=iso=>new Date(iso).toLocaleDateString('es-GT',{day:'numeric',month:'short',year:'numeric'});
const first=n=>(n||'').split(' ')[0];
let user=null,cart=[],filter='todos',cur=null,vm=null,qty=1,pendingCheckout=false,pendingNav=null,admMod='resumen',hm=null;

let tt;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800)}

/* ---------- navegación ---------- */
function nav(name){if(location.hash==='#'+name)route();else location.hash=name}
function route(){
  const h=location.hash.slice(1);let v='home';
  if(h==='cuenta'){if(user)v=user.role==='admin'?'admin':'account';else{pendingNav='cuenta';openAuth('in','Ingresa para ver tus compras')}}
  if(h==='admin'){if(user&&user.role==='admin')v='admin';else{pendingNav='admin';openAuth('in','Ingresa como administrador')}}
  $$('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));
  $('#bar').hidden=v==='admin';
  if(v==='account')renderAccount();
  if(v==='admin')renderAdmin();
  scrollTo(0,0);
}
addEventListener('hashchange',route);
const TARGETS={inventario:'.inv-head',como:'#como',fabrica:'#fabrica',inicio:'#v-home'};
function scrollToSec(k){
  const go=()=>{const el=$(TARGETS[k]);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})};
  if(!$('#v-home').classList.contains('on')){nav('inicio');setTimeout(go,60)}else go();
}
$$('[data-scroll]').forEach(b=>b.onclick=()=>scrollToSec(b.dataset.scroll));

/* ---------- barra y menú ---------- */
function renderBar(){
  const n=cart.reduce((s,c)=>s+c.qty,0);const b=$('#cartN');b.hidden=!n;b.textContent=n;
  $('#avBtn').setAttribute('aria-label',user?'Mi cuenta':'Ingresar');
}
function renderDrawer(){
  $('#drUser').innerHTML=user?`Sesión iniciada<b>${esc(user.name)}</b>`:`Bienvenido<b>Conoce Bán-Tzu</b>`;
  const L=[['Inicio','empieza aquí',()=>scrollToSec('inicio')],['La sala','muebles en 3D',()=>scrollToSec('inventario')],['Así lo vives','4 pasos',()=>scrollToSec('como')],['Fábrica','hecho en Guatemala',()=>scrollToSec('fabrica')],
    ['Carrito','tu pedido',()=>openCart()]];
  if(user&&user.role==='admin')L.push(['Panel','administrador',()=>nav('admin')]);
  else L.push(['Mis compras','tu panel',()=>nav('cuenta')]);
  $('#drLinks').innerHTML=L.map(([t,s],i)=>`<button style="--i:${i}">${t}<small>${s}</small></button>`).join('');
  $$('#drLinks button').forEach((b,i)=>b.onclick=()=>{closeDrawer();setTimeout(L[i][2],180)});
  $('#drFoot').innerHTML=user?`<button class="btn line" id="dLogout">Cerrar sesión</button>`:`<button class="btn line" id="dIn">Ingresar</button><button class="btn tan" id="dReg">Crear cuenta</button>`;
  if(user)$('#dLogout').onclick=()=>{closeDrawer();logout()};
  else{$('#dIn').onclick=()=>{closeDrawer();openAuth('in')};$('#dReg').onclick=()=>{closeDrawer();openAuth('reg')}}
}
function openDrawer(){$('#drawer').classList.add('on');$('#scrim').classList.add('on');$('#drawer').setAttribute('aria-hidden','false');$('#burger').setAttribute('aria-expanded','true');$('#drClose').focus()}
function closeDrawer(){$('#drawer').classList.remove('on');$('#scrim').classList.remove('on');$('#drawer').setAttribute('aria-hidden','true');$('#burger').setAttribute('aria-expanded','false')}
$('#burger').onclick=openDrawer;$('#drClose').onclick=closeDrawer;$('#scrim').onclick=closeDrawer;
addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
$('#avBtn').onclick=()=>user?nav(user.role==='admin'?'admin':'cuenta'):openAuth('in');
$('#cartBtn').onclick=()=>openCart();

/* ---------- portada con mueble 3D ---------- */
const HERO=['zambra','mabel','santaelena','kala'];
let heroTimer=null;
function setHotState(b,on){b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=on?'Cerrar puertas':'Abrir puertas'}
function setHero(i){
  clearTimeout(heroTimer);
  $$('#picker button').forEach((b,j)=>b.classList.toggle('on',i===j));
  const p=prod(HERO[i]);$('.hero2-stage').style.setProperty('--tint',TINT[p.id]);
  $('#heroCard').classList.add('swap');setTimeout(()=>$('#heroCard').classList.remove('swap'),260);
  hm=mount($('#hmodel'),p.m,{...matOf(p),k:innerWidth<700?.8:.56,build:true,ry:22,speed:.18});
  setHotState($('#hotDoors'),false);
  $('#heroCard').innerHTML=`<b>${esc(p.n)}</b><small>${esc(p.dim)}</small><span class="price">${Q(p.p)}</span><button class="btn tan sm" id="heroSee">Personalizar</button>`;
  $('#heroSee').onclick=()=>openP(p);
  heroTimer=setTimeout(()=>setHotState($('#hotDoors'),toggleDoors(hm,true)),1700);
}
function initHero(){
  $('#picker').innerHTML=HERO.map(id=>`<button>${esc(prod(id).n.replace(/^\S+ /,''))}</button>`).join('');
  $$('#picker button').forEach((b,i)=>b.onclick=()=>setHero(i));
  setHero(0);
  $('#hotDoors').onclick=()=>{clearTimeout(heroTimer);setHotState($('#hotDoors'),toggleDoors(hm))};
  const s=$('.hero2-stage');let down=null;
  s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hm.hover=true;hm.base=hm.ry}});
  s.addEventListener('pointermove',e=>{if(!hm.hover)return;const r=s.getBoundingClientRect();hm.tx=hm.base+((e.clientX-r.left)/r.width-.5)*160;hm.rxT=-20+((e.clientY-r.top)/r.height-.5)*-20});
  s.addEventListener('pointerleave',()=>{hm.hover=false});
  $('#hmodel').addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  $('#hmodel').addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){clearTimeout(heroTimer);setHotState($('#hotDoors'),toggleDoors(hm))}down=null});
}

/* ---------- inventario: carrusel que se sale del borde ---------- */
const stockTag=id=>{const n=Store.stock(id);return n===0?['bad','Agotado']:n<=3?['warn','Quedan '+n]:['ok','Disponible']};
function renderChips(){
  const L=[['todos','Todos'],...Object.entries(CATS)];
  $('#chips').innerHTML=L.map(([k,l])=>`<button class="chip ${k===filter?'on':''}" data-k="${k}">${l}</button>`).join('');
  $$('#chips .chip').forEach(b=>b.onclick=()=>{filter=b.dataset.k;renderChips();applyFilter()});
}
function renderRail(){
  const rail=$('#rail');
  rail.innerHTML=P.map(p=>{const[t,l]=stockTag(p.id);return `<article class="cardp" style="--tint:${TINT[p.id]}" tabindex="0" role="button" data-id="${p.id}" aria-label="${esc(p.n)}, ${Q(p.p)}. Abrir y personalizar">
   <div class="stage"></div>${p.seal?`<span class="stamp">${esc(p.seal)}</span>`:''}
   <h3>${esc(p.n)}</h3><p class="dim">${esc(p.dim)}</p>
   <div class="row"><span class="price">${Q(p.p)}</span>${p.old?`<span class="old">${Q(p.old)}</span>`:''}${t==='bad'?`<span class="out">Agotado</span>`:`<span class="go">Abrir y personalizar</span>`}</div></article>`}).join('');
  let moved=0;
  $$('.cardp').forEach(card=>{
    const p=prod(card.dataset.id),st=card.querySelector('.stage');
    const m=mount(st,p.m,{...matOf(p),k:.8,relief:true,ry:30,rx:-18});follow(card,m,60);card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')toggleDoors(m,true)});card.addEventListener('pointerleave',()=>toggleDoors(m,false));
    card.onclick=()=>{if(moved>6){moved=0;return}openP(p)};
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openP(p)}};
  });
  /* arrastrar con el mouse */
  let dn=false,sx=0,sl=0;
  rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dn=true;sx=e.clientX;sl=rail.scrollLeft;moved=0});
  addEventListener('pointermove',e=>{if(!dn)return;const d=e.clientX-sx;moved=Math.max(moved,Math.abs(d));if(moved>6)rail.classList.add('drag');rail.scrollLeft=sl-d});
  addEventListener('pointerup',()=>{if(dn){dn=false;rail.classList.remove('drag')}});
  const step=()=>($('.cardp:not([hidden])')?.offsetWidth||320)*1.2;
  $('#rPrev').onclick=()=>rail.scrollBy({left:-step(),behavior:'smooth'});
  $('#rNext').onclick=()=>rail.scrollBy({left:step(),behavior:'smooth'});
  rail.addEventListener('keydown',e=>{if(e.key==='ArrowRight')rail.scrollBy({left:step(),behavior:'smooth'});if(e.key==='ArrowLeft')rail.scrollBy({left:-step(),behavior:'smooth'})});
}
function applyFilter(){
  $$('.cardp').forEach(c=>c.hidden=filter!=='todos'&&prod(c.dataset.id).c!==filter);
  $('#rail').scrollLeft=0;requestAnimationFrame(()=>{M.forEach(m=>{m.sc=null;m.applied=false})});
}

/* ---------- hoja de producto ---------- */
const sheet=$('#sheet');
function swatches(id,list,key,icon){
  const box=$(id);
  box.innerHTML=list.map(([n,c])=>`<button aria-pressed="${c===cur[key]}" data-c="${c}"><i ${icon?`class="dp dp-${c}"`:`style="background:${c}"`}></i>${n}</button>`).join('');
  $$(id+' button').forEach(b=>b.onclick=()=>{cur[key]=b.dataset.c;setMat(vm.el,cur);$$(id+' button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
}
function fitCheck(){
  const wall=+$('#wallI').value,w=(cur.cm||cur.p.wd||0),bar=$('#fitBar'),r=$('#fitR');
  if(!wall||wall<30){bar.hidden=true;r.textContent='';r.className='fit-r';return}
  const left=wall-w,pct=Math.min(100,Math.round(w/wall*100));
  bar.hidden=false;$('#fitFill').style.width=pct+'%';bar.classList.toggle('no',left<0);
  r.className='fit-r '+(left<0?'no':left<10?'tight':'yes');
  r.textContent=left<0?`No cabe: el mueble mide ${w} cm y te faltan ${-left} cm. Prueba una medida menor.`:
    left<10?`Cabe justo: sobran ${left} cm. Revisa zócalos y puertas al abrir.`:`Sí cabe: el mueble mide ${w} cm y te sobran ${left} cm.`;
}
let openT=null;
function openP(p){
  clearTimeout(openT);const sz=sizeOf(p);cur={p,...matOf(p),cm:sz?sz.base:0};qty=1;
  $('#sName').textContent=p.n;$('#sDim').textContent=p.dim;
  const[t,l]=stockTag(p.id);$('#sStock').className='stk '+t;$('#sStock').textContent=l;
  $('#sAdd').disabled=t==='bad';$('#sAdd').textContent=t==='bad'?'Agotado por ahora':'Agregar al carrito';
  $('#qN').textContent=1;
  $('#sv').style.setProperty('--tint',TINT[p.id]);
  vm=mount($('#sStage'),p.m,{...matOf(p),k:.74,speed:.3,ry:24,build:true});vm.vis=true;
  $('#fsF').hidden=!vm.uses.includes('o');setHotState($('#sOpen'),false);$('#wallI').value='';
  swatches('#swW',WOODS,'wood');swatches('#swF',DOORS,'door',true);setupSize(p,sz);refreshPrice();fitCheck();
  $('#sFav').setAttribute('aria-pressed',!!(user&&Store.favs(user.email).includes(p.id)));
  sheet.showModal();vm.sc=null;openT=setTimeout(()=>{if(vm)setHotState($('#sOpen'),toggleDoors(vm,true))},1500);
}
sheet.addEventListener('close',()=>{if(sheet.open)return;clearTimeout(openT);if(vm){M.delete(vm);vm.el.remove();$('#sStage').__m=null;vm=null}});
$('#sClose').onclick=()=>sheet.close();
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
$('#qM').onclick=()=>{qty=Math.max(1,qty-1);$('#qN').textContent=qty};
$('#qP').onclick=()=>{qty=Math.min(Math.max(1,Store.stock(cur.p.id)),qty+1);$('#qN').textContent=qty};
$('#sAdd').onclick=()=>{addToCart(cur.p,cur.wood,cur.door,qty,cur.cm);sheet.close()};
$('#sOpen').onclick=()=>{clearTimeout(openT);setHotState($('#sOpen'),toggleDoors(vm))};
$('#wallI').oninput=fitCheck;
$('#sQuote').onclick=()=>{
  const p=cur.p,w=WOODS.find(x=>x[1]===cur.wood),d=DOORS.find(x=>x[1]===cur.door),u=unitPrice(p,cur.cm);
  const msg=`Hola Bán-Tzu, quiero cotizar: ${p.n}${cur.cm?' de '+cur.cm+' cm de ancho':''}, acabado ${w?w[0]:''}${vm.uses.includes('o')&&d?', puertas de '+d[0].toLowerCase():''}, cantidad ${qty}. Precio de referencia en la web: ${Q(u*qty)}.`;
  (navigator.clipboard?navigator.clipboard.writeText(msg):Promise.reject()).then(()=>toast('Copiamos tu configuración. Pégala en el chat de Messenger.'),()=>toast('Abrimos Messenger. Cuéntanos qué mueble quieres.'));
  window.open(MESSENGER,'_blank','noopener');
};
$('#sFav').onclick=()=>{
  if(!user){sheet.close();return openAuth('in','Ingresa para guardar tus favoritos')}
  const on=Store.toggleFav(user.email,cur.p.id);$('#sFav').setAttribute('aria-pressed',on);toast(on?'Guardado en tus favoritos':'Quitado de tus favoritos');
};
(()=>{const dv=$('#sv');let lx,ly,mv=0;
  dv.addEventListener('pointerdown',e=>{if(!vm||e.target.closest('button'))return;vm.drag=true;mv=0;lx=e.clientX;ly=e.clientY;dv.setPointerCapture(e.pointerId)});
  dv.addEventListener('pointermove',e=>{if(!vm||!vm.drag)return;mv+=Math.abs(e.clientX-lx)+Math.abs(e.clientY-ly);vm.ry+=(e.clientX-lx)*.6;vm.rx=Math.max(-55,Math.min(-4,vm.rx-(e.clientY-ly)*.3));lx=e.clientX;ly=e.clientY});
  dv.addEventListener('pointerup',()=>{if(!vm||!vm.drag)return;vm.drag=false;if(mv<6&&vm.uses.includes('o')){clearTimeout(openT);setHotState($('#sOpen'),toggleDoors(vm))}});
})();

/* ---------- medidas ---------- */
const cp=c=>c.price??unitPrice(prod(c.pid),c.cm);
function refreshPrice(){
  const p=cur.p,u=unitPrice(p,cur.cm),o=oldPrice(p,cur.cm);
  $('#sPrice').innerHTML=Q(u)+(o?` <span class="old">${Q(o)}</span>`:'');
  const sz=sizeOf(p);if(!sz)return;
  $('#szO').textContent=cur.cm+' cm';$('#szR').value=cur.cm;fitCheck();
  $$('#swS button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.cm===cur.cm));
  if(vm)vm.sx=cur.cm/sz.base;
}
function setupSize(p,sz){
  $('#fsS').hidden=!sz;if(!sz)return;
  $('#szL').textContent=sz.label;
  $('#swS').innerHTML=sz.presets.map(([n,cm])=>`<button data-cm="${cm}" aria-pressed="false">${n}<small>&nbsp;${cm} cm</small></button>`).join('');
  $$('#swS button').forEach(b=>b.onclick=()=>{cur.cm=+b.dataset.cm;refreshPrice()});
  const r=$('#szR');r.min=sz.min;r.max=sz.max;r.value=cur.cm;
  r.oninput=()=>{cur.cm=+r.value;refreshPrice()};
  $('#szN').textContent=`Medidas de ${sz.min} a ${sz.max} cm. El precio cambia según la medida; lo confirmamos contigo al cotizar.`;
}

/* ---------- carrito ---------- */
function addToCart(p,wood,door,n,cm){
  const max=Store.stock(p.id);
  const ex=cart.find(c=>c.pid===p.id&&c.wood===wood&&c.door===door&&(c.cm||0)===(cm||0));
  const have=cart.filter(c=>c.pid===p.id).reduce((s,c)=>s+c.qty,0);
  if(have+n>max){toast(`Solo hay ${max} disponibles de ${p.n}`);return}
  if(ex)ex.qty+=n;else cart.push({pid:p.id,qty:n,wood,door,cm:cm||0,price:unitPrice(p,cm)});
  Store.setCart(cart);renderBar();toast(`Agregado: ${p.n} × ${n}`);
}
const cartD=$('#cartD');
function openCart(){renderCart();if(!cartD.open)cartD.showModal()}
function renderCart(){
  const body=$('#cartBody');
  if(!cart.length){body.innerHTML=`<div class="empty"><h3>Tu carrito está vacío</h3><p>Elige un mueble del inventario y agrégalo aquí.</p><button class="btn deep" id="cEmpty">Ver el inventario</button></div>`;
    $('#cEmpty').onclick=()=>{cartD.close();scrollToSec('inventario')};return}
  const total=cart.reduce((s,c)=>s+cp(c)*c.qty,0);
  body.innerHTML=cart.map((c,i)=>{const p=prod(c.pid),w=WOODS.find(x=>x[1]===c.wood),f=DOORS.find(x=>x[1]===c.door);
    return `<div class="ci"><span class="th" data-pid="${p.id}" data-wood="${c.wood}" data-door="${c.door}"></span>
    <div><b>${esc(p.n)}</b><small>${c.cm?c.cm+' cm · ':''}${w?w[0]:''}${f?' · puertas '+f[0].toLowerCase():''}</small>
    <div class="qty"><button data-i="${i}" data-d="-1" aria-label="Menos">−</button><b>${c.qty}</b><button data-i="${i}" data-d="1" aria-label="Más">+</button></div></div>
    <div><div class="pr">${Q(cp(c)*c.qty)}</div><button class="rm" data-i="${i}" data-rm="1">Quitar</button></div></div>`}).join('')+
    `<div class="tot"><span>Total</span><b>${Q(total)}</b></div>
     <button class="btn deep" id="cGo">${user?'Confirmar pedido':'Crea tu cuenta para pedir'}</button>
     <p class="demo-hint">${user?'Te contactaremos para coordinar pago y entrega.':'Con tu cuenta puedes seguir tu pedido paso a paso.'}</p>`;
  hydrateThumbs(body);
  $$('#cartBody .qty button').forEach(b=>b.onclick=()=>{const c=cart[+b.dataset.i],d=+b.dataset.d;const max=Store.stock(c.pid);
    if(d>0&&c.qty>=max){toast(`Solo hay ${max} disponibles`);return}c.qty=Math.max(1,c.qty+d);Store.setCart(cart);renderBar();renderCart()});
  $$('#cartBody [data-rm]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.i,1);Store.setCart(cart);renderBar();renderCart()});
  $('#cGo').onclick=()=>{
    if(!user){pendingCheckout=true;cartD.close();return openAuth('reg','Crea tu cuenta para confirmar tu pedido')}
    const o=Store.place(user,cart);cart=[];Store.setCart([]);renderBar();
    body.innerHTML=`<div class="ok-box"><h3>¡Pedido recibido!</h3><p>Tu pedido <b>${o.id}</b> por ${Q(o.total)} ya está en nuestro sistema.<br>Síguelo desde tu panel.</p><br><button class="btn deep" id="cSee">Ver mis compras</button></div>`;
    $('#cSee').onclick=()=>{cartD.close();nav('cuenta')};
  };
}
$('#cClose').onclick=()=>cartD.close();
function hydrateThumbs(root){(root||document).querySelectorAll('.th[data-pid]').forEach(s=>{const p=prod(s.dataset.pid);mount(s,p.m,{...matOf(p,{wood:s.dataset.wood||undefined,door:s.dataset.door||undefined}),static:true,k:.74,ry:35,rx:-22})})}

/* ---------- búsqueda por foto (se calcula en el dispositivo) ---------- */
const RATIO={zambra:1.0,kala:1.58,toliman:1.96,soloma:1.22,tocador:1.47,santaelena:2.2,mabel:1.44,galicia:1.44};
const photoD=$('#photoD');let phList=[],phSort='m';
function lum(hex){const n=parseInt(hex.slice(1),16);return(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255}
function analyze(img){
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
function matchList(f){
  return P.map(p=>{
    const r=RATIO[p.id]||1.4,tone=lum(WOODS[p.w??0][1])+(p.door==='p'?.06:.22);
    const sr=1-Math.min(1,Math.abs(Math.log(f.ratio/r))/Math.log(2)),st=1-Math.min(1,Math.abs(f.tone-tone)/.5);
    return{p,pct:Math.round(52+(.7*sr+.3*st)*44)};
  });
}
function renderPhoto(){
  const L=[...phList].sort((a,b)=>phSort==='m'?b.pct-a.pct:phSort==='p'?a.p.p-b.p.p:b.p.p-a.p.p);
  $('#phRes').innerHTML=L.map(({p,pct})=>`<button class="ph-it" data-id="${p.id}"><span class="th" data-pid="${p.id}"></span><div><b>${esc(p.n)}</b><small>${esc(p.dim)}</small><span class="price">${Q(p.p)}</span></div><em class="ph-m">${pct}% de coincidencia</em></button>`).join('');
  hydrateThumbs($('#phRes'));
  $$('#phRes .ph-it').forEach(b=>b.onclick=()=>{photoD.close();openP(prod(b.dataset.id))});
}
$('#phOpen').onclick=()=>photoD.showModal();
$('#phClose').onclick=()=>photoD.close();
$$('#phSort button').forEach(b=>b.onclick=()=>{phSort=b.dataset.s;$$('#phSort button').forEach(x=>x.classList.toggle('on',x===b));renderPhoto()});
$('#phFile').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const url=URL.createObjectURL(f),img=$('#phImg');
  img.onload=()=>{phList=matchList(analyze(img));phSort='m';$$('#phSort button').forEach(x=>x.classList.toggle('on',x.dataset.s==='m'));
    $('#phFrame').hidden=false;$('#phSort').hidden=false;$('#phNote').hidden=false;renderPhoto();URL.revokeObjectURL(url)};
  img.onerror=()=>toast('No pudimos leer esa imagen. Prueba con otra foto.');
  img.src=url;
};

/* ---------- ojito de contraseña ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('.eye');if(!b)return;const i=b.parentElement.querySelector('input'),show=i.type==='password';
  i.type=show?'text':'password';b.setAttribute('aria-pressed',show);b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');i.focus()});

/* ---------- cuenta: ingresar / crear ---------- */
const authD=$('#authD');
function openAuth(tab='in',msg){
  setTab(tab);$('#aT').textContent=msg||'Tu cuenta';$('#eIn').textContent='';$('#eReg').textContent='';
  if(cartD.open)cartD.close();if(sheet.open)sheet.close();
  if(!authD.open)authD.showModal();
}
function setTab(t){
  $('#tabIn').setAttribute('aria-selected',t==='in');$('#tabReg').setAttribute('aria-selected',t==='reg');
  $('#fIn').hidden=t!=='in';$('#fReg').hidden=t!=='reg';
}
$('#tabIn').onclick=()=>setTab('in');$('#tabReg').onclick=()=>setTab('reg');$('#aClose').onclick=()=>authD.close();
function afterAuth(u,created){
  user=u;authD.close();renderBar();renderDrawer();
  toast(created?`Cuenta creada. ¡Bienvenido, ${first(u.name)}!`:`Hola de nuevo, ${first(u.name)}`);
  if(u.role==='admin'){pendingNav=null;pendingCheckout=false;return nav('admin')}
  if(pendingCheckout){pendingCheckout=false;return openCart()}
  if(pendingNav){const n=pendingNav;pendingNav=null;return nav(n==='admin'?'cuenta':n)}
  route();
}
$('#fIn').onsubmit=async e=>{e.preventDefault();const r=await Store.login($('#inE').value,$('#inP').value);
  if(r.error){$('#eIn').textContent=r.error;return}afterAuth(r.user,false)};
$('#fReg').onsubmit=async e=>{e.preventDefault();
  const r=await Store.register({name:$('#rN').value,email:$('#rE').value,phone:$('#rT').value,pass:$('#rP').value});
  if(r.error){$('#eReg').textContent=r.error;return}afterAuth(r.user,true)};
function logout(){Store.logout();user=null;renderBar();renderDrawer();nav('inicio');toast('Cerraste sesión')}

/* ---------- panel del comprador ---------- */
function track(status){return `<div class="track">${STEPS.map((s,i)=>`<div class="${i<=status?'done':''} ${i===status?'now':''}"><i>${i<status?'✓':i+1}</i>${s}</div>`).join('')}</div>`}
const itemsHTML=o=>o.items.map(i=>{const p=prod(i.pid);return `<div class="oi"><span class="th" data-pid="${p.id}" data-wood="${i.wood}" data-door="${i.door}"></span><div><b>${esc(p.n)}</b><small>${i.cm?i.cm+' cm · ':''}Cantidad ${i.qty} · ${Q(i.price*i.qty)}</small></div></div>`}).join('');
function renderAccount(){
  const os=Store.mine(user.email),last=os[0],spent=os.reduce((s,o)=>s+o.total,0),open=os.filter(o=>o.status<3).length;
  const fv=Store.favs(user.email).map(prod).filter(Boolean);
  $('#v-account').innerHTML=`
  <div class="ac-head"><h1>Hola, ${esc(first(user.name))}</h1><p class="script">Tu espacio en Bán-Tzu</p></div>
  <div class="kpis"><div class="kpi d"><small>Pedidos hechos</small><strong>${os.length}</strong></div>
   <div class="kpi c"><small>En proceso</small><strong>${open}</strong></div>
   <div class="kpi"><small>Total comprado</small><strong>${Q(spent)}</strong></div></div>
  <div class="cols"><div>
   <div class="pan"><h2>Tu pedido más reciente</h2>${last?`<p><b>${last.id}</b> · ${fdate(last.date)} · <span class="tag s${last.status}">${STEPS[last.status]}</span></p>${track(last.status)}${itemsHTML(last)}`:
     `<div class="empty"><h3>Aún no tienes pedidos</h3><p>Cuando compres, aquí verás cada paso.</p><button class="btn deep" id="acGo">Ver el inventario</button></div>`}</div>
   ${os.length>1?`<div class="pan"><h2>Historial</h2>${os.slice(1).map(o=>`<div class="ord"><div><b>${o.id}</b><br><small>${fdate(o.date)} · ${o.items.reduce((s,i)=>s+i.qty,0)} mueble(s)</small></div><div><span class="tag s${o.status}">${STEPS[o.status]}</span></div><b>${Q(o.total)}</b></div>`).join('')}</div>`:''}
  </div><div>
   <div class="pan"><h2>Favoritos</h2>${fv.length?`<div class="favs">${fv.map(p=>`<div class="fv" data-id="${p.id}"><span class="th" data-pid="${p.id}"></span><b>${esc(p.n)}</b><small>${Q(p.p)}</small></div>`).join('')}</div>`:`<p class="empty">Toca el corazón en un mueble para guardarlo aquí.</p>`}</div>
   <div class="pan"><h2>Mis datos</h2><p><b>${esc(user.name)}</b><br>${esc(user.email)}<br>${esc(user.phone||'Sin teléfono')}</p><br><button class="btn line sm" id="acOut">Cerrar sesión</button></div>
  </div></div>`;
  hydrateThumbs($('#v-account'));
  $$('#v-account .fv').forEach(f=>f.onclick=()=>openP(prod(f.dataset.id)));
  const g=$('#acGo');if(g)g.onclick=()=>scrollToSec('inventario');
  $('#acOut').onclick=logout;
}

/* ---------- panel del administrador ---------- */
const MODS=[['resumen','Resumen'],['pedidos','Pedidos'],['inventario','Inventario'],['clientes','Clientes'],['equipo','Equipo'],['erp','ERP y punto de venta']];
function renderAdmin(){
  const v=$('#v-admin');
  v.innerHTML=`<div class="adm"><aside class="aside"><div class="lg"><img src="assets/logo.png" alt="Bán-Tzu"></div><h4>Módulos</h4>
   ${MODS.map(([k,l])=>`<button class="${k===admMod?'on':''}" data-m="${k}">${l}${k==='erp'?'<small>pronto</small>':''}</button>`).join('')}
   <h4>Cuenta</h4><button data-m="_store">Ver la tienda</button><button data-m="_out">Cerrar sesión</button>
   <div class="me"><b>${esc(user.name)}</b>Administrador</div></aside><main class="amain" id="amain"></main></div>`;
  $$('#v-admin .aside button').forEach(b=>b.onclick=()=>{const m=b.dataset.m;if(m==='_out')return logout();if(m==='_store')return nav('inicio');admMod=m;renderAdmin()});
  $('#amain').innerHTML=ADM[admMod]();
  hydrateThumbs($('#amain'));
  if(admMod==='pedidos')$$('.sel').forEach(s=>s.onchange=()=>{Store.setStatus(s.dataset.id,+s.value);toast(`Pedido ${s.dataset.id}: ${STEPS[+s.value]}`);renderAdmin()});
  if(admMod==='equipo'){const f=$('#fTeam');f.onsubmit=async e=>{e.preventDefault();const r=await Store.createTeam({name:$('#tN').value,email:$('#tE').value,pass:$('#tP').value});
    if(r.error){$('#eTeam').textContent=r.error;return}toast('Cuenta del equipo creada: '+r.user.email);renderAdmin()}}
  if(admMod==='inventario')$$('.num').forEach(n=>n.onchange=()=>{Store.setStock(n.dataset.id,+n.value);toast('Inventario actualizado');renderAdmin();renderRailStock()});
}
function renderRailStock(){/* refresca etiquetas de stock del inventario público */ $$('.cardp').forEach(c=>{const[t]=stockTag(c.dataset.id);const g=c.querySelector('.go,.out');if(g){g.className=t==='bad'?'out':'go';g.textContent=t==='bad'?'Agotado':'Abrir y personalizar'}})}
const ab=(t,s,b='')=>`<div class="abar"><div><h1>${t}</h1><p>${s}</p></div>${b}</div>`;
const ADM={
 resumen(){
  const os=Store.orders(),sales=os.reduce((s,o)=>s+o.total,0),clients=Store.users().filter(u=>u.role==='cliente');
  const days=[...Array(7)].map((_,i)=>{const d=new Date(Date.now()-(6-i)*864e5);const k=d.toDateString();return{l:'DLMMJVS'[d.getDay()],v:os.filter(o=>new Date(o.date).toDateString()===k).reduce((s,o)=>s+o.total,0)}});
  const mx=Math.max(1,...days.map(d=>d.v));
  const low=P.filter(p=>Store.stock(p.id)<=3);
  return ab('Resumen','Así va el negocio hoy.')+`<div class="akpi"><div class="kpi d"><small>Ventas registradas</small><strong>${Q(sales)}</strong></div><div class="kpi c"><small>Pedidos nuevos</small><strong>${os.filter(o=>o.status===0).length}</strong></div><div class="kpi"><small>Pedidos en total</small><strong>${os.length}</strong></div><div class="kpi"><small>Clientes registrados</small><strong>${clients.length}</strong></div></div>
  <div class="two"><div class="pan"><h2>Ventas de los últimos 7 días</h2><div class="bars">${days.map(d=>`<div><span style="height:${d.v/mx*100}%"></span>${d.l}</div>`).join('')}</div></div>
  <div class="pan"><h2>Por reponer</h2>${low.length?`<table class="tbl">${low.map(p=>{const[t,l]=stockTag(p.id);return `<tr><td>${esc(p.n)}</td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table>`:'<p class="empty">Todo con buen stock.</p>'}</div></div>`},
 pedidos(){
  const os=Store.orders().slice().sort((a,b)=>b.date.localeCompare(a.date));
  return ab('Pedidos','Lo que piden los compradores. Si cambias el estado, ellos lo ven en su panel.')+`<div class="pan tw"><table class="tbl"><tr><th>Pedido</th><th>Cliente</th><th>Muebles</th><th>Total</th><th>Fecha</th><th>Estado</th></tr>
   ${os.map(o=>`<tr><td><b>${o.id}</b></td><td>${esc(o.name)}<br><small>${esc(o.phone||o.email)}</small></td><td>${o.items.map(i=>esc(prod(i.pid).n)+(i.cm?' ('+i.cm+' cm)':'')+' ×'+i.qty).join('<br>')}</td><td>${Q(o.total)}</td><td>${fdate(o.date)}</td>
   <td><select class="sel" data-id="${o.id}" aria-label="Estado de ${o.id}">${STEPS.map((s,i)=>`<option value="${i}" ${i===o.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`},
 inventario(){
  return ab('Inventario','Existencias de cada mueble. Lo conectaremos al ERP más adelante.')+`<div class="pan tw"><table class="tbl"><tr><th>Mueble</th><th>Sección</th><th>Precio</th><th>Existencias</th><th>Estado</th></tr>
   ${P.map(p=>{const[t,l]=stockTag(p.id);return `<tr><td><div class="pn"><span class="th" data-pid="${p.id}"></span><div><b>${esc(p.n)}</b><small>BT-${1000+P.indexOf(p)}</small></div></div></td><td>${CATS[p.c]}</td><td>${Q(p.p)}</td>
   <td><input class="num" type="number" min="0" value="${Store.stock(p.id)}" data-id="${p.id}" aria-label="Existencias de ${esc(p.n)}"></td><td><span class="tag ${t}">${l}</span></td></tr>`}).join('')}</table></div>`},
 clientes(){
  const cs=Store.users().filter(u=>u.role==='cliente'),os=Store.orders();
  return ab('Clientes','Personas que se registraron en la app.')+`<div class="pan tw"><table class="tbl"><tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Pedidos</th><th>Total comprado</th><th>Registro</th></tr>
   ${cs.map(c=>{const m=os.filter(o=>o.email===c.email);return `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.email)}</td><td>${esc(c.phone||'—')}</td><td>${m.length}</td><td>${Q(m.reduce((s,o)=>s+o.total,0))}</td><td>${fdate(c.created)}</td></tr>`}).join('')}</table></div>`},
 equipo(){
  const t=Store.users().filter(u=>u.role==='admin');
  return ab('Equipo','Las cuentas del equipo se crean aquí, no desde el registro público.')+`<div class="two"><div class="pan tw"><h2>Cuentas del equipo</h2><table class="tbl"><tr><th>Nombre</th><th>Correo</th><th>Desde</th></tr>${t.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td>${esc(u.email)}</td><td>${fdate(u.created)}</td></tr>`).join('')}</table></div>
  <form class="pan" id="fTeam"><h2>Nueva cuenta</h2><label for="tN">Nombre completo</label><input class="in" id="tN" required><label for="tE">Correo</label><input class="in" id="tE" type="email" required>
  <label for="tP">Contraseña temporal</label><div class="pw"><input class="in" id="tP" type="password" required><button type="button" class="eye" aria-label="Mostrar contraseña" aria-pressed="false"><svg class="on" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="off" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A16 16 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></div>
  <p class="err" id="eTeam" role="alert"></p><button class="btn deep" type="submit">Crear cuenta del equipo</button></form></div>`},
 erp(){
  return ab('ERP y punto de venta','Aquí se conectará el sistema completo.')+`<div class="note"><h2>Pendiente de integrar</h2><p>El ERP se enchufa a este panel más adelante. El punto de venta se integrará después, con las máquinas, para que cada venta descuente solo del inventario.</p></div>
  <div class="erp">${[['Inventario y bodegas','Entradas, salidas y traslados entre bodegas.'],['Compras y proveedores','Órdenes de compra y cuentas por pagar.'],['Contabilidad','Facturación, ingresos y gastos.'],['Punto de venta','Cajas y máquinas que descuentan del inventario.']].map(([t,d])=>`<div><h3>${t}</h3><p>${d}</p><span class="tag warn">Pendiente</span></div>`).join('')}</div>`},
};

/* ---------- arranque ---------- */
(async()=>{
  await Store.init();user=Store.user();cart=Store.cart().filter(c=>prod(c.pid));
  renderBar();renderDrawer();initHero();renderChips();renderRail();route();
})();

/* ---------- videos de fábrica: se cargan al tocar (no pesan hasta entonces) ---------- */
document.querySelectorAll('.vid').forEach(v=>{
  const go=()=>{if(v.dataset.on)return;v.dataset.on=1;const f=document.createElement('iframe');
    f.src=v.dataset.src;f.title=v.dataset.title;f.loading='lazy';f.allow='autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';f.allowFullscreen=true;
    v.querySelector('.vid-poster').replaceWith(f)};
  v.querySelector('.vid-poster').addEventListener('click',go);
});

/* ---------- aparecer al bajar y barra con sombra ---------- */
(function(){
  const sel=['.inv-head','.cardp','.how h2','.steps li','.made-in>*','.vid','.foot>*'];
  const els=[...document.querySelectorAll(sel.join(','))];
  els.forEach((e,i)=>{e.classList.add('rv');e.style.setProperty('--d',((i%6)*70)+'ms')});
  const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('shown');io2.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  els.forEach(e=>io2.observe(e));
  const bar=document.getElementById('bar');addEventListener('scroll',()=>bar.classList.toggle('scrolled',scrollY>8),{passive:true});
})();
