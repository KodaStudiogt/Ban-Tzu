/* Revisa que todos los módulos de js/ tengan sintaxis válida (node --check) y que index.html los precargue. */
import {readdirSync,statSync,readFileSync} from 'node:fs';
import {join,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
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
process.exit(mal||faltan.length||sobran.length?1:0);
