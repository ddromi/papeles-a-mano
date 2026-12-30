// Página de quien recibe un enlace: solo mira. Guarda la copia cifrada en su aparato para abrirla sin señal.
import{abrirClave,abrir,leerIndice,verVista,verHoja}from'./vistas.js';
import{icono}from'./iconos.js';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db,id='',k,I=null,urls=[],ocupado=false;
const P=r=>new Promise((s,n)=>{r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)}),st=m=>db.transaction('v',m||'readonly').objectStore('v'),get=x=>P(st().get(x)),put=(x,v)=>P(st('readwrite').put(v,x));
const dia=s=>s?new Date(s+'T12:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'}):'';
const estado=t=>{$('est').textContent=t};
function pintar(){if(!I)return;$('tit').textContent=I.viaje.nombre||'Viaje';$('sub').textContent=[I.viaje.ida&&dia(I.viaje.ida),I.viaje.vuelta&&dia(I.viaje.vuelta)].filter(Boolean).join(' al ');
 const S=[...new Set(I.docs.map(d=>d.s))];$('lista').innerHTML=S.map(s=>`<h2>${esc(s)}</h2>`+I.docs.map((d,i)=>d.s!==s?'':`<button class="doc" data-i="${i}">${icono(d.tipo)}<div><b>${esc(d.t)}</b><span>${esc([d.tn!==d.t&&d.tn,d.de].filter(Boolean).join(' · '))}</span></div><time>${esc(dia(d.fecha))}</time></button>`).join('')).join('')||'<p>Todavía no hay papeles para ver.</p>'}
async function hoja(h){let c=await get(id+'/'+h);if(!c){c=await verHoja(id,h);if(!c)throw Error('sin hoja');await put(id+'/'+h,c)}return new Blob([await abrir(k,c)],{type:'image/jpeg'})}
async function olvidar(){for(const x of await P(st().getAllKeys()))if(x===id||String(x).startsWith(id+'/'))await P(st('readwrite').delete(x));I=null;$('lista').innerHTML='';$('tit').textContent='Papeles a mano';$('sub').textContent='';if($('visor').open)$('visor').close()}
async function traer(){if(ocupado||!k)return;ocupado=true;try{const r=await verVista(id);if(!r){await olvidar();localStorage.removeItem('vista');estado('Este enlace ya no está activo. Pedí uno nuevo a quien te lo mandó.');return}
  const n=await leerIndice(k,r.ct),va=new Set(n.docs.flatMap(d=>d.hojas));await put(id,r.ct);const cambio=JSON.stringify(n)!==JSON.stringify(I);I=n;if(cambio)pintar();let i=0;for(const h of va){i++;if(!await get(id+'/'+h)){estado(`Guardando en este teléfono: ${i} de ${va.size}`);await hoja(h)}}
  for(const x of await P(st().getAllKeys()))if(String(x).startsWith(id+'/')&&!va.has(String(x).slice(id.length+1)))await P(st('readwrite').delete(x));
  estado('Listo para ver sin señal. Actualizado '+new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}))}
 catch(e){estado(e.name==='OperationError'?'El enlace está incompleto. Pedí que te lo manden de nuevo.':I?'Sin señal: ves lo último que se guardó en este teléfono.':'No pude abrirlo. Probá con señal.')}finally{ocupado=false}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-i]');if(!b)return;const d=I.docs[+b.dataset.i];$('vt').textContent=d.t;$('vs').textContent=[d.de,dia(d.fecha)].filter(Boolean).join(' · ');$('hojas').innerHTML='';$('visor').showModal();$('visor').scrollTop=0;
 for(const h of d.hojas){const m=document.createElement('img');m.alt='Hoja del papel';$('hojas').append(m);try{const u=URL.createObjectURL(await hoja(h));urls.push(u);m.src=u}catch{m.replaceWith('Esta hoja todavía no se bajó. Abrila con señal.')}}});
$('vx').onclick=()=>$('visor').close();$('visor').addEventListener('close',()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('hojas').innerHTML=''});
async function empezar(){let h=location.hash.slice(1);try{if(h)localStorage.setItem('vista',h);else h=localStorage.getItem('vista')||''}catch{}const[a,b]=h.split('.');if(!a||!b)return estado('A este enlace le falta una parte. Pedí que te lo manden de nuevo.');I=null;id=a;try{k=await abrirClave(b)}catch{return estado('El enlace está incompleto. Pedí que te lo manden de nuevo.')}
 const c=await get(id);if(c)try{I=await leerIndice(k,c);pintar()}catch{}await traer()}
db=await new Promise((s,n)=>{const r=indexedDB.open('papeles-ver',1);r.onupgradeneeded=()=>r.result.createObjectStore('v');r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)});
await empezar();navigator.storage?.persist?.().catch(()=>{});addEventListener('hashchange',empezar);addEventListener('online',traer);document.addEventListener('visibilitychange',()=>{if(!document.hidden)traer()});setInterval(()=>{if(!document.hidden&&navigator.onLine)traer()},60000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
