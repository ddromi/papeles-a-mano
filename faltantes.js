// Compara lo guardado con el viaje que confirmó la persona. Funciones puras, sin red.
// No afirma requisitos migratorios: solo marca huecos y manda a la fuente oficial.
import{iso,mas,nombra,norm}from'./buscar.js';
const F=s=>new Date(s+'T12:00'),lindo=s=>F(s).toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'}).replace(/,/g,''),sig=(s,n)=>iso(mas(F(s),n));
export const OFICIAL='https://www.argentina.gob.ar/interior/migraciones';
export function proponer(docs,yo){const g=[...new Set([yo,...docs.filter(d=>!d.foto).map(d=>d.de)])].filter(Boolean),v=docs.filter(d=>!d.foto&&['vuelo','embarque'].includes(d.tipo)).flatMap(d=>d.fechas?.length?d.fechas:[d.fecha]).filter(Boolean).sort(),h=docs.filter(d=>!d.foto&&d.tipo==='hotel').flatMap(d=>[d.fecha,d.hasta]).filter(Boolean).sort(),t=v.length>1&&v[0]!==v.at(-1)?v:[...v,...h].sort();
 return{nombre:'',anfitrion:yo||g[0]||'',menores:[],viajeros:g,ida:t[0]||'',vuelta:t.length>1?t.at(-1):'',avion:true,exterior:true,hotel:true,seguro:true,ignorar:[]}}
// Papeles con fecha anterior al viaje son de otro viaje y no cuentan
const SIEMPRE=['pasaporte','dni','menor','otro'];
export const delViaje=(d,v)=>{if(!v.ida||SIEMPRE.includes(d.tipo))return true;const x=[d.fecha,d.hasta,...(d.fechas||[])].filter(Boolean);return!x.length||x.some(z=>z>=sig(v.ida,-3))};
export const ETICKET='https://eticket.migracion.gob.do/';
export const dominicana=(docs,v)=>/punta cana|dominicana|bavaro/.test(norm(v.nombre+' '+docs.filter(d=>d.tipo==='hotel').map(d=>d.texto).join(' ')));
const COMUN=['hotel','traslado','auto','entrada'];
// Carpeta de cada viajero. El anfitrión suma lo común y las tarjetas de embarque de todos.
export function carpeta(todos,v,p){const docs=todos.filter(d=>!d.foto&&delViaje(d,v)),es=d=>COMUN.includes(d.tipo)||!d.de&&!v.viajeros.some(x=>nombra(d.texto,x)),propios=docs.filter(d=>!es(d)&&(d.de===p||!['pasaporte','dni'].includes(d.tipo)&&nombra(d.texto,p))),host=p===v.anfitrion;
 return{propios,comun:host?docs.filter(es):[],embarques:host?docs.filter(d=>d.tipo==='embarque'&&!es(d)&&!propios.includes(d)):[]}}
