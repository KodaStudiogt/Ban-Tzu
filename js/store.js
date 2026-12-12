/* Catálogo y datos de la maqueta.
   TODO real: reemplazar este archivo por Supabase (Auth + tablas users, orders, stock).
   Hoy todo se guarda en el navegador (localStorage). Las capas de seguridad de aquí (PBKDF2, sesiones que
   caducan, límite de intentos, validación de pedidos) endurecen la maqueta, pero cualquier control hecho
   solo en el navegador se puede saltar: la seguridad real llega con el backend (ver docs/SEGURIDAD.md). */

const WOODS=[['Nogal','#6e4034'],['Cedro','#a8703f'],['Arena','#c9ae80'],['Marfil','#e2d6c3']];
const FABS=[['Marfil','#e6dccb'],['Cacao','#8b6a4f'],['Chocolate','#4a2c24'],['Oliva','#5d6b4a']];
const CATS={sala:'Sala',comedor:'Comedor',recamara:'Recámara',oficina:'Oficina'};
const STEPS=['Recibido','En fabricación','Listo para entrega','Entregado'];

const P=[
 {id:'aldea',sz:[180,210,300,'Largo',[['Estándar',210],['Grande',250],['Extra grande',300]]],n:'Sala Aldea',c:'sala',m:'sofa',p:7850,dim:'Sofá de 3 plazas · 210 × 90 × 85 cm',seal:'Nuevo',w:2,f:0,stock:6},
 {id:'ceiba',sz:[240,260,340,'Largo',[['Estándar',260],['Grande',300],['Extra grande',340]]],n:'Esquinero Ceiba',c:'sala',m:'esq',p:9100,old:10700,dim:'Esquinero con chaise · 260 × 200 cm',seal:'−15%',w:1,f:1,stock:2},
 {id:'volcan',sz:[80,120,160,'Largo',[['Pequeña',90],['Estándar',120],['Grande',160]]],n:'Mesa de centro Volcán',c:'sala',m:'centro',p:1480,dim:'120 × 70 × 46 cm con repisa',w:1,stock:14},
 {id:'roble',sz:[160,210,300,'Largo de la mesa',[['Estándar',210],['Grande',260],['Extra grande',300]]],n:'Comedor Roble 6',c:'comedor',m:'mesa',o:{six:true},p:6400,dim:'Mesa 210 × 110 cm · 6 sillas',seal:'Más vendido',w:1,f:2,stock:3},
 {id:'atitlan',sz:[140,210,260,'Largo de la mesa',[['Compacta',160],['Estándar',210],['Grande',260]]],n:'Comedor Atitlán 4',c:'comedor',m:'mesa',p:4900,dim:'Mesa 210 × 110 cm · 4 sillas',w:2,f:1,stock:5},
 {id:'cedro',sz:[100,176,220,'Ancho',[['Individual',100],['Matrimonial',176],['King',210]]],n:'Cama Cedro',c:'recamara',m:'cama',p:4200,dim:'Matrimonial · 176 × 216 cm',seal:'A medida',w:1,f:0,stock:9},
 {id:'ropero',sz:[80,120,220,'Ancho',[['2 puertas',120],['3 puertas',170],['4 puertas',220]]],n:'Ropero Pacaya',c:'recamara',m:'ropero',p:5300,old:6200,dim:'2 puertas · 120 × 52 × 190 cm',seal:'−15%',w:0,stock:0},
 {id:'ejecutivo',sz:[120,190,240,'Largo',[['Compacto',140],['Estándar',190],['Grande',240]]],n:'Escritorio Ejecutivo',c:'oficina',m:'escr',p:2950,dim:'190 × 84 × 78 cm con cajonera',w:1,stock:4},
 {id:'koda',n:'Silla Ergonómica Koda',c:'oficina',m:'silla',p:1250,dim:'Respaldo alto · brazos fijos',seal:'Nuevo',f:2,stock:22},
];
const prod=id=>P.find(p=>p.id===id);
const sizeOf=p=>p.sz?{min:p.sz[0],base:p.sz[1],max:p.sz[2],label:p.sz[3],presets:p.sz[4]}:null;
const unitPrice=(p,cm)=>{const s=sizeOf(p);return !s||!cm?p.p:Math.round(p.p*cm/s.base/10)*10};
const oldPrice=(p,cm)=>{const s=sizeOf(p);return !p.old?0:(!s||!cm?p.old:Math.round(p.old*cm/s.base/10)*10)};
const matOf=(p,sel)=>({wood:(sel&&sel.wood)||WOODS[p.w??1][1],fab:(sel&&sel.fab)||FABS[p.f??0][1],...(p.o||{})});
const Q=n=>'Q '+Math.round(n).toLocaleString('es-GT');

