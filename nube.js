// Cuenta en la nube, optativa. Sube y baja solo lo que ya está cifrado en el aparato: el servidor nunca recibe la clave ni puede abrir un papel.
export const CONF={url:'https://awzobznrknivdzvkglzk.supabase.co',key:'sb_publishable_zvA_KUG2l5ErWlNHzkWvyQ_NOa5fbjD'};
export const activa=()=>!!CONF.url;
const te=new TextEncoder,a64=u=>{let s='';const b=new Uint8Array(u);for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt());
export const marca=o=>a64(o instanceof Uint8Array?o:o.iv).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const deMarca=m=>de64(m.replace(/-/g,'+').replace(/_/g,'/'));
// La contraseña de la cuenta sale de la clave por otro camino: con ella no se pueden abrir los papeles
async function secreto(mail,clave){const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:te.encode('papeles-cuenta:'+mail),iterations:600000,hash:'SHA-256'},await crypto.subtle.importKey('raw',te.encode(clave),'PBKDF2',false,['deriveBits']),256);return a64(b)}
let ses=null,avisar=async()=>{};
export const sesion=()=>ses&&{mail:ses.mail,uid:ses.uid,ref:ses.ref};
export const retomar=(s,f)=>{ses=s?{...s,acc:'',exp:0}:null;if(f)avisar=f};
export const olvidar=()=>{ses=null};
class Falla extends Error{constructor(m,c){super(m);this.codigo=c}}
async function http(r,o={},n=0){let x;try{x=await fetch(CONF.url+r,{...o,headers:{apikey:CONF.key,...o.headers}})}catch{throw new Falla('no hay señal','red')}
 if((x.status===429||x.status>=500)&&n<2){await new Promise(s=>setTimeout(s,800*(n+1)));return http(r,o,n+1)}return x}
const error=async x=>{let j={};try{j=await x.json()}catch{}return new Falla(j.msg||j.message||j.error_description||'error '+x.status,j.error_code||j.code||x.status)};
const auth=async(r,b)=>{const x=await http('/auth/v1/'+r,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});if(!x.ok)throw await error(x);return x.json()};
const tomar=(j,mail)=>{ses={mail,uid:j.user?.id||ses?.uid,acc:j.access_token,ref:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000-60000}};
let renueva=null;
async function pase(){if(!ses)throw new Falla('entrá de nuevo a tu cuenta','sesion');if(Date.now()<ses.exp)return ses.acc;const s=ses;
 renueva??=(async()=>{try{const j=await auth('token?grant_type=refresh_token',{refresh_token:s.ref});if(ses!==s)throw new Falla('se cerró la app','cerrada');tomar(j,s.mail);await avisar(sesion())}catch(e){if(e.codigo!=='red'&&e.codigo!=='cerrada'&&!(+e.codigo>=429))throw new Falla('entrá de nuevo a tu cuenta','sesion');throw e}finally{renueva=null}})();await renueva;return ses.acc}
