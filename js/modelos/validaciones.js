/* Modelo: validaciones compartidas por los dos almacenes (local y Supabase).
   La base de datos vuelve a validar todo; esto solo da mensajes claros antes de enviar. */

import {REGLAS,CATEGORIAS_GASTO,TIPOS_MOVIMIENTO} from '../config/app.js';

const correoValido=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export function validarRegistro({name,email,phone,pass}){
  name=(name||'').trim();email=(email||'').trim().toLowerCase();phone=(phone||'').trim();
  if(name.length<3)return{error:'Escribe tu nombre completo.'};
  if(!correoValido(email))return{error:'Escribe un correo válido, por ejemplo nombre@correo.com.'};
  if((pass||'').length<REGLAS.largoMinContrasena)return{error:`La contraseña necesita al menos ${REGLAS.largoMinContrasena} caracteres.`};
  if(!/[A-Za-z]/.test(pass)||!/\d/.test(pass))return{error:'La contraseña debe tener letras y números.'};
  return{name,email,phone,pass};
}

export function validarGasto({fecha,categoria,descripcion,proveedor,monto}){
  descripcion=(descripcion||'').trim();proveedor=(proveedor||'').trim();
  const m=Math.round(Number(monto)*100)/100;
  if(!(categoria in CATEGORIAS_GASTO))return{error:'Elige una categoría.'};
  if(descripcion.length<3)return{error:'Describe el gasto (al menos 3 letras).'};
  if(!(m>0))return{error:'Escribe un monto mayor que cero.'};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha||''))return{error:'Elige la fecha del gasto.'};
  if(fecha>hoyISO())return{error:'La fecha no puede ser futura.'};
  return{gasto:{fecha,categoria,descripcion,proveedor,monto:m}};
}

export function validarMovimiento(tipo,cantidad){
  const n=Number(cantidad);
  if(!(tipo in TIPOS_MOVIMIENTO)||tipo==='venta')return{error:'Elige el tipo de movimiento.'};
  if(!Number.isInteger(n)||n<0||(tipo!=='ajuste'&&n===0))return{error:'Escribe una cantidad entera mayor que cero.'};
  return{cantidad:n};
}

/* Cambio de precio desde Inventario: precio normal en quetzales y descuento entero de 0 a 90 %. */
export function validarPrecio(precio,descuento){
  const p=Math.round(Number(precio)*100)/100,d=Number(descuento||0);
  if(!(p>0)||p>1e6)return{error:'Escribe un precio mayor que cero.'};
  if(!Number.isInteger(d)||d<0||d>90)return{error:'El descuento va de 0 a 90 %, en números enteros.'};
  return{precio:p,descuento:d};
}

/* Fecha de hoy en la zona del navegador, como AAAA-MM-DD. */
export function hoyISO(){const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
