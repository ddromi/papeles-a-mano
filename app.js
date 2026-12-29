import{TIPOS,buscar,reconocer,iso,mas,norm,nombra}from'./buscar.js';
import{faltantes,proponer}from'./faltantes.js';
const $=i=>document.getElementById(i),te=new TextEncoder,td=new TextDecoder,esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
let db,llave,docs=[],yo='',viaje=null,frenar=false,trabajando=false,edit=null,urls=[],luz,oculto=0,visor=null;
/* ---------- almacenamiento cifrado en este aparato ---------- */
const P=r=>new Promise((s,n)=>{r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)});
const abrirDb=()=>new Promise((s,n)=>{const r=indexedDB.open('papeles',1);r.onupgradeneeded=()=>['meta','docs','files'].forEach(x=>r.result.createObjectStore(x));r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)});
const get=(t,k)=>P(db.transaction(t).objectStore(t).get(k));
const escribir=f=>new Promise((s,n)=>{const t=db.transaction(['meta','docs','files'],'readwrite');t.oncomplete=s;t.onerror=t.onabort=()=>n(t.error||Error('No se pudo guardar'));f(x=>t.objectStore(x))});
const todo=async t=>{const s=db.transaction(t).objectStore(t),[k,v]=await Promise.all([P(s.getAllKeys()),P(s.getAll())]);return k.map((x,i)=>[x,v[i]])};
const derivar=async(c,sal)=>crypto.subtle.deriveKey({name:'PBKDF2',salt:sal,iterations:600000,hash:'SHA-256'},await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const cifrar=async b=>{const iv=crypto.getRandomValues(new Uint8Array(12));return{iv,ct:await crypto.subtle.encrypt({name:'AES-GCM',iv},llave,b)}};
const abrirC=(o,k=llave)=>crypto.subtle.decrypt({name:'AES-GCM',iv:o.iv},k,o.ct);
const cj=o=>cifrar(te.encode(JSON.stringify(o))),dj=async(o,k)=>JSON.parse(td.decode(await abrirC(o,k)));
const cifrarBlob=async b=>({...await cifrar(await b.arrayBuffer()),tipo:b.type}),leerBlob=async k=>{const o=await get('files',k);return new Blob([await abrirC(o)],{type:o.tipo})};
async function guardarDoc(d,paginas,orig){const m=await cj(d),f=[];if(paginas){for(const[i,b]of paginas.entries())f.push([`${d.id}/${i}`,await cifrarBlob(b)]);if(orig)f.push([`${d.id}/orig`,await cifrarBlob(orig)])}
 await escribir(s=>{s('docs').put(m,d.id);f.forEach(([k,v])=>s('files').put(v,k))});docs=docs.filter(x=>x.id!==d.id).concat(d)}
async function borrar(ids){await escribir(s=>{for(const id of ids){s('docs').delete(id);s('files').delete(IDBKeyRange.bound(id+'/',id+'/\uffff'))}});docs=docs.filter(d=>!ids.includes(d.id))}
/* ---------- avisos y pantallas ---------- */
let tm;const di=(t,ms=6000)=>{$('msg').textContent=t;$('msg').hidden=false;try{$('msg').hidePopover();$('msg').showPopover()}catch{}clearTimeout(tm);tm=setTimeout(()=>$('msg').hidden=true,ms)};
const ver=i=>{for(const x of['clave','inicio'])$(x).hidden=x!==i};
const dosToques=(b,f)=>{const t=b.textContent;b.onclick=()=>{if(b.dataset.s){delete b.dataset.s;b.textContent=t;f()}else{b.dataset.s=1;b.textContent='Tocá otra vez para confirmar';setTimeout(()=>{delete b.dataset.s;b.textContent=t},4000)}}};
const cuando=d=>{if(!d.fecha)return'Siempre a mano';const h=new Date,x=d.fecha===iso(h)?'Hoy':d.fecha===iso(mas(h,1))?'Mañana':new Date(d.fecha+'T12:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'});return x+(d.hora?', '+d.hora:'')};
const fila=d=>`<button class="doc" data-abrir="${esc(d.id)}"><b>${esc(d.titulo||TIPOS[d.tipo].n)}</b><span>${esc([d.titulo?TIPOS[d.tipo].n:'',d.de,d.nota].filter(Boolean).join(' · '))}</span><time>${esc(cuando(d))}</time></button>`;
function pintar(){const h=iso(new Date),o=[...docs].sort((a,b)=>((a.fecha||'9')+(a.hora||'')).localeCompare((b.fecha||'9')+(b.hora||''))),ok=o.filter(d=>!d.rev),viva=d=>d.fecha>=h||d.fecha&&(d.hasta>=h||d.fechas?.some(f=>f>=h)),fut=ok.filter(viva),prox=fut[0]?.fecha,g=[['Para revisar',o.filter(d=>d.rev&&!d.foto)],['Parecen fotos comunes',o.filter(d=>d.foto)],[prox<=h?'Para hoy':'Lo próximo',fut.filter(d=>d.fecha===prox)],['Siempre a mano',ok.filter(d=>!d.fecha)],['Más adelante',fut.filter(d=>d.fecha!==prox)],['Ya pasó',ok.filter(d=>d.fecha&&!viva(d)).reverse()]];
 $('lista').innerHTML=docs.length?g.map(([t,l])=>l.length?`<h2>${t}</h2>${l.map(fila).join('')}${t.startsWith('Parecen')&&l[0].foto?'<button id="sinFotos">Borrar estas fotos</button>':''}`:'').join(''):`<div class="vacio"><h2>Todavía no hay papeles</h2><p>Agregá todo junto: fotos, capturas, PDF o el ZIP que exporta WhatsApp. También podés probar primero con ejemplos inventados.</p><button id="ej">Cargar ejemplos</button></div>`;
 pintarFaltas();$('quitarEj').hidden=!docs.some(d=>d.ej);$('gente').innerHTML=[...new Set([yo,...docs.map(d=>d.de)])].filter(Boolean).map(x=>`<option value="${esc(x)}">`).join('')}