async function con(r,o={}){for(let i=0;;i++){const t=await pase(),x=await http(r,{...o,headers:{authorization:'Bearer '+t,...o.headers}});if(x.status===401&&!i&&ses){ses.exp=0;continue}if(!x.ok)throw await error(x);return x}}
export{con};
// Entra; si la cuenta no existe, la crea. Devuelve 'ok' o 'confirmar'
export async function entrar(mail,clave,crear=true){mail=mail.trim().toLowerCase();const password=await secreto(mail,clave);try{tomar(await auth('token?grant_type=password',{email:mail,password}),mail);return'ok'}catch(e){
  if(e.codigo==='email_not_confirmed')return'confirmar';if(e.codigo!=='invalid_credentials')throw e;if(!crear)throw new Falla('El mail o la clave no coinciden con una cuenta.','clave');
  const j=await auth('signup?redirect_to='+encodeURIComponent(new URL('./',location.href.split(/[?#]/)[0]).href),{email:mail,password});if(j.access_token){tomar(j,mail);return'ok'}
  if((j.user||j).identities?.length===0)throw new Falla('Ese mail ya tiene cuenta con otra clave.','clave');return'confirmar'}}
const JS={'content-type':'application/json'};
async function indice(){const L=[];for(let d=0;;d+=1000){const l=await(await con(`/rest/v1/papeles?select=k,marca,tipo,borrado&order=k&limit=1000&offset=${d}`)).json();L.push(...l);if(l.length<1000)return new Map(L.map(x=>[x.k,x]))}}
const fila=f=>con('/rest/v1/papeles?on_conflict=user_id,k',{method:'POST',headers:{...JS,prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({ct:null,tipo:null,borrado:false,...f,act:new Date().toISOString()})});
const leer=async k=>(await(await con('/rest/v1/papeles?select=marca,ct&k=eq.'+encodeURIComponent(k))).json())[0];
const objeto=m=>`/storage/v1/object/papeles/${ses.uid}/${m}`,quitar=m=>con(objeto(m),{method:'DELETE'}).catch(()=>{});
// La sal y la prueba con que otro aparato comprueba la clave
export async function cabeza(){const s=await leer('meta/sal'),p=await leer('meta/prueba');return s&&p?{sal:deMarca(s.marca),prueba:{iv:deMarca(p.marca),ct:de64(p.ct).buffer}}:null}
async function subir(k,o,vieja){const m=marca(o);if(k.startsWith('files/')){await con(objeto(m),{method:'POST',headers:{'content-type':'application/octet-stream','x-upsert':'true'},body:new Blob([o.ct])});await fila({k,marca:m,tipo:o.tipo||null});if(vieja&&vieja!==m)await quitar(vieja)}
 else await fila({k,marca:m,ct:o instanceof Uint8Array?null:a64(o.ct),tipo:o.tipo||null});return m}
async function bajar(k,r){if(k.startsWith('files/')){const x=await con(objeto(r.marca));return{o:{iv:deMarca(r.marca),ct:await x.arrayBuffer(),tipo:r.tipo||''},m:r.marca}}const f=await leer(k);return{o:{iv:deMarca(f.marca),ct:de64(f.ct).buffer,...(r.tipo?{tipo:r.tipo}:{})},m:f.marca}}
const orden=k=>k.startsWith('files/')?0:1,FIJAS=['meta/sal','meta/prueba'];
/* L: lo de este aparato {marcas():Map, leer(k), poner([[k,o|null,antes]]), base():obj, guardarBase(obj), sigue():bool}
 Compara con la última vez que coincidieron: lo que cambió de un solo lado viaja al otro. Si cambió en los dos, no se borra nada y gana este aparato; si nunca coincidieron, gana la nube. */
export async function sincronizar(L,avance=()=>{}){const R=await indice(),l=await L.marcas(),base=await L.base(),sal=l.get('meta/sal'),rs=R.get('meta/sal');if(rs&&rs.marca!==sal)throw new Falla('tu cuenta usa otra clave; salí de la cuenta y volvé a entrar','clave');
 const sube=[],baja=[];for(const k of new Set([...l.keys(),...R.keys()])){const a=l.get(k)||'',f=R.get(k),r=f&&!f.borrado?f.marca:'',b=base[k]||'';if(a===r){if(a)base[k]=a;else delete base[k];continue}if(FIJAS.includes(k)){if(!r)sube.push(k);continue}
  if(!f){// Una fila que no existe no es un borrado: se vuelve a subir. Solo se borra acá si la nube lo marca como borrado
   if(a)sube.push(k);else delete base[k];continue}
  const ca=a!==b,cr=r!==b;if(ca&&cr?(!b?!r:!!a):ca)sube.push(k);else baja.push(k)}
 const P=(x,y)=>orden(x)-orden(y);sube.sort(P);baja.sort(P);const total=sube.length+baja.length;let n=0,baje=0;const sigue=()=>{if(!L.sigue())throw new Falla('se cerró la app','cerrada')};
 const grupo=async(ks,f)=>{const q=[...ks];await Promise.all([1,2,3].map(async()=>{while(q.length){sigue();const k=q.shift();await f(k);avance(++n,total)}}))};
 try{for(const et of[0,1]){
  await grupo(sube.filter(k=>orden(k)===et),async k=>{const o=await L.leer(k),vieja=R.get(k)?.marca;if(o)base[k]=await subir(k,o,vieja);else{if(R.has(k)){await fila({k,marca:'',borrado:true});if(vieja&&k.startsWith('files/'))await quitar(vieja)}delete base[k]}});
  await grupo(baja.filter(k=>orden(k)===et),async k=>{const f=R.get(k),x=f&&!f.borrado?await bajar(k,f):null;sigue();if(await L.poner(k,x?.o||null,l.get(k)||'')){if(x)base[k]=x.m;else delete base[k];baje++}})}}
 finally{if(L.sigue())await L.guardarBase(base)}
 return{subi:sube.length,baje}}
// Fecha del último cambio en la nube: alcanza para saber si hay algo nuevo sin comparar todo
export const ultimo=async()=>(await(await con('/rest/v1/papeles?select=act&order=act.desc&limit=1')).json())[0]?.act||'';
// Borra los papeles de la nube y la cuenta. Primero la cierra, para que ningún otro aparato vuelva a subir; borra lo que haya de verdad, no lo que diga el índice. Lo que está en el aparato no se toca
export async function borrarTodo(){const rpc=f=>con('/rest/v1/rpc/'+f,{method:'POST',headers:JS,body:'{}'});await rpc('cerrar_cuenta');
 for(let i=0;;i++){const l=await(await con('/storage/v1/object/list/papeles',{method:'POST',headers:JS,body:JSON.stringify({prefix:ses.uid,limit:500,offset:0})})).json();if(!l.length)break;if(i>40)throw new Falla('quedaron archivos sin borrar; probá de nuevo','resto');await con('/storage/v1/object/papeles',{method:'DELETE',headers:JS,body:JSON.stringify({prefixes:l.map(x=>ses.uid+'/'+x.name)})})}
 await con('/rest/v1/papeles?k=neq.',{method:'DELETE'});await rpc('borrar_cuenta');ses=null}
