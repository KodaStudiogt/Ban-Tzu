/* Modelo: almacén de datos en el navegador (modo 'local'): usuarios, sesión, pedidos, existencias, favoritos,
   gastos y movimientos de inventario, con datos de demostración. Lo usan las pruebas automáticas.
   Las contraseñas NO están protegidas como en un sistema real. Misma API que almacen-supabase.js:
   las lecturas son síncronas y las escrituras devuelven promesas ({error} si algo falla). */

import {prod,matOf,aplicarPrecio,conDescuento,selloCon} from './catalogo.js';
import {CLAVES,REGLAS} from '../config/app.js';
import {ROLES} from './permisos.js';
import {USUARIOS_DEMO,PEDIDOS_DEMO,GASTOS_DEMO} from '../datos/demo.js';
import {validarRegistro,validarGasto,validarMovimiento,validarPrecio} from './validaciones.js';
import {erpLocal} from './erp-local.js';

export const StoreLocal=(()=>{
  const mem={};
  const get=(k,d)=>{try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return k in mem?mem[k]:d};
  const set=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  async function hash(s){
    try{if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bt:'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
    let h=5381;for(const c of 'bt:'+s)h=((h*33)^c.charCodeAt(0))>>>0;return 'x'+h.toString(16);
  }
  const day=n=>new Date(Date.now()-n*864e5).toISOString();
  async function init(){
    /* Versión 3: catálogo real de Bán-Tzu. Se borran pedidos, existencias, precios y carrito guardados con el catálogo de ejemplo. */
    if(get('bt_ver',0)!==3){for(const k of [CLAVES.pedidos,CLAVES.existencias,CLAVES.carrito,CLAVES.precios,CLAVES.cambiosPrecio,CLAVES.movimientos]){try{localStorage.removeItem(k)}catch(e){}delete mem[k]}set('bt_ver',3)}
    for(const [id,v] of Object.entries(get(CLAVES.precios,{}))){const p=prod(id);if(p)aplicarPrecio(p,v)}
    if(!get(CLAVES.usuarios)){
      const us=[];for(const {pass,dias,...u} of USUARIOS_DEMO)us.push({...u,hash:pass?await hash(pass):null,created:day(dias)});
      set(CLAVES.usuarios,us);
    }
    if(!get(CLAVES.pedidos)){
      const it=([id,q])=>{const p=prod(id),m=matOf(p);return{pid:id,qty:q,price:p.p,wood:m.wood,fab:m.door}};
      set(CLAVES.pedidos,PEDIDOS_DEMO.map(({dias,items,...o})=>({...o,items:items.map(it),date:day(dias)})));
    }
    if(!get(CLAVES.gastos))set(CLAVES.gastos,GASTOS_DEMO.map(({dias,...g},i)=>({id:i+1,...g,fecha:day(dias).slice(0,10),creado:day(dias)})));
  }
  const users=()=>get(CLAVES.usuarios,[]);
  const user=()=>{const s=get(CLAVES.sesion,null);return s?users().find(u=>u.email===s)||null:null};
  async function register(datos){
    const v=validarRegistro(datos);if(v.error)return v;
    const {name,email,phone,pass}=v;
    if(users().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta. Prueba con Ingresar.'};
    const u={name,email,phone,role:'cliente',hash:await hash(pass),created:new Date().toISOString()};
    set(CLAVES.usuarios,[...users(),u]);set(CLAVES.sesion,email);return{user:u};
  }
  async function login(email,pass){
    email=(email||'').trim().toLowerCase();const u=users().find(x=>x.email===email);
    if(!u||!u.hash||u.hash!==await hash(pass||''))return{error:'Correo o contraseña incorrectos.'};
    set(CLAVES.sesion,email);return{user:u};
  }
  async function logout(){set(CLAVES.sesion,null)}
  /* Cambia el rol de una cuenta ya registrada (cliente = sin acceso al sistema). */
  async function setRole(email,rol){
    email=(email||'').trim().toLowerCase();const u=users().find(x=>x.email===email);
    if(!u)return{error:'Ese correo no tiene cuenta en Bán-Tzu. Pídele que se registre primero.'};
    if(!(rol in ROLES))return{error:'Elige un tipo de acceso.'};
    if(u.email===get(CLAVES.sesion,null)&&rol!=='admin')return{error:'No puedes quitarte tu propio acceso'};
    set(CLAVES.usuarios,users().map(x=>x.email===email?{...x,role:rol}:x));return{user:{...u,role:rol}};
  }

  const orders=()=>get(CLAVES.pedidos,[]);
  /* Igual que en la base: el taller y la bodega reciben los pedidos sin precios. */
  const pedidosDelRol=()=>['taller','bodeguero'].includes(user()?.role)?orders().map(({total,email,items,...o})=>({...o,email:'',total:null,items:items.map(({price,...i})=>i)})):orders();
  const mine=email=>orders().filter(o=>o.email===email).sort((a,b)=>b.date.localeCompare(a.date));
  async function place(u,cart){
    /* Revisa existencias antes de crear el pedido y las descuenta al confirmarlo (cada mueble queda como venta). */
    const need={};cart.forEach(c=>need[c.pid]=(need[c.pid]||0)+c.qty);
    for(const id in need){if(need[id]>stock(id))return{error:`Solo quedan ${stock(id)} de ${prod(id).n}. Ajusta tu carrito.`}}
    const all=orders();const items=cart.map(c=>({pid:c.pid,qty:c.qty,price:c.price??prod(c.pid).p,cm:c.cm,wood:c.wood,fab:c.fab}));
    const o={id:REGLAS.prefijoPedido+(REGLAS.primerPedido+all.length),email:u.email,name:u.name,phone:u.phone,items,total:items.reduce((s,i)=>s+i.price*i.qty,0),status:0,date:new Date().toISOString()};
    set(CLAVES.pedidos,[...all,o]);
    for(const id in need){const n=stock(id)-need[id];setStockMap(id,n);registrar(id,'venta',-need[id],n,null,o.id)}
    return o;
  }
  async function setStatus(id,s){set(CLAVES.pedidos,orders().map(o=>o.id===id?{...o,status:s}:o));return{ok:true}}

  const stockMap=()=>get(CLAVES.existencias,{});
  const stock=id=>{const m=stockMap();return id in m?m[id]:prod(id).stock};
  const setStockMap=(id,n)=>set(CLAVES.existencias,{...stockMap(),[id]:Math.max(0,n|0)});
  const movimientos=()=>get(CLAVES.movimientos,[]).slice().sort((a,b)=>b.fecha.localeCompare(a.fecha));
  function registrar(pid,tipo,cantidad,final,nota,pedido){
    const ms=get(CLAVES.movimientos,[]);
    set(CLAVES.movimientos,[...ms,{id:ms.length+1,pid,tipo,cantidad,final,nota:nota||'',pedido:pedido||null,fecha:new Date().toISOString()}]);
  }
  /* entrada suma, salida resta, ajuste fija el conteo físico. Deja el movimiento registrado. */
  async function moverStock(pid,tipo,cantidad,nota){
    const v=validarMovimiento(tipo,cantidad);if(v.error)return v;
    const actual=stock(pid),nueva=tipo==='entrada'?actual+v.cantidad:tipo==='salida'?actual-v.cantidad:v.cantidad;
    if(nueva<0)return{error:`Solo hay ${actual} en existencia`};
    if(nueva===actual)return{error:`La existencia ya es ${actual}`};
    setStockMap(pid,nueva);registrar(pid,tipo,nueva-actual,nueva,(nota||'').trim());return{ok:true,final:nueva};
  }
  const setStock=(pid,n)=>moverStock(pid,'ajuste',n,'Ajuste desde la tabla de inventario');

  /* Precio normal y descuento: guarda el precio final, el normal tachado y el sello, y deja el cambio en el historial. */
  async function cambiarPrecio(pid,precio,descuento){
    const v=validarPrecio(precio,descuento);if(v.error)return v;
    const p=prod(pid);if(!p)return{error:'Ese mueble no existe.'};
    const final=conDescuento(v.precio,v.descuento);if(!(final>0))return{error:'Con ese descuento el precio queda en cero.'};
    const antes=p.p,nuevo={precio:final,anterior:v.descuento?v.precio:null,sello:selloCon(p.seal,v.descuento)};
    aplicarPrecio(p,nuevo);set(CLAVES.precios,{...get(CLAVES.precios,{}),[pid]:nuevo});
    const hs=get(CLAVES.cambiosPrecio,[]);
    set(CLAVES.cambiosPrecio,[...hs,{id:hs.length+1,pid,antes,nuevo:final,normal:v.precio,descuento:v.descuento,fecha:new Date().toISOString()}]);
    return{ok:true,precio:final};
  }
  const cambiosPrecio=()=>get(CLAVES.cambiosPrecio,[]).slice().reverse();

  const gastos=()=>get(CLAVES.gastos,[]).slice().sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);
  async function addGasto(g){
    const v=validarGasto(g);if(v.error)return v;
    const gs=get(CLAVES.gastos,[]),id=gs.reduce((m,x)=>Math.max(m,x.id),0)+1;
    const nuevo={id,...v.gasto,creado:new Date().toISOString()};set(CLAVES.gastos,[...gs,nuevo]);return{gasto:nuevo};
  }
  async function delGasto(id){set(CLAVES.gastos,get(CLAVES.gastos,[]).filter(g=>g.id!==id));return{ok:true}}

  const favs=email=>get(CLAVES.favoritos+email,[]);
  async function toggleFav(email,id){const f=favs(email);const n=f.includes(id)?f.filter(x=>x!==id):[...f,id];set(CLAVES.favoritos+email,n);return n.includes(id)}
  const cart=()=>get(CLAVES.carrito,[]);const setCart=c=>set(CLAVES.carrito,c);
  async function refresh(){}
  const recuperar=async()=>({error:'En la maqueta de demostración no se envían correos.'});
  const erp=erpLocal({get,set,user,users,pedidos:orders,guardarPedidos:os=>set(CLAVES.pedidos,os),addGasto});
  return{...erp,modo:'local',init,refresh,users,user,register,login,logout,recuperar,setRole,orders:pedidosDelRol,mine,place,setStatus,stock,setStock,moverStock,movimientos,cambiarPrecio,cambiosPrecio,gastos,addGasto,delGasto,favs,toggleFav,cart,setCart};
})();
