/* Vista: diálogo para ingresar o crear cuenta. */

import {$} from './dom.js';

export const dialogoCuenta=$('#authD');

export function pintarPestana(t){
  $('#tabIn').setAttribute('aria-selected',t==='in');$('#tabReg').setAttribute('aria-selected',t==='reg');
  $('#fIn').hidden=t!=='in';$('#fReg').hidden=t!=='reg';
}
export const mostrarError=(id,msg)=>{const e=$(id);e.classList.remove('ok');e.textContent=msg};
/* Mensaje que no es error (por ejemplo: revisa tu correo para activar la cuenta). */
export const mostrarAviso=(id,msg)=>{const e=$(id);e.classList.add('ok');e.textContent=msg};
export function prepararDialogo(tab,msg){pintarPestana(tab);$('#aT').textContent=msg||'Tu cuenta';mostrarError('#eIn','');mostrarError('#eReg','')}
export const leerIngreso=()=>({email:$('#inE').value,pass:$('#inP').value});
export const leerRegistro=()=>({name:$('#rN').value,email:$('#rE').value,phone:$('#rT').value,pass:$('#rP').value});

/* Botón "ojito" para mostrar u ocultar la contraseña. */
export function alternarOjo(b){
  const i=b.parentElement.querySelector('input'),show=i.type==='password';
  i.type=show?'text':'password';b.setAttribute('aria-pressed',show);b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');i.focus();
}
