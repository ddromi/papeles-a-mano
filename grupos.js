// Junta capturas y papeles que son partes de una misma cosa. Funciones puras: no cambian lo guardado.
import{norm,enseñado,FABRICA,eticketDO,tasaLima}from'./buscar.js';
import{deReserva}from'./reservas.js';
const memo=new WeakMap,dias=(a,b)=>Math.abs(new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5;
const COMUNES=/^(gmail|hotmail|outlook|yahoo|icloud|booking|airbnb|despegar|expedia|google|whatsapp|facebook|instagram|apple)$/;
function datos(d){if(memo.has(d))return memo.get(d);const t=d.texto||'',n=norm(t);
 const cod=new Set((t.toUpperCase().match(/\b[A-Z0-9][A-Z0-9-]{5,}\b/g)||[]).map(x=>x.replace(/-/g,'')).filter(x=>{const c=x.replace(/\D/g,'').length;return c>=6&&!/^(\d{2}){0,2}20[12]\d(\d{2}){0,2}$/.test(x)||c>=3&&/[A-Z]/.test(x)&&x.length>=7}));
 const res=new Set([...t.matchAll(/(?:reserva|localizador|pnr|booking(?: ref\w*| code)?|record locator)\W{0,8}([A-Z0-9]{6})\b/gi)].map(m=>m[1]).filter(x=>x===x.toUpperCase()));
 const web=new Set([...n.matchAll(/(?:@|www\.|https?:\/\/)([a-z0-9-]+)\.[a-z]{2,}/g)].map(m=>m[1]).filter(x=>!COMUNES.test(x)));
 const l=n.split('\n').map(x=>x.replace(/[^a-z0-9ñ]+/g,' ').trim()).filter(x=>x.replace(/ /g,'').length>=12);
 const r={cod,res,web,ini:l.slice(0,Math.ceil(l.length/2)),fin:l.slice(Math.floor(l.length/2))};memo.set(d,r);return r}
const cruza=(a,b)=>{for(const x of a)if(b.has(x))return true;return false};
// El final de una captura se repite al principio de la siguiente
const sigue=(a,b)=>{let n=0;for(const x of a.fin)if(b.ini.includes(x))n++;return n>=2};
const imagen=d=>!d.orig&&!d.mail;
const EST=/estacionamiento|\bparking\b|\bcochera\b|aeropuertos argentina/;
// Todo lo del estacionamiento del viaje es un solo papel, con partes: código, reserva, factura
function estaciona(a,b){const[e,x]=a.tipo==='estacionamiento'?[a,b]:[b,a];if(e.fecha&&x.fecha&&dias(e.fecha,x.fecha)>45)return false;return x.tipo==='estacionamiento'||['factura','pago','otro'].includes(x.tipo)&&(EST.test(norm(x.texto))||cruza(datos(e).cod,datos(x).cod))}
export const seccion=d=>['factura','pago'].includes(d.tipo)?'Factura y pago':d.cod?.tipo==='estacionamiento'?'Código QR para salir':d.tipo==='estacionamiento'?'Reserva':'Otras partes';
const SEC=['Código QR para salir','Reserva','Factura y pago','Otras partes'],orden=g=>g.some(d=>d.tipo==='estacionamiento')?d=>SEC.indexOf(seccion(d)):d=>d.tipo==='visa'&&copiaWeb(d)?1:0;
// El mismo E-Ticket bajado dos veces, en PDF y desde la página, es un solo papel. Primero el formulario oficial
const et=new WeakMap,etk=d=>{if(!et.has(d))et.set(d,d.tipo==='visa'&&eticketDO(d.texto)||[]);return et.get(d)};export const copiaWeb=d=>/ticketemision/.test(norm(d.texto||''));
function parte(a,b,reglas){if(a.tipo==='tasa'||b.tipo==='tasa'){const x=a.tipo===b.tipo&&tasaLima(a.texto),y=x&&tasaLima(b.texto);return!!y&&x.fecha===y.fecha&&(!x.vuelo||!y.vuelo||x.vuelo===y.vuelo)}if(etk(a).length&&etk(b).length)return etk(a).some(x=>x.cod&&etk(b).some(y=>y.cod===x.cod));if(a.tipo==='estacionamiento'||b.tipo==='estacionamiento')return estaciona(a,b);if((a.tipo==='pago')!==(b.tipo==='pago')){const[p,d]=a.tipo==='pago'?[a,b]:[b,a];return['hotel','traslado','vuelo','auto','entrada','seguro'].includes(d.tipo)&&deReserva(p,d)}if(a.tipo==='pago')return false;const A=datos(a),B=datos(b),otro=a.tipo==='otro'||b.tipo==='otro',mismo=a.tipo===b.tipo;
 if(!mismo&&!otro||a.de&&b.de&&a.de!==b.de)return false;
 // El pasaje trae los números de pasaporte: eso no lo hace parte del pasaporte
 if(!mismo&&[a,b].some(d=>['pasaporte','dni'].includes(d.tipo)))return false;
 if(a.fecha&&b.fecha&&dias(a.fecha,b.fecha)>45)return false;
 if(imagen(a)&&imagen(b)&&!(a.cod&&b.cod)&&sigue(A,B)!==sigue(B,A))return true;
 if(a.tipo==='embarque'||b.tipo==='embarque'||a.de!==b.de&&!otro)return false;
 if(otro)return imagen(a)&&imagen(b)&&a.tipo!==b.tipo&&cruza(A.cod,B.cod);
 if(a.tipo==='dni')return!!a.de;
 if(a.tipo==='vuelo')return cruza(A.res,B.res);
 if(a.tipo==='traslado'){const e=d=>enseñado([...reglas,...FABRICA],d.texto||'',d.archivo||'',d.ctx||'')?.p.toLowerCase();return cruza(A.cod,B.cod)||cruza(A.web,B.web)||!!e(a)&&e(a)===e(b)}
 return['hotel','auto','entrada'].includes(a.tipo)&&cruza(A.cod,B.cod)}
const ULT=d=>['otro','pago'].includes(d.tipo)?1:0;
// Un pasaporte o DNI se muestra solo o con otra copia suya, aunque alguien lo haya unido a otra cosa: al pedirlo tiene que aparecer él
const ID=['pasaporte','dni'],ajenos=(a,b)=>(ID.includes(a.tipo)||ID.includes(b.tipo))&&(a.tipo!==b.tipo||!!a.de&&!!b.de&&a.de!==b.de);
export function agrupar(docs,reglas=[]){const L=docs.filter(d=>!d.foto),p=L.map((_,i)=>i),raiz=i=>p[i]===i?i:p[i]=raiz(p[i]);
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(ajenos(a,b))continue;if(a.g||b.g?a.g===b.g:!a.sep&&!b.sep&&!a.ej&&!b.ej&&parte(a,b,reglas))p[raiz(j)]=raiz(i)}
 const m=new Map;L.forEach((d,i)=>{const r=raiz(i);m.has(r)?m.get(r).push(d):m.set(r,[d])});
 return[...m.values()].map(g=>g.length<2?g:g.sort((a,b)=>orden(g)(a)-orden(g)(b)||ULT(a)-ULT(b)||(a.fecha||'9').localeCompare(b.fecha||'9')||sigue(datos(b),datos(a))-sigue(datos(a),datos(b))||(a.archivo||'').localeCompare(b.archivo||'',undefined,{numeric:true})))}
export const fechasDe=g=>[...new Set(g.flatMap(d=>[d.fecha,...(d.fechas||[])]).filter(Boolean))].sort();
export function tituloDe(g){const d=g[0];if(g.length>1&&g.some(x=>x.tipo==='estacionamiento'))return'Estacionamiento';if(d.titulo&&(g.length<2||d.tipo!=='traslado'))return d.titulo;if(d.tipo==='traslado'&&(fechasDe(g).length>1||g.some(x=>/ida y vuelta|round.?trip/.test(norm(x.texto)))))return'Traslado, ida y vuelta';return''}