function pintarFaltas(){const c=$('faltas');if(!docs.length){c.hidden=true;return}c.hidden=false;if(!viaje){c.innerHTML='<h2>¿Qué te falta?</h2><p>Confirmá el viaje y lo comparo con tus papeles.</p><button data-viaje="1" class="rojo">Confirmar el viaje</button>';return}
 const f=faltantes(docs,viaje,new Date),n=f.filter(x=>x.nivel==='falta').length;try{navigator.setAppBadge?.(n).catch(()=>{})}catch{}
 c.innerHTML=`<h2>${n?`Te ${n===1?'falta 1 cosa':`faltan ${n} cosas`}`:f.length?'No falta nada, pero revisá esto':'Está todo lo que marcaste'}</h2>${f.map(x=>`<div class="fa"><p><b>${x.nivel==='falta'?'Falta':'Revisar'}</b> ${esc(x.t)}${x.link?` <a href="${x.link}" target="_blank" rel="noopener">Ver Migraciones</a>`:''}</p><button data-ign="${esc(x.k)}">No hace falta</button></div>`).join('')}<p class="mut">Compara con lo que marcaste del viaje. No reemplaza los requisitos oficiales.</p><button data-viaje="1">Cambiar el viaje</button>`}
const guardarViaje=async v=>{const x=await cj(v);await escribir(s=>s('meta').put(x,'viaje'));viaje=v};
function editarViaje(){const v=viaje||proponer(docs,yo);for(const k of['ida','vuelta'])$('v-'+k).value=v[k];$('v-gente').value=v.viajeros.join('\n');for(const k of['avion','exterior','hotel','seguro'])$('v-'+k).checked=v[k];$('viaje').showModal()}
$('vform').onsubmit=async e=>{e.preventDefault();const v={viajeros:[...new Set($('v-gente').value.split('\n').map(s=>s.trim()).filter(Boolean))],ida:$('v-ida').value,vuelta:$('v-vuelta').value,ignorar:viaje?.ignorar||[]};for(const k of['avion','exterior','hotel','seguro'])v[k]=$('v-'+k).checked;if(v.ida&&v.vuelta&&v.vuelta<v.ida)return di('La vuelta no puede ser antes de la ida.');try{await guardarViaje(v);$('viaje').close();pintar()}catch(x){di('No se guardó: '+x.message)}};
$('vno').onclick=()=>$('viaje').close();
function preguntar(q){if(/\bfalta/.test(norm(q))){$('resp').hidden=true;$('q').blur();if(viaje)$('faltas').scrollIntoView({block:'start'});else editarViaje();return}
 const r=buscar(q,docs.filter(d=>!d.foto),yo,new Date);$('resp').hidden=!q.trim();if(r.abrir){$('resp').hidden=true;$('q').blur();return mostrar(r.docs[0].id)}
 $('resp').innerHTML=`<p>${esc(docs.length?r.msg:'Todavía no guardaste papeles.')}</p>${r.docs.map(fila).join('')}`}
