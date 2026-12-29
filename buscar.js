// Buscador y reconocimiento locales: funciones puras, sin red.
export const TIPOS={
 embarque:{n:'Tarjeta de embarque',q:['embarque','boarding','boleto','abordar','abordaje','puerta','gate'],d:[/tarjeta de embarque/,/boarding\s?pass/,/hora de embarque|boarding time/,/\bgate\b|\bpuerta\b/]},
 vuelo:{n:'Pasaje o reserva de vuelo',q:['vuelo','pasaje','aereo','eticket','ticket','avion','aerolinea'],d:[/e-?ticket|billete electronico|itinerario/,/\bvuelo\b|\bflight\b/,/aerol[i]neas|airlines/]},
 pasaporte:{n:'Pasaporte',q:['pasaporte','passport','migraciones','inmigracion'],d:[/pasaporte|passport/,/p<[a-z]{3}/]},
 dni:{n:'DNI o cédula',q:['dni','documento','identidad','cedula'],d:[/documento nacional de identidad/,/\bdni\b/,/cedula de identidad/]},
 hotel:{n:'Hotel o alojamiento',q:['hotel','alojamiento','hospedaje','airbnb','hostel','recepcion','departamento'],d:[/\bhotel\b|hostel|airbnb|alojamiento/,/check.?in.*check.?out/s,/habitacion|\broom\b/]},
 traslado:{n:'Traslado',q:['traslado','transfer','remis','taxi','chofer','micro','bus','tren'],d:[/traslado|transfer/,/pick.?up|chofer|driver/]},
 seguro:{n:'Seguro o asistencia',q:['seguro','asistencia','medico','doctor','hospital','clinica','poliza'],d:[/asistencia al viajero|travel assistance|assist/,/poliza|\bseguro\b|insurance/,/cobertura|coverage/]},
 auto:{n:'Alquiler de auto',q:['auto','coche','alquiler','rentadora','rental'],d:[/alquiler de (auto|coche|vehiculo)|car rental|rent a car/]},
 menor:{n:'Partida o autorización de menor',q:['partida','nacimiento','autorizacion','menor','permiso'],d:[/partida de nacimiento|acta de nacimiento/,/autorizacion de viaje|menor(es)? de edad/]},
 visa:{n:'Visa o permiso de ingreso',q:['visa','esta','eta','visado'],d:[/\bvisa(do)?\b/,/travel authorization/]},
 entrada:{n:'Entrada',q:['entrada','museo','excursion','show','recital','parque'],d:[/entrada general|admission|admit one/,/excursion|museo|\btour\b/]},
 factura:{n:'Factura o comprobante',q:['factura','recibo','comprobante','pago'],d:[/\bfactura\b|invoice/,/recibo|comprobante de pago/]},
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
 for(const m of x.matchAll(/\b(\d{1,2})\s*(?:de\s+)?([a-z]{3,10})\.?(?:\s*(?:de\s+|del\s+)?(\d{4}|\d{2})\b(?!:))?/g)){const k=MES.findIndex(a=>a.includes(m[2]));if(k<0)continue;if(m[3])add(m[3],k+1,m[1]);else{let y=hoy.getFullYear();if(new Date(y,k,+m[1])<mas(hoy,-30))y++;add(y,k+1,m[1])}}
 if(suelta)for(const m of x.matchAll(/\b(\d{1,2})\/(\d{1,2})\b(?!\/)/g)){let y=hoy.getFullYear();if(new Date(y,m[2]-1,+m[1])<mas(hoy,-30))y++;add(y,m[2],m[1])}
 return[...new Set(r)].sort()}
