/* Modelo: datos de la app (usuarios, sesión, pedidos, existencias, favoritos y carrito).
   Hoy se guardan en el navegador (localStorage); las contraseñas NO están protegidas como en un sistema real.
   Es la frontera de datos: al migrar a Supabase solo cambia este archivo y se respeta su API. */

import {prod,matOf} from './catalogo.js';
import {CLAVES,REGLAS} from '../config/app.js';
import {USUARIOS_DEMO,PEDIDOS_DEMO} from '../datos/demo.js';

export const Store=(()=>{
  const mem={};
  const get=(k,d)=>{try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return k in mem?mem[k]:d};
  const set=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  async function hash(s){
    try{if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bt:'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
    let h=5381;for(const c of 'bt:'+s)h=((h*33)^c.charCodeAt(0))>>>0;return 'x'+h.toString(16);
  }
  const day=n=>new Date(Date.now()-n*864e5).toISOString();
  async function init(){
    if(!get(CLAVES.usuarios)){
      const us=[];for(const {pass,dias,...u} of USUARIOS_DEMO)us.push({...u,hash:pass?await hash(pass):null,created:day(dias)});
      set(CLAVES.usuarios,us);
    }
    if(!get(CLAVES.pedidos)){
      const it=([id,q])=>{const p=prod(id);return{pid:id,qty:q,price:p.p,...matOf(p)}};
      set(CLAVES.pedidos,PEDIDOS_DEMO.map(({dias,items,...o})=>({...o,items:items.map(it),date:day(dias)})));
    }
  }
  const users=()=>get(CLAVES.usuarios,[]);
  const user=()=>{const s=get(CLAVES.sesion,null);return s?users().find(u=>u.email===s)||null:null};
  async function register({name,email,phone,pass}){
    name=(name||'').trim();email=(email||'').trim().toLowerCase();
    if(name.length<3)return{error:'Escribe tu nombre completo.'};
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return{error:'Escribe un correo válido, por ejemplo nombre@correo.com.'};
    if((pass||'').length<REGLAS.largoMinContrasena)return{error:'La contraseña necesita al menos 6 caracteres.'};
    if(users().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta. Prueba con Ingresar.'};
    const u={name,email,phone:(phone||'').trim(),role:'cliente',hash:await hash(pass),created:new Date().toISOString()};
    set(CLAVES.usuarios,[...users(),u]);set(CLAVES.sesion,email);return{user:u};
  }
  /* Cuentas del equipo: solo las crea un administrador desde su panel (en producción, el equipo de IT). */
  async function createTeam({name,email,pass}){
    name=(name||'').trim();email=(email||'').trim().toLowerCase();
    if(name.length<3)return{error:'Escribe el nombre completo.'};
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return{error:'Escribe un correo válido.'};
    if((pass||'').length<REGLAS.largoMinContrasena)return{error:'La contraseña temporal necesita al menos 6 caracteres.'};
    if(users().some(u=>u.email===email))return{error:'Ese correo ya tiene cuenta.'};
    const u={name,email,phone:'',role:'admin',hash:await hash(pass),created:new Date().toISOString()};
    set(CLAVES.usuarios,[...users(),u]);return{user:u};
  }
  async function login(email,pass){
    email=(email||'').trim().toLowerCase();const u=users().find(x=>x.email===email);
    if(!u||!u.hash||u.hash!==await hash(pass||''))return{error:'Correo o contraseña incorrectos.'};
    set(CLAVES.sesion,email);return{user:u};
  }
  const logout=()=>set(CLAVES.sesion,null);
  const orders=()=>get(CLAVES.pedidos,[]);
  const mine=email=>orders().filter(o=>o.email===email).sort((a,b)=>b.date.localeCompare(a.date));
  function place(u,cart){
    /* Revisa existencias antes de crear el pedido y las descuenta al confirmarlo. */
    const need={};cart.forEach(c=>need[c.pid]=(need[c.pid]||0)+c.qty);
    for(const id in need){if(need[id]>stock(id))return{error:`Solo quedan ${stock(id)} de ${prod(id).n}. Ajusta tu carrito.`}}
    const all=orders();const items=cart.map(c=>({pid:c.pid,qty:c.qty,price:c.price??prod(c.pid).p,cm:c.cm,wood:c.wood,fab:c.fab}));
    const o={id:REGLAS.prefijoPedido+(REGLAS.primerPedido+all.length),email:u.email,name:u.name,phone:u.phone,items,total:items.reduce((s,i)=>s+i.price*i.qty,0),status:0,date:new Date().toISOString()};
    set(CLAVES.pedidos,[...all,o]);for(const id in need)setStock(id,stock(id)-need[id]);return o;
  }
  const setStatus=(id,s)=>set(CLAVES.pedidos,orders().map(o=>o.id===id?{...o,status:s}:o));
  const stockMap=()=>get(CLAVES.existencias,{});
  const stock=id=>{const m=stockMap();return id in m?m[id]:prod(id).stock};
  const setStock=(id,n)=>set(CLAVES.existencias,{...stockMap(),[id]:Math.max(0,n|0)});
  const favs=email=>get(CLAVES.favoritos+email,[]);
  const toggleFav=(email,id)=>{const f=favs(email);const n=f.includes(id)?f.filter(x=>x!==id):[...f,id];set(CLAVES.favoritos+email,n);return n.includes(id)};
  const cart=()=>get(CLAVES.carrito,[]);const setCart=c=>set(CLAVES.carrito,c);
  return{init,users,user,register,createTeam,login,logout,orders,mine,place,setStatus,stock,setStock,favs,toggleFav,cart,setCart};
})();