/* ---------- visor a pantalla completa ---------- */
const pedirLuz=async()=>{try{luz=await navigator.wakeLock?.request('screen')}catch{}};
async function mostrar(id){const d=docs.find(x=>x.id===id);if(!d)return;try{const bs=await Promise.all([...Array(d.paginas).keys()].map(i=>leerBlob(`${id}/${i}`)));urls.forEach(URL.revokeObjectURL);urls=bs.map(b=>URL.createObjectURL(b));visor=id;
 $('vt').textContent=d.titulo||TIPOS[d.tipo].n;$('vs').textContent=[d.rev?'Sin confirmar':'',d.titulo?TIPOS[d.tipo].n:'',d.de,cuando(d)].filter(Boolean).join(' · ');$('hojas').className='';$('hojas').innerHTML=urls.map((u,i)=>`<img src="${u}" alt="Hoja ${i+1} de ${esc(d.titulo||TIPOS[d.tipo].n)}">`).join('');if(!$('visor').open)$('visor').showModal();$('hojas').scrollTop=0;pedirLuz()}catch(e){di('No pude abrir ese papel: '+e.message)}}
const cerrarVisor=()=>{if($('visor').open)$('visor').close()};
$('visor').addEventListener('close',()=>{urls.forEach(URL.revokeObjectURL);urls=[];$('hojas').innerHTML='';visor=null;luz?.release?.();luz=null});
$('hojas').onclick=()=>$('hojas').classList.toggle('zoom');
/* ---------- agregar: todo se procesa acá ---------- */
const lienzo=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),jpg=c=>new Promise((s,n)=>c.toBlob(b=>b?s(b):n(Error('imagen inválida')),'image/jpeg',.92));
let lector=null;const limite=(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(Error('tardó demasiado')),ms))]);
async function abrirLector(){if(!window.Tesseract)await new Promise((s,n)=>document.head.append(Object.assign(document.createElement('script'),{src:'lib/tesseract.min.js',onload:s,onerror:n})));const base=new URL('lib/',location.href).href;
 return Tesseract.createWorker('spa',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-simd-lstm.wasm.js',langPath:base.replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none',errorHandler(){}})}
const cerrarLector=()=>{const l=lector;lector=null;l?.then(w=>w.terminate()).catch(()=>{})};
async function ocr(b){try{lector??=abrirLector();return(await limite(lector.then(w=>w.recognize(b)),45000)).data.text}catch(e){cerrarLector();throw e}}
async function procesar(f){const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);let paginas=[],hojas=[],texto='';
 if(pdf){const L=await import('./lib/pdf.min.js');L.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.js',location.href).href;
  const t=L.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}),p=await t.promise;const N=Math.min(15,p.numPages);
  for(let i=1;i<=N;i++){const h=await p.getPage(i),v=h.getViewport({scale:1}),e=h.getViewport({scale:Math.min(3,2000/Math.max(v.width,v.height))}),c=lienzo(Math.round(e.width),Math.round(e.height));await h.render({canvasContext:c.getContext('2d'),viewport:e}).promise;paginas.push(await jpg(c));hojas.push((await h.getTextContent()).items.map(x=>x.str).join(' '))}texto=hojas.join('\n');t.destroy()}
 else{let b;try{b=await createImageBitmap(f)}catch{throw Error('este formato no se puede leer; usá una foto, una captura o un PDF')}const k=Math.min(1,2600/Math.max(b.width,b.height)),c=lienzo(Math.round(b.width*k),Math.round(b.height*k)),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);paginas=[await jpg(c)]}
 let leido=true;if(texto.trim().length<25)try{texto=await ocr(paginas[0])}catch{leido=false}
 return{paginas,hojas,texto:texto.slice(0,20000),orig:pdf?f:null,leido}}
