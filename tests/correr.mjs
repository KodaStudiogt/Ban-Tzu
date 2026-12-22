/* Corre todas las pruebas: sintaxis primero; luego las de la tienda y el sistema a la vez (cada una con su navegador y su
   puerto); y al final la de rendimiento sola, porque mide CPU. Uso: npm test */
import {spawn} from 'node:child_process';

const correr=(...args)=>new Promise(ok=>{
  let sal='';const h=spawn(process.execPath,args);
  h.stdout.on('data',d=>sal+=d);h.stderr.on('data',d=>sal+=d);
  h.on('close',c=>{console.log(`\n── ${args.join(' ')}\n${sal.trimEnd()}`);ok(c)});
});
if(await correr('tests/revisar-sintaxis.mjs'))process.exit(1);
const r=await Promise.all([correr('tests/e2e/tienda.mjs','escritorio'),correr('tests/e2e/tienda.mjs','celular'),correr('tests/e2e/erp.mjs','escritorio'),correr('tests/e2e/erp.mjs','celular')]);
r.push(await correr('tests/e2e/rendimiento.mjs'));
process.exit(r.some(Boolean)?1:0);
