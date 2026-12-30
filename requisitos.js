// Qué pide cada país del itinerario. Solo lo que tiene fuente; revisado el 29/12/2026. Lo no verificado se dice.
import{norm,iso}from'./buscar.js';
import{delViaje,ETICKET}from'./faltantes.js';
export const REVISADO='29/12/2026',TUUA='https://pagotuua.lima-airport.com';
const DOM='https://es.godominicanrepublic.com/planea-tu-viaje/requisitos-de-viaje';
// [país, cómo aparece en un pasaje]
const PAIS={PE:['Perú',/\b(lim|cuz|lima|cusco)\b/],DO:['República Dominicana',/\b(puj|sdq|sti|pop|punta cana|santo domingo)\b/],CL:['Chile',/\b(scl|santiago de chile)\b/],PA:['Panamá',/\b(pty|tocumen|ciudad de panama)\b/],CO:['Colombia',/\b(bog|bogota|ctg|mde)\b/],BR:['Brasil',/\b(gru|gig|fln|sao paulo|guarulhos|rio de janeiro|florianopolis)\b/],US:['Estados Unidos',/\b(mia|jfk|mco|miami|nueva york|new york|orlando)\b/],MX:['México',/\b(cun|mex|cancun|ciudad de mexico)\b/],ES:['España',/\b(mad|bcn|madrid|barcelona)\b/],UY:['Uruguay',/\b(mvd|montevideo|punta del este)\b/],PY:['Paraguay',/\b(asu|asuncion)\b/],BO:['Bolivia',/\b(vvi|lpb)\b/]};
export function paises(todos,v){if(!v?.exterior)return[];const docs=todos.filter(d=>!d.foto&&delViaje(d,v)),T=l=>norm(docs.filter(d=>l.includes(d.tipo)).map(d=>d.texto+' '+(d.titulo||'')).join(' \n ')),vu=T(['vuelo','embarque']),es=norm(v.nombre)+' \n '+T(['hotel']);
 const des=Object.keys(PAIS).filter(k=>PAIS[k][1].test(norm(v.nombre))),d2=des.length?des:Object.keys(PAIS).filter(k=>PAIS[k][1].test(es)).slice(0,1);
 return[...Object.keys(PAIS).filter(k=>PAIS[k][1].test(vu)&&!d2.includes(k)).map(k=>({k,n:PAIS[k][0],escala:true})),...d2.map(k=>({k,n:PAIS[k][0],escala:false}))]}
const L=(t,u)=>({t,u});
export function requisitos(todos,v){const docs=todos.filter(d=>!d.foto&&delViaje(d,v)),fin=v?.vuelta||v?.ida||iso(new Date);
 return paises(todos,v).map(p=>{const r={...p,items:[],l:[]},add=(t,ok,ver)=>r.items.push({t,ok,ver:ok&&ver?.id||''}),un=k=>docs.filter(d=>d.tipo===k).sort((a,b)=>(a.paginas||1)-(b.paginas||1))[0];
  if(p.k==='PE'&&p.escala){add('Si solo cambiás de avión, no pasás por migraciones. No encontré ningún formulario obligatorio para eso.');add('Lima cobra una tasa por la conexión internacional: cerca de US$ 12 por persona y por escala. Suele no venir en el pasaje.');add('Se paga antes por internet, con tarjeta, o en el aeropuerto. Pagarla antes evita la fila. Confirmá ahí si los menores pagan.');add('No salgas de la zona de conexiones: si pasás migraciones, es otro trámite.');
   r.l=[L('Pagar la tasa de Lima',TUUA),L('Guía oficial de Perú','https://cdn.www.gob.pe/uploads/document/file/305936/GUIA_ESENCIAL.PDF')]}
  else if(p.k==='DO'&&!p.escala){const g=v.viajeros.filter(x=>!v.aparte?.[x]?.includes('papeles')),pas=x=>docs.find(d=>d.tipo==='pasaporte'&&d.de===x),mal=g.filter(x=>!pas(x)),corto=g.filter(x=>pas(x)?.vence&&pas(x).vence<fin);
   add(corto.length?`Pasaporte vigente: el de ${corto.join(', ')} vence antes de volver`:mal.length?`Pasaporte de cada viajero. No lo tengo de: ${mal.join(', ')}`:'Pasaporte de cada viajero, vigente durante todo el viaje',!mal.length&&!corto.length);
   add('E-Ticket: gratis, para entrar y para salir. Un formulario sirve para hasta 7 personas',!!un('visa'),un('visa'));add('Pasaje de vuelta, por si lo piden',!!v.vuelta&&docs.some(d=>['vuelo','embarque'].includes(d.tipo)&&(d.fechas||[]).some(f=>f>=v.vuelta)),un('vuelo'));add('Dirección del hotel, para completar el E-Ticket',!!un('hotel'),un('hotel'));
   add('Con pasaporte argentino no hace falta visa para turismo. La tarjeta de turista ya viene en el pasaje.');add('No encontré que pidan vacuna de fiebre amarilla llegando desde Argentina con una escala corta. Si estuviste hace poco en Brasil o Venezuela, consultá.');r.l=[L('Hacer el E-Ticket',ETICKET),L('Requisitos oficiales',DOM)]}
  else{add(p.escala?`Tu vuelo pasa por ${p.n}. Todavía no tengo verificado si pide visa, formulario o tasa para la escala: consultalo con la aerolínea o su consulado.`:`Todavía no tengo verificados los requisitos de ${p.n}. Miralos en la página de su consulado o de su migración.`);r.l=[L('Salir del país, Cancillería','https://cancilleria.gob.ar/es/servicios/documentacion/documentacion-para-salir-del-pais')]}
  return r})}