const nombres=()=>[...new Set([yo,...(viaje?.viajeros||[]),...docs.map(d=>d.de)])].filter(Boolean),SIRVE=/\.(pdf|jpe?g|png|heic|heif|webp|gif|bmp)$/i,MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',heic:'image/heic',heif:'image/heif',webp:'image/webp',gif:'image/gif',bmp:'image/bmp'};
const huella=async f=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
// Un ZIP (por ejemplo, el chat exportado de WhatsApp) se abre acá, un archivo por vez
async function listar(fs){const l=[];for(const f of fs){if(/\.zip$/i.test(f.name)||/zip/.test(f.type)){if(f.size>4e8)throw Error('el ZIP pesa más de 400 MB; exportá menos cosas');const Z=await import('./lib/fflate.js'),u=new Uint8Array(await f.arrayBuffer()),ns=[];Z.unzipSync(u,{filter:x=>{if(SIRVE.test(x.name)&&!/__MACOSX|STICKER|-STK-/i.test(x.name)&&x.originalSize<4e7)ns.push(x.name);return false}});
  for(const n of ns)l.push({n:n.split('/').pop(),f:async()=>new File([Z.unzipSync(u,{filter:x=>x.name===n})[n]],n.split('/').pop(),{type:MIME[n.split('.').pop().toLowerCase()]})})}else if(SIRVE.test(f.name)||/^image\/|pdf/.test(f.type))l.push({n:f.name,f:async()=>f})}return l}
async function sumar(fs){if(trabajando)return di('Esperá a que termine la importación actual.');trabajando=true;frenar=false;const nuevos=[],mal=[];let rep=0,l=[];try{$('prog').hidden=false;$('ptxt').textContent='Abriendo los archivos…';$('pbar').value=0;l=await listar(fs);if(!l.length)di('Ahí no hay fotos ni PDF para importar.');pedirLuz();
 for(const[i,x]of l.entries()){if(frenar)break;$('ptxt').textContent=`Leyendo ${i+1} de ${l.length}: ${x.n}`;$('pbar').max=l.length;$('pbar').value=i;
  try{const f=await x.f(),hu=await huella(f);if(docs.some(d=>d.hu===hu)){rep++;continue}const c=await procesar(f);if(!llave)break;
   // Un PDF con una tarjeta de embarque por hoja se separa por pasajero
   const h=c.hojas.map(t=>reconocer(t,'',nombres(),new Date)),partir=h.length>1&&h.every(r=>r.tipo==='embarque'&&r.seguro),partes=partir?c.paginas.map((p,k)=>({p:[p],t:c.hojas[k]})):[{p:c.paginas,t:c.texto}];
   for(const q of partes){const r=reconocer(q.t,x.n,nombres(),new Date),foto=!c.orig&&c.leido&&r.letras<25&&!r.seguro,d={id:crypto.randomUUID(),tipo:r.tipo,de:r.de,fecha:r.fecha,hasta:r.hasta,vence:r.vence,nac:r.nac,fechas:r.fechas,hora:'',titulo:'',nota:'',archivo:x.n,texto:q.t,paginas:q.p.length,orig:!!c.orig&&!partir,hu,rev:!r.seguro,foto};await guardarDoc(d,q.p,partir?null:c.orig);nuevos.push(d.id)}
  }catch(e){if(!llave)break;mal.push(`${x.n}: ${e.name==='QuotaExceededError'?'no queda espacio':e.message}`);if(e.name==='QuotaExceededError')break}}
 // Segunda vuelta: ahora se conocen todos los nombres
 if(llave)for(const id of nuevos){const d=docs.find(x=>x.id===id),r=reconocer(d.texto,d.archivo,nombres(),new Date);if(!d.foto&&(r.de!==d.de||!r.seguro!==d.rev))await guardarDoc({...d,de:r.de,rev:!r.seguro})}
 }catch(e){mal.push(e.message)}finally{cerrarLector();$('prog').hidden=true;trabajando=false;if(!visor){luz?.release?.();luz=null}}
 if(!llave)return;navigator.storage?.persist?.().catch(()=>{});pintar();if(!l.length&&!mal.length)return;const N=nuevos.map(id=>docs.find(d=>d.id===id)),k=(n,u,v)=>`${n} ${n===1?u:v}`,ok=N.filter(d=>!d.rev).length,re=N.filter(d=>d.rev&&!d.foto).length,fo=N.filter(d=>d.foto).length;
 $('rtxt').innerHTML=[`<b>${k(ok,'papel clasificado','papeles clasificados')}</b>`,re&&k(re,'para revisar','para revisar'),fo&&k(fo,'parece foto común','parecen fotos comunes'),rep&&k(rep,'repetido, no lo sumé','repetidos, no los sumé'),frenar&&'Frenaste antes de terminar. Si importás lo mismo, sigue con lo que falta.',...mal.map(m=>'No pude leer '+esc(m))].filter(Boolean).map(t=>`<li>${t}</li>`).join('');$('rviaje').textContent=viaje?'Ver qué falta':'Confirmar el viaje y ver qué falta';$('resumen').showModal()}
