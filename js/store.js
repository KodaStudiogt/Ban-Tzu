/* Catálogo y datos de la maqueta.
   TODO real: reemplazar este archivo por Supabase (Auth + tablas users, orders, stock).
   Hoy todo se guarda en el navegador (localStorage); las contraseñas NO están protegidas como en un sistema real. */

const WOODS=[['Chocolate','#4a2c24'],['Nogal','#6e4034'],['Cedro','#a8703f'],['Arena','#c9ae80'],['Blanco','#ece6da']];
const DOORS=[['Espejo','m'],['Madera tallada','p'],['Vidrio','v']];
const CATS={dormitorio:'Dormitorio',cocina:'Cocina',comedor:'Comedor'};
const STEPS=['Recibido','En fabricación','Listo para entrega','Entregado'];
const MESSENGER='https://m.me/mueblesbantzugt';

/* Muebles reales de Ban-Tzu (tomados de su Facebook e Instagram). Los nombres son los suyos;
   los precios y las medidas son de referencia hasta que el cliente confirme su lista oficial.
   wd = ancho en cm · m = modelo 3D · o = opciones del modelo · door = tipo de puerta de fábrica. */
const P=[
 {id:'zambra',n:'Closet Zambra',c:'dormitorio',m:'ropero',o:{W:200,H:200,D:55,n:4,dr:3,strip:1},door:'m',wd:200,sz:[160,200,250,'Ancho',[['Compacto',160],['Estándar',200],['Grande',250]]],p:8900,dim:'4 puertas con espejo y cajonera central · 200 × 55 × 200 cm',seal:'Más vendido',stock:4},
 {id:'kala',n:'Ropero Kala',c:'dormitorio',m:'ropero',o:{W:120,H:190,D:52,n:2,top:3,strip:1},door:'m',wd:120,sz:[90,120,170,'Ancho',[['2 puertas',120],['3 puertas',170]]],p:5300,old:6200,dim:'2 puertas con espejo y maletero · 120 × 52 × 190 cm',seal:'−15%',stock:6},
 {id:'toliman',n:'Ropero Tolimán',c:'dormitorio',m:'ropero',o:{W:100,H:196,D:52,n:2,strip:1},door:'m',wd:100,p:4700,dim:'2 puertas altas con espejo · 100 × 52 × 196 cm',stock:0},
 {id:'soloma',n:'Closet Soloma',c:'dormitorio',m:'ropero',o:{W:160,H:195,D:52,n:4,dr:2},door:'p',wd:160,sz:[130,160,210,'Ancho',[['Compacto',130],['Estándar',160],['Grande',210]]],p:7400,dim:'Puertas con paneles y cajones · 160 × 52 × 195 cm',seal:'A medida',stock:3},
 {id:'tocador',n:'Mueble con espejo iluminado',c:'dormitorio',m:'tocador',o:{},wd:112,p:3600,dim:'Tocador con espejo y luz · 112 × 42 × 165 cm · nombre por confirmar',seal:'Nuevo',stock:5},
 {id:'santaelena',n:'Alacena Santa Elena',c:'cocina',m:'alacena',o:{},door:'v',wd:90,p:4200,dim:'Nicho para microondas, puertas y cajón · 90 × 48 × 200 cm',stock:7},
 {id:'mabel',n:'Trinchante Mabel',c:'comedor',m:'trinchante',o:{hutch:'niche',low:3},door:'p',wd:132,p:3175,dim:'Vitrina con espejo y 4 cajones · 132 × 44 × 190 cm',seal:'Clásico',stock:3},
 {id:'galicia',n:'Trinchante Galicia',c:'comedor',m:'trinchante',o:{hutch:'full'},door:'v',wd:132,p:3900,dim:'Vitrina de vidrio, 4 puertas y cajones · 132 × 44 × 190 cm',stock:2},
];
/* color de fondo de cada mueble en la sala */
const TINT={zambra:'#ffb81c',kala:'#ff6a5b',toliman:'#17b8a6',soloma:'#ff7ab8',tocador:'#8f73ff',santaelena:'#9bd93c',mabel:'#42aaff',galicia:'#ff9330'};
const prod=id=>P.find(p=>p.id===id);
const sizeOf=p=>p.sz?{min:p.sz[0],base:p.sz[1],max:p.sz[2],label:p.sz[3],presets:p.sz[4]}:null;
const unitPrice=(p,cm)=>{const s=sizeOf(p);return !s||!cm?p.p:Math.round(p.p*cm/s.base/10)*10};
const oldPrice=(p,cm)=>{const s=sizeOf(p);return !p.old?0:(!s||!cm?p.old:Math.round(p.old*cm/s.base/10)*10)};
const matOf=(p,sel)=>({wood:(sel&&sel.wood)||WOODS[p.w??0][1],door:(sel&&sel.door)||p.door||'m',...(p.o||{})});
const Q=n=>'Q '+Math.round(n).toLocaleString('es-GT');

