// Página de quien recibe un enlace: solo mira. Guarda la copia cifrada en su aparato para abrirla sin señal.
import{abrirClave,abrir,leerIndice,verVista,verHoja,canjear,secreto}from'./vistas.js';
import{icono}from'./iconos.js';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db,id='',ap='',k,I=null,urls=[],ocupado=false;
const P=r=>new Promise((s,n)=>{r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)}),st=m=>db.transaction('v',m||'readonly').objectStore('v'),get=x=>P(st().get(x)),put=(x,v)=>P(st('readwrite').put(v,x));
const dia=s=>s?new Date(s+'T12:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'}):'';
const estado=t=>{$('est').textContent=t};
function pintar(){if(!I)return;$('tit').textContent=I.viaje.nombre||'Viaje';$('sub').textContent=[I.viaje.ida&&dia(I.viaje.ida),I.viaje.vuelta&&dia(I.viaje.vuelta)].filter(Boolean).join(' al ');
 const S=[...new Set(I.docs.map(d=>d.s))];$('lista').innerHTML=S.map(s=>`<h2>${esc(s)}</h2>`+I.docs.map((d,i)=>d.s!==s?'':`<button class="doc" data-i="${i}">${icono(d.tipo)}<div><b>${esc(d.t)}</b><span>${esc([d.tn!==d.t&&d.tn,d.de].filter(Boolean).join(' · '))}</span></div><time>${esc(dia(d.fecha))}</time></button>`).join('')).join('')||'<p>Todavía no hay papeles para ver.</p>'}
async function hoja(h){let c=await get(id+'/'+h);if(!c){c=await verHoja(id,h,ap);if(!c)throw Error('sin hoja');await put(id+'/'+h,c)}return new Blob([await abrir(k,c)],{type:'image/jpeg'})}
async function olvidar(){for(const x of await P(st().getAllKeys()))if(x===id||String(x).startsWith(id+'/'))await P(st('readwrite').delete(x));I=null;$('lista').innerHTML='';$('tit').textContent='Papeles a mano';$('sub').textContent='';if($('visor').open)$('visor').close()}
async function traer(){if(ocupado||!k)return;ocupado=true;try{const r=await verVista(id,ap);if(!r){await olvidar();guardar('vista','');k=null;estado('Este teléfono ya no tiene permiso para ver el viaje. Pedile un código nuevo a quien lo organiza.');return}
  const n=await leerIndice(k,r.ct),va=new Set(n.docs.flatMap(d=>d.hojas));await put(id,r.ct);const cambio=JSON.stringify(n)!==JSON.stringify(I);I=n;if(cambio)pintar();let i=0;for(const h of va){i++;if(!await get(id+'/'+h)){estado(`Guardando en este teléfono: ${i} de ${va.size}`);await hoja(h)}}
  for(const x of await P(st().getAllKeys()))if(String(x).startsWith(id+'/')&&!va.has(String(x).slice(id.length+1)))await P(st('readwrite').delete(x));
  estado('Listo para ver sin señal. Actualizado '+new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}))}
 catch(e){estado(e.name==='OperationError'?'No pude leer los papeles. Pedí un código nuevo.':I?'Sin señal: ves lo último que se guardó en este teléfono.':'No pude abrirlo. Probá con señal.')}finally{ocupado=false}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-i]');if(!b)return;const d=I.docs[+b.dataset.i];$('vt').textContent=d.t;$('vs').textContent=[d.de,dia(d.fecha)].filter(Boolean).join(' · ');$('hojas').innerHTML='';$('visor').showModal();$('visor').scrollTop=0;
 for(const h of d.hojas){const m=document.createElement('img');m.alt='Hoja del papel';$('hojas').append(m);try{const u=URL.createObjectURL(await hoja(h));urls.push(u);m.src=u}catch{m.replaceWith('Esta hoja todavía no se bajó. Abrila con señal.')}}});
$('vx').onclick=()=>$('visor').close();$('visor').addEventListener('close',()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('hojas').innerHTML=''});
// Lo guardado en este teléfono: viaje.clave.aparato. La dirección que queda a la vista no sirve en otro
const leer=x=>{try{return localStorage.getItem(x)||''}catch{return''}},guardar=(x,v)=>{try{v?localStorage.setItem(x,v):localStorage.removeItem(x)}catch{}},limpia=()=>history.replaceState(null,'',location.pathname);
async function abrirMia(){const[a,b,c]=leer('vista').split('.');if(!a||!b||!c)return estado('Este teléfono no tiene permiso para ver el viaje. Pedile un código a quien lo organiza.');I=null;id=a;ap=c;k=await abrirClave(b);
 const g=await get(id);if(g)try{I=await leerIndice(k,g);pintar()}catch{}await traer()}
async function empezar(){$('entrar').hidden=true;const h=location.hash.slice(1),[a,b,c]=h.split('.');if(!h||a&&leer('vista').startsWith(a+'.')){if(h)limpia();return abrirMia()}
 if(!a||!b||!c)return estado('El código está incompleto. Pedí otro.');try{await abrirClave(b)}catch{return estado('El código está incompleto. Pedí otro.')}
 I=null;$('lista').innerHTML='';estado('Te compartieron un viaje. El código sirve una sola vez y queda atado a este teléfono.');$('entrar').hidden=false;
 $('entrar').onclick=async()=>{$('entrar').disabled=true;estado('Abriendo…');try{let p=leer('pide').split('.');if(p[0]!==c){p=[c,secreto()];guardar('pide',p.join('.'))}
  if(await canjear(a,c,p[1])){if(id&&id!==a)await olvidar();guardar('vista',`${a}.${b}.${p[1]}`);guardar('pide','');limpia();$('entrar').hidden=true;await abrirMia()}else{limpia();$('entrar').hidden=true;estado('Este código ya se usó o venció. Pedí otro a quien organiza el viaje.')}}
  catch{estado('No pude abrirlo. Revisá la señal y tocá de nuevo.')}finally{$('entrar').disabled=false}}}
db=await new Promise((s,n)=>{const r=indexedDB.open('papeles-ver',1);r.onupgradeneeded=()=>r.result.createObjectStore('v');r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)});
await empezar();navigator.storage?.persist?.().catch(()=>{});addEventListener('hashchange',empezar);addEventListener('online',traer);document.addEventListener('visibilitychange',()=>{if(!document.hidden)traer()});setInterval(()=>{if(!document.hidden&&navigator.onLine)traer()},60000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
