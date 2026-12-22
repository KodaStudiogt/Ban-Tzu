/* Modelo: almacén de datos en Supabase (modo 'supabase').
   - Usuarios con Supabase Auth (correo y contraseña). Al registrarse, la base crea su perfil como cliente.
   - Tablas bt_* con RLS: el cliente solo ve lo suyo; cada rol del equipo ve sus secciones (js/modelos/permisos.js).
   - Precios, existencias y roles se deciden en el servidor (bt_crear_pedido, bt_mover_existencias, bt_cambiar_rol).
   Misma API que almacen-local.js: lecturas síncronas desde una copia en memoria, escrituras async ({error} si falla). */

import {ENTORNO} from '../config/entorno.js';
import {CLAVES,REGLAS} from '../config/app.js';
import {prod,aplicarPrecio} from './catalogo.js';
import {validarRegistro,validarGasto,validarMovimiento,validarPrecio} from './validaciones.js';
import {erpSupabase} from './erp-supabase.js';
import {esEquipo,puede} from './permisos.js';

const ESTADOS=['recibido','en_fabricacion','listo_para_entrega','entregado'];

/* Mensajes de Supabase/Postgres traducidos para el comprador. */
function mensaje(e){
  const m=(e&&(e.message||e.msg||e.error_description))||String(e||'');
  if(/Invalid login credentials/i.test(m))return 'Correo o contraseña incorrectos.';
  if(/already registered|already been registered|User already/i.test(m))return 'Ese correo ya tiene cuenta. Prueba con Ingresar.';
  if(/Email not confirmed/i.test(m))return 'Confirma tu correo con el enlace que te enviamos y luego ingresa.';
  if(/Password should be/i.test(m))return `La contraseña necesita al menos ${REGLAS.largoMinContrasena} caracteres.`;
  if(/sending confirmation|sending.*email/i.test(m))return 'No pudimos enviar el correo de confirmación. Escríbenos por Messenger para activar tu cuenta.';
  if(/rate limit|For security purposes/i.test(m))return 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.';
  if(/Failed to fetch|NetworkError|network/i.test(m))return 'No hay conexión con el servidor. Revisa tu internet.';
  if(/No hay existencias suficientes/.test(m))return 'Ya no hay existencias suficientes de algún mueble. Revisa tu carrito.';
  if(/duplicate key/.test(m))return 'Ya existe con ese nombre.';
  return m.replace(/^.*?:\s*(?=[A-ZÁÉÍÓÚÑ])/,'')||'Algo salió mal. Intenta de nuevo.';
}
const leerLocal=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const guardarLocal=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

