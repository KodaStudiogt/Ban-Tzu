/* Prueba de punta a punta de la tienda (escritorio y celular) con Playwright.
   Uso: npm test   (o: node tests/e2e/tienda.mjs)
   Revisa: sin errores en consola, sin desborde horizontal, compra completa con descuento de existencias,
   carrito, favoritos, ingreso con error, y todos los módulos del panel del administrador. */
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {iniciarServidor} from '../servidor.mjs';

const {chromium,devices}=createRequire(import.meta.url)('playwright');
const PUERTO=8130,URL_APP=`http://localhost:${PUERTO}/`;
const srv=await iniciarServidor(PUERTO);
const navegador=await chromium.launch();
let fallas=0;
const paso=async(nombre,fn)=>{try{await fn();console.log('  ✓',nombre)}catch(e){fallas++;console.log('  ✗',nombre,'\n    ',e.message.split('\n')[0])}};

for(const [nombre,opciones] of [['escritorio',{viewport:{width:1366,height:850}}],['celular',devices['iPhone 13']]]){
  console.log(nombre);
  const ctx=await navegador.newContext(opciones),p=await ctx.newPage(),errores=[];
  p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text())});
  await p.goto(URL_APP);await p.waitForTimeout(800);
  const desborde=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);

  await paso('inicio sin desborde horizontal',async()=>assert.equal(await desborde(),0));
  await paso('inicio sin muebles 3D (página ligera)',async()=>assert.equal(await p.locator('#v-home .fc').count(),0));
  await paso('línea de muebles abre el catálogo filtrado',async()=>{
    await p.click('[data-cat=oficina]');await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>location.hash),'#catalogo');
    assert.equal(await p.locator('.cardp:not([hidden])').count(),2);assert.equal(await p.getAttribute('#chips [data-k=oficina]','aria-pressed'),'true');
  });
  await paso('catálogo sin desborde horizontal',async()=>assert.equal(await desborde(),0));
  await paso('filtro por sección',async()=>{await p.click('#chips [data-k=comedor]');assert.equal(await p.locator('.cardp:not([hidden])').count(),2);await p.click('#chips [data-k=todos]')});
  await paso('agregar al carrito con medida',async()=>{
    await p.locator('.cardp').first().click();await p.waitForTimeout(300);
    await p.click('#swS button:nth-child(2)');assert.match(await p.textContent('#sPrice'),/Q 9,350/);
    await p.click('#sAdd');assert.equal(await p.textContent('#cartN'),'1');
  });
  await paso('no deja pasar las existencias',async()=>{
    await p.click('#cartBtn');for(let i=0;i<6;i++)await p.click('#cartBody [data-d="1"]');
    assert.match(await p.textContent('#toast'),/Solo hay 6/);assert.equal(await p.textContent('#cartBody .qty b'),'6');
    for(let i=0;i<5;i++)await p.click('#cartBody [data-d="-1"]');
  });
  await paso('crear cuenta y confirmar pedido',async()=>{
    await p.click('#cGo');await p.fill('#rN','Prueba Uno');await p.fill('#rE',`p-${nombre}@x.com`);await p.fill('#rP','secreto1');
    await p.click('#fReg button[type=submit]');await p.waitForTimeout(400);
    await p.click('#cGo');await p.waitForSelector('#cSee');
    const stock=await p.evaluate(()=>JSON.parse(localStorage.bt_stock).aldea);assert.equal(stock,5);
  });
  await paso('panel del comprador',async()=>{await p.click('#cSee');await p.waitForTimeout(400);assert.match(await p.textContent('#v-account'),/BT-1004/)});
  await paso('favorito',async()=>{await p.goto(URL_APP+'#catalogo');await p.waitForTimeout(400);await p.locator('.cardp').nth(2).click();await p.click('#sFav');assert.match(await p.textContent('#toast'),/favoritos/);await p.click('#sClose')});
  await paso('cerrar sesión',async()=>{await p.click('#burger');await p.waitForTimeout(250);await p.click('#dLogout');await p.waitForTimeout(300);assert.match(await p.textContent('#toast'),/Cerraste sesión/)});
  await paso('ingreso con contraseña incorrecta',async()=>{
    await p.goto(URL_APP+'#admin');await p.waitForTimeout(300);await p.fill('#inE','admin@ban-tzu.gt');await p.fill('#inP','mala');
    await p.click('#fIn button[type=submit]');await p.waitForTimeout(300);assert.match(await p.textContent('#eIn'),/incorrectos/);
  });
  await paso('panel del administrador, todos los módulos',async()=>{
    await p.fill('#inP','Admin123');await p.click('#fIn button[type=submit]');await p.waitForTimeout(500);
    for(const m of ['pedidos','inventario','clientes','equipo','erp','resumen'])await p.click(`[data-m=${m}]`);
    assert.equal(await desborde(),0);
  });
  await paso('cambiar estado de un pedido',async()=>{await p.click('[data-m=pedidos]');await p.selectOption('.sel >> nth=0','2');assert.match(await p.textContent('#toast'),/Listo para entrega/)});
  await paso('cambiar existencias',async()=>{await p.click('[data-m=inventario]');await p.fill('.num >> nth=0','1');await p.dispatchEvent('.num >> nth=0','change');assert.match(await p.textContent('.tbl tr:nth-child(2) .tag'),/Quedan 1/);await p.click('[data-m=equipo]')});
  await paso('sin errores en consola',async()=>assert.deepEqual(errores,[]));
  await ctx.close();
}
await navegador.close();srv.close();
console.log(fallas?`\n${fallas} prueba(s) fallaron`:'\nTodo bien');process.exit(fallas?1:0);
