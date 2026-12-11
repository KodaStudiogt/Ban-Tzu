/* Servidor estático mínimo para probar la app en local, sin dependencias.
   Uso: node tests/servidor.mjs [puerto]  →  http://localhost:8123 */
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,join,normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ=fileURLToPath(new URL('..',import.meta.url));
const TIPOS={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};

export function iniciarServidor(puerto=8123){
  const srv=http.createServer(async(req,res)=>{
    let ruta=decodeURIComponent(new URL(req.url,'http://x').pathname);
    if(ruta.endsWith('/'))ruta+='index.html';
    const archivo=normalize(join(RAIZ,ruta));
    if(!archivo.startsWith(RAIZ)){res.writeHead(403).end();return}
    try{const datos=await readFile(archivo);res.writeHead(200,{'Content-Type':TIPOS[extname(archivo)]||'application/octet-stream'}).end(datos)}
    catch{res.writeHead(404).end('No encontrado')}
  });
  return new Promise(ok=>srv.listen(puerto,()=>ok(srv)));
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const p=+process.argv[2]||8123;await iniciarServidor(p);console.log(`Bán-Tzu en http://localhost:${p}`);
}
