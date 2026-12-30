// Compara lo guardado con el viaje que confirmó la persona. Funciones puras, sin red.
// No afirma requisitos migratorios: solo marca huecos y manda a la fuente oficial.
import{iso,mas,mrz,nombra,norm,persona,eticketDO,tasaLima}from'./buscar.js';
import{cuentaHotel,dicho,cuantos,leerPago,deReserva,empresa,tramos,destino,vuelosDe,conexionesLima}from'./reservas.js';
const F=s=>new Date(s+'T12:00'),lindo=s=>F(s).toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'}).replace(/,/g,''),sig=(s,n)=>iso(mas(F(s),n));
export const OFICIAL='https://www.argentina.gob.ar/interior/migraciones';
export function proponer(docs,yo){let g=[...new Set([yo,...docs.filter(d=>!d.foto).map(d=>d.de)])].filter(persona);const pal=s=>norm(s).split(/\s+/);g=g.filter(x=>!g.some(y=>y!==x&&pal(y).length>pal(x).length&&pal(x).every(w=>pal(y).includes(w))));const jefe=g.find(x=>pal(yo).every(w=>pal(x).includes(w)))||yo||g[0]||'';g.sort((a,b)=>(b===jefe)-(a===jefe));const v=docs.filter(d=>!d.foto&&['vuelo','embarque'].includes(d.tipo)).flatMap(d=>d.fechas?.length?d.fechas:[d.fecha]).filter(Boolean).sort(),h=docs.filter(d=>!d.foto&&d.tipo==='hotel').flatMap(d=>[d.fecha,d.hasta]).filter(Boolean).sort(),t=v.length>1&&v[0]!==v.at(-1)?v:[...v,...h].sort();
 const dd=docs.filter(d=>!d.foto),x=destino(dd),mes=t[0]?F(t[0]).toLocaleDateString('es-AR',{month:'long',year:'numeric'}).replace(' de ',' '):'',men=g.filter(p=>dd.some(d=>d.de===p&&d.nac&&['pasaporte','dni','menor'].includes(d.tipo)&&t[0]&&F(d.nac).setFullYear(F(d.nac).getFullYear()+18)>+F(t[0])));
 return{nombre:x?x+(mes?', '+mes:''):'',anfitrion:jefe,menores:men,aparte:{},viajeros:g,ida:t[0]||'',vuelta:t.length>1?t.at(-1):'',avion:true,exterior:true,hotel:true,seguro:true,ignorar:[]}}
// En un pasaje el nombre puede venir recortado: también vale el número del pasaporte guardado
const nums=new WeakMap,numero=d=>{if(!nums.has(d))nums.set(d,mrz(d.texto,new Date)?.num||'');return nums.get(d)};
export const figura=(d,p,docs)=>nombra(d.texto,p)||docs.some(x=>x.tipo==='pasaporte'&&x.de===p&&x!==d&&numero(x).length>6&&(d.texto||'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').split(' ').includes(numero(x)));
const reserva=d=>[...norm(d.texto).matchAll(/(?:reserva|localizador|pnr|booking(?: code)?)\W{0,30}([a-z0-9]{6})\b/g)].map(m=>m[1]);
// Papeles con fecha anterior al viaje son de otro viaje y no cuentan
const SIEMPRE=['pasaporte','dni','menor','otro','pago'];
export const alDia=(d,v)=>{if(d.ok||!v.ida||SIEMPRE.includes(d.tipo))return true;const x=[d.fecha,d.hasta,...(d.fechas||[])].filter(Boolean);return!x.length||x.some(z=>z>=sig(v.ida,-3))};
// El seguro que mandó alguien del viaje se muestra aunque su fecha no cierre: esconderlo hace parecer que no mandó nada
export const delViaje=(d,v)=>alDia(d,v)||d.tipo==='seguro'&&!!d.de&&gentes(v).includes(d.de),
 // Con una sola fecha no se sabe si es el inicio o el final: vale como lo presentado, con una aclaración a la vista. Si dice desde y hasta y ya terminó, sigue faltando
 presentado=(d,v)=>d.tipo==='seguro'&&!!d.de&&!alDia(d,v)&&new Set([d.fecha,d.hasta,...(d.fechas||[])].filter(Boolean)).size<2,
 tapado=(d,v,l)=>d.tipo==='seguro'&&!alDia(d,v)&&l.some(x=>x!==d&&x.tipo==='seguro'&&!x.foto&&x.de===d.de&&alDia(x,v));
