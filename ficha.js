// Resume lo ya leído de una reserva y pone nombre a cada parte. Funciones puras: lo que no se lee con claridad queda vacío.
import{norm,TIPOS,eticketDO,tasaLima}from'./buscar.js';
import{copiaWeb}from'./grupos.js';
import{leerPago,cuantos}from'./reservas.js';
const f=s=>s?s.split('-').reverse().join('/'):'',una=(g,fn)=>{for(const d of g){const x=fn(d);if(x)return x}return''};
const PLATA='((?:RD\\$|US\\$|USD|ARS|EUR|\\$|€)\\s?[\\d.,]*\\d)';
export const codigo=d=>{const t=d.texto||'',m=t.match(/(?:c[oó]digo(?: de (?:la )?reserva)?|n[uú]mero de (?:reserva|confirmaci[oó]n)|localizador|confirmaci[oó]n\s+(?=\d)|confirmation\s*(?:#|number|code)?|reserva\s*(?:n[°ºo.]{1,2}|#))\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,})\b/i);return m&&(/\d/.test(m[1])||d.tipo==='vuelo'&&/^[A-Z]{6}$/.test(m[1]))?m[1]:''};
const total=d=>(d.texto||'').match(new RegExp('\\btotal\\b[^\\n\\d$€]{0,160}?'+PLATA,'i'))?.[1]||'';
// Qué es cada papel del grupo, en palabras
export function nombreParte(d){const n=norm(d.texto||''),c=n.slice(0,1200);
 if(d.tipo==='pago'){const p=leerPago(d.texto);return p.no?'Pago rechazado':p.si?'Pago aprobado':'Comprobante de pago'}
 if(d.tipo==='visa'&&eticketDO(d.texto))return copiaWeb(d)?'Copia impresa de la página':'Formulario completo';
 if(d.cod?.tipo==='estacionamiento')return'Código QR para salir';if(d.tipo==='factura')return'Factura';
 if(d.tipo==='hotel'){const conf=/reserva[\s\S]{0,30}confirmad|confirmacion de (?:la )?reserva|booking confirm|reservation confirm/.test(c);if(total(d)&&(conf||/resumen de (?:la reserva|precio)/.test(n)))return'Reserva con el precio';if(conf)return'Reserva confirmada';if(/politicas?|condiciones|terms/.test(c))return'Condiciones';if(codigo(d))return'Reserva';return'Otra hoja del hotel'}
 if(d.tipo==='tasa')return'Comprobante completo';if(d.tipo==='estacionamiento'||d.tipo==='auto')return'Reserva';if(d.tipo==='vuelo')return'Pasaje';if(d.tipo==='traslado')return'Reserva del traslado';return TIPOS[d.tipo]?.n||'Otro papel'}
// Nombre del hotel, tal como figura en sus papeles
const PAL='[A-ZÁÉÍÓÚÑ][\\wáéíóúñü\'’&]*',TIPOH='(?:Resort|RESORT|Hotel|HOTEL|Inn|INN|Suites|SUITES|Hostel|HOSTEL|Apart|APART)',LARGO=new RegExp(`\\b(?:Hotel |HOTEL )?(?:${PAL} ){1,5}${TIPOH}\\b(?: (?:&|and|y|AND|Y) (?:Spa|SPA|Casino|CASINO))?`),CORTO=new RegExp(`\\b(?:Hotel|HOTEL) ${PAL}(?: ${PAL}){0,4}`);
export const nombreHotel=g=>{const h=g.filter(d=>d.tipo==='hotel').map(d=>(d.texto||'').replace(/[^\S\n]+/g,' '));return(una(h,t=>t.match(LARGO)?.[0])||una(h,t=>t.match(CORTO)?.[0])).trim()};
export const detalle=d=>{if(d.tipo==='pago'){const p=leerPago(d.texto);return[p.monto,p.dia].filter(Boolean).join(' · ')}return d.tipo==='hotel'?total(d):d.tipo==='factura'?total(d):''};
export const direccion=d=>[...(d.texto||'').matchAll(/direcci[oó]n\s*:?\s*([^\n]{6,90})/gi)].map(m=>m[1].trim()).find(x=>/\d/.test(x)&&!/@|correo|electr[oó]nic|e-?mail|https?:|^ip\b/i.test(x))||'';
// Lo que el papel dice que hay que hacer, tal cual, separado por momento
export function instrucciones(g){const R=[],pon=(t,x)=>{x=x.replace(/^[,:\s]+|[,\s]+$/g,'');if(x.length>7&&!R.some(r=>r.t===t))R.push({t,x:x[0].toUpperCase()+x.slice(1)+'.'})};for(const d of g){if(!['estacionamiento','traslado'].includes(d.tipo))continue;const t=(d.texto||'').replace(/\s+/g,' ');for(const m of t.matchAll(/\bal (llegar|ingresar|entrar|aterrizar|salir)\b([^.]{8,240})(?:\.|$)/gi))pon('Al '+m[1].toLowerCase(),m[2]);if(d.tipo==='traslado'){const m=t.match(/\b((?:el|tu) (?:chofer|conductor|representante) (?:te |lo |los )?esper[^.]{8,240}?)(?= Tel[eé]fono\b| Emergencias?\b|\.|$)/i);if(m)pon('Dónde te esperan',m[1])}}return R}
export const pinDe=d=>(d.texto||'').match(/(?:c[oó]digo\s+)?\bpin\b(?:\s+(?:de la reserva|code))?\s*:?\s*(\d{4,10})\b/i)?.[1]||'';
// Los datos que se piden en un mostrador
export function resumen(g){const h=g.filter(d=>!['pago','factura','otro'].includes(d.tipo)),d=h[0]||g[0],R=[],pon=(t,v)=>v&&R.push([t,v]);
 const E=una(g,x=>x.tipo==='visa'&&eticketDO(x.texto));if(E){for(const x of E){const q=x.que==='entrada'?'Entrada':'Salida';pon('Código de '+q.toLowerCase(),x.cod);pon(q,[x.vuelo,f(x.fecha)].filter(Boolean).join(', '))}return R}
 const K=g[0].tipo==='tasa'&&tasaLima(g[0].texto);if(K){pon('Vuelo',K.vuelo);pon('Fecha',f(K.fecha));return R}
 if(d.tipo==='traslado'&&new Set(h.map(codigo).filter(Boolean)).size>1){for(const x of [...h].sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')))pon('Reserva del '+(f(x.fecha)||'traslado'),codigo(x))}else pon('Código de reserva',una(h,codigo));
 if(d.tipo==='estacionamiento'){const x=r=>una(h,y=>(y.texto||'').match(r)?.[1]?.trim());pon('Patente',x(/patente\s*:?\s*([A-Z]{2}\s?\d{3}\s?[A-Z]{2}|[A-Z]{3}\s?\d{3})\b/i));const H='\\s*:?\\s*(\\d{1,2}/\\d{1,2}/\\d{4},?\\s+\\d{1,2}:\\d{2})';pon('Desde',x(new RegExp('desde'+H,'i')));pon('Hasta',x(new RegExp('hasta'+H,'i')));pon('Tolerancia',x(/tolerancia\s*:\s*([^\n.]{4,60})/i))}
 if(d.tipo==='hotel'){pon('PIN de la reserva',una(h,pinDe));pon('Dirección',una(h,direccion));pon('Entrada',f(una(h,x=>x.fecha)));pon('Salida',f(una(h,x=>x.hasta)));const n=una(h,cuantos);pon('Personas',n?String(n):'');pon('Precio total',una(h,total))}
 const p=g.filter(x=>x.tipo==='pago').map(x=>leerPago(x.texto)).filter(x=>x.si&&x.monto);pon(p.length>1?'Pagos aprobados':'Pago aprobado',p.map(x=>x.monto).join(' y '));return R}
// Se abre la ficha antes que el papel cuando hay algo para elegir. Embarque y documentos se abren directo
export const conFicha=g=>['hotel','tasa','traslado'].includes(g[0].tipo)||g[0].tipo==='visa'&&!!eticketDO(g[0].texto)||g.length>1&&g.some(d=>['hotel','traslado','estacionamiento','vuelo','auto'].includes(d.tipo));
