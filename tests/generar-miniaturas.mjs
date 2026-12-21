/* Genera las imágenes fijas de los muebles para las tarjetas de "Nuestra sala" (assets/img/muebles/<id>.webp).
   Toma el mismo modelo 3D de la tienda, en la misma pose que la tarjeta, y lo guarda con fondo transparente.
   Las tarjetas muestran la imagen y solo montan el 3D al pasar el mouse: así bajar por la página no gasta CPU.
   Uso: node tests/generar-miniaturas.mjs   (vuelve a correrlo si cambia un mueble o se agrega uno nuevo).
   Si Playwright no encuentra su navegador, indica otro con CHROMIUM_PATH=/ruta/a/chromium. */
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {iniciarServidor} from './servidor.mjs';

const PUERTO=8131,ANCHO=300,ALTO=250;
const SALIDA=fileURLToPath(new URL('../assets/img/muebles/',import.meta.url));
const srv=await iniciarServidor(PUERTO);
const nav=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
const ctx=await nav.newContext({viewport:{width:800,height:600},deviceScaleFactor:2,reducedMotion:'reduce'});
await ctx.route('**/js/config/entorno.js',r=>r.fulfill({contentType:'text/javascript',body:"export const ENTORNO={modo:'local',supabaseUrl:'',supabaseClavePublica:'',supabaseJs:''};"}));
const p=await ctx.newPage();
await p.goto(`http://localhost:${PUERTO}/`);
await p.waitForTimeout(800);
const ids=await p.evaluate(async([w,h])=>{
  const {P,matOf}=await import('/js/modelos/catalogo.js');
  document.documentElement.style.background=document.body.style.background='transparent';
  document.querySelectorAll('body>*').forEach(e=>e.style.visibility='hidden');
  const caja=document.createElement('div');caja.id='foto';
  caja.style.cssText=`position:fixed;left:0;top:0;width:${w}px;height:${h}px;visibility:visible;z-index:999`;
  document.body.append(caja);
  return P.map(x=>x.id);
},[ANCHO,ALTO]);
for(const id of ids){
  await p.evaluate(async id=>{
    const {prod,matOf}=await import('/js/modelos/catalogo.js');const {mount}=await import('/js/vistas/motor3d.js');
    const caja=document.querySelector('#foto');caja.innerHTML='<div class="stage"></div>';
    const x=prod(id);mount(caja.firstChild,x.m,{...matOf(x),k:.94,ry:30,rx:-18,static:true}).vis=true;
  },id);
  await p.waitForTimeout(300);
  const png=await p.locator('#foto').screenshot({omitBackground:true});
  /* El navegador mismo convierte la captura a WebP, que pesa mucho menos que PNG. */
  const webp=await p.evaluate(async b64=>{
    const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);
    return c.toDataURL('image/webp',.86).split(',')[1];
  },png.toString('base64'));
  await writeFile(SALIDA+id+'.webp',Buffer.from(webp,'base64'));
  console.log(`  ✓ ${id}.webp  ${Math.round(webp.length*.75/1024)} KB`);
}
await nav.close();srv.close();