export const ETICKET='https://eticket.migracion.gob.do/';
export const dominicana=(docs,v)=>/punta cana|dominicana|bavaro/.test(norm(v.nombre+' '+docs.filter(d=>d.tipo==='hotel').map(d=>d.texto).join(' ')));
const COMUN=['hotel','traslado','auto','estacionamiento','entrada','pago','factura','tasa'];
// Lo que alguien compró por su cuenta: no se reclama ni se cuenta en las reservas del grupo
export const aparte=(v,p,k)=>!!v?.aparte?.[p]?.includes(k);
const van=(v,k)=>v.viajeros.filter(p=>!aparte(v,p,k));
// En el traslado puede ir gente que no es del grupo: cuenta como pasajero y no se le reclama ningún papel
export const enTraslado=v=>[...van(v,'traslado').map(n=>({n})),...(v.soloTraslado||[])];
// Lo que es de quien viaja por su cuenta: se guarda y se muestra, pero no se mezcla con las reservas del grupo
const CLASE={vuelo:'vuelo',embarque:'vuelo',tasa:'vuelo',visa:'vuelo',estacionamiento:'vuelo',auto:'vuelo',hotel:'hotel',seguro:'seguro'},TODO=['vuelo','hotel','seguro','papeles'];
const apartado=d=>d.aj&&d.aj!=='-'?d.aj.split('|'):null,PERSONAL=['pasaporte','dni','menor','seguro'];
export const ajeno=(d,v)=>{const k=CLASE[d.tipo],E=(v?.soloTraslado||[]).map(x=>x.n),si=k?van(v,k):[],X=apartado(d);if(d.aj==='-')return false;// se pasó a mano a lo del grupo
 if(d.tipo==='traslado')return!!X&&X.every(p=>aparte(v,p,'traslado'));// lo comparten
 if(PERSONAL.includes(d.tipo)&&v?.viajeros.includes(d.de)&&!(d.tipo==='seguro'&&aparte(v,d.de,'seguro')))return false;if(X?.some(p=>E.includes(p)||aparte(v,p,'vuelo')&&van(v,'vuelo').length)||E.includes(d.de))return true;if(!k||!si.length)return false;const no=[...v.viajeros.filter(p=>aparte(v,p,k)),...E];if(d.de)return no.includes(d.de);return no.some(p=>nombra(d.texto,p))&&!si.some(p=>nombra(d.texto,p))};
// De quién es un papel: lo que se eligió al importarlo, el nombre asignado o, si no hay, el que figura
export const esDe=(d,p)=>{const X=apartado(d);return X&&!X.includes(p)?false:X&&!X.includes(d.de)?true:d.de?d.de===p:nombra(d.texto,p)};
export const gentes=v=>[...v.viajeros,...(v.soloTraslado||[]).map(x=>x.n).filter(n=>!v.viajeros.includes(n))];
// El viaje visto con los que solo comparten el traslado como uno más, con todo lo suyo aparte
export const conTodos=v=>({...v,viajeros:gentes(v),aparte:{...v.aparte,...Object.fromEntries((v.soloTraslado||[]).filter(x=>!v.viajeros.includes(x.n)).map(x=>[x.n,TODO]))},soloTraslado:[]});
// Papeles que ve cada uno cuando se comparte solo lo suyo: nada de lo que el grupo compró sin él
export function parte(todos,v0,p){const v=conTodos(v0),k=carpeta(todos,{...v,anfitrion:p},p),A=TODO.some(x=>aparte(v,p,x));return[...k.propios,...k.comun.filter(d=>!A?!ajeno(d,v0):d.tipo==='traslado'&&!aparte(v,p,'traslado')||CLASE[d.tipo]&&(aparte(v,p,CLASE[d.tipo])?esDe(d,p):!ajeno(d,v0))||!!d.aj&&esDe(d,p))]}
// El viaje de quienes vuelan con otra reserva, armado como uno propio. Quien va en los dos figura en los dos. Null si vuelan todos juntos
export function otrosDe(v){if(!v||v.unico)return null;const t=conTodos(v),A=p=>aparte(t,p,'vuelo'),G=[...t.viajeros.filter(p=>A(p)&&!v.viajeros.includes(p)),...v.viajeros.filter(A)],o=v.otros||{};if(!G.length||G.length===t.viajeros.length)return null;const T=p=>aparte(t,p,'traslado');
 return{nombre:v.nombre,ida:v.ida,vuelta:v.vuelta,avion:v.avion,exterior:v.exterior,hotel:v.hotel,seguro:v.seguro,viajeros:G,anfitrion:G[0],menores:(v.menores||[]).filter(p=>G.includes(p)),aparte:Object.fromEntries(G.filter(T).map(p=>[p,['traslado']])),soloTraslado:t.viajeros.filter(p=>!G.includes(p)&&!T(p)).map(n=>({n})),ignorar:o.ignorar||[],listo:o.listo||[],pagoHotel:o.pagoHotel||[],resueltos:o.resueltos||[],pinHotel:o.pinHotel||v.tramite?.['*']?.pin||'',tramite:v.tramite||{}}}