$('frenar').onclick=()=>{frenar=true;$('ptxt').textContent='Terminando el archivo actual…'};
$('rviaje').onclick=()=>{$('resumen').close();if(viaje)$('faltas').scrollIntoView({block:'start'});else editarViaje()};$('rno').onclick=()=>$('resumen').close();
const CAMPOS=['tipo','de','fecha','hora','hasta','vence','titulo','nota'];
function llenar(d,t){$('fmsg').textContent=t;$('fcual').textContent=d.archivo||'';for(const k of CAMPOS)$('f-'+k).value=d[k]||'';if(!$('ficha').open)$('ficha').showModal()}
$('fform').onsubmit=async e=>{e.preventDefault();const b=$('fok');if(b.disabled)return;b.disabled=true;const v=Object.fromEntries(CAMPOS.map(k=>[k,$('f-'+k).value.trim()])),d=docs.find(x=>x.id===edit?.id);
 try{const fe=!['vuelo','embarque'].includes(v.tipo)?[]:v.fecha===d.fecha?d.fechas||[]:[v.fecha].filter(Boolean);await guardarDoc({...d,...v,fechas:fe,rev:false,foto:false});$('ficha').close();cerrarVisor();pintar()}catch(x){di('No se guardó: '+x.message,9000)}b.disabled=false};
$('fno').onclick=()=>$('ficha').close();
/* ---------- ejemplos inventados ---------- */
async function ejemplos(){const h=new Date,Y=yo||'Vos',L=[
 ['embarque',Y,0,'21:40','Buenos Aires a Madrid',['TARJETA DE EMBARQUE','Vuelo XX 104','Asiento 14A · Puerta 7','Embarque 20:55']],['embarque','Ana Prueba',0,'21:40','Buenos Aires a Madrid',['TARJETA DE EMBARQUE','Vuelo XX 104','Asiento 14B · Puerta 7','Embarque 20:55']],
 ['pasaporte',Y,null,'','',['PASAPORTE','Número MUESTRA 000']],['seguro',Y,null,'','Asistencia al viajero',['ASISTENCIA AL VIAJERO','Póliza AS-0000','Teléfono 555 0100']],
 ['traslado','',1,'15:15','Aeropuerto a hotel',['VOUCHER DE TRASLADO','Código TR-0000','2 pasajeros']],['hotel','',1,'16:00','Hotel Muestra, Madrid',['HOTEL MUESTRA','Reserva HM-0000','4 noches']]];
 for(const[tipo,de,n,hora,titulo,t]of L){const c=lienzo(1000,1400),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1000,1400);x.fillStyle='#e8402a';x.fillRect(0,0,1000,230);x.fillStyle='#fff';x.font='bold 58px sans-serif';x.fillText(t[0],60,140);x.fillStyle='#111';x.font='bold 70px sans-serif';x.fillText(de||'Para los dos',60,390);x.font='52px sans-serif';if(titulo)x.fillText(titulo,60,480);t.slice(1).forEach((s,i)=>x.fillText(s,60,610+i*90));x.fillStyle='#bbb';x.font='bold 90px sans-serif';x.fillText('EJEMPLO SIN VALIDEZ',30,1200);
  await guardarDoc({id:crypto.randomUUID(),tipo,de,fecha:n===null?'':iso(mas(h,n)),hora,titulo,nota:'Ejemplo inventado',texto:t.join('\n'),paginas:1,ej:true,hasta:tipo==='hotel'?iso(mas(h,5)):'',vence:tipo==='pasaporte'?iso(mas(h,1500)):'',fechas:tipo==='embarque'?[iso(h)]:[]},[await jpg(c)])}pintar();di('Listo. Probá escribir “boleto de embarque de Ana”.')}
