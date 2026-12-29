/* Prueba de punta a punta de la tienda (escritorio y celular) con Playwright.
   Uso: npm test   (o: node tests/e2e/tienda.mjs [escritorio|celular]; sin nada corre los dos)
   Revisa: sin errores en consola, sin desborde horizontal, compra completa con descuento de existencias,
   carrito, favoritos, ingreso con error, y todos los módulos del panel del administrador. */
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {iniciarServidor} from '../servidor.mjs';

const {chromium,devices}=createRequire(import.meta.url)('playwright');
const elegido=process.argv[2],PUERTO=elegido==='celular'?8131:8130,URL_APP=`http://localhost:${PUERTO}/`;
const srv=await iniciarServidor(PUERTO);
const navegador=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
let fallas=0;
const paso=async(nombre,fn)=>{try{await fn();console.log('  ✓',nombre)}catch(e){fallas++;console.log('  ✗',nombre,'\n    ',e.message.split('\n')[0])}};

for(const [nombre,opciones] of [['escritorio',{viewport:{width:1366,height:850}}],['celular',devices['iPhone 13']]].filter(([n])=>!elegido||n===elegido)){
  console.log(nombre);
  const ctx=await navegador.newContext(opciones),p=await ctx.newPage(),errores=[];
  /* Las pruebas usan el modo local (datos de demostración en el navegador), no la base real de Supabase. */
  await ctx.route('**/js/config/entorno.js',r=>r.fulfill({contentType:'text/javascript',body:"export const ENTORNO={modo:'local',supabaseUrl:'',supabaseClavePublica:'',supabaseJs:''};"}));
  p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text())});
  await p.goto(URL_APP);await p.waitForTimeout(800);
  /* se compara con el ancho del aparato: en celular innerWidth crece junto con el desborde y lo escondería */
  const desborde=()=>p.evaluate(w=>document.documentElement.scrollWidth-w,opciones.viewport.width);

  await paso('aviso de almacenamiento se muestra una vez y no tapa la portada',async()=>{
    assert.ok(await p.isVisible('#notice'));
    await p.waitForTimeout(2600); // termina la entrada de los textos
    const y=(await p.locator('#notice').boundingBox()).y;
    for(const s of ['.portada-p','.explora','.portada-cta','.burbujas']){const b=await p.locator(s).boundingBox();assert.ok(b.y+b.height<=y+1,s+' queda debajo del aviso')}
    await p.click('#noticeOk');assert.ok(!(await p.isVisible('#notice')));
    await p.reload();await p.waitForTimeout(500);assert.ok(!(await p.isVisible('#notice')));
  });
  await paso('inicio sin desborde horizontal',async()=>assert.equal(await desborde(),0));
  await paso('colección: fotos reales, una lámina por mueble y la ficha sigue al scroll',async()=>{
    const top=await p.evaluate(()=>document.querySelector('#inicio').offsetTop);
    await p.evaluate(y=>scrollTo(0,y),top);await p.waitForTimeout(1200);
    assert.equal(await p.locator('#profPlanos .prof-plano').count(),7);
    assert.equal(await p.textContent('#profN'),'01');assert.match(await p.textContent('#profNom'),/Zambra/);
    assert.ok(await p.evaluate(()=>{const i=document.querySelector('#profPlanos img');return i.complete&&i.naturalWidth>0}),'la foto no cargó');
    /* tercer mueble: la galería sigue al scroll y muestra uno a la vez */
    const paso=await p.evaluate(()=>{const e=document.querySelector('#inicio');return(e.offsetHeight-innerHeight)/6});
    await p.evaluate(y=>scrollTo(0,y),top+Math.round(paso*2));await p.waitForTimeout(1500);
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#profPlanos .prof-plano')].filter(e=>getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>.5).length),1,'debe verse un solo mueble');
    assert.equal(await p.textContent('#profN'),'03');assert.match(await p.textContent('#profNom'),/Arsenio/);
    assert.match(await p.getAttribute('#profAcc a[href*="comercialeden.com"]','href'),/closeth-arsenio/);
    /* el mapa lleva a Soloma, que abre el 3D de la sala */
    await p.click('#profMapa button[data-i="1"]');await p.waitForTimeout(2000);
    assert.equal(await p.textContent('#profN'),'02');await p.click('#profSala');await p.waitForTimeout(400);
    assert.match(await p.textContent('#sName'),/Soloma/);await p.click('#sClose');
    await p.evaluate(()=>scrollTo(0,0));
  });
  await paso('cada sección es su propia página',async()=>{
    for(const [h,v] of [['fabrica','v-fabrica'],['catalogo','v-sala']]){
      await p.evaluate(x=>location.hash=x,h);await p.waitForTimeout(500);
      assert.ok(await p.evaluate(x=>document.getElementById(x).classList.contains('on')&&!document.getElementById('v-home').classList.contains('on'),v),h);
      assert.equal(await p.getAttribute(`.bar-nav a[href="#${h}"]`,'aria-current'),'page',h);
    }
  });
  await paso('filtro de la sala por sección',async()=>{
    await p.click('#chips [data-k=cocina]');await p.waitForTimeout(300);
    assert.equal(await p.locator('.cardp:not([hidden])').count(),1);assert.equal(await p.getAttribute('#chips [data-k=cocina]','aria-pressed'),'true');
  });
  await paso('sala sin desborde horizontal',async()=>assert.equal(await desborde(),0));
  await paso('filtro por sección',async()=>{await p.click('#chips [data-k=comedor]');assert.equal(await p.locator('.cardp:not([hidden])').count(),2);await p.click('#chips [data-k=dormitorio]');assert.equal(await p.locator('.cardp:not([hidden])').count(),5);await p.click('#chips [data-k=todos]')});
  await paso('agregar al carrito con medida',async()=>{
    await p.locator('.cardp').first().click();await p.waitForTimeout(300);
    await p.click('#swS button:nth-child(1)');assert.match(await p.textContent('#sPrice'),/Q 7,120/);
    await p.click('#sAdd');assert.equal(await p.textContent('#cartN'),'1');
  });
  await paso('no deja pasar las existencias',async()=>{
    await p.click('#cartBtn');for(let i=0;i<6;i++)await p.click('#cartBody [data-d="1"]');
    assert.match(await p.textContent('#toast'),/Solo hay 4/);assert.equal(await p.textContent('#cartBody .qty b'),'4');
    for(let i=0;i<3;i++)await p.click('#cartBody [data-d="-1"]');
  });
  await paso('crear cuenta y confirmar pedido',async()=>{
    await p.click('#cGo');await p.fill('#rN','Prueba Uno');await p.fill('#rE',`p-${nombre}@x.com`);await p.fill('#rP','secreto1');await p.check('#rC');
    await p.click('#fReg button[type=submit]');await p.waitForTimeout(400);
    await p.click('#cGo');await p.waitForSelector('#cSee');
    const stock=await p.evaluate(()=>JSON.parse(localStorage.bt_stock).zambra);assert.equal(stock,3);
  });
  await paso('panel del comprador',async()=>{await p.click('#cSee');await p.waitForTimeout(400);assert.match(await p.textContent('#v-account'),/BT-1004/)});
  await paso('un acabado con código no se vuelve HTML en la cuenta',async()=>{
    const malos=await p.evaluate(async()=>{
      const {pintarCuenta}=await import('/js/vistas/cuenta.js'),antes=document.querySelector('#v-account').innerHTML,x='"><img class="colado" src=x>';
      pintarCuenta({name:'A',email:'a@b.c',phone:''},[{id:'BT-1',total:1,status:0,date:new Date().toISOString(),items:[{pid:'zambra',qty:1,price:1,cm:0,wood:x,fab:x}]}],[],[]);
      const n=document.querySelectorAll('.colado').length;document.querySelector('#v-account').innerHTML=antes;return n});
    assert.equal(malos,0)});
  await paso('favorito',async()=>{await p.goto(URL_APP+'#catalogo');await p.waitForTimeout(400);await p.locator('.cardp').nth(2).click();await p.click('#sFav');assert.match(await p.textContent('#toast'),/favoritos/);await p.click('#sClose')});
  await paso('cerrar sesión',async()=>{await p.click('#burger');await p.waitForTimeout(250);await p.click('#dLogout');await p.waitForTimeout(300);assert.match(await p.textContent('#toast'),/Cerraste sesión/)});
  await paso('el cliente entra a la tienda',async()=>{
    await p.goto(URL_APP+'#inicio');await p.waitForTimeout(300);await p.click('#avBtn');await p.fill('#inE',`p-${nombre}@x.com`);await p.fill('#inP','secreto1');
    await p.click('#fIn button[type=submit]');await p.waitForTimeout(400);
    assert.equal(await p.evaluate(()=>location.hash),'#catalogo');assert.equal(await p.locator('[data-m]').count(),0);
    await p.click('#burger');await p.waitForTimeout(250);await p.click('#dLogout');await p.waitForTimeout(300);
  });
  await paso('ingreso con contraseña incorrecta',async()=>{
    await p.goto(URL_APP+'#admin');await p.waitForTimeout(300);await p.fill('#inE','admin@ban-tzu.gt');await p.fill('#inP','mala');
    await p.click('#fIn button[type=submit]');await p.waitForTimeout(300);assert.match(await p.textContent('#eIn'),/incorrectos/);
  });
  await paso('el administrador entra directo al ERP',async()=>{
    await p.fill('#inP','Admin123');await p.click('#fIn button[type=submit]');await p.waitForTimeout(500);
    assert.equal(await p.evaluate(()=>location.hash),'#admin');assert.match(await p.textContent('#amain h1'),/Resumen/);
    assert.match(await p.textContent('#amain'),/Gastos del mes/);
  });
  await paso('panel del administrador, todos los módulos',async()=>{
    for(const m of ['inventario','gastos','pedidos','clientes','equipo','resumen']){await p.click(`[data-m=${m}]`);assert.equal(await desborde(),0,m)}
  });
  await paso('registrar un gasto',async()=>{
    await p.click('[data-m=gastos]');await p.selectOption('#gC','materia_prima');await p.fill('#gD','Tela para tapizar');await p.fill('#gP','Textiles GT');await p.fill('#gM','1250.50');
    await p.click('#fGasto button[type=submit]');await p.waitForTimeout(300);
    assert.match(await p.textContent('#toast'),/Gasto guardado/);assert.match(await p.textContent('#amain'),/Tela para tapizar/);
  });
  await paso('gasto inválido muestra error',async()=>{
    await p.selectOption('#gC','otros');await p.fill('#gD','ab');await p.fill('#gM','10');await p.click('#fGasto button[type=submit]');
    assert.match(await p.textContent('#eGasto'),/Describe el gasto/);
  });
  await paso('borrar un gasto pide confirmación',async()=>{
    const antes=await p.locator('[data-del]').count();await p.locator('[data-del]').first().click();assert.equal(await p.locator('[data-del]').count(),antes);
    await p.locator('[data-del]').first().click();await p.waitForTimeout(300);assert.equal(await p.locator('[data-del]').count(),antes-1);
  });
  await paso('entrada de inventario queda registrada',async()=>{
    await p.click('[data-m=inventario]');await p.selectOption('#mP','mabel');await p.selectOption('#mT','entrada');await p.fill('#mC','3');await p.fill('#mN','Lote del taller');
    await p.click('#fMov button[type=submit]');await p.waitForTimeout(300);
    assert.match(await p.textContent('#toast'),/quedan 6/);assert.match(await p.textContent('#amain'),/Lote del taller/);
  });
  await paso('salida de más se rechaza',async()=>{
    await p.selectOption('#mP','galicia');await p.selectOption('#mT','salida');await p.fill('#mC','50');await p.click('#fMov button[type=submit]');
    assert.match(await p.textContent('#eMov'),/Solo hay 2/);
  });
  await paso('descuento de más se rechaza',async()=>{
    await p.selectOption('#pP','santaelena');await p.fill('#pN','4500');await p.fill('#pD','95');await p.click('#fPrecio button[type=submit]');
    assert.match(await p.textContent('#ePrecio'),/0 a 90/);
  });
  await paso('precio con descuento llega a la tienda',async()=>{
    await p.fill('#pD','20');assert.match(await p.textContent('#pVista'),/Q 3,600/);
    await p.click('#fPrecio button[type=submit]');await p.waitForTimeout(300);
    assert.match(await p.textContent('#toast'),/ahora cuesta Q 3,600/);assert.match(await p.textContent('#amain'),/−20% sobre Q 4,500/);
    await p.evaluate(()=>location.hash='catalogo');await p.waitForTimeout(400);
    const c='.cardp[data-id=santaelena]';
    assert.equal(await p.textContent(c+' .price'),'Q 3,600');assert.equal(await p.textContent(c+' .old'),'Q 4,500');assert.equal(await p.textContent(c+' .stamp'),'−20%');
    await p.evaluate(()=>location.hash='admin');await p.waitForTimeout(300);
  });
  await paso('quitar el descuento',async()=>{
    await p.click('[data-m=inventario]');await p.selectOption('#pP','kala');
    assert.equal(await p.inputValue('#pN'),'6200');assert.equal(await p.inputValue('#pD'),'15');
    await p.fill('#pD','0');await p.click('#fPrecio button[type=submit]');await p.waitForTimeout(300);
    await p.evaluate(()=>location.hash='catalogo');await p.waitForTimeout(400);
    const c='.cardp[data-id=kala]';
    assert.equal(await p.textContent(c+' .price'),'Q 6,200');assert.equal(await p.locator(c+' .old').count(),0);assert.equal(await p.locator(c+' .stamp').count(),0);
    await p.evaluate(()=>location.hash='admin');await p.waitForTimeout(300);
  });
  await paso('dar acceso de administrador',async()=>{
    await p.click('[data-m=equipo]');await p.fill('#tE','lucia@correo.com');await p.selectOption('#tR','admin');await p.click('#fTeam button[type=submit]');await p.waitForTimeout(300);
    assert.match(await p.textContent('#toast'),/ya puede entrar al ERP/);assert.match(await p.textContent('#amain'),/lucia@correo.com/);
  });
  await paso('cambiar estado de un pedido',async()=>{await p.click('[data-m=pedidos]');await p.selectOption('.sel >> nth=0','2');assert.match(await p.textContent('#toast'),/Listo para entrega/)});
  await paso('cambiar existencias',async()=>{await p.click('[data-m=inventario]');await p.fill('.num >> nth=0','1');await p.dispatchEvent('.num >> nth=0','change');await p.waitForTimeout(200);assert.match(await p.textContent('.tbl tr:nth-child(2) .tag'),/Quedan 1/);assert.match(await p.textContent('#amain'),/Ajuste/);await p.click('[data-m=equipo]')});
  await paso('sin errores en consola',async()=>assert.deepEqual(errores,[]));
  await ctx.close();
}
await navegador.close();srv.close();
console.log(fallas?`\n${fallas} prueba(s) fallaron`:'\nTodo bien');process.exit(fallas?1:0);