// Sus papeles: los de cada uno, lo que comparten y todo lo que quedó apartado
export const papelesOtros=(todos,v,G)=>{const s=new Set(G.flatMap(p=>parte(todos,v,p)));return todos.filter(d=>s.has(d)||ajeno(d,v))};
// Qué lleva cada uno por su cuenta y qué va con el grupo
export function porSuCuenta(todos,v0){if(!v0)return[];const v=conTodos(v0),docs=todos.filter(d=>!d.foto&&delViaje(d,v)),rd=v.exterior&&dominicana(docs,v),lima=docs.some(d=>d.tipo==='tasa')||conexionesLima(docs).length;
 return v.viajeros.map(p=>{const A=k=>aparte(v,p,k),l=[];if(A('vuelo')||A('papeles'))l.push(v.exterior?'Pasaporte vigente':'Documento');if(A('vuelo')){l.push('Pasaje y tarjetas de embarque');if(rd)l.push('E-Ticket dominicano propio, de entrada y de salida');if(lima)l.push('Tasa de Lima, si hace conexión ahí')}if(A('hotel'))l.push('Reserva del hotel');if(v.seguro&&A('seguro'))l.push('Seguro médico');if(A('traslado'))l.push('Traslado');
  const T=k=>docs.some(d=>d.tipo===k),con=[!A('hotel')&&T('hotel')&&'hotel',!A('seguro')&&T('seguro')&&'seguro médico',!A('traslado')&&T('traslado')&&'traslado'].filter(Boolean);return{p,l,con}}).filter(x=>x.l.length&&v.viajeros.some(q=>!aparte(v,q,'vuelo')))}
// Una reserva sin nombres alcanza a todos los de esa compra cuando la cantidad coincide justo
export const cubre=(d,v)=>d.tipo==='vuelo'&&cuantos(d)>1&&cuantos(d)===van(v,'vuelo').length&&!van(v,'vuelo').some((p,i,l)=>nombra(d.texto,p)&&l.filter(q=>nombra(d.texto,q)).length>1);
// Carpeta de cada viajero. El anfitrión suma lo común y las tarjetas de embarque de todos.
export function carpeta(todos,v,p){const docs=todos.filter(d=>!d.foto&&delViaje(d,v)&&!tapado(d,v,todos)&&(!ajeno(d,v)||esDe(d,p))),es=d=>COMUN.includes(d.tipo)||!d.de&&!v.viajeros.some(x=>figura(d,x,docs)),propios=docs.filter(d=>!es(d)&&(d.de===p||!['pasaporte','dni'].includes(d.tipo)&&!(d.tipo==='menor'&&d.de)&&figura(d,p,docs)||cubre(d,v)&&!aparte(v,p,'vuelo'))),host=p===v.anfitrion;
 const PRI=['pasaporte','dni','menor','visa','embarque','vuelo','seguro'],pr=d=>(PRI.indexOf(d.tipo)+1)||99;propios.sort((a,b)=>pr(a)-pr(b));
 return{propios,comun:host?docs.filter(es):[],embarques:host?docs.filter(d=>d.tipo==='embarque'&&!es(d)&&!propios.includes(d)):[]}}
