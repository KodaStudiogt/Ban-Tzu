/* Prueba de punta a punta del sistema (ERP) con Playwright: un solo acceso según el rol, qué ve cada rol, contraseña
   olvidada, burbujas, producción, cotizaciones, cobros, materiales, entregas, reportes y alertas.
   Uso: node tests/e2e/erp.mjs [escritorio|celular]   (sin nada corre los dos) */
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {iniciarServidor} from '../servidor.mjs';

const {chromium,devices}=createRequire(import.meta.url)('playwright');
const APARATOS={escritorio:{viewport:{width:1366,height:850}},celular:devices['iPhone 13']};
const elegido=process.argv[2],PUERTO=elegido==='celular'?8135:8134,URL_APP=`http://localhost:${PUERTO}/`;
const srv=await iniciarServidor(PUERTO);
const navegador=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
let fallas=0;
const paso=async(nombre,fn)=>{try{await fn();console.log('  ✓',nombre)}catch(e){fallas++;console.log('  ✗',nombre,'\n    ',e.message.split('\n').slice(0,14).join('\n      '))}};

for(const [nombre,opciones] of Object.entries(APARATOS).filter(([n])=>!elegido||n===elegido)){
  console.log(nombre);
  const errores=[];
  const ctx=await navegador.newContext({...opciones,acceptDownloads:true});
  await ctx.route('**/js/config/entorno.js',r=>r.fulfill({contentType:'text/javascript',body:"export const ENTORNO={modo:'local',supabaseUrl:'',supabaseClavePublica:'',supabaseJs:''};"}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('bt_notice','1')}catch(e){}});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text())});
  const leer=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'[]'),k);
  const aviso=t=>p.waitForFunction(t=>document.querySelector('#toast').textContent.includes(t),t);
  const modulos=()=>p.locator('.a-mods button').allTextContents();
  const abrir=m=>p.click(`.a-mods [data-m=${m}]`);
  const enviar=f=>p.click(`${f} button[type=submit]`);
  /* se compara con el ancho del aparato: en celular innerWidth crece junto con el desborde y lo escondería */
  const enLaPagina=()=>p.evaluate(w=>document.documentElement.scrollWidth-w,opciones.viewport.width);
  const entrar=async(correo,clave)=>{
    await p.goto(URL_APP+'#inicio');await p.click('#avBtn');await p.fill('#inE',correo);await p.fill('#inP',clave);await enviar('#fIn');
    await p.waitForFunction(()=>!document.querySelector('#authD').open&&(document.querySelector('#v-admin.on .a-mods')||document.querySelector('#v-sala.on')));
  };
  const salir=async()=>{await p.click('[data-m=_out]');await aviso('Cerraste sesión')};
  await p.goto(URL_APP);await p.waitForSelector('html.listo');

  await paso('burbujas: Messenger se ve, WhatsApp espera su número y no tapan el botón de la portada',async()=>{
    assert.ok(await p.isVisible('.burbuja.ms'));assert.match(await p.getAttribute('.burbuja.ms','href'),/^https:\/\/m\.me\//);
    assert.ok(!(await p.isVisible('.burbuja.wa')));
    assert.equal(await p.locator('a[href^="https://wa.me/?"]').count(),0,'hay un enlace de WhatsApp sin número');
    const a=await p.locator('.burbujas').boundingBox(),b=await p.locator('.portada-cta').boundingBox();
    assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y>=b.y+b.height||b.y>=a.y+a.height,'la burbuja tapa el botón');
  });
  await paso('burbuja de WhatsApp con número configurado',async()=>{
    const js=(await readFile(new URL('../../js/config/app.js',import.meta.url),'utf8')).replace(/whatsapp:'\d*'/,"whatsapp:'50255550000'");
    const q=await ctx.newPage();await q.route('**/js/config/app.js',r=>r.fulfill({contentType:'text/javascript',body:js}));
    await q.goto(URL_APP);await q.waitForSelector('.burbuja.wa',{state:'visible'});
    assert.match(await q.getAttribute('.burbuja.wa','href'),/^https:\/\/wa\.me\/50255550000\?text=Hola/);
    assert.match(await q.getAttribute('#heroQuote','href'),/wa\.me\/50255550000/);assert.match(await q.textContent('#heroQuote'),/WhatsApp/);await q.close();
  });
  await paso('contraseña olvidada: pide el correo y vuelve al ingreso',async()=>{
    await p.click('#avBtn');await p.fill('#inE','lucia@correo.com');await p.click('#bOlv');
    assert.equal(await p.inputValue('#oE'),'lucia@correo.com');await enviar('#fOlv');
    await p.waitForFunction(()=>document.querySelector('#eOlv').textContent.length>5);
    await p.click('#fOlv [data-volver]');assert.ok(await p.isVisible('#fIn'));await p.click('#aClose');
  });

  await paso('el administrador entra al ERP y ve los 12 módulos',async()=>{
    await entrar('admin@ban-tzu.gt','Admin123');assert.equal(await p.evaluate(()=>location.hash),'#admin');
    assert.equal((await modulos()).length,12);assert.ok(!(await p.isVisible('.burbujas')));
  });
  await paso('ningún módulo desborda la pantalla',async()=>{
    for(const m of ['resumen','cotizaciones','pedidos','produccion','entregas','cobros','inventario','materiales','gastos','reportes','clientes','equipo']){await abrir(m);assert.equal(await enLaPagina(),0,m)}
  });
  await paso('producción: cambiar el estado mueve la tarjeta',async()=>{
    await abrir('produccion');await p.selectOption('.kcard .sel[data-id="BT-1003"]','1');await aviso('BT-1003: En fabricación');
    assert.match(await p.textContent('.kcol.k1'),/BT-1003/);assert.doesNotMatch(await p.textContent('.kcol.k0'),/BT-1003/);
  });

  await paso('cotización: sin muebles da error; con dos líneas se guarda',async()=>{
    await abrir('cotizaciones');await p.fill('#cN','Marta "La Jefa" López');await p.fill('#cT','5555 7070');
    await enviar('#fCot');assert.match(await p.textContent('#eCot'),/al menos un mueble/);
    await p.selectOption('#lP','zambra');await p.fill('#lA','160');await p.dispatchEvent('#lA','change');assert.equal(await p.inputValue('#lU'),'7120');
    await p.fill('#lU','7000.50');await p.click('#lAdd');
    await p.selectOption('#lP','mabel');await p.fill('#lC','2');await p.click('#lAdd');
    assert.match(await p.textContent('#cLineas'),/13,350\.50/);assert.equal(await p.inputValue('#cN'),'Marta "La Jefa" López');
    await enviar('#fCot');await aviso('Cotización guardada');
    assert.match(await p.textContent('#amain'),/Enviada/);
    assert.match(await p.getAttribute('#amain a[href*="wa.me"]','href'),/wa\.me\/50255557070\?text=/);
  });
  await paso('cotización vencida: no se convierte, se renueva y pasa a pedido con un clic',async()=>{
    await p.evaluate(()=>{const c=JSON.parse(localStorage.bt_cotizaciones);c[0].vence='2020-01-01';localStorage.bt_cotizaciones=JSON.stringify(c)});
    await abrir('cotizaciones');assert.match(await p.textContent('#amain'),/Vencida/);assert.equal(await p.locator('[data-convertir]').count(),0);
    await p.click('[data-renovar]');await aviso('renovada');await p.click('[data-convertir]');await aviso('BT-1004');
    assert.match(await p.textContent('#amain'),/Aceptada/);assert.equal(await p.locator('[data-convertir]').count(),0);
    await abrir('pedidos');assert.match(await p.textContent('#amain'),/BT-1004.*Marta/s);
  });
  await paso('cobros: no deja pagar de más; anticipo, recibo y saldo',async()=>{
    await abrir('cobros');await p.click('[data-cobrar="BT-1004"]');assert.equal(await p.inputValue('#kM'),'13350.5');
    await p.fill('#kM','20000');await enviar('#fPago');assert.match(await p.textContent('#ePago'),/saldo pendiente/);
    await p.fill('#kM','6000');await p.selectOption('#kF','transferencia');await p.fill('#kN','Anticipo');await enviar('#fPago');
    await p.waitForSelector('#recibo[open]');const t=await p.textContent('#recibo');
    assert.match(t,/Marta/);assert.match(t,/Transferencia/);assert.match(t,/Saldo pendienteQ 7,350\.50/);
    await p.emulateMedia({media:'print'});assert.ok(await p.isVisible('#recibo h2'));assert.ok(!(await p.isVisible('.a-mods')));await p.emulateMedia({media:'screen'});
    await p.click('#rCer');assert.equal((await leer('bt_pagos')).length,1);
  });
  await paso('materiales: compra suma existencias y se anota en Finanzas',async()=>{
    await abrir('materiales');await p.fill('#vN','Maderas GT');await enviar('#fProv');await aviso('Proveedor creado');
    await p.fill('#mtN','Melamina nogal 15 mm');await p.fill('#mtU','plancha');await p.fill('#mtX','5');await enviar('#fMat');await aviso('Material creado');
    await p.selectOption('#bP',{label:'Maderas GT'});await p.fill('#bC','8');await p.fill('#bQ','310.25');await enviar('#fCompra');await aviso('Compra guardada');
    assert.match(await p.textContent('#amain .tbl'),/8 plancha/);
    await p.fill('#uC','99');await enviar('#fUso');assert.match(await p.textContent('#eUso'),/Solo hay 8/);
    await p.fill('#uC','4');await enviar('#fUso');await aviso('Movimiento guardado');assert.match(await p.textContent('#amain .tbl'),/Comprar/);
    await abrir('gastos');assert.match(await p.textContent('#amain'),/Melamina nogal 15 mm.*Maderas GT/s);
  });
  await paso('entregas: programar, avisar y entregar cambia el pedido',async()=>{
    await abrir('entregas');await p.selectOption('#eP','BT-1002');await p.fill('#eF','2020-01-02');await p.fill('#eD','4a calle 1-23, zona 10');await p.fill('#eR','Julio');await p.check('#eI');
    await enviar('#fEnt');await aviso('Entrega guardada');assert.match(await p.textContent('#amain'),/Atrasada/);
    assert.match(decodeURIComponent(await p.getAttribute('#amain a[href*="wa.me"]','href')),/entrega e instalación/);
    await abrir('resumen');assert.match(await p.textContent('.alertas'),/entrega de BT-1002/);
    await p.click('.alertas [data-m=entregas]');await p.click('[data-editar="BT-1002"]');assert.equal(await p.inputValue('#eR'),'Julio');
    await p.selectOption('#eS','entregada');await enviar('#fEnt');await aviso('Entrega guardada');
    assert.equal((await leer('bt_orders')).find(o=>o.id==='BT-1002').status,3);
  });
  await paso('alertas: material bajo y pedido entregado sin cobrar',async()=>{
    await abrir('resumen');const t=await p.textContent('.alertas');assert.match(t,/Melamina nogal 15 mm: quedan 4/);assert.match(t,/BT-1002 ya se entregó y falta cobrar/);
  });
  await paso('reportes: por mueble, por vendedor y descarga segura para Excel',async()=>{
    /* un nombre que empieza como fórmula no debe ejecutarse al abrir el archivo */
    await p.evaluate(()=>{const o=JSON.parse(localStorage.bt_orders);o.at(-1).vendedor='=1+1';localStorage.bt_orders=JSON.stringify(o)});
    await abrir('reportes');assert.match(await p.textContent('#amain'),/Utilidad/);
    await p.selectOption('#rTipo','mueble');assert.match(await p.textContent('#amain'),/Trinchante Mabel/);
    await p.selectOption('#rTipo','vendedor');
    const [d]=await Promise.all([p.waitForEvent('download'),p.click('#rBajar')]);
    const csv=await readFile(await d.path(),'utf8');assert.ok(csv.startsWith('\ufeff'));assert.match(csv,/"'=1\+1"/);assert.match(d.suggestedFilename(),/^ban-tzu-vendedor-\d{4}\.csv$/);
  });

  const VE={ventas:['Cotizaciones','Pedidos','Entregas','Cobros','Clientes'],taller:['Producción','Inventario'],bodeguero:['Entregas','Inventario','Materiales'],finanzas:['Inicio','Cobros','Materiales','Finanzas','Reportes']};
  await paso('equipo: cada persona se registra y recibe su rol; el propio no se puede quitar',async()=>{
    await salir();
    for(const r of Object.keys(VE)){
      await p.click('#avBtn');await p.click('#tabReg');await p.fill('#rN','Persona '+r);await p.fill('#rE',r+'@x.com');await p.fill('#rP','clave1234');await p.check('#rC');await enviar('#fReg');
      await p.waitForFunction(()=>location.hash==='#catalogo');await p.click('#burger');await p.click('#dLogout');await p.waitForFunction(()=>location.hash==='#inicio');
    }
    await entrar('admin@ban-tzu.gt','Admin123');await abrir('equipo');assert.match(await p.textContent('#amain .tbl'),/Tu cuenta/);
    for(const r of Object.keys(VE)){await p.fill('#tE',r+'@x.com');await p.selectOption('#tR',r);await enviar('#fTeam');await aviso(r+'@x.com ya puede')}
    await salir();
  });
  for(const [r,m] of Object.entries(VE))await paso(`${r} entra al ERP y ve solo: ${m.join(', ')}`,async()=>{
    await entrar(r+'@x.com','clave1234');try{assert.equal(await p.evaluate(()=>location.hash),'#admin');assert.deepEqual(await modulos(),m);
    if(r==='taller'){
      assert.doesNotMatch(await p.textContent('#amain'),/Q \d/,'el taller ve precios');assert.equal(await p.locator('.kcard .sel option[value="3"]').count(),0);
      await abrir('inventario');assert.doesNotMatch(await p.textContent('#amain'),/Q \d/,'el taller ve precios');assert.equal(await p.locator('#fPrecio').count(),0);
    }
    if(r==='finanzas'){await abrir('materiales');assert.equal(await p.locator('#fUso').count(),0);await abrir('cobros');assert.equal(await p.locator('[data-anular]').count(),0)}
    }finally{await salir()}
  });
  await paso('quitar el acceso devuelve la cuenta a la tienda',async()=>{
    await entrar('admin@ban-tzu.gt','Admin123');await abrir('equipo');const b=p.locator('[data-quitar-acceso="ventas@x.com"]');await b.click();await b.click();await aviso('solo ve la tienda');await salir();
    await entrar('ventas@x.com','clave1234');assert.equal(await p.evaluate(()=>location.hash),'#catalogo');
    await p.evaluate(()=>location.hash='admin');await p.waitForTimeout(300);assert.equal(await p.locator('.a-mods').count(),0,'un cliente no debe abrir el ERP');
  });
  await paso('sin errores en consola',async()=>assert.deepEqual(errores,[]));
  await ctx.close();
}
await navegador.close();srv.close();
console.log(fallas?`\n${fallas} prueba(s) fallaron`:'\nTodo bien');process.exit(fallas?1:0);
