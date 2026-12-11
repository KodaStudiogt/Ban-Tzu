/* Catálogo y datos de la maqueta.
   TODO real: reemplazar este archivo por Supabase (Auth + tablas users, orders, stock).
   Hoy todo se guarda en el navegador (localStorage); las contraseñas NO están protegidas como en un sistema real. */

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
  async function hash(s){
    try{if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bt:'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
    let h=5381;for(const c of 'bt:'+s)h=((h*33)^c.charCodeAt(0))>>>0;return 'x'+h.toString(16);
  }
  const day=n=>new Date(Date.now()-n*864e5).toISOString();
  async function init(){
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
        {id:'BT-1001',email:'lucia@correo.com',name:'Lucía Hernández',phone:'5555 1010',items:[it('aldea')],total:7850,status:3,date:day(6)},
        {id:'BT-1002',email:'pedro@correo.com',name:'Pedro Castillo',phone:'5555 2020',items:[it('roble')],total:6400,status:1,date:day(3)},
        {id:'BT-1003',email:'sofia@correo.com',name:'Sofía Ajú',phone:'5555 3030',items:[it('cedro'),it('koda',2)],total:6700,status:0,date:day(1)},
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
    /* Revisa existencias antes de crear el pedido y las descuenta al confirmarlo. */
    const need={};cart.forEach(c=>need[c.pid]=(need[c.pid]||0)+c.qty);
    for(const id in need){if(need[id]>stock(id))return{error:`Solo quedan ${stock(id)} de ${prod(id).n}. Ajusta tu carrito.`}}
    const all=orders();const items=cart.map(c=>({pid:c.pid,qty:c.qty,price:c.price??prod(c.pid).p,cm:c.cm,wood:c.wood,fab:c.fab}));
    const o={id:'BT-'+(1001+all.length),email:u.email,name:u.name,phone:u.phone,items,total:items.reduce((s,i)=>s+i.price*i.qty,0),status:0,date:new Date().toISOString()};
    set('bt_orders',[...all,o]);for(const id in need)setStock(id,stock(id)-need[id]);return o;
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
