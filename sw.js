// Guarda la app completa en el aparato para que abra sin señal. No maneja papeles, salvo los que llegan por "Compartir".
const VERSION='papeles-24',BASE=new URL('./',self.location).href;
const ARCHIVOS=['./','index.html','app.js','buscar.js','faltantes.js','gmail.js','grupos.js','separar.js','requisitos.js','guias.js','iconos.js','asistencia.js','reservas.js','ia.js','nube.js','vistas.js','ver.html','ver.js','lib/anthropic.min.js','lib/figtree.woff2','manifest.webmanifest','icono-192.png','icono-512.png','lib/fflate.js','lib/zxing.js','lib/zxing_reader.wasm','lib/pdf.min.js','lib/pdf.worker.min.js','lib/tesseract.min.js','lib/worker.min.js','lib/tesseract-core-simd-lstm.wasm.js','lib/spa.traineddata.gz'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ARCHIVOS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('papeles-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(!u.href.startsWith(BASE))return;
 if(e.request.method==='POST'&&u.pathname.endsWith('/compartir'))return e.respondWith((async()=>{const f=(await e.request.formData()).getAll('archivos'),c=await caches.open('compartidos');for(const[i,x]of f.entries())await c.put(`compartido-${Date.now()}-${i}`,new Response(x,{headers:{'content-type':x.type,'x-nombre':encodeURIComponent(x.name)}}));return Response.redirect('./?compartido=1',303)})());
 if(e.request.method!=='GET')return;
 e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):fetch(e.request))))});
