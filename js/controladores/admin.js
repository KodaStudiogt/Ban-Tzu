/* Controlador: panel del sistema (ERP): inventario, gastos, pedidos, clientes y equipo. Los demás módulos se conectan en erp/modulos.js. */

import {estado} from './estado.js';
import {$,$$,toast} from '../vistas/dom.js';
import {Q} from '../vistas/formato.js';
import {pintarAdmin,modulosDe,leerEquipo,leerGasto,leerMovimiento,leerPrecio,llenarPrecio,pintarVistaPrecio,pintarEstadoFila} from '../vistas/admin.js';
import {STEPS,prod} from '../modelos/catalogo.js';
import {Store} from '../modelos/almacen.js';
import {nav} from './navegacion.js';
import {RUTAS} from '../config/app.js';
import {cerrarSesion} from './autenticacion.js';
import {ROLES} from '../modelos/permisos.js';
import {conectar} from './erp/modulos.js';
import {actualizarStockCatalogo,actualizarCatalogo} from './catalogo.js';

const datos=()=>({orders:Store.orders(),users:Store.users(),stock:Store.stock,gastos:Store.gastos(),movimientos:Store.movimientos(),cambiosPrecio:Store.cambiosPrecio(),mes:estado.admMes,
  cotizaciones:Store.cotizaciones(),pagos:Store.pagos(),proveedores:Store.proveedores(),materiales:Store.materiales(),movsMaterial:Store.movimientosMaterial(),entregas:Store.entregas(),
  rol:estado.user.role,yo:estado.user.email,rep:estado.rep});

/* Envía un formulario con el botón desactivado; si falla, muestra el error en el párrafo indicado. */
async function enviar(form,idError,fn){
  const b=form.querySelector('[type=submit]');b.disabled=true;
  try{const r=await fn();if(r&&r.error){$(idError).textContent=r.error;return null}return r}
  finally{b.disabled=false}
}

export function mostrarPanelAdmin(){
  /* si el módulo abierto no es de su rol, se abre el primero que sí */
  const mios=modulosDe(estado.user.role).map(m=>m[0]);
  if(!mios.includes(estado.admMod))estado.admMod=mios[0];
  const mod=estado.admMod;
  pintarAdmin(estado.user,mod,datos());
  $$('#v-admin [data-m]').forEach(b=>b.onclick=()=>{const m=b.dataset.m;if(m==='_out')return cerrarSesion();if(m==='_store')return nav(RUTAS.catalogo);estado.admMod=m;mostrarPanelAdmin();scrollTo(0,0)});

  if(conectar[mod])conectar[mod]({enviar,repintar:mostrarPanelAdmin});

  if(mod==='pedidos'||mod==='produccion')$$('#amain .sel').forEach(s=>s.onchange=async()=>{
    s.disabled=true;const r=await Store.setStatus(s.dataset.id,+s.value);s.disabled=false;
    if(r.error){toast(r.error);return mostrarPanelAdmin()}
    toast(`Pedido ${s.dataset.id}: ${STEPS[+s.value]}`);if(mod==='produccion')mostrarPanelAdmin();
  });

  if(mod==='equipo'){$('#fTeam').onsubmit=e=>{e.preventDefault();enviar(e.target,'#eTeam',async()=>{
    const {email,rol}=leerEquipo();const r=await Store.setRole(email,rol);
    if(!r.error){toast(`${r.user.email} ya puede entrar al ERP: ${ROLES[rol]}`);mostrarPanelAdmin()}
    return r;
  })};
  $$('[data-quitar-acceso]').forEach(b=>b.onclick=async()=>{
    if(b.dataset.confirmar!=='1'){b.dataset.confirmar='1';b.textContent='¿Seguro?';return}
    b.disabled=true;const r=await Store.setRole(b.dataset.quitarAcceso,'cliente');
    if(r.error){toast(r.error);b.disabled=false;return}
    toast(`${r.user.email} ahora solo ve la tienda`);mostrarPanelAdmin();
  })}

  if(mod==='inventario'){
    /* Al cambiar existencias en la tabla solo se actualiza la fila: volver a pintar todo durante el blur rompía el DOM. */
    $$('.num').forEach(n=>n.onchange=async()=>{
      const id=n.dataset.id,antes=Store.stock(id);n.disabled=true;
      const r=await Store.setStock(id,+n.value);n.disabled=false;
      if(r.error){toast(r.error);pintarEstadoFila(n,antes);return}
      pintarEstadoFila(n,Store.stock(id));toast('Inventario actualizado');actualizarStockCatalogo();
    });
    $('#fMov').onsubmit=e=>{e.preventDefault();enviar(e.target,'#eMov',async()=>{
      const {pid,tipo,cantidad,nota}=leerMovimiento();const r=await Store.moverStock(pid,tipo,cantidad,nota);
      if(!r.error){toast(`${prod(pid).n}: quedan ${r.final}`);actualizarStockCatalogo();mostrarPanelAdmin()}
      return r;
    })};
    if(!$('#fPrecio'))return; // solo la administración cambia precios
    /* Precio y descuento: al elegir un mueble se cargan sus valores; la vista previa cambia mientras se escribe. */
    const pP=$('#pP');
    if(estado.admPrecio&&prod(estado.admPrecio))pP.value=estado.admPrecio;
    llenarPrecio(pP.value);
    pP.onchange=()=>{estado.admPrecio=pP.value;$('#ePrecio').textContent='';llenarPrecio(pP.value)};
    $('#pN').oninput=$('#pD').oninput=pintarVistaPrecio;
    $('#fPrecio').onsubmit=e=>{e.preventDefault();$('#ePrecio').textContent='';enviar(e.target,'#ePrecio',async()=>{
      const {pid,precio,descuento}=leerPrecio();const r=await Store.cambiarPrecio(pid,precio,descuento);
      if(!r.error){estado.admPrecio=pid;toast(`${prod(pid).n}: ahora cuesta ${Q(r.precio)}`);actualizarCatalogo();mostrarPanelAdmin()}
      return r;
    })};
  }

  if(mod==='gastos'){
    $('#gMes').onchange=e=>{estado.admMes=e.target.value;mostrarPanelAdmin()};
    $('#fGasto').onsubmit=e=>{e.preventDefault();enviar(e.target,'#eGasto',async()=>{
      const g=leerGasto();const r=await Store.addGasto(g);
      if(!r.error){estado.admMes=g.fecha.slice(0,7);toast('Gasto guardado');mostrarPanelAdmin()}
      return r;
    })};
    $$('[data-del]').forEach(b=>b.onclick=async()=>{
      if(b.dataset.confirmar!=='1'){b.dataset.confirmar='1';b.textContent='¿Seguro?';return}
      b.disabled=true;const r=await Store.delGasto(+b.dataset.del);
      if(r.error){toast(r.error);b.disabled=false;return}
      toast('Gasto borrado');mostrarPanelAdmin();
    });
  }
}
