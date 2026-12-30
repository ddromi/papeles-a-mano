// Compartir para ver. Cada persona entra con una invitación que queda atada al PIN que elige la primera vez: reenviada sin el PIN, no abre. Todo sube cifrado con una clave propia del enlace, que va después del # y nunca llega al servidor.
import{CONF}from'./nube.js';
const te=new TextEncoder,td=new TextDecoder,JS={'content-type':'application/json'};
export const a64=u=>{let s='';const b=new Uint8Array(u);for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},de64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt());
const url64=u=>a64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),azar=n=>url64(crypto.getRandomValues(new Uint8Array(n)));
export const nueva=()=>({id:azar(18),k:azar(32),firma:''});
export const abrirClave=k=>crypto.subtle.importKey('raw',de64(k),'AES-GCM',false,['encrypt','decrypt']);
const sellar=async(k,b)=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,b)),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return a64(r)};
export const abrir=async(k,s)=>{const b=de64(s);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},k,b.subarray(12))};
export const leerIndice=async(k,s)=>JSON.parse(td.decode(await abrir(k,s)));
const huella=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(x)))].map(b=>b.toString(16).padStart(2,'0')).join('');
// Una invitación para una persona. El servidor solo guarda la huella del código
export async function invitar(con,v,minutos){const c=azar(18),id=crypto.randomUUID();await con('/rest/v1/vistas_llaves',{method:'POST',headers:{...JS,prefer:'return=minimal'},body:JSON.stringify({id,vista:v.id,cod:await huella(c),vence:new Date(Date.now()+minutos*6e4).toISOString()})});return{id,url:new URL('./',location.href.split(/[?#]/)[0]).href+`#${v.id}.${v.k}.${c}`}}
export const llaves=async(con,v)=>(await con('/rest/v1/vistas_llaves?select=id,usado&vista=eq.'+encodeURIComponent(v.id))).json();
export const quitar=(con,id)=>con('/rest/v1/vistas_llaves?id=eq.'+encodeURIComponent(id),{method:'DELETE'});
// Del dueño. con: pedidos con su cuenta. indice.docs[].hojas trae la marca de cada hoja; leer(marca) devuelve la imagen
export async function publicar(con,v,indice,vence,leer,lista=()=>{},ver=0){const k=await abrirClave(v.k),q=encodeURIComponent(v.id),fila={id:v.id,vence,act:new Date().toISOString(),pub:`${ver}-${Date.now()}`},M={...JS,prefer:'resolution=merge-duplicates,return=minimal'};
 const hay=new Set((await(await con(`/rest/v1/vistas_hojas?select=h&vista=eq.${q}`)).json()).map(x=>x.h)),van=new Set(indice.docs.flatMap(d=>d.hojas).filter(Boolean)),ct=await sellar(k,te.encode(JSON.stringify(indice)));
 if(!v.firma)await con('/rest/v1/vistas?on_conflict=id',{method:'POST',headers:M,body:JSON.stringify({...fila,ct})});lista();
 for(const h of van)if(!hay.has(h))await con('/rest/v1/vistas_hojas?on_conflict=vista,h',{method:'POST',headers:M,body:JSON.stringify({vista:v.id,h,ct:await sellar(k,await(await leer(h)).arrayBuffer())})});
 await con('/rest/v1/vistas?on_conflict=id',{method:'POST',headers:M,body:JSON.stringify({...fila,ct})});
 for(const h of hay)if(!van.has(h))await con(`/rest/v1/vistas_hojas?vista=eq.${q}&h=eq.${encodeURIComponent(h)}`,{method:'DELETE'})}
export const cortar=(con,v)=>con('/rest/v1/vistas?id=eq.'+encodeURIComponent(v.id),{method:'DELETE'});
// De quien mira, sin cuenta
const rpc=async(f,b)=>{const x=await fetch(CONF.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{...JS,apikey:CONF.key},body:JSON.stringify(b)});if(!x.ok)throw Error('error '+x.status);return x.json()};
export const canjear=(v,codigo,aparato)=>rpc('canjear',{v,codigo,aparato}),estado=(v,codigo)=>rpc('estado_codigo',{v,codigo}),verVista=(v,aparato)=>rpc('ver_vista',{v,aparato}),verHoja=(v,hoja,aparato)=>rpc('ver_hoja',{v,hoja,aparato});