export const deQuien=(x,p)=>x.t.startsWith(p+':')||x.t.startsWith(p+' es menor');
export function faltantes(todos,v,hoy){
 if(!v)return[];const docs=todos.filter(d=>!d.foto&&delViaje(d,v)),r=[],add=(k,t,nivel='falta',link)=>r.push({k,t,nivel,link});
 const de=(p,ts)=>docs.filter(d=>ts.includes(d.tipo)&&(d.de===p||nombra(d.texto,p))),sinNombre=ts=>docs.some(d=>ts.includes(d.tipo)&&!d.de&&!v.viajeros.some(p=>nombra(d.texto,p)));
 const cerca=(d,f)=>[d.fecha,...(d.fechas||[])].some(x=>x&&x>=sig(f,-1)&&x<=sig(f,1));
 for(const p of v.viajeros){
  const id=docs.filter(d=>['pasaporte','dni'].includes(d.tipo)&&d.de===p),pas=id.filter(d=>d.tipo==='pasaporte');
  if(!id.length)add('id|'+p,`${p}: falta el documento de identidad`);
  else if(v.exterior&&!pas.length)add('pas|'+p,`${p}: hay DNI pero no pasaporte. Confirmá cuál te pide el destino`,'revisar',OFICIAL);
  const ven=(pas.length?pas:id).map(d=>d.vence).filter(Boolean).sort().at(-1),fin=v.vuelta||v.ida||iso(hoy);
  if(ven&&ven<fin)add('ven|'+p+ven,`${p}: su documento vence el ${lindo(ven)}, antes de terminar el viaje`);
  else if(ven&&v.exterior&&ven<sig(fin,183))add('ven6|'+p+ven,`${p}: su documento vence menos de 6 meses después del viaje. Consultá qué pide el destino`,'revisar',OFICIAL);
  else if(id.length&&!ven)add('venc|'+p,`${p}: no pude leer cuándo vence su documento. Completalo`,'revisar');
  const nac=id.map(d=>d.nac).find(Boolean);if(v.exterior&&(v.menores?.includes(p)||nac&&v.ida)){const m=nac?F(nac):null;m?.setFullYear(m.getFullYear()+18);if(v.menores?.includes(p)||v.ida<iso(m)){if(!de(p,['menor']).length)add('menor|'+p,`${p} es menor: falta la partida, la libreta de familia u otra prueba del vínculo`)}}
  if(v.avion){const a=de(p,['vuelo','embarque']),s=sinNombre(['vuelo','embarque']);
   if(!a.length)add('vuelo|'+p,s?`${p}: no lo encontré en ningún pasaje, y hay uno sin nombre`:`${p}: falta el pasaje`,s?'revisar':'falta');
   else for(const[c,f]of[['ida',v.ida],['vuelta',v.vuelta]])if(f&&!a.some(d=>cerca(d,f)))add(c+'|'+p,`${p}: no encontré el pasaje de ${c}, cerca del ${lindo(f)}`);
   const en=[...new Set(a.flatMap(d=>d.fechas?.length?d.fechas:[d.fecha]))].filter(f=>f&&f>=iso(hoy)&&f<=sig(iso(hoy),1)&&a.some(d=>d.tipo==='vuelo'&&(d.fecha===f||d.fechas?.includes(f))));
   for(const f of en)if(!a.some(d=>d.tipo==='embarque'&&(d.fecha===f||d.fechas?.includes(f))))add('emb|'+p+f,`${p}: vuela el ${lindo(f)} y no está la tarjeta de embarque`)}
  if(v.seguro){const a=de(p,['seguro']),s=sinNombre(['seguro']);if(!a.length)add('seg|'+p,s?`${p}: no aparece en el seguro que guardaste. Confirmá si lo incluye`:`${p}: falta el seguro o la asistencia`,s?'revisar':'falta');
   else{const h=a.map(d=>d.hasta).filter(Boolean).sort().at(-1);if(h&&v.vuelta&&h<v.vuelta)add('segf|'+p,`${p}: el seguro parece terminar el ${lindo(h)}, antes de la vuelta`,'revisar')}}}
 if(v.exterior&&!docs.some(d=>d.tipo==='visa')){if(dominicana(docs,v))add('eticket','El E-Ticket, el formulario para entrar y salir de República Dominicana','falta',ETICKET);else if(v.nombre)add('pais','Qué pide el país de destino para entrar','revisar')}
 const tr=docs.filter(d=>d.tipo==='traslado');if(tr.length&&v.ida&&v.vuelta&&v.vuelta>v.ida&&!tr.some(d=>/ida y vuelta|round.?trip|llegada y salida/.test(norm(d.texto)))){const s=tr.map(d=>[d.fecha,...(d.fechas||[])].filter(Boolean)),h=f=>s.some(l=>l.some(x=>x>=sig(f,-1)&&x<=sig(f,1)));if(s.every(l=>l.length)&&h(v.ida)!==h(v.vuelta))add('trasl',`Del traslado solo veo ${h(v.ida)?'la ida. Confirmá si incluye la vuelta':'la vuelta. Confirmá si incluye la ida'}`,'revisar')}
 if(v.hotel&&v.ida&&v.vuelta&&v.vuelta>v.ida){const h=docs.filter(d=>d.tipo==='hotel');if(!h.length)add('hotel','Falta el alojamiento: no hay ninguno guardado');
  else{for(const d of h)if(!d.fecha||!d.hasta)add('hf|'+d.id,`${d.titulo||'Un alojamiento'}: completá las fechas de entrada y salida`,'revisar');
   const abierto=h.some(d=>!d.fecha||!d.hasta),libres=[];for(let n=v.ida;n<v.vuelta;n=sig(n,1))if(!h.some(d=>d.fecha&&d.hasta&&d.fecha<=n&&n<d.hasta)&&!docs.some(d=>['vuelo','embarque'].includes(d.tipo)&&d.fecha===n&&d.hora>='18:00'))libres.push(n);
   let i=0;while(i<libres.length){let j=i;while(libres[j+1]===sig(libres[j],1))j++;add('noche|'+libres[i]+libres[j],`Sin alojamiento: ${i===j?'noche del '+lindo(libres[i]):`noches del ${lindo(libres[i])} al ${lindo(sig(libres[j],1))}`}`+(libres[i]===v.ida?'. ¿Viajás esa noche?':''),abierto||libres[i]===v.ida&&i===j?'revisar':'falta');i=j+1}}}
 return r.filter(x=>!v.ignorar?.includes(x.k)).sort((a,b)=>(a.nivel==='revisar')-(b.nivel==='revisar'))}
