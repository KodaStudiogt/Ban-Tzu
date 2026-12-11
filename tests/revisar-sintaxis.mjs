/* Revisa que todos los módulos de js/ tengan sintaxis válida (node --check). */
import {readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const archivos=[];const recorrer=d=>readdirSync(d).forEach(f=>{const r=join(d,f);statSync(r).isDirectory()?recorrer(r):r.endsWith('.js')&&archivos.push(r)});
recorrer('js');let mal=0;
for(const f of archivos){try{execFileSync(process.execPath,['--check',f],{stdio:'pipe'})}catch(e){mal++;console.log('✗',f,'\n',String(e.stderr))}}
console.log(`${archivos.length-mal}/${archivos.length} archivos sin errores de sintaxis`);process.exit(mal?1:0);
