// Buscador y reconocimiento locales: funciones puras, sin red.
import{leerPago}from'./reservas.js';
import{vouchers}from'./asistencia.js';
export const TIPOS={
 embarque:{n:'Tarjeta de embarque',q:['embarque','boarding','boleto','abordar','abordaje','puerta','gate'],d:[/tarjeta de embarque/,/boarding\s?pass/,/hora de embarque|boarding time/,/\bgate\b|\bpuerta\b/]},
 vuelo:{n:'Pasaje o reserva de vuelo',q:['vuelo','pasaje','aereo','ticket','avion','aerolinea'],d:[/e-?ticket|billete electronico|itinerario/,/\bvuelo\b|\bflight\b/,/aerol[i]neas|airlines/]},
 pasaporte:{n:'Pasaporte',q:['pasaporte','passport','migraciones','inmigracion'],d:[/pasaporte|passport/,/p<[a-z]{3}/]},
 dni:{n:'DNI o cédula',q:['dni','documento','identidad','cedula'],d:[/documento nacional de identidad/,/\bdni\b/,/cedula de identidad/]},
 hotel:{n:'Hotel o alojamiento',q:['hotel','alojamiento','hospedaje','airbnb','hostel','recepcion','departamento'],d:[/\bhotel\b|hostel|airbnb|alojamiento/,/check.?in.*check.?out/s,/habitacion|\broom\b/]},
 traslado:{n:'Traslado',q:['traslado','transfer','remis','taxi','chofer','micro','bus','tren'],d:[/traslado|transfer/,/pick.?up|chofer|driver/]},
 seguro:{n:'Seguro o asistencia',q:['seguro','asistencia','medico','doctor','hospital','clinica','poliza'],d:[/asistencia al viajero|travel assistance|assist/,/poliza|\bseguro\b|insurance/,/cobertura|coverage/]},
 auto:{n:'Alquiler de auto',q:['auto','coche','alquiler','rentadora','rental'],d:[/alquiler de (auto|coche|vehiculo)|car rental|rent a car/]},
 estacionamiento:{n:'Estacionamiento',q:['estacionamiento','parking','cochera','garage','garaje','patente'],d:[/estacionamiento|parking|cochera/]},
 menor:{n:'Partida o autorización de menor',q:['partida','nacimiento','autorizacion','menor','permiso'],d:[/partida de nacimiento|acta de nacimiento/,/autorizacion de viaje|menor(es)? de edad/]},
 visa:{n:'Visa, E-Ticket o permiso de ingreso',q:['visa','esta','eta','visado','eticket','migracion','formulario'],d:[/\bvisa(do)?\b/,/travel authorization/]},
 entrada:{n:'Entrada',q:['entrada','museo','excursion','show','recital','parque'],d:[/entrada general|admission|admit one/,/excursion|museo|\btour\b/]},
 tasa:{n:'Tasa de aeropuerto',q:['tasa','tuua','peru','lima'],d:[/\btuua\b/]},
 pago:{n:'Comprobante de pago',q:['pago','pagado','comprobante','transferencia','cobro'],d:[/transaccion|comprobante de pago/]},
 factura:{n:'Factura',q:['factura','recibo'],d:[/\bfactura\b|invoice/,/recibo|comprobante de pago/]},
 otro:{n:'Otro papel',q:[],d:[]}};