const Store=(()=>{
  const mem={};
  const get=(k,d)=>{try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return k in mem?mem[k]:d};
  const set=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const del=k=>{delete mem[k];try{localStorage.removeItem(k)}catch(e){}};

  /* ---- reglas de validación (mismas que deberá aplicar el servidor) ---- */
  const LIM={name:80,email:254,phone:20,pass:128};
  const EMAIL=/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']{2,}$/;
  const PHONE=/^[0-9+()\s-]{0,20}$/;
  const PRIVACY_VERSION='2026-12';
  function checkPass(p){
    if(p.length<8)return'La contraseña necesita al menos 8 caracteres.';
    if(p.length>LIM.pass)return'La contraseña es demasiado larga.';
    if(!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(p)||!/\d/.test(p))return'Usa letras y números en tu contraseña.';
    return'';
  }
  const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);

  /* ---- contraseñas: PBKDF2-SHA256 con sal aleatoria por usuario ---- */
  const ITER=210000;
  const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  const unhex=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
  const hasCrypto=()=>!!(window.crypto&&crypto.subtle&&crypto.getRandomValues);
  async function pbkdf2(pass,saltHex,iter){
    const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
    return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(saltHex),iterations:iter},k,256));
  }
  async function makeHash(pass){
    if(!hasCrypto())throw new Error('Este navegador no permite guardar contraseñas de forma segura. Actualízalo o usa otro.');
    const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
    return`pbkdf2$${ITER}$${salt}$${await pbkdf2(pass,salt,ITER)}`;
  }
  async function legacy(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bt:'+s));return hex(b)}
  /* Comparación en tiempo constante para no filtrar información por tiempos */
  const same=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0};
  async function verify(pass,stored){
    if(!stored||!hasCrypto())return false;
    if(stored.startsWith('pbkdf2$')){const[,it,salt,h]=stored.split('$');return same(await pbkdf2(pass,salt,+it),h)}
    return same(await legacy(pass),stored); /* hashes antiguos: se migran al ingresar */
  }

  /* ---- sesiones con caducidad ---- */
  const TTL={cliente:7*864e5,admin:8*36e5};
  const token=()=>hex(crypto.getRandomValues(new Uint8Array(16)));

  /* ---- límite de intentos de ingreso ---- */
  const MAX_TRIES=5,LOCK_MS=5*60e3;
  function lockLeft(email){const a=get('bt_tries',{})[email];return a&&a.until>Date.now()?Math.ceil((a.until-Date.now())/60e3):0}
  function fail(email){const all=get('bt_tries',{}),a=all[email]||{n:0,until:0};a.n++;if(a.n>=MAX_TRIES){a.n=0;a.until=Date.now()+LOCK_MS}all[email]=a;set('bt_tries',all)}
  function okTry(email){const all=get('bt_tries',{});delete all[email];set('bt_tries',all)}

  const day=n=>new Date(Date.now()-n*864e5).toISOString();
  async function init(){
    if(!get('bt_users')){
      set('bt_users',[
        {name:'Administración Ban-Tzu',email:'admin@ban-tzu.gt',phone:'',role:'admin',hash:hasCrypto()?await makeHash('Admin123'):null,created:day(60)},
        {name:'Lucía Hernández',email:'lucia@correo.com',phone:'5555 1010',role:'cliente',hash:null,created:day(20)},
        {name:'Pedro Castillo',email:'pedro@correo.com',phone:'5555 2020',role:'cliente',hash:null,created:day(12)},
        {name:'Sofía Ajú',email:'sofia@correo.com',phone:'5555 3030',role:'cliente',hash:null,created:day(5)},
      ]);
    }
    if(!get('bt_orders')){
      const it=(id,q=1)=>{const p=prod(id);return{pid:id,qty:q,price:p.p,...matOf(p)}};
      set('bt_orders',[
        {id:'BT-1001',email:'lucia@correo.com',name:'Lucía Hernández',phone:'5555 1010',items:[it('aldea')],total:7850,status:3,date:day(6)},
        {id:'BT-1002',email:'pedro@correo.com',name:'Pedro Castillo',phone:'5555 2020',items:[it('roble')],total:6400,status:1,date:day(3)},
        {id:'BT-1003',email:'sofia@correo.com',name:'Sofía Ajú',phone:'5555 3030',items:[it('cedro'),it('koda',2)],total:6700,status:0,date:day(1)},
      ]);
    }
    /* sesión del formato anterior (solo el correo, sin caducidad): se descarta */
    if(typeof get('bt_session',null)==='string')del('bt_session');
  }
  const allUsers=()=>get('bt_users',[]);
  function user(){
    const s=get('bt_session',null);if(!s||typeof s!=='object')return null;
    if(!(s.exp>Date.now())){del('bt_session');return null}
    return allUsers().find(u=>u.email===s.email)||null;
  }
  const isAdmin=()=>{const u=user();return!!(u&&u.role==='admin')};
  function startSession(u){set('bt_session',{email:u.email,tok:token(),exp:Date.now()+(TTL[u.role]||TTL.cliente)})}

  async function register({name,email,phone,pass,consent}){
    name=clean(name,LIM.name);email=clean(email,LIM.email).toLowerCase();phone=clean(phone,LIM.phone);pass=String(pass||'');
    if(name.length<3)return{error:'Escribe tu nombre completo.'};
    if(!EMAIL.test(email))return{error:'Escribe un correo válido, por ejemplo nombre@correo.com.'};
    if(!PHONE.test(phone))return{error:'El teléfono solo puede tener números, espacios y los signos + ( ) -.'};
    const pe=checkPass(pass);if(pe)return{error:pe};
    if(!consent)return{error:'Para crear tu cuenta necesitas aceptar la Política de privacidad.'};
    if(allUsers().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta. Prueba con Ingresar.'};
    let hash;try{hash=await makeHash(pass)}catch(e){return{error:e.message}}
    const now=new Date().toISOString();
    const u={name,email,phone,role:'cliente',hash,created:now,consent:{privacy:PRIVACY_VERSION,at:now}};
    set('bt_users',[...allUsers(),u]);startSession(u);return{user:u};
  }
  /* Cuentas del equipo: solo las crea un administrador desde su panel (en producción, el equipo de IT). */
  async function createTeam({name,email,pass}){
    if(!isAdmin())return{error:'Solo un administrador puede crear cuentas del equipo.'};
    name=clean(name,LIM.name);email=clean(email,LIM.email).toLowerCase();pass=String(pass||'');
    if(name.length<3)return{error:'Escribe el nombre completo.'};
    if(!EMAIL.test(email))return{error:'Escribe un correo válido.'};
    const pe=checkPass(pass);if(pe)return{error:'Contraseña temporal: '+pe.charAt(0).toLowerCase()+pe.slice(1)};
    if(allUsers().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta.'};
    let hash;try{hash=await makeHash(pass)}catch(e){return{error:e.message}}
    const u={name,email,phone:'',role:'admin',hash,created:new Date().toISOString()};
    set('bt_users',[...allUsers(),u]);return{user:u};
  }
  async function login(email,pass){
    email=clean(email,LIM.email).toLowerCase();pass=String(pass||'').slice(0,LIM.pass);
    const wait=lockLeft(email);if(wait)return{error:`Demasiados intentos. Espera ${wait} min y vuelve a intentarlo.`};
    const u=allUsers().find(x=>x.email===email);
    /* mismo mensaje y trabajo parecido exista o no la cuenta, para no revelar qué correos están registrados */
    const ok=await verify(pass,u&&u.hash?u.hash:'pbkdf2$'+ITER+'$00000000000000000000000000000000$x');
    if(!u||!ok){fail(email);return{error:'Correo o contraseña incorrectos.'}}
    okTry(email);
    if(!u.hash.startsWith('pbkdf2$')){u.hash=await makeHash(pass);set('bt_users',allUsers().map(x=>x.email===u.email?u:x))}
    startSession(u);return{user:u};
  }
  const logout=()=>del('bt_session');

  const allOrders=()=>get('bt_orders',[]);
  const orders=()=>isAdmin()?allOrders():[];
  const users=()=>isAdmin()?allUsers():[];
  const mine=email=>{const u=user();if(!u||u.email!==email)return[];return allOrders().filter(o=>o.email===email).sort((a,b)=>b.date.localeCompare(a.date))};
  /* El pedido se arma con los precios del catálogo, no con lo que trae el carrito (que se puede alterar). */
  function place(u,cart){
    const me=user();if(!me||!u||me.email!==u.email)return{error:'Tu sesión terminó. Ingresa de nuevo para confirmar el pedido.'};
    const woods=WOODS.map(w=>w[1]),fabs=FABS.map(f=>f[1]);const items=[];
    for(const c of Array.isArray(cart)?cart:[]){
      const p=prod(c&&c.pid);if(!p)continue;
      const sz=sizeOf(p);let cm=0;
      if(sz){cm=Math.round(+c.cm||sz.base);cm=Math.min(sz.max,Math.max(sz.min,cm))}
      const qty=Math.max(1,Math.min(99,Math.floor(+c.qty)||1));
      if(qty>stock(p.id))return{error:`Solo hay ${stock(p.id)} disponibles de ${p.n}.`};
      items.push({pid:p.id,qty,price:unitPrice(p,cm),cm,wood:woods.includes(c.wood)?c.wood:matOf(p).wood,fab:fabs.includes(c.fab)?c.fab:matOf(p).fab});
    }
    if(!items.length)return{error:'Tu carrito está vacío.'};
    const all=allOrders();
    const o={id:'BT-'+(1001+all.length),email:me.email,name:me.name,phone:me.phone,items,total:items.reduce((s,i)=>s+i.price*i.qty,0),status:0,date:new Date().toISOString()};
    set('bt_orders',[...all,o]);return{order:o};
  }
  const setStatus=(id,s)=>{s=s|0;if(!isAdmin()||s<0||s>=STEPS.length)return false;set('bt_orders',allOrders().map(o=>o.id===id?{...o,status:s}:o));return true};
  const stockMap=()=>get('bt_stock',{});
  const stock=id=>{const m=stockMap();return id in m?m[id]:(prod(id)?.stock??0)};
  const setStock=(id,n)=>{if(!isAdmin()||!prod(id))return false;set('bt_stock',{...stockMap(),[id]:Math.max(0,Math.min(9999,n|0))});return true};
  const favs=email=>get('bt_fav_'+email,[]).filter(id=>prod(id));
  const toggleFav=(email,id)=>{if(!prod(id))return false;const f=favs(email);const n=f.includes(id)?f.filter(x=>x!==id):[...f,id];set('bt_fav_'+email,n);return n.includes(id)};
  const cart=()=>{const c=get('bt_cart',[]);return Array.isArray(c)?c:[]};const setCart=c=>set('bt_cart',c);

  /* ---- derechos sobre los datos personales (Política de privacidad) ---- */
  function exportMine(){
    const u=user();if(!u)return null;
    const{hash,...profile}=u;
    return{exportado:new Date().toISOString(),perfil:profile,pedidos:mine(u.email),favoritos:favs(u.email)};
  }
  async function deleteAccount(pass){
    const u=user();if(!u)return{error:'Tu sesión terminó. Ingresa de nuevo.'};
    if(u.role==='admin')return{error:'Las cuentas del equipo las elimina el área de IT.'};
    if(!await verify(String(pass||''),u.hash))return{error:'La contraseña no coincide.'};
    if(allOrders().some(o=>o.email===u.email&&o.status<3))return{error:'Tienes pedidos en proceso. Podrás eliminar tu cuenta cuando se entreguen, o escríbenos para cancelarlos.'};
    /* los pedidos entregados se conservan sin datos personales (registro contable) */
    set('bt_orders',allOrders().map(o=>o.email===u.email?{...o,email:'',name:'Cliente eliminado',phone:''}:o));
    set('bt_users',allUsers().filter(x=>x.email!==u.email));
    del('bt_fav_'+u.email);del('bt_session');del('bt_cart');
    return{ok:true};
  }
  return{init,users,user,register,createTeam,login,logout,orders,mine,place,setStatus,stock,setStock,favs,toggleFav,cart,setCart,exportMine,deleteAccount,LIM};
})();