export const deQuien=(x,p)=>x.t.startsWith(p+':')||x.t.startsWith(p+' es menor');
// Qué vuelo es una tarjeta de embarque: manda su código; si no tiene, lo que dice el papel
const plano=s=>(s||'').toUpperCase().replace(/([A-Z\d]{2})[ -]?0*(\d{3,4})\b/g,'$1$2'),lleva=(d,n)=>plano(d.cod?.titulo&&(d.paginas||1)<2?d.cod.titulo:(d.texto||'')+' '+(d.cod?.titulo||'')).includes(plano(n));
// Lo que falta, por documento: una sola línea por papel y adentro a quién le falta. El trámite que alcanza a todos aparece una vez
const NOMBRE={id:'Documento de identidad',pas:'Pasaporte',ven:'Documento que vence antes de volver',ven6:'Pasaporte con menos de 6 meses',venc:'Vencimiento del documento',menor:'Partida o libreta de familia',vuelo:'Pasaje',ida:'Pasaje de ida',vuelta:'Pasaje de vuelta',emb:'Tarjeta de embarque',seg:'Seguro o asistencia',segv:'Seguro por confirmar',segf:'Seguro más corto que el viaje',eticket:'E-Ticket dominicano',etq:'E-Ticket, la otra mitad',pais:'Lo que pide el país de destino',trasl:'Traslado',tv:'Fecha del traslado',tuua:'Tasa de conexión en Lima',hv:'Fechas del hotel',hf:'Fechas del hotel',est:'Estacionamiento',pagno:'Pago rechazado',saldo:'Saldo del hotel',anti:'Anticipo del hotel',hotel:'Alojamiento',noche:'Noche sin alojamiento',cant:'Cantidad de personas'};
export function porDocumento(l,docs,v){const m=new Map;for(const x of l){const c=x.k.split('|')[0],q=v.viajeros.find(p=>x.t.startsWith(p+':')||x.t.startsWith(p+' es menor'))||'',f=c==='emb'?x.k.slice(-10):'',vu=c==='emb'?x.t.match(/ en el (\w+), ([\d:]+)\./):null,b=c==='etp'?'eticket':c,k=q?`${b}|${vu?.[1]||''}${f}|${x.nivel}`:x.k;if(!m.has(k))m.set(k,{k,b,f,vu,nivel:x.nivel,n:NOMBRE[b]||'Para mirar',l:[]});m.get(k).l.push({...x,q,d:(z=>z[0].toUpperCase()+z.slice(1))(q&&x.t.startsWith(q+':')?x.t.slice(q.length+1).trim():x.t)})}
 const T=g=>g.f+(g.vu?.[2]||''),O=[...m.values()],e=O.filter(g=>g.b==='emb').sort((a,b)=>T(a).localeCompare(T(b)));return O.map(g=>g.b==='emb'?e.shift():g).sort((a,b)=>(a.nivel==='revisar')-(b.nivel==='revisar')).map(g=>{const ps=[...new Set(g.l.map(x=>x.q).filter(Boolean))],todos=ps.length===v.viajeros.length&&ps.length>1;
  // Un mismo pasaje para todos: el check-in se hace una sola vez
  const R=g.b==='emb'&&ps.length>1?docs.filter(d=>d.tipo==='vuelo'&&(cubre(d,v)||ps.every(p=>figura(d,p,docs)))):[];
  return{...g,ps,sub:[g.f?`Vuelo ${g.vu?g.vu[1]+', ':'del '}${lindo(g.f)}${g.vu?' '+g.vu[2]:''}`:'',ps.length?todos?`Falta a los ${ps.length}`:'Falta a '+(ps.length>1?`${ps.length} de ${v.viajeros.length}`:ps[0]):g.b==='eticket'?'Uno solo para todos':''].filter(Boolean).join('. '),junto:g.b==='eticket'?'Se completa una sola vez para toda la familia, hasta 7 personas.':R.length?'Van en la misma reserva: se hace una sola vez para todos.':'',igual:g.b==='emb'||g.l.every(x=>x.d===g.l[0].d)}})}
