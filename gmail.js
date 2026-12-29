// Lee Gmail directo desde este aparato, solo lectura. Nada pasa por otro servidor y el permiso no se guarda.
const API='https://gmail.googleapis.com/gmail/v1/users/me/',PERMISO='https://www.googleapis.com/auth/gmail.readonly';
export const vuelta=()=>new URL('./',location.href.split(/[?#]/)[0]).href;
let pase='';
export const conectado=()=>!!pase;
export const olvidar=()=>{pase=''};
export function pedir(id){const st=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('gm',JSON.stringify({st,h:Date.now()}));
 location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:id,redirect_uri:vuelta(),response_type:'token',scope:PERMISO,state:st}))}
// Al volver de Google el permiso viene en la dirección: se saca de ahí enseguida y queda solo en memoria
export function recibirPase(){const p=new URLSearchParams(location.hash.slice(1));if(!p.has('state'))return null;history.replaceState(null,'',vuelta());let g={};try{g=JSON.parse(localStorage.getItem('gm')||'{}')}catch{}localStorage.removeItem('gm');
 if(p.get('state')!==g.st||Date.now()-g.h>9e5)return{error:'La respuesta de Google no coincide con tu pedido. Probá de nuevo.'};if(p.has('error'))return{error:p.get('error')==='access_denied'?'No diste permiso, así que no leí nada.':'Google respondió: '+p.get('error')};
 if(!(p.get('scope')||'').split(' ').includes(PERMISO))return{error:'Faltó marcar el permiso para leer el mail. Probá de nuevo.'};pase=p.get('access_token')||'';return{ok:!!pase}}
export async function cortar(){const t=pase;pase='';if(t)await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',mode:'no-cors',body:new URLSearchParams({token:t})})}
async function api(r){const x=await fetch(API+r,{headers:{Authorization:'Bearer '+pase}});if(x.status===401){pase='';throw Error('el permiso de Gmail venció; volvé a conectarlo')}if(x.status===403)throw Error('Google no dejó leer. Revisá que la API de Gmail esté habilitada en tu proyecto');if(!x.ok)throw Error('Gmail respondió con el error '+x.status);return x.json()}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt()),partes=p=>[p,...(p.parts||[]).flatMap(partes)];
function aTexto(h){const d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('style,script,head,title').forEach(x=>x.remove());d.querySelectorAll('br,p,div,tr,li,h1,h2,h3,h4,table').forEach(x=>x.append('\n'));d.querySelectorAll('td,th').forEach(x=>x.append(' '));return d.body.textContent}
const limpiar=t=>t.replace(/[\u200b-\u200f\u034f\u00ad\ufeff]/g,'').replace(/[ \t\u00a0]+/g,' ').replace(/ ?\n[\n ]*/g,'\n').trim();
export const PALABRAS='embarque,boarding,vuelo,flight,itinerario,itinerary,"codigo de reserva","booking confirmation",hotel,resort,voucher,traslado,transfer,estacionamiento,parking,"asistencia al viajero","travel insurance","check-in"'.split(',');
export async function buscarMails(extra,avance){const q=`newer_than:1y -in:spam -in:trash -category:promotions {${[...PALABRAS,...extra.map(x=>`"${x.replace(/["{}()]/g,'')}"`)].join(' ')}}`,ids=[];let sig='';do{const r=await api('messages?'+new URLSearchParams({q,maxResults:50,...(sig?{pageToken:sig}:{})}));ids.push(...(r.messages||[]).map(m=>m.id));sig=r.nextPageToken}while(sig&&ids.length<150);
 const L=[];let n=0;const uno=async()=>{while(ids.length){const id=ids.shift(),m=await api(`messages/${id}?format=full`),ps=partes(m.payload),H=k=>m.payload.headers.find(h=>h.name.toLowerCase()===k)?.value||'';avance(++n);
  const adj=ps.filter(p=>p.filename&&p.body?.attachmentId&&!/politica|condiciones|terminos|privacidad/i.test(p.filename.normalize('NFD').replace(/[\u0300-\u036f]/g,''))&&(/pdf/i.test(p.mimeType)||/\.pdf$/i.test(p.filename)||/^image\//.test(p.mimeType)&&(p.body.size>4e4||/\bqr/i.test(p.filename))&&!p.headers?.some(h=>/^content-disposition$/i.test(h.name)&&/^inline/i.test(h.value)))).map(p=>({n:p.filename,a:p.body.attachmentId,t:p.mimeType}));
  const c=t=>ps.filter(p=>p.mimeType===t&&!p.filename&&p.body?.data).map(p=>new TextDecoder().decode(bytes(p.body.data))).join('\n'),h=c('text/html');
  L.push({id,asunto:H('subject')||'Sin asunto',de:H('from').replace(/<.*>/,'').replace(/"/g,'').trim()||H('from'),correo:H('from'),fecha:+m.internalDate,texto:limpiar(h?aTexto(h):c('text/plain')).slice(0,20000),adj})}};
 await Promise.all([uno(),uno(),uno(),uno()]);return L.sort((a,b)=>b.fecha-a.fecha)}
export async function bajar(id,a){const r=await api(`messages/${id}/attachments/${a.a}`);return new File([bytes(r.data)],a.n,{type:/\.pdf$/i.test(a.n)?'application/pdf':a.t})}
