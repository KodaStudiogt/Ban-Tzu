/* Vista: diálogo único para ingresar, crear cuenta o recuperar la contraseña. */

import {$} from './dom.js';

export const dialogoCuenta=$('#authD');
const FORMS={in:'#fIn',reg:'#fReg',olv:'#fOlv',nueva:'#fNueva'};
const SUB={in:'Ingresa con tu correo y contraseña.',reg:'Crea tu cuenta para comprar y seguir tus pedidos.',olv:'Te enviamos un enlace para elegir una contraseña nueva.',nueva:'Elige una contraseña nueva para tu cuenta.'};

export function pintarPestana(t){
  $('#tabIn').setAttribute('aria-selected',t==='in');$('#tabReg').setAttribute('aria-selected',t==='reg');
  for(const k in FORMS)$(FORMS[k]).hidden=k!==t;
  document.querySelector('#authD .tabs').hidden=t==='olv'||t==='nueva';
  $('#aSub').textContent=SUB[t];
}
export const mostrarError=(id,msg)=>{const e=$(id);e.classList.remove('ok');e.textContent=msg};
/* Mensaje que no es error (por ejemplo: revisa tu correo para activar la cuenta). */
export const mostrarAviso=(id,msg)=>{const e=$(id);e.classList.add('ok');e.textContent=msg};
export function prepararDialogo(tab,msg){
  pintarPestana(tab);$('#aT').textContent=msg||(tab==='nueva'?'Nueva contraseña':'Bienvenido');
  for(const id of ['#eIn','#eReg','#eOlv','#eNueva'])mostrarError(id,'');
  const guardado=recordado();if(guardado&&tab==='in'){$('#inE').value=guardado;$('#inR').checked=true}
}
export const leerIngreso=()=>({email:$('#inE').value,pass:$('#inP').value,recordar:$('#inR').checked});
export const leerRegistro=()=>({name:$('#rN').value,email:$('#rE').value,phone:$('#rT').value,pass:$('#rP').value});

/* "Recordar mi correo": solo el correo, en este navegador (nunca la contraseña). */
const CLAVE_CORREO='bt_correo';
export function recordado(){try{return localStorage.getItem(CLAVE_CORREO)||''}catch(e){return''}}
export function recordarCorreo(email,si){try{si?localStorage.setItem(CLAVE_CORREO,email.trim().toLowerCase()):localStorage.removeItem(CLAVE_CORREO)}catch(e){}}

/* Botón "ojito" para mostrar u ocultar la contraseña. */
export function alternarOjo(b){
  const i=b.parentElement.querySelector('input'),show=i.type==='password';
  i.type=show?'text':'password';b.setAttribute('aria-pressed',show);b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');i.focus();
}