export const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const mas=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const MES=['ene|jan|enero|january','feb|febrero|february','mar|marzo|march','abr|apr|abril|april','may|mayo','jun|junio|june','jul|julio|july','ago|aug|agosto|august','sep|sept|set|septiembre|setiembre|september','oct|octubre|october','nov|noviembre|november','dic|dec|diciembre|december'].map(m=>m.split('|'));
const DIA=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
export function fechas(t,hoy,suelta=false){
 const x=norm(t),r=[];const add=(y,m,d)=>{y=+y;m=+m;d=+d;if(y<100)y+=2000;const f=new Date(y,m-1,d);if(y>1900&&y<2100&&f.getMonth()===m-1&&f.getDate()===d)r.push(iso(f))};
 for(const m of x.matchAll(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g))add(m[1],m[2],m[3]);
 for(const m of x.matchAll(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})\b/g))add(m[3],m[2],m[1]);
 // Los minutos de una hora no son un día: "18:30 sáb. 09 ene."
 for(const m of x.matchAll(/(?<!\d:)\b(\d{1,2})[\s\-\/.]*(?:de\s+)?([a-z]{3,10})(?:\s?\/\s?[a-z]{3,10})?\.?(?:[\s\-\/,.]*(?:de\s+|del\s+)?(\d{4}|\d{2})\b(?!:|\s*(?:hs|h\b|kg)))?/g)){const k=MES.findIndex(a=>a.includes(m[2]));if(k<0)continue;if(m[3])add(m[3],k+1,m[1]);else{let y=hoy.getFullYear();if(new Date(y,k,+m[1])<mas(hoy,-30))y++;add(y,k+1,m[1])}}
 if(suelta)for(const m of x.matchAll(/\b(\d{1,2})\/(\d{1,2})\b(?!\/)/g)){let y=hoy.getFullYear();if(new Date(y,m[2]-1,+m[1])<mas(hoy,-30))y++;add(y,m[2],m[1])}
 return[...new Set(r)].sort()}
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]};
const toks=g=>norm(g).split(/[^a-z0-9ñ]+/).filter(z=>z.length>2);
// ¿La palabra leída es este nombre? Tolera un error de lectura y nombres pegados (GOMEZ/MARTINMR)
const esNombre=(w,n)=>w===n||n.length>=5&&Math.abs(w.length-n.length)<2&&w[0]===n[0]&&lev(w,n)<=1||n.length>=4&&w.startsWith(n)&&(/^(mr|mrs|ms|mstr|miss|chd|inf|adt)$/.test(w.slice(n.length))||w.length>=n.length+5);
// Nombre de pila y al menos un apellido, cerca uno del otro. Devuelve la posición o -1
export function donde(texto,p,cerca=4){const n=toks(p);if(n.length<2)return -1;const x=norm(texto).split(/[^a-z0-9ñ]+/).filter(z=>z.length>1),pila=[],ape=[];x.forEach((w,i)=>{if(esNombre(w,n[0]))pila.push(i);if(n.slice(1).some(m=>esNombre(w,m)))ape.push(i)});for(const a of pila)if(ape.some(b=>b!==a&&Math.abs(a-b)<=cerca))return a;return -1}
export const nombra=(texto,p)=>donde(texto,p)>=0;
const COMPARTE=['hotel','traslado','auto','entrada','vuelo'],lindoN=s=>s.toLowerCase().replace(/(^|[\s'-])\S/g,c=>c.toUpperCase());
const ruido=/\b(NAME|NOMBRE|PASSENGER|PASAJERO|MR|MRS|MS|MSTR|MISS|SR|SRA|ADT|CHD|INF)\b/g;
// Restos de direcciones web y títulos que no son el nombre de nadie
export const persona=n=>!!n&&!/\b(com|www|http\w*|net|org|gob|gov|html?|php|listado\w*|telefon\w*|mail|gmail|whatsapp|assist|card|voucher|seguro|vigencia|cobertura|servicios?|viaje|pasajeros?|asistencia|terminos|condiciones|hotel|vuelo|reserva|cui[lt]|razon|social|nombres?|apellidos?|tributaria|documento|identificacion|factura|impuestos?|srl|caribe|centroamerica|sudamerica|norteamerica|rica|republica|dominicana|excellence|producto|destino)\b/.test(norm(n))&&!/\d|[@/_]/.test(n);
export function nombreEn(texto){const p=texto.match(/pasajer[oa]s?\s*:\s*([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ' ]{4,50}?)\s+(?:dni|pasaporte|documento)\b/i)?.[1]?.trim();if(p&&/ /.test(p)&&persona(p))return p;const n=leerNombre(texto.replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+|\S+\.(?:com|net|org|do|ar)\b\S*/gi,' '));return persona(n)?n:''}
function leerNombre(texto){const U=texto.toUpperCase();
 const z=U.replace(/ /g,'').match(/P[<A-Z][A-Z]{3}([A-Z<]+?)<<([A-Z]+(?:<[A-Z]+)*)/);if(z)return lindoN([z[2],z[1]].map(s=>s.replace(/</g,' ').trim()).join(' '));
 const MA='[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ ]{2,44}',rot='N[°ºo]\\.? ?(?:ASSIST CARD|Assist Card|VOUCHER|Voucher|P[OÓ]LIZA|P[oó]liza)',li=[...new Set([...texto.matchAll(new RegExp('\\n\\s*('+MA+'?) *\\n\\s*'+rot,'g'))].map(m=>m[1].trim()))].sort((a,b)=>b.length-a.length);
 if(li.length>1)return lindoN(li[0]);if(li.length){const v=texto.match(new RegExp('\\n\\s*('+MA+'?) *\\n\\s*'+li[0]+' *\\n\\s*'+rot));if(v||li[0].includes(' '))return lindoN(((v?v[1].trim()+' ':'')+li[0]).replace(/\s+/g,' '))}
 const b=U.match(/\b([A-ZÑ]{2,}(?: [A-ZÑ]{2,})?)\/([A-ZÑ]{2,}(?: [A-ZÑ]{2,})?)\b/);if(b&&!/^(FEB|JAN|ENE|ABR|APR|DIC|DEC|AGO|AUG|SEX|FECHA|DATE|NAME|NOMBRE|GATE|PUERTA)$/.test(b[1])&&!/^(NOMBRE|NAME|DATE|FECHA|GATE)/.test(b[2]))return lindoN((b[2].replace(ruido,'')+' '+b[1].replace(ruido,'')).replace(/\s+/g,' ').trim());
 const n=U.match(/(?:PASAJERO|PASSENGER|TITULAR|ASEGURADO|BENEFICIARIO)(?: NAME)?\s*:\s*([A-ZÁÉÍÓÚÑ']{2,}(?:[ \t]+[A-ZÁÉÍÓÚÑ']{2,}){1,3})/);if(n)return lindoN(n[1].replace(ruido,'').replace(/\b(VUELO|FECHA|DNI|DOCUMENTO|POLIZA|PÓLIZA|ASIENTO).*$/,'').replace(/\s+/g,' ').trim());return''}
// Pistas con peso: [expresión, puntos]. Gana el tipo que más suma, no el primero que aparece.
const PISTAS={
 embarque:[[/boarding ?pass|tarjeta de embarque|pase de abordar|cartao de embarque/,6],[/hora de embarque|boarding time|embarque \d\d:/,3],[/\b(asiento|seat|assento)\b/,2],[/\b(puerta|gate|portao)\b/,1.5],[/\b(grupo|group|zona|zone)\b/,1],[/\b\d{1,2}[a-k]\b/,1],[/\b[a-z]{2} ?\d{3,4}\b/,1]],
 vuelo:[[/e-?ticket|billete electronico|electronic ticket|itinerario|itinerary/,5],[/codigo de reserva|booking (ref|code)|localizador|\bpnr\b|record locator/,3],[/\b(vuelos?|flights?)\b/,1.5],[/equipaje|baggage|valija|carry.?on/,1],[/pasajeros?\b|passengers?\b/,1],[/\b[a-z]{2} ?\d{3,4}\b[\s\S]+\b[a-z]{2} ?\d{3,4}\b/,1.5],[/\([a-z]{3}\)[\s\S]*\([a-z]{3}\)/,2.5]],
 hotel:[[/check.?in[\s\S]*check.?out/,4],[/\bin ?:[\s\S]*\bout ?:/,3],[/(entrada|llegada|ingreso|arrival) ?:[\s\S]*(salida|egreso|departure) ?:/,3],[/\b\d+ (noches?|nights?)\b/,2.5],[/habitacion|\brooms?\b|\bsuite\b|\bdbl\b/,2],[/regimen|all.inclusive|todo incluido|desayuno|breakfast|media pension/,2],[/huesped|\bguests?\b/,2],[/\b(hotel|resort|hostel|apart|alojamiento|airbnb|booking)\b/,1.5]],
 traslado:[[/\btran(?:se|ke)[kc]?s?ur\b/,9],[/\b(omnibus|minibus|micro|bus|combi|van|remis|taxi|coche)\b/,2],[/transporte (de pasajeros|terrestre|privado|turistico)|punto de encuentro|lugar de (recogida|encuentro)|meeting point/,2.5],[/\b(traslados?|transfers?|shuttle)\b/,3],[/(servicio|voucher|reserva) (de )?(traslado|transfer)|traslado (regular|privado|de llegada|de salida|in|out)/,3],[/\b(airport transfer|meet and greet|sprinter|vehicle type)\b/,3],[/pick.?up|recogida|\bbuscamos\b|chofer|\bdriver\b/,2],[/aeropuerto[^.\n]{0,25}hotel|hotel[^.\n]{0,25}aeropuerto/,2]],
 seguro:[[/asistencia al viajero|travel (assistance|insurance)|certificado de cobertura|seguro de viajero|voucher de asistencia/,5],[/cobertura|coverage/,2],[/\bpoliza|\bpolicy\b/,2],[/beneficiari|asegurad|insured/,2],[/vigencia|validity/,1.5],[/(asistencia|gastos) medic|medical/,2],[/emergencia|emergency/,1],[/assist ?card|universal assistance|coris|travel ace|assist.?med|\baxa\b|allianz/,2]],
 pago:[[/(transaccion|pago|cargo|payment)[\s\S]{0,220}\b(aprobad|declinad|rechazad|denegad|acreditad|approved|declined)/,7],[/comprobante de (pago|transferencia|operacion)|payment receipt|pago (confirmado|recibido|exitoso)/,6],[/numero de aprobacion|codigo de autorizacion|authorization code/,3],[/tarjeta terminada en|\*{4} ?\d{4}/,1.5]],
 factura:[[/factura [abcem]\b|\binvoice\b/,6],[/\brecibo\b|\breceipt\b/,5],[/\bcuit\b/,1],[/\biva\b|subtotal/,2],[/\bcae\b/,2]],
 menor:[[/(acta|partida|certificado) de nacimiento|birth certificate/,7],[/registro civil/,2],[/inscribe el nacimiento|\bnacio\b[\s\S]{0,200}\bhij[oa]\b/,3],[/libreta (civil )?de familia/,7],[/\b(progenitor|madre|padre)\b[\s\S]*\b(acta|tomo|folio)\b|\b(acta|tomo|folio)\b[\s\S]*\b(progenitor|madre|padre)\b/,3],[/autoriz\w+[^.]{0,60}(salir|viaj)/,5],[/menor(es)? de edad|hij[oa] menor/,2]],
 pasaporte:[[/p<[a-z]{3}[a-z<]{5}/,7],[/pasaporte|passport/,3],[/surname|given names/,1.5],[/autoridad|authority|expiry/,1]],
 dni:[[/documento nacional de identidad|registro nacional de las personas/,6],[/cedula de identidad/,6],[/ejemplar|tramite/,1.5],[/apellido|surname/,1],[/mercosur/,1],[/fecha de vencimiento|date of expiry/,1]],
 visa:[[/eticket\.migracion|e-?ticket[\s\S]{0,300}(direccion general de migracion|republica dominicana)|(direccion general de migracion|republica dominicana)[\s\S]{0,300}e-?ticket/,9],[/travel authorization|\besta\b.{0,30}(approved|aprobad)|visa type|tipo de visa|tipo de visado/,6],[/formulario.{0,30}(ingreso|migra)|(ingreso|entrada) y salida.{0,30}dominicana|migracion.{0,40}dominicana/,6]],
 auto:[[/alquiler de (auto|coche|vehiculo)|car rental|rent.?a.?car/,6],[/conductor|licencia de conducir/,1.5]],
 estacionamiento:[[/reserva (de |del )?(estacionamiento|parking|cochera)|(estacionamiento|parking|cochera)[^.\n]{0,30}(aeropuerto|larga estadia|\bmdz\b|\beze\b|\baep\b)|airport parking/,6],[/estacionamiento|\bparking\b|\bcochera\b/,2],[/\bpatente\b|license plate/,2.5],[/retira tu ticket|ubicacion contratada|ticket de acceso/,2]],
 entrada:[[/entrada general|admission|admit one/,5],[/\b(excursion|museo|\w*tour|parque)\b/,2.5]]};
const CLAVES='pasaporte passport documento identidad nacimiento vencimiento embarque boarding asistencia cobertura traslado habitacion registro nacional personas apellido surname beneficiarios vigencia factura equipaje desayuno mercosur itinerario certificado autorizo'.split(' ');
const arreglar=t=>t.replace(/[a-zñ]{6,}/g,w=>CLAVES.includes(w)?w:CLAVES.find(c=>c[0]===w[0]&&Math.abs(c.length-w.length)<2&&lev(c,w)<=(c.length>8?2:1))||w);
const puntuar=t=>Object.fromEntries(Object.entries(PISTAS).map(([k,l])=>[k,l.reduce((s,[r,p])=>s+(r.test(t)?p:0),0)]));
// Códigos de barras de tarjetas de embarque (IATA) y del DNI argentino
export function leerCodigo(c,hoy){if(/^C[A-Z]{3}\d{12}$/.test(c.trim()))return{tipo:'estacionamiento',nombre:'',titulo:'Código QR para salir'};const b=c.match(/^M\d([A-Z \/.'-]{20}).([A-Z0-9 ]{7})([A-Z]{3})([A-Z]{3})([A-Z0-9 ]{3})([0-9A-Z ]{5})(\d{3})/);
 if(b){let y=hoy.getFullYear(),d=new Date(y,0,+b[7]);if(d<mas(hoy,-334))d=new Date(++y,0,+b[7]);else if(d>mas(hoy,31))d=new Date(--y,0,+b[7]);return{tipo:'embarque',nombre:b[1].trim(),fecha:iso(d),titulo:`${b[3]} a ${b[4]}, ${b[5].trim()}${+b[6].replace(/\D/g,'')}`}}
 const p=c.split('@').map(x=>x.trim()),f=x=>fechas(x||'',hoy)[0]||'';if(p.length>=7&&/^\d{7,8}$/.test(p[4]))return{tipo:'dni',nombre:p[2]+' '+p[1],nac:f(p[6])};if(p.length>=9&&/^\d{7,8}$/.test(p[1]))return{tipo:'dni',nombre:p[5]+' '+p[4],nac:f(p[7])};return null}
// "la partida de Valen": un nombre o apodo que apunta a una sola persona
export function apodo(s,gente){const w=norm(s).split(/[^a-zñ]+/).filter(x=>x.length>3),q=gente.filter(g=>toks(g).some(n=>w.includes(n)&&gente.filter(h=>toks(h).includes(n)).length===1));if(q.length)return q.length===1?q[0]:'';
 const r=new Set;for(const x of w){const m=gente.filter(g=>toks(g).some(n=>n.length>x.length&&n.startsWith(x)));if(m.length===1)r.add(m[0])}return r.size===1?[...r][0]:''}
// Datos de la zona de lectura del pasaporte. Solo devuelve lo que pasa su dígito de control
const cd=s=>[...s].reduce((n,c,i)=>n+(c==='<'?0:/\d/.test(c)?+c:c.charCodeAt()-55)*[7,3,1][i%3],0)%10;
export function mrz(texto,hoy){for(const m of(texto||'').toUpperCase().replace(/[^A-Z0-9<]/g,'').matchAll(/(?=([A-Z0-9<]{9})([\dO])([A-Z0]{3})([\dO]{6})([\dO])([MFX<])([\dO]{6})([\dO]))/g)){for(const i of[2,4,5,7,8])m[i]=m[i].replace(/O/g,'0');m[3]=m[3].replace(/0/g,'O');
 // La O y el cero se confunden: el pasaporte argentino es de 3 letras y 6 números; en los demás decide el dígito de control
 const N=m[1],num=(m[3]==='ARG'&&/^[A-Z]{3}[\dOIQD]{6}$/.test(N)?[N.slice(0,3)+N.slice(3).replace(/[OQD]/g,'0').replace(/I/g,'1')]:[N,N.replace(/O/g,'0')]).find(x=>cd(x)===+m[2]);if(!num||cd(m[4])!==+m[5]||cd(m[7])!==+m[8])continue;return{num:num.replace(/</g,''),pais:m[3],nac:y6(m[4],1,hoy),sexo:{M:'Masculino',F:'Femenino'}[m[6]]||'',vence:y6(m[7],0,hoy)}}return null}
// Con sombra sobre el número, el resto de la línea igual sirve: cada fecha trae su dígito de control
export function mrzResto(texto,hoy){for(const m of(texto||'').toUpperCase().replace(/[^A-Z0-9<]/g,'').matchAll(/(?=([\dO]{6})([\dO])([MFX<])([\dO]{6})([\dO]))/g)){for(const i of[1,2,4,5])m[i]=m[i].replace(/O/g,'0');const nac=y6(m[1],1,hoy),vence=y6(m[4],0,hoy);if(cd(m[1])===+m[2]&&cd(m[4])===+m[5]&&nac&&vence)return{num:'',nac,sexo:{M:'Masculino',F:'Femenino'}[m[3]]||'',vence}}return null}
const y6=(s,nac,hoy)=>{const a=+s.slice(0,2),x=`${nac&&2000+a>hoy.getFullYear()?1900+a:2000+a}-${s.slice(2,4)}-${s.slice(4)}`;return isNaN(new Date(x+'T12:00'))?'':x};
const PERSONAL=['pasaporte','dni','embarque','menor','visa'];
// Prueba de que es un pasaje de avión y no un papel que solo nombra el vuelo
const AEREO=/e-?ticket|billete electronico|electronic ticket|itinerary receipt|\bpnr\b|(\bvuelo|\bflight)[\s\S]*(equipaje|baggage)|\([a-z]{3}\)[\s\S]*\([a-z]{3}\)/;
const INVITA=/\b(hace|hacer|realiza|realizar|completa|obten|obtene|obtener|descarga|descargar|consegui|recibi|recibiras|vas a recibir)\b[^.\n]{0,40}(check.?in|tarjetas? de embarque)|no es (la|una) tarjeta de embarque|check.?in (abre|se abre|estara|disponible)/;
const plano=s=>norm(s).replace(/[^a-z0-9ñ]+/g,' ').trim();
// Lo que la persona enseñó: "si dice X, es un traslado"
export const enseñado=(reglas,...ts)=>{const t=' '+ts.map(plano).join(' ')+' ';return reglas.filter(r=>plano(r.p)&&t.includes(' '+plano(r.p)+' ')).sort((a,b)=>b.p.length-a.p.length)[0]||null};
export const FABRICA=[{p:'transekur',tipo:'traslado'},{p:'trankesur',tipo:'traslado'}];
export const pinta=t=>Object.entries(puntuar(arreglar(norm(t)))).sort((a,b)=>b[1]-a[1])[0];
// Vencimiento de un documento de identidad: primero la línea codificada (con dígito de control); si no, solo fechas que tengan el año escrito
function vencDni(texto,hoy){const h=iso(hoy),r={vence:'',nac:''},z=texto.toUpperCase().replace(/[^A-Z0-9<]/g,'');
 for(const m of z.matchAll(/(\d{6})(\d)[MFX<](\d{6})(\d)[A-Z]{3}/g))if(cd(m[1])===+m[2]&&cd(m[3])===+m[4])return{nac:y6(m[1],1,hoy),vence:y6(m[3],0,hoy)};
 for(const m of z.matchAll(/[MFX<](\d{6})(\d)[A-Z]{3}</g))if(cd(m[1])===+m[2])r.vence=y6(m[1],0,hoy);
 const t=norm(texto).replace(/(\d{1,2})\s*(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-z|!]?\W{0,3}[a-z]{3,4}\W{0,2}((?:19|20)\d\d)/g,'$1 $2 $3'),f=fechas(t,hoy).filter(x=>t.includes(x.slice(0,4))||t.includes(x.slice(8)+'/'+x.slice(5,7)+'/'+x.slice(2,4)));
 if(!r.vence&&f.at(-1)>h)r.vence=f.at(-1);if(f.length>1&&f[0]<h)r.nac=f[0];return r}
// El comprobante dominicano nombra vuelo, aerolínea y pasajeros, pero es el permiso para entrar y salir. Sus fechas vienen como mes, día, año
export function eticketDO(texto){const t=norm(texto||'').replace(/\s+/g,' ');if(!/eticket\.migracion|e-?e?ticket[\s\S]{0,900}republica dominicana|republica dominicana[\s\S]{0,900}e-?e?ticket/.test(t)||!/codigo de aplicacion/.test(t)||!/migracion ?: ?(entrada|salida)/.test(t.replace(/\s+/g,' ')))return null;
 const p=t.split(/codigo de aplicacion/).slice(1).map(x=>{const q=x.replace(/\s+/g,' '),f=q.match(/fecha de vuelo\D*(\d{2})\D+(\d{2})\D+(20\d{2})/);return{cod:(q.match(/^ ?:? ?([a-z0-9]{6})\b/)?.[1]||'').toUpperCase(),que:q.match(/migracion ?: ?(entrada|salida)/)?.[1]||'',fecha:f?`${f[3]}-${f[1]}-${f[2]}`:'',vuelo:(q.match(/numero de vuelo\D{0,60}?\b([a-z]{2} ?\d{3,4})\b/)?.[1]||'').toUpperCase()}}).filter(x=>x.que);
 return p.length?p:null}
// El comprobante de la tasa de conexión de Lima: un código por pasajero y por vuelo. Se muestra en el control, no es un pago cualquiera ni un pasaje
export function tasaLima(texto){const t=norm(texto||'').replace(/\s+/g,' ');if(!/pago confirmado/.test(t)||!/control de seguridad/.test(t))return null;const f=t.match(/fecha\W{0,3}(20\d{2}-\d{2}-\d{2})/)?.[1]||t.match(/\b20\d{2}-\d{2}-\d{2}\b/)?.[0]||'',v=(t.match(/vuelo\W{0,3}([a-z0-9]{2} ?\d{3,4})\b/)||t.match(/\b([a-z]{2} ?\d{3,4})\b/))?.[1]||'';return v||f?{vuelo:v.replace(' ','').toUpperCase(),fecha:f,n:new Set([...t.matchAll(/pasajero ?# ?0*(\d+)/g)].map(m=>m[1])).size||1}:null}
// Última revisión, por encima de lo enseñado y de la IA: un pasaje no es un documento, y la partida es del menor aunque solo se lea el nombre de la madre
export function coherente(r,texto,ninos,hoy){const t=norm(texto||''),E=eticketDO(texto),K=E?null:tasaLima(texto);if(K)return{...r,tipo:'tasa',titulo:'Tasa de Lima'+(K.vuelo?', '+K.vuelo:''),de:'',vence:'',nac:'',fecha:K.fecha,hasta:'',fechas:K.fecha?[K.fecha]:[],seguro:true};if(E){const f=[...new Set(E.map(x=>x.fecha).filter(Boolean))].sort();return{...r,tipo:'visa',titulo:'E-Ticket dominicano'+(q=>q.length>1?'':', '+q[0])(['entrada','salida'].filter(q=>E.some(x=>x.que===q))),de:'',vence:'',nac:'',fecha:f[0]||'',hasta:f.length>1?f.at(-1):'',fechas:f,seguro:true}}if(['pasaporte','dni','menor'].includes(r.tipo)&&AEREO.test(t)&&/codigo de reserva|n\S{0,8} de orden|itinerario|itinerary|booking reference|informacion de tu pasaje/.test(t)&&/vuelo|flight/.test(t)&&!mrz(texto,hoy))r={...r,tipo:'vuelo',titulo:'',de:'',vence:'',seguro:true,fecha:r.fecha||(r.fechas||[]).find(f=>f>=iso(hoy))||''};
 if(r.tipo==='menor'&&ninos.length&&!ninos.includes(r.de)){const n=ninos.filter(p=>nombra(texto||'',p)),q=ninos.length===1?ninos[0]:n.length===1?n[0]:'';r={...r,de:q,seguro:!!q&&r.seguro}}return r}
export function reconocer(texto,archivo,gente,hoy,{cod=null,ctx='',menores=[],viaje=false,reglas=[]}={}){
 const t=arreglar(norm(texto)),pt=puntuar(t),pa=puntuar(norm(archivo).replace(/[_\-.()]/g,' ').replace(/boardingpass/,'boarding pass')),pc=puntuar(norm(ctx));
 for(const k in pt)pt[k]+=Math.min(4,pa[k])*.8+Math.min(5,pc[k])*.7;
 const w=norm(archivo+' '+ctx).split(/[^a-z]+/);for(const[k,v]of Object.entries(TIPOS))if(v.q.some(q=>q.length>3&&w.includes(q)))pt[k]=(pt[k]||0)+2;
 if(/^[\s\S]{0,60}\b(hotel|resort)\b/.test(t))pt.hotel+=1.5;// El pasaporte argentino también nombra al Registro de las Personas y trae el número de DNI: su encabezado o su línea codificada deciden
 if(/pasaporte\W{0,4}passport|pasaporte\s+argentino|en nombre del gobierno|carece de validez/.test(t)||/p<[a-z]{3}[a-z<]+<</.test(t.replace(/\s/g,''))){pt.dni=0;pt.pasaporte+=4}else if(pt.dni>=6)pt.pasaporte-=2;
 const nada=!AEREO.test(t);if(nada&&pt.traslado>=3)pt.vuelo=Math.min(pt.vuelo,pt.traslado-2);if(nada&&pt.traslado>=5)pt.embarque=Math.min(pt.embarque,pt.traslado-2);
 if(pt.pago>=6)for(const k of['hotel','traslado','vuelo','auto','estacionamiento'])if(pt[k]<8)pt[k]=Math.min(pt[k],pt.pago-3);
 // Un mail que invita a hacer el check-in, o una reserva, nombra la tarjeta de embarque pero no lo es
 if(!cod&&pt.embarque>=pt.vuelo&&(INVITA.test(t)||!/\b\d{1,2} ?[a-l]\b/.test(t)&&/codigo de reserva|numero de orden|itinerario|e-?ticket/.test(t)&&!/hora de embarque|boarding time|\b(puerta|gate)\b/.test(t))){pt.vuelo=Math.max(pt.vuelo,pt.embarque);pt.embarque=Math.min(pt.embarque,pt.vuelo-3)}
 let[[tipo,mejor],[,otro]]=Object.entries(pt).sort((a,b)=>b[1]-a[1]),seguro=mejor>=4&&mejor-otro>=1.5;if(mejor<1.5)tipo='otro';if(tipo==='vuelo'&&nada)seguro=false;const reg=enseñado([...reglas,...FABRICA],texto,archivo,ctx);if(cod){tipo=cod.tipo;seguro=true}else if(reg){tipo=reg.tipo;seguro=true}
 let todo=(cod?cod.nombre+' \n ':'')+texto.replace(/\bP[<A-Z][A-Z]{3}(?=[A-Z<]*[A-Z]<<[A-Z])/g,'$& '),id=['pasaporte','dni'].includes(tipo),lejos=id?16:4;// El dorso del DNI de un menor nombra a los padres: no son el titular
 if(tipo==='dni')todo=todo.replace(/\bhij[oa]\W{0,3}[oa]?\s*de\b[\s\S]{0,260}?(?=idarg|$)/i,' ');
 let con=gente.map(g=>[g,donde(cod?cod.nombre:todo,g,lejos)]).filter(x=>x[1]>=0);if(!con.length&&cod)con=gente.map(g=>[g,donde(texto,g,lejos)]).filter(x=>x[1]>=0);
 if(!con.length)con=gente.map(g=>[g,donde(archivo,g)]).filter(x=>x[1]>=0);if(!con.length&&ctx)con=gente.map(g=>[g,donde(ctx,g)]).filter(x=>x[1]>=0);if(!con.length){const a=apodo(ctx,gente)||apodo(archivo.replace(/\.\w+$/,''),gente);if(a)con=[[a,0]]}
 con.sort((a,b)=>a[1]-b[1]);let de=con.length===1?con[0][0]:'';
 // Un seguro dice de quién es: vale ese nombre aunque también mencione a otros
 const varios=tipo==='seguro'&&!cod&&vouchers(texto,gente).length>1;if(varios)de='';else if(tipo==='seguro'&&!cod){const n=nombreEn(texto),q=n&&gente.filter(g=>donde(n,g)>=0);if(q&&q.length===1)de=q[0];else if(q&&!q.length&&con.length>1)de=''}
 if(tipo==='menor'){const m=con.filter(x=>menores.includes(x[0]));let q=m.length===1?m[0][0]:'';const T=norm(texto),pad=new Set;
  for(const z of T.matchAll(/\b(?:madre|padre|progenitor[a-z]*|comparec\w+|hij[oa] de)\b/g)){const c=con.map(x=>[x[0],donde(T.slice(z.index+z[0].length,z.index+z[0].length+60),x[0])]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1])[0];if(c)pad.add(c[0])}
  const hijos=con.filter(x=>!pad.has(x[0]));if(!q&&hijos.length===1&&(pad.size||con.length===1&&!menores.length))q=hijos[0][0];
  if(!q)for(const z of T.matchAll(/nacimiento de(?! la)|inscri\w+ (?:a|el nacimiento)|inscript[oa]\b|\bhij[oa]\b(?! de)|\bmenor\b|nombres?[^:\n]{0,20}:/g)){const c=hijos.map(x=>[x[0],donde(T.slice(z.index,z.index+110),x[0])]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1])[0];if(c){q=c[0];break}}
  if(!q)q=apodo(ctx,gente)||apodo(archivo.replace(/\.\w+$/,''),gente);if(q)de=q;else if(con.length>1||con.length===1&&menores.length&&!menores.includes(con[0][0])){de='';seguro=false}}
 const suyo=!varios&&!cod&&(tipo==='seguro'||!viaje&&tipo!=='menor')?nombreEn(texto):'';if(suyo&&con.length&&!con.some(x=>donde(suyo,x[0])>=0))de=suyo;
 if(!varios&&!con.length&&(!viaje||tipo==='seguro'))de=cod?nombreEn(cod.nombre)||lindoN(cod.nombre):nombreEn(texto);if(['hotel','traslado','auto','estacionamiento','entrada','factura','pago'].includes(tipo))de='';
 // Si el nombre del archivo dice de quién es, manda eso: en el DNI o la partida de un menor también figuran los padres
 if(!cod&&!varios&&PERSONAL.includes(tipo)&&(id||tipo==='menor')){const a=gente.filter(g=>donde(archivo,g)>=0);if(a.length===1&&(id||!menores.length||menores.includes(a[0]))){de=a[0];if(mejor>=4&&mejor-otro>=1.5)seguro=true}}
 const f=fechas(texto,hoy),h=iso(hoy),fut=f.filter(d=>d>=h),r={tipo,de,fecha:'',hasta:'',vence:'',nac:'',fechas:[],varios:con.length>1,titulo:cod?.titulo||''};
 if(id||tipo==='visa'){const z=texto.toUpperCase().replace(/[^A-Z0-9<]/g,'').match(/[\dO<][A-Z]{3}(\d{6})\d[MFX<](\d{6})\d/);if(z){r.nac=y6(z[1],1,hoy);r.vence=y6(z[2],0,hoy)}else if(id){const d=vencDni(texto,hoy);r.vence=d.vence;r.nac=d.nac}else{r.vence=f.at(-1)>h?f.at(-1):''}if(cod?.nac)r.nac=cod.nac}
 else if(!['menor','factura','pago'].includes(tipo)){r.fecha=cod?.fecha||fut[0]||'';if(['hotel','seguro','estacionamiento'].includes(tipo)&&fut.length>1)r.hasta=fut.at(-1);if(['vuelo','embarque','traslado'].includes(tipo))r.fechas=cod?.fecha?[cod.fecha]:fut;
  // Los seguros traen una versión en inglés con el mes adelante: manda la vigencia escrita en castellano
  if(tipo==='seguro'){const m=t.match(/vigencia\s*:?\s*(?:desde\s*(?:el\s*)?|del\s*)?(\d\d?)[\/.-](\d\d?)[\/.-](20\d\d)\s*(?:al|a|hasta(?: el)?|-)\s*(\d\d?)[\/.-](\d\d?)[\/.-](20\d\d)/),f=(d,m,y)=>+m>0&&+m<13&&+d>0&&+d<32?`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`:'';if(m){const a=f(m[1],m[2],m[3]),b=f(m[4],m[5],m[6]);if(a&&b&&a<=b){r.fecha=a;r.hasta=b}}}}
 if(tipo==='pago'){const x=leerPago(texto),q=x.donde?', '+x.donde:'';r.titulo=x.no?'Pago rechazado'+q:x.si?'Pago aprobado'+q:''}
 if(tipo==='menor'){r.titulo=/autoriz\w+[^.]{0,60}(salir|viaj)/.test(t)&&pt.menor<9?'Autorización de viaje':/libreta (civil )?de familia/.test(t)?'Libreta de familia':/nacimiento|birth/.test(t)||/nacimiento/.test(norm(archivo+ctx))?'Partida de nacimiento':'';const z=norm(texto).search(/fecha de nacimiento|\bnacio\b|nacid[oa] el/);if(z>=0)r.nac=fechas(texto.slice(z,z+140),hoy).find(x=>x<h)||''}
 // Solo fechas pasadas: es de otro viaje, se guarda con su fecha
 if(!r.fecha&&!id&&!['menor','factura','pago','otro'].includes(tipo)&&f.length&&!fut.length&&f.at(-1)<iso(mas(hoy,-2)))r.fecha=f.at(-1);if(tipo==='visa'&&!r.fecha)r.fecha=fut[0]||'';
 r.letras=t.replace(/[^a-z0-9]/g,'').length;r.puntos=mejor;r.seguro=seguro&&tipo!=='otro'&&!(PERSONAL.includes(tipo)&&!de);return r}
const igual=(a,b)=>{if(a===b||a===b+'s'||a===b+'es')return true;const m=Math.min(a.length,b.length);return a[0]===b[0]&&m>=5&&lev(a,b)<=(Math.max(a.length,b.length)>=7?2:1)};
const NADA=new Set('el la los las un una de del al a en para por que y o con me mi mis lo le se es esta este estoy traeme trae traer mostrame mostra mostrar dame pasame necesito quiero busca buscame buscar ver abrir abri donde papel papeles cosa tarjeta check in checkin hoy manana pasado proximo proxima siguiente ahora ya viaje favor piden pide pidieron tengo'.split(' '));
export function buscar(q,docs,yo,hoy){
 const t=norm(q).replace(/[¿?¡!,;]/g,' ').trim(),ws=t.split(/\s+/).filter(Boolean);if(!ws.length)return{docs:[],abrir:false,msg:''};
 const gente=[...new Set([yo,...docs.map(d=>d.de)].filter(Boolean))],usadas=new Set();
 // personas primero, para que un apellido no se confunda con un tipo
 let quien=gente.filter(g=>norm(g).split(/\s+/).some(n=>n.length>2&&!NADA.has(n)&&ws.some(w=>w===n&&usadas.add(w))));
 const mio=/\b(mi|mis|mio|mia)\b/.test(t);if(!quien.length&&mio&&yo)quien=[yo];
 const tipos=new Set();
 for(const w of ws){if(usadas.has(w)||NADA.has(w))continue;let k=Object.keys(TIPOS).filter(k=>TIPOS[k].q.includes(w));
  if(!k.length&&!docs.some(d=>norm([d.titulo,d.nota].join(' ')).split(/\W+/).includes(w)))k=Object.keys(TIPOS).filter(k=>TIPOS[k].q.some(z=>igual(w,z)));
  if(k.length){k.forEach(z=>tipos.add(z));usadas.add(w)}}
 if(/tarjeta/.test(t)&&!tipos.size)tipos.add('embarque');
 let dia='';if(/pasado manana/.test(t))dia=iso(mas(hoy,2));else if(/\bmanana\b/.test(t))dia=iso(mas(hoy,1));else if(/\bhoy\b/.test(t))dia=iso(hoy);
 else{const f=fechas(t,hoy,true);if(f.length)dia=f[0];else{const k=DIA.findIndex(d=>ws.includes(d));if(k>=0){usadas.add(DIA[k]);dia=iso(mas(hoy,(k-hoy.getDay()+7)%7))}}}
 const resto=ws.filter(w=>!usadas.has(w)&&!NADA.has(w)&&w.length>2&&!/^\d{1,2}$/.test(w)&&!/^\d+\/\d+/.test(w)&&!MES.some(m=>m.includes(w)));
 let r=docs;const avisos=[],nt=[...tipos].map(k=>TIPOS[k].n.toLowerCase()).join(' ni ');
 if(tipos.size){r=r.filter(d=>tipos.has(d.tipo)||d.tipo==='embarque'&&tipos.has('vuelo'));if(!r.length)return{docs:[],abrir:false,msg:`No tenés guardado: ${nt}.`}}
 if(quien.length){const p=r.filter(d=>quien.includes(d.de)||!['pasaporte','dni'].includes(d.tipo)&&quien.some(g=>nombra(d.texto,g))||!d.de&&COMPARTE.includes(d.tipo));if(!p.length){const c=r.filter(d=>!d.de);return{docs:c,abrir:false,msg:`No encontré ese papel a nombre de ${quien.join(' o ')}.`+(c.length?' Estos no tienen nombre:':'')}}r=p}
 if(dia){const p=r.filter(d=>d.fecha===dia||d.fechas?.includes(dia)||d.tipo==='hotel'&&d.fecha<=dia&&dia<d.hasta);if(p.length)r=p;else{const s=r.filter(d=>!d.fecha);if(!s.length||!tipos.size)return{docs:tipos.size||quien.length?r:[],abrir:false,msg:'No hay nada guardado para ese día.'+(tipos.size||quien.length?' Tengo esto de otras fechas:':'')};r=s}}
 let filtro=!!(tipos.size||quien.length||dia);
 if(resto.length){const p=r.map(d=>{const a=norm([d.titulo,d.nota,d.de,TIPOS[d.tipo].n].join(' ')),b=norm(d.texto);return[d,resto.reduce((s,w)=>s+(a.includes(w)?3:b.includes(w)?1:0),0)]}).filter(x=>x[1]);
  if(p.length){const m=Math.max(...p.map(x=>x[1]));r=p.filter(x=>x[1]===m).map(x=>x[0]);filtro=true}else if(!filtro)return{docs:[],abrir:false,msg:'No encontré ese papel. Probá con el tipo, el nombre o el lugar.'};else avisos.push(`No encontré “${resto.join(' ')}”. Lo más cercano:`)}
 if(!filtro)return{docs:[],abrir:false,msg:'Decime qué papel necesitás, por ejemplo “pasaporte” o “hotel”.'};
 const h=iso(hoy);r=[...r].sort((a,b)=>rank(a,h)-rank(b,h)||(a.fecha||'').localeCompare(b.fecha||'')||(b.de===yo)-(a.de===yo)||(a.hora||'').localeCompare(b.hora||''));
 const vig=r.filter(d=>vigente(d,h));
 // Abre solo si no hay duda: un único papel, o varios del mismo tipo y persona con uno claramente más próximo
 let abrir=r.length===1||vig.length===1&&r.length>1;
 if(!abrir&&vig.length>1&&new Set(vig.map(d=>d.tipo+'|'+d.de)).size===1&&vig[0].fecha&&vig[0].fecha!==vig[1].fecha)abrir=true;
 if(avisos.length||r[0]?.rev)abrir=false;
 return{docs:r,abrir,msg:avisos[0]||(abrir?'':r.length===1?'Encontré este, pero falta confirmarlo:':'Tengo varios. ¿Cuál necesitás?')}}
const vigente=(d,h)=>!d.fecha||d.fecha>=h||d.hasta>=h||d.fechas?.some(f=>f>=h),rank=(d,h)=>!d.fecha?1:vigente(d,h)?0:2;