/* ---------- copia de seguridad ---------- */
const b64=u=>new Promise(s=>{const r=new FileReader;r.onload=()=>s(r.result.slice(r.result.indexOf(',')+1));r.readAsDataURL(new Blob([u]))}),de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt());
async function entregar(b,n){const f=new File([b],n,{type:b.type});if(navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}const u=URL.createObjectURL(b);Object.assign(document.createElement('a'),{href:u,download:n}).click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
let copiaLista=null;
$('copia').onclick=async()=>{if(copiaLista){const c=copiaLista;copiaLista=null;$('copia').textContent='Hacer copia de seguridad';return entregar(c,`papeles-copia-${iso(new Date)}.json`)}
 $('copia').disabled=true;try{const o={v:1,sal:await b64((await get('meta','sal'))),prueba:null,docs:[],files:[]},pk=async x=>({iv:await b64(x.iv),ct:await b64(x.ct),tipo:x.tipo});o.prueba=await pk(await get('meta','prueba'));const vj=await get('meta','viaje');if(vj)o.viaje=await pk(vj);for(const t of['docs','files'])for(const[k,x]of await todo(t))o[t].push([k,await pk(x)]);copiaLista=new Blob([JSON.stringify(o)],{type:'application/json'});$('copia').textContent='Copia lista: guardar archivo'}catch(e){di('No pude hacer la copia: '+e.message)}$('copia').disabled=false};
let restaura=null;
$('fcopia').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const o=JSON.parse(await f.text());if(o.v!==1||!o.docs||!o.files)throw 0;restaura=o;$('rcaja').hidden=false;$('rclave').focus()}catch{di('Ese archivo no es una copia de esta app.')}};
$('rform').onsubmit=async e=>{e.preventDefault();const o=restaura,un=x=>({iv:de64(x.iv),ct:de64(x.ct).buffer,tipo:x.tipo});try{const sal=de64(o.sal),k=await derivar($('rclave').value,sal),pr=un(o.prueba),p=await dj(pr,k),D=o.docs.map(([a,x])=>[a,un(x)]),F=o.files.map(([a,x])=>[a,un(x)]),nd=[],vj=o.viaje&&un(o.viaje),nv=vj?await dj(vj,k):null;for(const[,x]of D)nd.push(await dj(x,k));
 await escribir(s=>{['meta','docs','files'].forEach(t=>s(t).clear());s('meta').put(sal,'sal');s('meta').put(pr,'prueba');if(vj)s('meta').put(vj,'viaje');D.forEach(([a,x])=>s('docs').put(x,a));F.forEach(([a,x])=>s('files').put(x,a))});llave=k;docs=nd;viaje=nv;yo=p.yo;restaura=null;$('rclave').value='';$('rcaja').hidden=true;$('ajustes').close();pintar();di('Copia restaurada.')}catch(x){di(x.name==='OperationError'?'La clave no corresponde a esa copia. No cambié nada.':'No pude restaurar. No cambié nada.')}};
/* ---------- clave ---------- */
async function entrar(){ver('inicio');pintar();if(new URLSearchParams(location.search).has('compartido'))await recibir()}
$('cform').onsubmit=async e=>{e.preventDefault();const c=$('cl').value,b=$('cok');b.disabled=true;$('cerr').textContent='';try{const sal=await get('meta','sal');if(!sal){if(c.length<6)throw Error('Usá al menos 6 caracteres.');if(c!==$('cl2').value)throw Error('Las dos claves no coinciden.');const s=crypto.getRandomValues(new Uint8Array(16));llave=await derivar(c,s);yo=$('cyo').value.trim();const p=await cj({ok:1,yo});await escribir(t=>{t('meta').put(s,'sal');t('meta').put(p,'prueba')});docs=[]}
 else{const k=await derivar(c,sal);let p;try{p=await dj(await get('meta','prueba'),k)}catch{throw Error('Esa no es la clave.')}llave=k;yo=p.yo;const vj=await get('meta','viaje');viaje=vj?await dj(vj):null;docs=[];for(const[,x]of await todo('docs'))docs.push(await dj(x))}
 $('cl').value=$('cl2').value='';await entrar()}catch(x){$('cerr').textContent=x.message}b.disabled=false};
