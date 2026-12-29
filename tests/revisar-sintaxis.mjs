/* Revisa que todos los módulos de js/ tengan sintaxis válida (node --check) y que index.html los precargue. */
import {readdirSync,statSync,readFileSync} from 'node:fs';
import {join,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const archivos=[];const recorrer=d=>readdirSync(d).forEach(f=>{const r=join(d,f);statSync(r).isDirectory()?recorrer(r):r.endsWith('.js')&&archivos.push(r)});
recorrer('js');let mal=0;
for(const f of archivos){try{execFileSync(process.execPath,['--check',f],{stdio:'pipe'})}catch(e){mal++;console.log('✗',f,'\n',String(e.stderr))}}
console.log(`${archivos.length-mal}/${archivos.length} archivos sin errores de sintaxis`);
/* index.html pide de una vez (modulepreload) todos los módulos que usa la tienda publicada. Si se agrega un módulo y no se
   pone en esa lista la app sigue funcionando, pero abre más lento: por eso se revisa aquí. */
const html=readFileSync('index.html','utf8'),soloPruebas=['js/modelos/almacen-local.js','js/modelos/erp-local.js','js/datos/demo.js'];
const faltan=archivos.map(f=>f.split(sep).join('/')).filter(f=>!soloPruebas.includes(f)&&!html.includes(`<link rel="modulepreload" href="${f}">`));
const sobran=[...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1]).filter(f=>!archivos.map(a=>a.split(sep).join('/')).includes(f));
if(faltan.length)console.log('✗ Faltan en los modulepreload de index.html:',faltan.join(', '));
if(sobran.length)console.log('✗ Sobran en los modulepreload de index.html (ya no existen):',sobran.join(', '));
/* Seguridad: la librería externa es la revisada, y la CSP es la misma en los tres lugares y no abre la puerta a scripts de fuera. */
const suma=createHash('sha256').update(readFileSync('js/externos/supabase-js.js')).digest('hex'),avisos=[];
if(!readFileSync('js/externos/LEEME.md','utf8').includes(suma))avisos.push('js/externos/supabase-js.js no coincide con la suma de LEEME.md');
const csps={'vercel.json':JSON.parse(readFileSync('vercel.json','utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value,
  '_headers':readFileSync('_headers','utf8').match(/Content-Security-Policy: (.+)/)[1],
  'index.html':html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]};
const directivas=c=>c.split(';').map(d=>d.trim()).filter(d=>!/^(frame-ancestors|upgrade-insecure-requests)/.test(d)).join(';');
for(const [f,c] of Object.entries(csps)){
  if(!/script-src 'self'(;|$)/.test(c))avisos.push(`${f}: la CSP solo debe permitir scripts propios`);
  if(directivas(c)!==directivas(csps['vercel.json']))avisos.push(`${f}: la CSP no es igual a la de vercel.json`);
}
avisos.forEach(a=>console.log('✗',a));
process.exit(mal||faltan.length||sobran.length||avisos.length?1:0);
