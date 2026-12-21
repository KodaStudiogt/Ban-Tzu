/* Pruebas de rendimiento de la tienda. Miden el trabajo del hilo principal del navegador (JavaScript, estilos,
   diseño y pintado) con la página quieta y al bajar, y cuántos muebles 3D quedan montados.
   Fallan si vuelve algo que gaste CPU sin que nadie toque la página, como un mueble girando solo o el ciclo
   de animación corriendo en vacío. Uso: node tests/e2e/rendimiento.mjs */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {iniciarServidor} from '../servidor.mjs';

const PUERTO=8132,URL_APP=`http://localhost:${PUERTO}/`;
/* Límites: porcentaje del tiempo en que el hilo principal está ocupado. Con margen para CI, que no tiene GPU. */
const LIMITE={quieto:12,bajando:30,cuadros:40,muebles3d:1,carasSala:400};

const srv=await iniciarServidor(PUERTO);
const navegador=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
let fallas=0;
const paso=async(nombre,fn)=>{try{await fn();console.log('  ✓',nombre)}catch(e){fallas++;console.log('  ✗',nombre,'\n    ',e.message.split('\n')[0])}};

const ctx=await navegador.newContext({viewport:{width:1366,height:820}});
await ctx.route('**/js/config/entorno.js',r=>r.fulfill({contentType:'text/javascript',body:"export const ENTORNO={modo:'local',supabaseUrl:'',supabaseClavePublica:'',supabaseJs:''};"}));
await ctx.addInitScript(()=>{try{localStorage.setItem('bt_notice','1')}catch(e){}});
const p=await ctx.newPage();
const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');
const metricas=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
/* Mide durante la acción: % de tiempo ocupado del hilo principal y cuadros por segundo. */
async function medir(accion){
  const a=await metricas();
  await p.evaluate(()=>{window.__f=0;const f=()=>{window.__f++;window.__r=requestAnimationFrame(f)};f()});
  const t0=Date.now();await accion();const s=(Date.now()-t0)/1000;
  const cuadros=await p.evaluate(()=>{cancelAnimationFrame(window.__r);return window.__f});
  const b=await metricas();
  return{ocupado:(b.TaskDuration-a.TaskDuration)/s*100,fps:cuadros/s};
}

await p.goto(URL_APP);
await p.waitForTimeout(7000); /* deja terminar el armado del mueble de la portada */

await paso('la página quieta casi no usa el CPU',async()=>{
  const r=await medir(()=>p.waitForTimeout(4000));
  console.log(`     hilo principal ocupado ${r.ocupado.toFixed(1)} %`);
  assert.ok(r.ocupado<LIMITE.quieto,`ocupado ${r.ocupado.toFixed(1)} % (límite ${LIMITE.quieto} %)`);
});
await paso('el ciclo de animación se duerme cuando nada se mueve',async()=>{
  /* Cuenta los cuadros que pide la página por su cuenta, sin el contador de esta prueba. */
  const pedidos=await p.evaluate(()=>new Promise(ok=>{let n=0;const orig=window.requestAnimationFrame;
    window.requestAnimationFrame=f=>{n++;return orig(f)};setTimeout(()=>{window.requestAnimationFrame=orig;ok(n)},1500)}));
  assert.ok(pedidos<5,`la página pidió ${pedidos} cuadros en 1,5 s sin que nada se moviera`);
});
await paso('bajar por la página es fluido',async()=>{
  /* Desplazamiento continuo, como un trackpad o la rueda con el desplazamiento suave de la página: un poco en cada cuadro.
     (Antes eran 25 saltos sueltos de 160 px, que dejaban la mayoría de los cuadros sin trabajo y no se parecían al uso real.) */
  const r=await medir(async()=>{for(let i=0;i<250;i++){await p.mouse.wheel(0,16);await p.waitForTimeout(16)}});
  console.log(`     hilo principal ocupado ${r.ocupado.toFixed(1)} %, ${r.fps.toFixed(0)} cuadros por segundo`);
  assert.ok(r.ocupado<LIMITE.bajando,`ocupado ${r.ocupado.toFixed(1)} % (límite ${LIMITE.bajando} %)`);
  assert.ok(r.fps>LIMITE.cuadros,`${r.fps.toFixed(0)} cuadros por segundo (mínimo ${LIMITE.cuadros})`);
});
await paso('la sala muestra imágenes y monta a lo más un mueble 3D',async()=>{
  await p.evaluate(()=>{location.hash='catalogo'});await p.waitForTimeout(800);
  const n=await p.evaluate(()=>({mdl:document.querySelectorAll('.cardp .mdl').length,caras:document.querySelectorAll('.cardp .fc').length,
    fotos:[...document.querySelectorAll('.cardp .foto')].filter(i=>i.complete&&i.naturalWidth>0).length}));
  assert.ok(n.mdl<=LIMITE.muebles3d,`${n.mdl} muebles 3D montados en la sala`);
  assert.ok(n.caras<=LIMITE.carasSala,`${n.caras} caras 3D en la sala`);
  assert.ok(n.fotos>=4,`solo ${n.fotos} imágenes de muebles cargadas`);
});
await paso('al pasar el mouse se monta el 3D y al salir se desmonta',async()=>{
  await p.locator('.cardp').first().hover();await p.waitForTimeout(1200);
  assert.equal(await p.locator('.cardp .mdl.open').count(),1);
  await p.mouse.move(2,2);await p.waitForTimeout(1500);
  assert.equal(await p.locator('.cardp .mdl').count(),0);
});

await navegador.close();srv.close();
console.log(fallas?`\n${fallas} prueba(s) de rendimiento fallaron`:'\nRendimiento bien');
process.exit(fallas?1:0);