async function bloquear(){llave=null;docs=[];viaje=null;frenar=true;edit=null;copiaLista=null;for(const d of document.querySelectorAll('dialog[open]'))d.close();$('lista').innerHTML='';$('resp').innerHTML='';$('q').value='';const n=!await get('meta','sal');$('nueva').hidden=$('rep').hidden=!n;$('cl').autocomplete=n?'new-password':'current-password';$('ct').textContent=n?'Elegí tu clave':'Poné tu clave';$('cok').textContent=n?'Empezar':'Abrir mis papeles';ver('clave')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)oculto=Date.now();else{if(llave&&!trabajando&&oculto&&Date.now()-oculto>3e5)bloquear();else if(visor)pedirLuz()}});
/* ---------- recibir desde "Compartir" (Android) ---------- */
async function recibir(){try{const c=await caches.open('compartidos'),fs=[];for(const r of await c.keys()){const x=await c.match(r),b=await x.blob();fs.push(new File([b],decodeURIComponent(x.headers.get('x-nombre')||'archivo'),{type:b.type}));await c.delete(r)}history.replaceState(null,'','./');if(fs.length)await sumar(fs)}catch(e){di('No pude recibir el archivo: '+e.message)}}
/* ---------- botones ---------- */
$('bform').onsubmit=e=>{e.preventDefault();preguntar($('q').value)};$('q').oninput=()=>{if(!$('q').value)$('resp').hidden=true};
$('archivos').onchange=e=>{const f=[...e.target.files];e.target.value='';sumar(f)};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.abrir)mostrar(b.dataset.abrir);else if(b.dataset.q){$('q').value=b.dataset.q;preguntar(b.dataset.q)}else if(b.dataset.viaje)editarViaje();else if(b.dataset.ign)guardarViaje({...viaje,ignorar:[...viaje.ignorar,b.dataset.ign]}).then(pintar,x=>di(x.message));else if(b.id==='sinFotos')borrar(docs.filter(d=>d.foto).map(d=>d.id)).then(()=>{pintar();di('Fotos borradas de la app. Siguen en tu galería.')},x=>di(x.message));else if(b.id==='ej'){b.disabled=true;ejemplos()}});
$('vx').onclick=cerrarVisor;$('ved').onclick=()=>{const d=docs.find(x=>x.id===visor);edit={id:d.id};llenar(d,d.rev?'No estoy seguro de este papel. Revisalo y guardá para confirmarlo.':'Corregí lo que haga falta.')};
$('vco').onclick=async()=>{const d=docs.find(x=>x.id===visor);if(!d)return;const o=await leerBlob(d.id+(d.orig?'/orig':'/0'));entregar(o,(norm(d.titulo||TIPOS[d.tipo].n).replace(/\W+/g,'-')||'papel')+(d.orig?'.pdf':'.jpg'))};
dosToques($('vbo'),async()=>{const id=visor;cerrarVisor();await borrar([id]);pintar();di('Papel borrado.')});
$('baj').onclick=()=>$('ajustes').showModal();$('ax').onclick=()=>$('ajustes').close();$('block').onclick=bloquear;
$('quitarEj').onclick=async()=>{await borrar(docs.filter(d=>d.ej).map(d=>d.id));pintar();$('ajustes').close();di('Ejemplos borrados.')};
dosToques($('pasados'),async()=>{const h=iso(new Date),x=docs.filter(d=>!d.rev&&d.fecha&&d.fecha<h&&!(d.hasta>=h)&&!d.fechas?.some(f=>f>=h)).map(d=>d.id);await borrar(x);pintar();di(`Papeles borrados: ${x.length}.`)});
dosToques($('todoBorra'),async()=>{await escribir(s=>['meta','docs','files'].forEach(t=>s(t).clear()));$('ajustes').close();bloquear()});
$('f-tipo').innerHTML=Object.entries(TIPOS).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');
/* ---------- arranque y estado sin señal ---------- */
const senal=(t,ok)=>{for(const x of document.querySelectorAll('.senal')){x.textContent=t;x.classList.toggle('mal',!ok)}};
async function offline(){try{if(!('serviceWorker'in navigator))throw 0;senal('Preparando para usar sin señal…',true);await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;senal('Lista para usar sin señal',true)}catch{senal(navigator.serviceWorker?.controller?'Lista para usar sin señal':'Versión de prueba: necesita señal para abrirse',!!navigator.serviceWorker?.controller)}}
offline();
try{db=await abrirDb();await bloquear()}catch{$('ct').textContent='No puedo guardar en este navegador';$('cform').hidden=true;ver('clave')}