const Store=(()=>{
  const mem={};
  const get=(k,d)=>{try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return k in mem?mem[k]:d};
  const set=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  async function hash(s){
    try{if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bt:'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
    let h=5381;for(const c of 'bt:'+s)h=((h*33)^c.charCodeAt(0))>>>0;return 'x'+h.toString(16);
  }
  const day=n=>new Date(Date.now()-n*864e5).toISOString();
  async function init(){
    if(get('bt_ver',0)!==2){try{['bt_orders','bt_stock','bt_cart'].forEach(k=>localStorage.removeItem(k))}catch(e){}delete mem.bt_orders;delete mem.bt_stock;delete mem.bt_cart;set('bt_ver',2)}
    if(!get('bt_users')){
      set('bt_users',[
        {name:'Administración Ban-Tzu',email:'admin@ban-tzu.gt',phone:'',role:'admin',hash:await hash('Admin123'),created:day(60)},
        {name:'Lucía Hernández',email:'lucia@correo.com',phone:'5555 1010',role:'cliente',hash:null,created:day(20)},
        {name:'Pedro Castillo',email:'pedro@correo.com',phone:'5555 2020',role:'cliente',hash:null,created:day(12)},
        {name:'Sofía Ajú',email:'sofia@correo.com',phone:'5555 3030',role:'cliente',hash:null,created:day(5)},
      ]);
    }
    if(!get('bt_orders')){
      const it=(id,q=1)=>{const p=prod(id);return{pid:id,qty:q,price:p.p,...matOf(p)}};
      set('bt_orders',[
        {id:'BT-1001',email:'lucia@correo.com',name:'Lucía Hernández',phone:'5555 1010',items:[it('kala')],total:5300,status:3,date:day(6)},
        {id:'BT-1002',email:'pedro@correo.com',name:'Pedro Castillo',phone:'5555 2020',items:[it('mabel')],total:3175,status:1,date:day(3)},
        {id:'BT-1003',email:'sofia@correo.com',name:'Sofía Ajú',phone:'5555 3030',items:[it('zambra'),it('tocador')],total:12500,status:0,date:day(1)},
      ]);
    }
  }
  const users=()=>get('bt_users',[]);
  const user=()=>{const s=get('bt_session',null);return s?users().find(u=>u.email===s)||null:null};
  async function register({name,email,phone,pass}){
    name=(name||'').trim();email=(email||'').trim().toLowerCase();
    if(name.length<3)return{error:'Escribe tu nombre completo.'};
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return{error:'Escribe un correo válido, por ejemplo nombre@correo.com.'};
    if((pass||'').length<6)return{error:'La contraseña necesita al menos 6 caracteres.'};
    if(users().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta. Prueba con Ingresar.'};
    const u={name,email,phone:(phone||'').trim(),role:'cliente',hash:await hash(pass),created:new Date().toISOString()};
    set('bt_users',[...users(),u]);set('bt_session',email);return{user:u};
  }
  /* Cuentas del equipo: solo las crea un administrador desde su panel (en producción, el equipo de IT). */
  async function createTeam({name,email,pass}){
    name=(name||'').trim();email=(email||'').trim().toLowerCase();
    if(name.length<3)return{error:'Escribe el nombre completo.'};
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return{error:'Escribe un correo válido.'};
    if((pass||'').length<6)return{error:'La contraseña temporal necesita al menos 6 caracteres.'};
    if(users().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta.'};
    const u={name,email,phone:'',role:'admin',hash:await hash(pass),created:new Date().toISOString()};
    set('bt_users',[...users(),u]);return{user:u};
  }
  async function login(email,pass){
    email=(email||'').trim().toLowerCase();const u=users().find(x=>x.email===email);
    if(!u||!u.hash||u.hash!==await hash(pass||''))return{error:'Correo o contraseña incorrectos.'};
    set('bt_session',email);return{user:u};
  }
  const logout=()=>set('bt_session',null);
  const orders=()=>get('bt_orders',[]);
  const mine=email=>orders().filter(o=>o.email===email).sort((a,b)=>b.date.localeCompare(a.date));
  function place(u,cart){
    const all=orders();const items=cart.map(c=>({pid:c.pid,qty:c.qty,price:c.price??prod(c.pid).p,cm:c.cm,wood:c.wood,door:c.door}));
    const o={id:'BT-'+(1001+all.length),email:u.email,name:u.name,phone:u.phone,items,total:items.reduce((s,i)=>s+i.price*i.qty,0),status:0,date:new Date().toISOString()};
    set('bt_orders',[...all,o]);return o;
  }
  const setStatus=(id,s)=>set('bt_orders',orders().map(o=>o.id===id?{...o,status:s}:o));
  const stockMap=()=>get('bt_stock',{});
  const stock=id=>{const m=stockMap();return id in m?m[id]:prod(id).stock};
  const setStock=(id,n)=>set('bt_stock',{...stockMap(),[id]:Math.max(0,n|0)});
  const favs=email=>get('bt_fav_'+email,[]);
  const toggleFav=(email,id)=>{const f=favs(email);const n=f.includes(id)?f.filter(x=>x!==id):[...f,id];set('bt_fav_'+email,n);return n.includes(id)};
  const cart=()=>get('bt_cart',[]);const setCart=c=>set('bt_cart',c);
  return{init,users,user,register,createTeam,login,logout,orders,mine,place,setStatus,stock,setStock,favs,toggleFav,cart,setCart};
})();
