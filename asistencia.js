// Lee del voucher a quién escribir y arma el mensaje. No envía nada: lo manda la persona desde WhatsApp.
import{norm,nombreEn,nombra,apodo}from'./buscar.js';
const TEL=/(?:\+|\b00)\s?\d[\d\s().-]{7,18}\d/g,limpio=s=>s.replace(/^\s*00/,'').replace(/\D/g,''),vale=n=>n.length>=9&&n.length<=15;
const ASSIST=/\b\d{3}\s\d{8}\s[0O][A-Z0-9]{3}\s[A-Z]{2}[A-Z0-9]{2,4}(?:\s?\/\s?\d)?/,clave=n=>(n.match(/\d{6,}/g)||[]).sort((x,y)=>y.length-x.length)[0]||norm(n).replace(/\W/g,'');
// Un archivo puede traer los vouchers de varias personas: cada uno con su nombre, su número y su documento
export function vouchers(texto,gente=[]){const t=texto||'',todo=datosSeguro(t),v=new Map;
 for(const m of t.matchAll(/(?:n[°ºo.]{1,2}|nro\.?|n[uú]mero)\s*(?:de\s+)?(?:voucher|p[oó]liza|tarjeta|certificado)\s*:?\s*([A-Z0-9][^\n]{3,40})/gi))if(/\d{4}/.test(m[1])&&!v.has(clave(m[1])))v.set(clave(m[1]),m.index);
 for(const m of t.matchAll(new RegExp(ASSIST,'g')))if(!v.has(clave(m[0])))v.set(clave(m[0]),m.index);
 const c=[...v.values()].sort((x,y)=>x-y),de=s=>{const h=(s.match(/(?:hola|bienvenid[oa])\s+([^,!\n]{3,40})/i)||[])[1]||'',n=nombreEn('\n'+s)||gente.filter(g=>nombra(s,g)).join('|');if(n&&!n.includes('|'))return n;return h&&apodo(h,gente)||(h.trim().includes(' ')&&h===h.toUpperCase()?h.trim().toLowerCase().replace(/(^|\s)\S/g,x=>x.toUpperCase()):'')};
 if(c.length<2)return[{...todo,quien:de(t)}];
 // El tramo de cada uno empieza en su saludo o, si no hay, en los renglones anteriores a su número
 const ini=c.map((x,i)=>{const p=i?c[i-1]:0,z=t.slice(p,x),h=[...z.matchAll(/hola\s|bienvenid/gi)].pop();if(h)return p+h.index;const l=z.split('\n');return x-l.slice(-4).join('\n').length});
 return ini.map((x,i)=>{const s=t.slice(x,ini[i+1]??t.length),d=datosSeguro(s);return{...d,wa:d.wa||todo.wa,fono:d.fono||todo.fono,marca:d.marca||todo.marca,quien:de(s)}})}
export function datosSeguro(texto){const t=texto||'',l=t.match(/(?:wa\.me\/|whatsapp\.com\/send\/?\?phone=)\+?(\d{9,15})/i),tel=[...t.matchAll(TEL)].map(m=>({i:m.index,v:m[0].replace(/\s+/g,' ').trim(),n:limpio(m[0])})).filter(x=>vale(x.n));
 let wa=l?{v:'+'+l[1],n:l[1]}:null;if(!wa)for(const m of t.matchAll(/whats\s?app|\bwsp\b/gi)){const d=tel.find(x=>x.i>m.index&&x.i-m.index<160)||tel.filter(x=>x.i<m.index&&m.index-x.i-x.v.length<25).pop();if(d){wa=d;break}}
 const c=t.search(/ll[aá]m[ae]|central|tel[eé]fono|emergencias?:/i),fono=tel.find(x=>x.n!==wa?.n&&c>=0&&x.i>c)||tel.find(x=>x.n!==wa?.n)||null;
 const ac=t.match(ASSIST),num=t.match(/(?:n[°ºo.]{1,2}|nro\.?|n[uú]mero)\s*(?:de\s+)?(?:assist card|voucher|p[oó]liza|tarjeta|certificado|asistencia)\s*:?\s*([^\n]{4,40})/i)||t.match(/\b(?:voucher|p[oó]liza|policy(?: number| no\.?)?)\s*(?:n[°ºo.]{1,2}|nro\.?|#)?\s*:?\s*([^\n]{4,40})/i),numero=ac?ac[0].replace(/\s+/g,' ').trim():num&&/\d{4}/.test(num[1])?num[1].trim().split(/\s{3,}/)[0]:'';
 const vig=t.match(/vigencia[^\d]{0,40}(\d{1,2}\/\d{1,2}\/\d{4})[^\d]{1,12}(\d{1,2}\/\d{1,2}\/\d{4})/i),doc=t.match(/(?:documento(?: de viaje)?|pasaporte|dni)\s*(?:n[°ºo.]{1,2}|nro\.?)?\s*:?\s*([A-Z]{0,3}\d[\d.]{5,10})\b/i);
 return{wa,fono,numero,desde:vig?.[1]||'',hasta:vig?.[2]||'',doc:doc?.[1]||'',marca:/assist\s?card/.test(norm(t))?'Assist Card':/universal assistance/.test(norm(t))?'Universal Assistance':/coris/.test(norm(t))?'Coris':''}}
export const CASOS={medico:['Médico','Necesito atención médica.'],equipaje:['Equipaje','Tengo un problema con el equipaje: se perdió, se demoró o llegó dañado.'],vuelo:['Vuelo','Tengo un vuelo cancelado o demorado y quiero saber qué cubre la asistencia.'],documento:['Documentos','Perdí documentos o me los robaron.'],otro:['Otra cosa','Necesito ayuda.']};
export function mensaje(s,{caso,quien,detalle,donde,conDoc}){return['Hola, necesito asistencia.',CASOS[caso]?.[1],detalle?.trim(),'',quien&&'Pasajero: '+quien,s.numero&&`${s.marca==='Assist Card'?'N° Assist Card':'N° de voucher'}: ${s.numero}`,s.desde&&`Vigencia: ${s.desde} al ${s.hasta}`,conDoc&&s.doc&&'Documento: '+s.doc,donde?.trim()&&'Estoy en: '+donde.trim()].filter((x,i)=>x||x===''&&i===3).join('\n').trim()}
export const enlace=(s,t)=>s.wa?`https://wa.me/${s.wa.n}?text=${encodeURIComponent(t)}`:'';
