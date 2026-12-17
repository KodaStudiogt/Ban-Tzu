/* Genera las secuencias de imágenes de la portada (assets/secuencias/<id>/<nn>.webp), cuadro por cuadro,
   con el mismo motor 3D de la tienda. La portada las recorre al ritmo del scroll (image sequence scrubbing):
   dibujar imágenes ya hechas no gasta CPU, en cambio animar el 3D en vivo sí.
   Cada mueble tiene 72 cuadros:
     00–35  armado: las piezas caen en orden (base, costados, techo, entrepaños, puertas y cajones)
     36–59  una vuelta completa
     60–71  las puertas (hasta 68°) y los cajones se abren
   El desarmado y el cierre de puertas son los mismos cuadros al revés.
   Uso: node tests/generar-secuencias.mjs   (o CHROMIUM_PATH=/ruta/chromium si Playwright no encuentra su navegador) */
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {iniciarServidor} from './servidor.mjs';

export const MUEBLES=['zambra','mabel','santaelena','kala'];
const LADO=360,ARMADO=36,VUELTA=24,PUERTAS=12,RY=24,RX=-20,K=.9;
const SALIDA=fileURLToPath(new URL('../assets/secuencias/',import.meta.url));
const PUERTO=8133;

const srv=await iniciarServidor(PUERTO);
const nav=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
const ctx=await nav.newContext({viewport:{width:800,height:600},deviceScaleFactor:2,bypassCSP:true});
await ctx.route('**/js/config/entorno.js',r=>r.fulfill({contentType:'text/javascript',body:"export const ENTORNO={modo:'local',supabaseUrl:'',supabaseClavePublica:'',supabaseJs:''};"}));
const p=await ctx.newPage();
await p.goto(`http://localhost:${PUERTO}/`);await p.waitForTimeout(800);
await p.addStyleTag({content:`html,body{background:transparent!important}body>*{visibility:hidden}
  #foto{position:fixed;left:0;top:0;width:${LADO}px;height:${LADO}px;visibility:visible;z-index:999}
  #foto .stage{position:absolute;inset:0}
  #foto .mdl{--abre:68deg} /* puertas abiertas a 68°: se ven unidas al mueble, no de canto */
  #foto .dr,#foto .dw{transition:none!important}
  /* solo translate: animar la opacidad aplana las cajas 3D y las piezas se verían despegadas */
  @keyframes encaja{0%{translate:0 -460px}72%{translate:0 6px}86%{translate:0 -2px}100%{translate:0 0}}
  #foto .build .bx{animation:encaja 1.05s cubic-bezier(.45,0,.3,1) both;animation-delay:calc(var(--i)*var(--paso) + 0s);animation-play-state:paused}
  #foto .shd{outline:1.5px dashed rgba(43,23,18,.45);outline-offset:-12px}
  #foto.listo .shd{outline-color:transparent}`});
await p.evaluate(()=>{const d=document.createElement('div');d.id='foto';document.body.append(d)});

/* Toma la caja #foto y la guarda en WebP: el navegador mismo convierte la captura. */
async function guardar(ruta){
  const png=await p.locator('#foto').screenshot({omitBackground:true});
  const webp=await p.evaluate(async b64=>{const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);
    return c.toDataURL('image/webp',.72).split(',')[1]},png.toString('base64'));
  await writeFile(ruta,Buffer.from(webp,'base64'));return webp.length*.75;
}

for(const id of MUEBLES){
  const dir=SALIDA+id+'/';await mkdir(dir,{recursive:true});
  const dura=await p.evaluate(async([id,RY,RX,K])=>{
    const {prod,matOf}=await import('/js/modelos/catalogo.js');const {mount}=await import('/js/vistas/motor3d.js');
    const caja=document.querySelector('#foto');caja.innerHTML='<div class="stage"></div>';
    const x=prod(id),m=mount(caja.firstChild,x.m,{...matOf(x),k:K,ry:RY,rx:RX,static:true,build:true});m.vis=true;
    const n=m.el.querySelectorAll('.bx').length,paso=Math.max(8,Math.min(70,2600/n));
    m.el.style.setProperty('--paso',paso+'ms');window.__m=m;return n*paso+1050;
  },[id,RY,RX,K]);
  let n=0,peso=0;const nombre=()=>dir+String(n++).padStart(2,'0')+'.webp';
  /* armado: congela todas las animaciones en el mismo instante */
  for(let f=0;f<ARMADO;f++){
    const t=dura*f/(ARMADO-1);
    await p.evaluate(([t,ultimo])=>{document.getAnimations().forEach(a=>{if(ultimo)a.cancel();else{a.pause();a.currentTime=t}});
      if(ultimo)window.__m.el.classList.remove('build'); /* armado: sin animaciones encima, cada caja queda en 3D */
      window.__m.el.closest('#foto').classList.toggle('listo',ultimo)},[t,f===ARMADO-1]);
    if(f===0)await p.evaluate(async()=>{const {aplicar}=await import('/js/vistas/motor3d.js');window.__aplicar=aplicar;window.__aplicar(window.__m)});
    await p.waitForTimeout(30);peso+=await guardar(nombre());
  }
  /* vuelta completa */
  for(let f=0;f<VUELTA;f++){
    await p.evaluate(([ry])=>{const m=window.__m;m.ry=ry;window.__aplicar(m)},[RY+360*(f+1)/(VUELTA+1)]);
    await p.waitForTimeout(30);peso+=await guardar(nombre());
  }
  await p.evaluate(([ry])=>{const m=window.__m;m.ry=ry;window.__aplicar(m)},[RY]);
  /* puertas */
  for(let f=0;f<PUERTAS;f++){
    await p.evaluate(v=>window.__m.el.style.setProperty('--door',v),(f+1)/PUERTAS);
    await p.waitForTimeout(30);peso+=await guardar(nombre());
  }
  console.log(`  ✓ ${id}: ${n} cuadros, ${Math.round(peso/1024)} KB`);
}
await nav.close();srv.close();