// Tasas de Lima: por cada conexión, cuántas se pagaron. El mismo comprobante puede estar en PDF y en imágenes: no se suma dos veces
export function tasas(todos,v){const D=todos.filter(d=>!d.foto&&delViaje(d,v)&&!ajeno(d,v)),P=D.filter(d=>d.tipo==='tasa').map(d=>({d,...tasaLima(d.texto)})),n=van(v,'vuelo').length,C=conexionesLima(D);return C.map(x=>{const l=P.filter(p=>C.some(c=>c.num===p.vuelo)?p.vuelo===x.num&&(!p.fecha||p.fecha===x.sale):p.fecha===x.sale);return{...x,n,hay:Math.min(n,Math.max(0,l.filter(p=>p.n<2).length,...l.map(p=>p.n))),docs:l.map(p=>p.d)}})}
export function faltantes(todos,v,hoy){
 if(!v)return[];const docs=todos.filter(d=>!d.foto&&delViaje(d,v)&&!ajeno(d,v)),r=[],add=(k,t,nivel='falta',link)=>r.push({k,t,nivel,link});
 const de=(p,ts)=>docs.filter(d=>ts.includes(d.tipo)&&(d.de===p||figura(d,p,docs)||cubre(d,v)&&!aparte(v,p,'vuelo'))),dice=d=>v.viajeros.filter(p=>d.de===p||figura(d,p,docs)),
  // La misma reserva sin nombres no cuenta si otro papel ya dice quiénes van en ella
  sabida=d=>d.tipo==='vuelo'&&dice(d).length<2&&docs.some(x=>x!==d&&x.tipo==='vuelo'&&dice(x).length>1&&reserva(x).some(c=>reserva(d).includes(c))),sinNombre=ts=>docs.some(d=>ts.includes(d.tipo)&&!dice(d).length&&!sabida(d)),nombrado=docs.some(d=>d.tipo==='vuelo'&&dice(d).length);
 const cerca=(d,f)=>[d.fecha,...(d.fechas||[])].some(x=>x&&x>=sig(f,-1)&&x<=sig(f,1));
 const T=tramos(docs),vg=van(v,'vuelo'),
 // Reserva para varios que no dice los nombres y no alcanza para todos: una sola pregunta, no un reclamo por persona
  corta=docs.some(d=>d.tipo==='vuelo'&&cuantos(d)>1&&cuantos(d)<vg.length&&dice(d).length<2&&!sabida(d));
 for(const p of v.viajeros){const AP=k=>aparte(v,p,k);if(!AP('papeles')){
  const id=docs.filter(d=>['pasaporte','dni'].includes(d.tipo)&&d.de===p),pas=id.filter(d=>d.tipo==='pasaporte');
  if(!id.length){if(!AP('vuelo'))add('id|'+p,`${p}: falta el documento de identidad`)}
  else if(v.exterior&&!pas.length&&!AP('vuelo'))add('pas|'+p,`${p}: hay DNI pero no pasaporte. Confirmá cuál te pide el destino`,'revisar',OFICIAL);
  const ven=(pas.length?pas:id).map(d=>d.vence).filter(Boolean).sort().at(-1),fin=v.vuelta||v.ida||iso(hoy);
  if(ven&&ven<fin)add('ven|'+p+ven,`${p}: su documento vence el ${lindo(ven)}, antes de terminar el viaje`);
  else if(ven&&v.exterior&&ven<sig(fin,183))add('ven6|'+p+ven,`${p}: su documento vence menos de 6 meses después del viaje. Consultá qué pide el destino`,'revisar',OFICIAL);
  else if(id.length&&!ven)add('venc|'+p,`${p}: no pude leer cuándo vence su documento. Completalo`,'revisar');
  const nac=id.map(d=>d.nac).find(Boolean);if(v.exterior&&(v.menores?.includes(p)||nac&&v.ida)){const m=nac?F(nac):null;m?.setFullYear(m.getFullYear()+18);if(v.menores?.includes(p)||v.ida<iso(m)){if(!de(p,['menor']).length)add('menor|'+p,`${p} es menor: falta la partida, la libreta de familia u otra prueba del vínculo`)}}}
  if(v.avion&&!AP('vuelo')){const a=de(p,['vuelo','embarque']),s=sinNombre(['vuelo','embarque']);
   if(!a.length&&corta){}else if(!a.length)add('vuelo|'+p,s?`${p}: no lo encontré en ningún pasaje, y hay uno sin nombre`:nombrado?`${p}: no figura en el pasaje que guardaste. Si va en otra reserva, importala`:`${p}: falta el pasaje`,s?'revisar':'falta');
   else for(const[c,f]of[['ida',v.ida],['vuelta',v.vuelta]])if(f&&!a.some(d=>cerca(d,f)))add(c+'|'+p,`${p}: no encontré el pasaje de ${c}, cerca del ${lindo(f)}`);
   const en=[...new Set(a.flatMap(d=>d.fechas?.length?d.fechas:[d.fecha]))].filter(f=>f&&f>=iso(hoy)&&f<=sig(iso(hoy),2)&&a.some(d=>d.tipo==='vuelo'&&(d.fecha===f||d.fechas?.includes(f))));
   // Con escala hay una tarjeta por vuelo, aunque salgan el mismo día. Si no se leen los vuelos, se controla por fecha
   const E=a.filter(d=>d.tipo==='embarque'),V=[...new Map(a.filter(d=>d.tipo==='vuelo').flatMap(d=>vuelosDe(d.texto)).map(x=>[x.num+x.sale,x])).values()].sort((x,y)=>(x.sale+x.hs).localeCompare(y.sale+y.hs));
   for(const f of en){const ya=f<=sig(iso(hoy),1),L=V.filter(x=>x.sale===f),del=E.filter(d=>d.fecha===f||d.fechas?.includes(f)),ns=d=>L.filter(x=>lleva(d,x.num)),libres=del.filter(d=>!ns(d).length).length;let quedan=libres;if(V.length&&!L.length)continue;// ese día solo se llega
    if(v.ignorar?.includes('emb|'+p+f))continue;
    const pide=(k,q)=>add(k,`${p}: vuela el ${lindo(f)}${q}. ${ya?'Falta':'Ya puede estar abierto el check-in: falta'} la tarjeta de embarque`,ya?'falta':'revisar');
    if(!L.length){if(!del.length)pide('emb|'+p+f,'')}else if(L.length>1||!del.length) for(const x of L)if(!del.some(d=>lleva(d,x.num))){if(quedan>0)quedan--;else pide(`emb|${p}|${x.num}|${f}`,` en el ${x.num}, ${x.hs}`)}}}
  if(v.seguro&&!AP('seguro')){const a=de(p,['seguro']),s=sinNombre(['seguro']);if(!a.length)add('seg|'+p,s?`${p}: no aparece en el seguro que guardaste. Confirmá si lo incluye`:`${p}: falta el seguro o la asistencia`,s?'revisar':'falta');
   else if(!a.some(d=>alDia(d,v)||presentado(d,v))){const u=a.map(d=>d.hasta||d.fecha).filter(Boolean).sort().at(-1);add('segv|'+p,`${p}: lo que mandó dice ${u.split('-').reverse().join('/')}. Falta confirmar que cubra este viaje`,'revisar')}
   else{const h=a.filter(d=>alDia(d,v)).map(d=>d.hasta).filter(Boolean).sort().at(-1);const fin=AP('vuelo')?'':[v.vuelta,T?.fin].filter(Boolean).sort().at(-1);if(h&&fin&&h<fin)add('segf|'+p,`${p}: el seguro termina el ${lindo(h)} y ${T?.fin===fin?'el último vuelo es':'la vuelta es'} el ${lindo(fin)}`,'revisar')}}}
 if(v.exterior&&!docs.some(d=>d.tipo==='visa')){if(dominicana(docs,v))add('eticket','El E-Ticket, el formulario para entrar y salir de República Dominicana','falta',ETICKET);else if(v.nombre)add('pais','Qué pide el país de destino para entrar','revisar')}
 {const e=docs.filter(d=>d.tipo==='visa'&&eticketDO(d.texto));if(e.length){for(const p of v.viajeros)if(!aparte(v,p,'papeles')&&!aparte(v,p,'vuelo')&&!e.some(d=>figura(d,p,docs)))add('etp|'+p,`${p}: no figura en el E-Ticket que guardaste. Necesita el suyo`,'falta',ETICKET);for(const q of['entrada','salida'])if(!e.some(d=>eticketDO(d.texto).some(x=>x.que===q)))add('etq|'+q,`El E-Ticket de ${q} de República Dominicana. Guardaste solo el otro`,'falta',ETICKET)}}
 const tr=docs.filter(d=>d.tipo==='traslado');if(tr.length&&v.ida&&v.vuelta&&v.vuelta>v.ida&&!tr.some(d=>/ida y vuelta|round.?trip|llegada y salida/.test(norm(d.texto)))){const s=tr.map(d=>[d.fecha,...(d.fechas||[])].filter(Boolean)),h=f=>s.some(l=>l.some(x=>x>=sig(f,-1)&&x<=sig(f,1)));if(s.every(l=>l.length)&&h(v.ida)!==h(v.vuelta))add('trasl',`Del traslado solo veo ${h(v.ida)?'la ida. Confirmá si incluye la vuelta':'la vuelta. Confirmá si incluye la ida'}`,'revisar')}
 // Cantidad de personas de cada reserva contra las que van en esa compra
 const cont=(tipo,k,n)=>{const m=new Map;for(const d of docs.filter(d=>d.tipo===tipo)){const c=cuantos(d);if(!c)continue;const q=tipo==='vuelo'?(norm(d.texto).match(/(?:reserva|localizador|pnr|booking(?: code)?)\W{0,8}([a-z0-9]{6})\b/)||[])[1]||'':'';m.set(q,Math.max(m.get(q)||0,c))}if(!m.size)return;const hay=[...m.values()].reduce((a,b)=>a+b,0),son=k==='traslado'?enTraslado(v).length:van(v,k).length;
  if(hay<son)add(`cant|${tipo}|${hay}-${son}`,`${n} es para ${hay} y en el viaje van ${son} con esa compra. Si alguien lo compró aparte, marcalo en “Editar viaje”`,tipo==='vuelo'?'falta':'revisar');else if(hay>son)add(`cant|${tipo}|${hay}-${son}`,`${n} es para ${hay} y cargaste ${son}. ¿Viaja alguien más? ${k==='traslado'?'Si solo comparte el traslado, anotalo en “Editar viaje”':'Podés sumarlo al viaje'}`,'revisar')};
 const K=tasas(docs,v),algo=docs.some(d=>d.tipo==='tasa');if(K.length&&(algo||!v.ignorar?.includes('tuua')))for(const x of K.filter(x=>x.hay<x.n&&x.sale>=iso(hoy)))add('tuua|'+x.num,`${x.hay?`Tenés ${x.hay} de ${x.n} pagos`:`Falta pagar la de los ${x.n}`} para el ${x.num} del ${lindo(x.sale)}, ${x.hs}`,algo?'falta':'revisar');
 if(!K.length&&!algo&&docs.some(d=>['vuelo','embarque'].includes(d.tipo)&&/\blima\b|\blim\b/.test(norm(d.texto)))&&!/\blima\b|\bperu\b/.test(norm(v.nombre)))add('tuua','La escala en Lima tiene una tasa de conexión que suele no estar en el pasaje','revisar');
 if(v.avion&&!r.some(x=>x.k.startsWith('vuelo|')))cont('vuelo','vuelo','La reserva de vuelo');if(v.hotel)cont('hotel','hotel','El hotel');cont('traslado','traslado','El traslado');
 // Hotel y traslado contra las fechas de los vuelos
 if(T){const h=docs.filter(d=>d.tipo==='hotel'&&d.fecha&&d.hasta);if(h.length){const a=h.map(d=>d.fecha).sort()[0],z=h.map(d=>d.hasta).sort().at(-1);if(a!==T.llega&&a!==sig(T.llega,1))add('hv|'+a+T.llega,`El hotel empieza el ${lindo(a)} y el vuelo de ida es el ${lindo(T.llega)}`,'revisar');if(z!==T.vuelve&&z!==sig(T.vuelve,-1))add('hv|'+z+T.vuelve,`El hotel termina el ${lindo(z)} y el vuelo de vuelta es el ${lindo(T.vuelve)}`,'revisar')}
  for(const d of docs.filter(d=>d.tipo==='traslado')){const x=[d.fecha,...(d.fechas||[])].filter(Boolean);if(x.length&&!x.some(y=>[T.llega,sig(T.llega,1),T.vuelve,sig(T.vuelve,-1)].includes(y)))add('tv|'+x[0],`El traslado es el ${lindo(x[0])} y ese día no llegás ni salís`,'revisar')}}
 // El auto queda estacionado hasta que vuelven
 {const e=docs.filter(d=>d.tipo==='estacionamiento'&&d.hasta).map(d=>d.hasta).sort().at(-1),fin=T?.fin||v.vuelta;if(e&&fin&&e<fin)add('est|'+e,`El estacionamiento termina el ${lindo(e)} y volvés el ${lindo(fin)}`,'revisar')}
 // Pagos: rechazados sin otro aprobado, y anticipos sin comprobante
 const pg=docs.filter(d=>d.tipo==='pago').map(d=>leerPago(d.texto));for(const x of pg.filter(x=>x.no))if(!pg.some(y=>y.si&&empresa(y.donde)===empresa(x.donde))&&!r.some(y=>y.k==='pagno|'+empresa(x.donde)))add('pagno|'+empresa(x.donde),`Un pago${x.donde?' en '+x.donde:''} fue rechazado y no veo otro aprobado`);
 for(const d of docs.filter(d=>d.tipo==='hotel'))if(/prepago|(pago|deposito) de la primera noche|pago (del|de un) \d+ ?%|deposito requerido/.test(norm(d.texto))){const ok=docs.some(p=>p.tipo==='pago'&&deReserva(p,d)),ct=ok&&cuentaHotel(d,docs,v);if(ct?.salda)continue;if(ct){if(!r.some(x=>x.k.startsWith('saldo|')))add('saldo|'+d.id,`Falta pagar ${ct.falta}${ct.como.length?', '+dicho(ct.como):''}`,'revisar');continue}const tot=(d.texto.match(/total[^\n:]{0,30}:\s*((?:USD|US\$|RD\$|\$|€)\s?[\d.,]*\d)/i)||[])[1];add((ok?'saldo|':'anti|')+d.id,ok?d.ia?.falta?`El hotel tiene pagado el anticipo. Falta pagar: ${d.ia.falta}${d.ia.como?`. Cómo: ${d.ia.como}`:''}`:`El hotel tiene pagado el anticipo. Confirmá cuánto falta y cómo se paga${tot?`: el total es ${tot}`:''}`:'El hotel pide un pago por adelantado y no veo el comprobante','revisar')}
 if(v.hotel&&van(v,'hotel').length&&v.ida&&v.vuelta&&v.vuelta>v.ida){const h=docs.filter(d=>d.tipo==='hotel');if(!h.length)add('hotel','El alojamiento: no hay ninguno guardado');
  else{for(const d of h)if(!d.fecha||!d.hasta)add('hf|'+d.id,`${d.titulo||'Un alojamiento'}: completá las fechas de entrada y salida`,'revisar');
   const abierto=h.some(d=>!d.fecha||!d.hasta),libres=[];for(let n=T&&T.llega>v.ida?T.llega:v.ida;n<(T&&T.vuelve<v.vuelta?T.vuelve:v.vuelta);n=sig(n,1))if(!h.some(d=>d.fecha&&d.hasta&&d.fecha<=n&&n<d.hasta)&&!docs.some(d=>['vuelo','embarque'].includes(d.tipo)&&d.fecha===n&&d.hora>='18:00'))libres.push(n);
   let i=0;while(i<libres.length){let j=i;while(libres[j+1]===sig(libres[j],1))j++;add('noche|'+libres[i]+libres[j],`Sin alojamiento: ${i===j?'noche del '+lindo(libres[i]):`noches del ${lindo(libres[i])} al ${lindo(sig(libres[j],1))}`}`+(libres[i]===v.ida?'. ¿Viajás esa noche?':''),abierto||libres[i]===v.ida&&i===j?'revisar':'falta');i=j+1}}}
 return r.filter(x=>!v.ignorar?.includes(x.k)).sort((a,b)=>(a.nivel==='revisar')-(b.nivel==='revisar'))}

// Lo que sí coincide, para dar tranquilidad
export function coincide(todos,v){const docs=todos.filter(d=>!d.foto&&delViaje(d,v)&&!ajeno(d,v)),T=tramos(docs),h=docs.filter(d=>d.tipo==='hotel'&&d.fecha&&d.hasta),r=[],a=h.map(d=>d.fecha).sort()[0],z=h.map(d=>d.hasta).sort().at(-1);if(T&&h.length&&(a===T.llega||a===sig(T.llega,1))&&(z===T.vuelve||z===sig(T.vuelve,-1)))r.push('El hotel coincide con tus vuelos.');const n=van(v,'vuelo').length;if(n&&docs.some(d=>cubre(d,v)))r.push(`El vuelo es para ${n}, los mismos que van en tu compra.`);if(h.some(d=>docs.some(p=>p.tipo==='pago'&&deReserva(p,d))))r.push('Hay un pago aprobado del hotel.');{const e=docs.filter(d=>d.tipo==='estacionamiento'&&d.fecha&&d.hasta),i=T?.sale||v.ida,z=T?.fin||v.vuelta;if(i&&z&&e.some(d=>d.fecha<=i&&d.hasta>=z))r.push('El estacionamiento cubre desde que salen hasta que vuelven.')}return r}