export const StoreSupabase=(()=>{
  let sb=null,pronto=null;
  /* pronto: la conexión inicial. La página se pinta sin esperarla; lo que escribe en la base la espera primero. */
  const listo=()=>pronto||Promise.reject(new Error('Sin conexión con el servidor'));
  const c={perfil:null,stock:{},stockListo:false,orders:[],users:[],favs:[],gastos:[],movs:[],cambiosPrecio:[]};

  const aPedido=(o,correoDe)=>({
    id:REGLAS.prefijoPedido+o.id,dbId:o.id,uid:o.usuario_id,
    name:o.cliente_nombre||o.bt_perfiles?.nombre||'',phone:o.cliente_telefono||o.bt_perfiles?.telefono||'',email:correoDe(o.usuario_id),
    items:(o.bt_pedido_items||[]).map(i=>({pid:i.producto_id,qty:i.cantidad,price:Number(i.precio_unitario),cm:i.medida_cm||0,wood:i.madera,fab:i.tela})),
    total:Number(o.total),status:Math.max(0,ESTADOS.indexOf(o.estado)),date:o.creado_en,vendedor:o.vendedor||null,cotizacion:o.cotizacion_id||null,
  });
  const aUsuario=u=>({id:u.id,name:u.nombre,email:u.correo,phone:u.telefono||'',role:u.rol,created:u.creado_en});

  async function cargarStock(){
    const {data,error}=await sb.from('bt_existencias').select('producto_id,cantidad');
    if(!error){c.stock=Object.fromEntries(data.map(e=>[e.producto_id,e.cantidad]));c.stockListo=true}
  }
  /* Precios vigentes (los cambia el admin desde Inventario). Se aplican sobre el catálogo de js/modelos/catalogo.js. */
  async function cargarPrecios(){
    const {data,error}=await sb.from('bt_productos').select('id,precio_base,precio_anterior,sello');
    if(error)return;
    for(const r of data){const p=prod(r.id);if(p)aplicarPrecio(p,{precio:Number(r.precio_base),anterior:r.precio_anterior?Number(r.precio_anterior):null,sello:r.sello})}
  }
  const cargarPublico=()=>Promise.all([cargarStock(),cargarPrecios()]);
  async function cargarSesion(){
    const {data:{session}}=await sb.auth.getSession();
    if(!session){c.perfil=null;return}
    const u=session.user;
    const {data:p}=await sb.from('bt_perfiles').select('id,nombre,telefono,rol,creado_en').eq('id',u.id).maybeSingle();
    /* Una cuenta de Auth sin perfil de Bán-Tzu (por ejemplo de KodaStudio) no entra a esta app. */
    if(!p){await sb.auth.signOut();c.perfil=null;return}
    c.perfil={id:p.id,name:p.nombre,email:u.email,phone:p.telefono||'',role:p.rol,created:p.creado_en};
  }
  async function cargarPedidos(){
    /* El taller y la bodega reciben los pedidos sin precios, desde una función propia. */
    const rol=c.perfil.role;
    if(rol==='taller'||rol==='bodeguero'){
      const {data,error}=await sb.rpc('bt_pedidos_taller');if(error)return;
      c.orders=data.map(o=>({id:REGLAS.prefijoPedido+o.id,dbId:o.id,name:o.cliente||'',phone:o.telefono||'',email:'',total:null,status:Math.max(0,ESTADOS.indexOf(o.estado)),date:o.creado_en,
        items:(o.items||[]).map(i=>({pid:i.producto_id,qty:i.cantidad,cm:i.medida_cm||0,wood:i.madera,fab:i.tela}))})).filter(o=>o.items.every(i=>prod(i.pid)));
      return;
    }
    const {data,error}=await sb.from('bt_pedidos')
      .select('*,bt_perfiles(nombre,telefono),bt_pedido_items(producto_id,cantidad,precio_unitario,medida_cm,madera,tela)')
      .order('creado_en',{ascending:false});
    if(error)return;
    const correos=Object.fromEntries(c.users.map(u=>[u.id,u.email]));
    const correoDe=id=>id===c.perfil?.id?c.perfil.email:(correos[id]||'');
    c.orders=data.map(o=>aPedido(o,correoDe)).filter(o=>o.items.every(i=>prod(i.pid)));
  }
  async function cargarAdmin(){
    /* Solo se pide lo que el rol puede ver. */
    const rol=c.perfil.role,no={error:true},si=(ok,q)=>ok?q():no;
    const [us,gs,ms,cp]=await Promise.all([
      si(puede(rol,'clientes'),()=>sb.rpc('bt_listar_usuarios')),
      si(puede(rol,'gastos'),()=>sb.from('bt_gastos').select('id,fecha,categoria,descripcion,proveedor,monto,creado_en').order('fecha',{ascending:false}).order('id',{ascending:false})),
      si(puede(rol,'inventario'),()=>sb.from('bt_movimientos_inventario').select('id,producto_id,tipo,cantidad,existencia_final,nota,pedido_id,creado_en').order('creado_en',{ascending:false}).limit(200)),
      si(rol==='admin',()=>sb.from('bt_cambios_precio').select('id,producto_id,precio_antes,precio_nuevo,precio_normal,descuento,creado_en').order('creado_en',{ascending:false}).limit(30)),
    ]);
    c.cambiosPrecio=cp.error?[]:cp.data.map(h=>({id:h.id,pid:h.producto_id,antes:Number(h.precio_antes),nuevo:Number(h.precio_nuevo),normal:Number(h.precio_normal),descuento:h.descuento,fecha:h.creado_en}));
    c.users=us.error?[]:us.data.map(aUsuario);
    c.gastos=gs.error?[]:gs.data.map(g=>({id:g.id,fecha:g.fecha,categoria:g.categoria,descripcion:g.descripcion,proveedor:g.proveedor||'',monto:Number(g.monto),creado:g.creado_en}));
    c.movs=ms.error?[]:ms.data.map(m=>({id:m.id,pid:m.producto_id,tipo:m.tipo,cantidad:m.cantidad,final:m.existencia_final,nota:m.nota||'',pedido:m.pedido_id?REGLAS.prefijoPedido+m.pedido_id:null,fecha:m.creado_en}));
  }
  async function cargarFavs(){
    const {data,error}=await sb.from('bt_favoritos').select('producto_id');
    c.favs=error?[]:data.map(f=>f.producto_id);
  }
  /* Vuelve a leer lo que le toca al usuario con sesión (todo si es admin). */
  async function cargarPrivado(){
    c.orders=[];c.users=[];c.favs=[];c.gastos=[];c.movs=[];c.cambiosPrecio=[];
    if(!c.perfil)return erp.cargar(null);
    if(esEquipo(c.perfil.role))await cargarAdmin();
    await Promise.all([cargarPedidos(),cargarFavs(),erp.cargar(c.perfil.role)]);
  }
  const erp=erpSupabase({sb:()=>sb,mensaje,pedidos:()=>c.orders,recargarPedidos:cargarPedidos,recargarGastos:cargarAdmin});
  const refresh=()=>Promise.all([cargarPublico(),cargarPrivado()]);
  /* Lo público (existencias y precios) se pide a la vez que la sesión, para no sumar esperas. */
  function init(){
    pronto=pronto||(async()=>{
      const {createClient}=await import(ENTORNO.supabaseJs);
      sb=createClient(ENTORNO.supabaseUrl,ENTORNO.supabaseClavePublica,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'bt_auth'}});
      /* Al abrir el enlace de "olvidé mi contraseña", Supabase avisa con PASSWORD_RECOVERY. */
      sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'){recuperando=true;if(cbRecuperar)setTimeout(cbRecuperar,0)}});
      await Promise.all([cargarSesion(),cargarPublico()]);await cargarPrivado();
    })();
    return pronto;
  }

  async function register(datos){
    const v=validarRegistro(datos);if(v.error)return v;
    try{await listo()}catch(e){return{error:mensaje(e)}}
    const {data,error}=await sb.auth.signUp({email:v.email,password:v.pass,options:{data:{app:'ban-tzu',nombre:v.name,telefono:v.phone},emailRedirectTo:location.origin+location.pathname}});
    if(error)return{error:mensaje(error)};
    /* Supabase no avisa si el correo ya existía cuando pide confirmación: devuelve un usuario sin identidades. */
    if(data.user&&Array.isArray(data.user.identities)&&!data.user.identities.length)return{error:'Ese correo ya tiene cuenta. Prueba con Ingresar.'};
    if(!data.session)return{pendiente:true,mensaje:`Te enviamos un correo a ${v.email}. Abre el enlace para activar tu cuenta y luego ingresa.`};
    await cargarSesion();await cargarPrivado();
    return c.perfil?{user:c.perfil}:{error:'No pudimos crear tu perfil. Intenta de nuevo.'};
  }
  async function login(email,pass){
    email=(email||'').trim().toLowerCase();
    try{await listo()}catch(e){return{error:mensaje(e)}}
    const {error}=await sb.auth.signInWithPassword({email,password:pass||''});
    if(error)return{error:mensaje(error)};
    await cargarSesion();
    if(!c.perfil)return{error:'Ese correo no tiene cuenta en Bán-Tzu. Crea una con "Crear cuenta".'};
    await cargarPrivado();return{user:c.perfil};
  }
  let recuperando=false,cbRecuperar=null;
  function alRecuperar(cb){cbRecuperar=cb;if(recuperando)setTimeout(cb,0)}
  async function recuperar(email){
    email=(email||'').trim().toLowerCase();
    if(!/^\S+@\S+\.\S+$/.test(email))return{error:'Escribe un correo válido.'};
    try{await listo()}catch(e){return{error:mensaje(e)}}
    const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    if(error)return{error:mensaje(error)};
    /* Siempre el mismo mensaje, exista o no la cuenta, para no revelar quién tiene cuenta. */
    return{mensaje:'Si ese correo tiene cuenta, te enviamos un enlace para elegir una contraseña nueva.'};
  }
  async function nuevaContrasena(pass){
    if(!pass||pass.length<REGLAS.largoMinContrasena||!/[A-Za-z]/.test(pass)||!/\d/.test(pass))return{error:`La contraseña necesita al menos ${REGLAS.largoMinContrasena} caracteres, con letras y números.`};
    try{await listo()}catch(e){return{error:mensaje(e)}}
    const {error}=await sb.auth.updateUser({password:pass});
    if(error)return{error:mensaje(error)};
    recuperando=false;await cargarSesion();await cargarPrivado();
    return c.perfil?{user:c.perfil}:{error:'No pudimos abrir tu sesión. Ingresa con tu nueva contraseña.'};
  }
  async function logout(){await listo();await sb.auth.signOut();c.perfil=null;await cargarPrivado()}
  async function setRole(email,rol){
    const {data,error}=await sb.rpc('bt_cambiar_rol',{p_correo:email,p_rol:rol});
    if(error)return{error:mensaje(error)};
    await cargarAdmin();return{user:{name:data.nombre,email:(email||'').trim().toLowerCase(),role:data.rol}};
  }

  async function place(u,cart){
    try{await listo()}catch(e){return{error:mensaje(e)}}
    const items=cart.map(l=>({producto_id:l.pid,cantidad:l.qty,madera:l.wood,tela:l.fab,medida_cm:l.cm||null}));
    const {data,error}=await sb.rpc('bt_crear_pedido',{items});
    if(error){await cargarStock();return{error:mensaje(error)}}
    await Promise.all([cargarStock(),cargarPedidos(),esEquipo(c.perfil.role)?cargarAdmin():null]);
    return c.orders.find(o=>o.dbId===data.id)||{id:REGLAS.prefijoPedido+data.id,total:Number(data.total),items:[],status:0,date:data.creado_en};
  }
  async function setStatus(id,s){
    const o=c.orders.find(x=>x.id===id);if(!o)return{error:'Pedido no encontrado'};
    /* El taller no puede escribir en los pedidos: pasa por una función que solo cambia el estado. */
    const {error}=c.perfil.role==='taller'?await sb.rpc('bt_cambiar_estado',{p_pedido:o.dbId,p_estado:ESTADOS[s]})
      :await sb.from('bt_pedidos').update({estado:ESTADOS[s]}).eq('id',o.dbId);
    if(error)return{error:mensaje(error)};
    o.status=s;return{ok:true};
  }

  /* Mientras llegan las existencias reales se usa la del catálogo, para no pintar todo como agotado.
     El servidor revisa las existencias de verdad al confirmar el pedido. */
  const stock=id=>id in c.stock?c.stock[id]:(c.stockListo?0:(prod(id)?.stock??0));
  async function moverStock(pid,tipo,cantidad,nota){
    const v=validarMovimiento(tipo,cantidad);if(v.error)return v;
    const {data,error}=await sb.rpc('bt_mover_existencias',{p_producto:pid,p_tipo:tipo,p_cantidad:v.cantidad,p_nota:(nota||'').trim()||null});
    if(error)return{error:mensaje(error)};
    c.stock[pid]=data.existencia_final;await cargarAdmin();return{ok:true,final:data.existencia_final};
  }
  const setStock=(pid,n)=>moverStock(pid,'ajuste',n,'Ajuste desde la tabla de inventario');

  async function cambiarPrecio(pid,precio,descuento){
    const v=validarPrecio(precio,descuento);if(v.error)return v;
    const {data,error}=await sb.rpc('bt_cambiar_precio',{p_producto:pid,p_precio:v.precio,p_descuento:v.descuento});
    if(error)return{error:mensaje(error)};
    const p=prod(pid);if(p)aplicarPrecio(p,{precio:Number(data.precio_base),anterior:data.precio_anterior?Number(data.precio_anterior):null,sello:data.sello});
    await cargarAdmin();return{ok:true,precio:Number(data.precio_base)};
  }

  async function addGasto(g){
    const v=validarGasto(g);if(v.error)return v;
    const {error}=await sb.from('bt_gastos').insert({...v.gasto,proveedor:v.gasto.proveedor||null});
    if(error)return{error:mensaje(error)};
    await cargarAdmin();return{gasto:v.gasto};
  }
  async function delGasto(id){
    const {error}=await sb.from('bt_gastos').delete().eq('id',id);
    if(error)return{error:mensaje(error)};
    c.gastos=c.gastos.filter(g=>g.id!==id);return{ok:true};
  }

  async function toggleFav(email,id){
    await listo();
    const on=!c.favs.includes(id);
    const q=on?sb.from('bt_favoritos').insert({usuario_id:c.perfil.id,producto_id:id}):sb.from('bt_favoritos').delete().eq('producto_id',id).eq('usuario_id',c.perfil.id);
    const {error}=await q;if(error)return !on;
    c.favs=on?[...c.favs,id]:c.favs.filter(x=>x!==id);return on;
  }

  return{...erp.api,
    modo:'supabase',init,refresh,register,login,logout,recuperar,nuevaContrasena,alRecuperar,setRole,place,setStatus,setStock,moverStock,cambiarPrecio,addGasto,delGasto,toggleFav,stock,
    user:()=>c.perfil,users:()=>c.users,orders:()=>c.orders,
    mine:email=>c.orders.filter(o=>o.email===email),
    favs:()=>c.favs,gastos:()=>c.gastos,movimientos:()=>c.movs,cambiosPrecio:()=>c.cambiosPrecio,
    /* El carrito se queda en el navegador: se manda al servidor solo al confirmar. */
    cart:()=>leerLocal(CLAVES.carrito,[]),setCart:v=>guardarLocal(CLAVES.carrito,v),
  };
})();