const toks=g=>norm(g).split(/[^a-z0-9ñ]+/).filter(z=>z.length>2);
export const nombra=(texto,p)=>{const w=toks(p),x=new Set(toks(texto));return w.length>1&&w.every(z=>x.has(z))};
const COMPARTE=['hotel','traslado','auto','entrada','vuelo'],lindoN=s=>s.toLowerCase().replace(/(^|[\s'-])\S/g,c=>c.toUpperCase());
const ruido=/\b(MR|MRS|MS|MSTR|MISS|SR|SRA|ADT|CHD|INF)\b/g;
function nombreEn(texto){const U=texto.toUpperCase();
 const z=U.replace(/ /g,'').match(/P[<A-Z][A-Z]{3}([A-Z<]+?)<<([A-Z]+(?:<[A-Z]+)*)/);if(z)return lindoN([z[2],z[1]].map(s=>s.replace(/</g,' ').trim()).join(' '));
 const b=U.match(/\b([A-ZÑ]{2,}(?: [A-ZÑ]{2,})?)\/([A-ZÑ]{2,}(?: [A-ZÑ]{2,})?)\b/);if(b&&!/^(FEB|JAN|ENE|ABR|APR|DIC|DEC|AGO|AUG|SEX|FECHA|DATE|NAME|NOMBRE|GATE|PUERTA)$/.test(b[1])&&!/^(NOMBRE|NAME|DATE|FECHA|GATE)/.test(b[2]))return lindoN((b[2].replace(ruido,'')+' '+b[1]).replace(/\s+/g,' ').trim());
 const n=U.match(/(?:PASAJERO|PASSENGER|TITULAR|ASEGURADO|BENEFICIARIO)(?: NAME)?\s*:\s*([A-ZÁÉÍÓÚÑ']{2,}(?:[ \t]+[A-ZÁÉÍÓÚÑ']{2,}){1,3})/);if(n)return lindoN(n[1].replace(ruido,'').replace(/\b(VUELO|FECHA|DNI|DOCUMENTO|POLIZA|PÓLIZA|ASIENTO).*$/,'').replace(/\s+/g,' ').trim());return''}
export function reconocer(texto,archivo,gente,hoy){
 const t=norm(texto),a=norm(archivo).replace(/[_\-.()]/g,' ');let tipo='otro',mejor=0;
 for(const[k,v]of Object.entries(TIPOS)){let p=v.d.reduce((s,r,i)=>s+(r.test(t)?(i?1.5:3):0),0);if(v.d.some(r=>r.test(a))||v.q.some(w=>a.split(/\s+/).includes(w)))p+=2;if(p>mejor){mejor=p;tipo=k}}
 const con=gente.filter(g=>nombra(texto,g));let de=con.length===1?con[0]:con.length?'':nombreEn(texto);if(['hotel','traslado','auto','entrada'].includes(tipo))de='';
 const f=fechas(texto,hoy),h=iso(hoy),fut=f.filter(d=>d>=h),r={tipo,de,fecha:'',hasta:'',vence:'',nac:'',fechas:[],varios:con.length>1};
 if(['pasaporte','dni','visa'].includes(tipo)){const z=t.toUpperCase().replace(/[^A-Z0-9<]/g,'').match(/[\dO<][A-Z]{3}(\d{6})\d[MFX<](\d{6})\d/),y=(s,nac)=>{const a=+s.slice(0,2);return`${nac&&2000+a>hoy.getFullYear()?1900+a:2000+a}-${s.slice(2,4)}-${s.slice(4)}`},ok=x=>!isNaN(new Date(x+'T12:00'));if(z){if(ok(y(z[1],1)))r.nac=y(z[1],1);if(ok(y(z[2])))r.vence=y(z[2])}else r.vence=f.at(-1)>h?f.at(-1):''}
 else if(!['menor','factura'].includes(tipo)){r.fecha=fut[0]||'';if(['hotel','seguro'].includes(tipo)&&fut.length>1)r.hasta=fut.at(-1);if(['vuelo','embarque'].includes(tipo))r.fechas=fut}
 r.letras=t.replace(/[^a-z0-9]/g,'').length;r.seguro=mejor>=3&&tipo!=='otro'&&!(['pasaporte','dni','embarque','seguro'].includes(tipo)&&!de&&con.length<2);return r}
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]};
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
