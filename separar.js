// Un PDF con documentos de varias personas se parte en uno por persona. Funciones puras.
import{mrz,persona,norm}from'./buscar.js';
const ID=['pasaporte','dni'],lindo=s=>s.toLowerCase().replace(/(^|\s)\S/g,x=>x.toUpperCase());
// Pasaportes que hay en una hoja, por su línea codificada: [{n:nombre,id,t:su parte del texto}]
export function pasaportes(t,hoy){const z=(t||'').toUpperCase().replace(/[^A-Z0-9<\n]/g,''),r=[],L=[...z.matchAll(/P[<A-Z][A-Z]{3}([A-Z]+(?:<[A-Z]+)*)<<([A-Z]+(?:<[A-Z]+)*)/g)];
 L.forEach((m,i)=>{const n=lindo((m[2]+' '+m[1]).replace(/</g,' ')),s=z.slice(m.index,L[i+1]?.index),d=mrz(s.slice(m[0].length),hoy),id=d?.num||norm(n);if(!r.some(x=>x.id===id||norm(x.n)===norm(n)))r.push({n:persona(n)?n:'',id,t:s})});return r}
// l trae por hoja {t:texto,r:lo reconocido}; deUno: el nombre del archivo ya dice de quién es. Devuelve null si no hay que partir, o [{hojas,tipo,de,t}]
export function porPersona(l,hoy,deUno=false){
 if(l.length>1&&l.every(x=>x.r.tipo==='embarque'&&x.r.seguro))return l.map((x,i)=>({hojas:[i],tipo:'embarque',de:x.r.de}));
 if(deUno&&l.length<3)return null;if(l.some(x=>!ID.includes(x.r.tipo)&&x.r.seguro)||!l.some(x=>ID.includes(x.r.tipo)))return null;const s=[];
 l.forEach((x,i)=>{const ps=x.r.tipo==='pasaporte'?pasaportes(x.t,hoy):[];if(ps.length>1){for(const p of ps)s.push({hojas:[i],tipo:'pasaporte',de:'',k:p.id,t:p.t});return}
  const dni=x.r.tipo==='dni',k=norm(x.r.de)||(dni?'':ps[0]?.id||mrz(x.t,hoy)?.num||''),u=s.at(-1);
  // La misma persona sigue en la otra hoja, o es el dorso del DNI. Lo que no se reconoce queda aparte para revisar: nunca escondido en el de otro
  if(u&&u.tipo===x.r.tipo&&(k&&u.k===k||dni&&!(k&&u.k)&&u.hojas.length<2)){u.hojas.push(i);if(k&&!u.k){u.k=k;u.de=x.r.de}}else s.push({hojas:[i],tipo:x.r.tipo,de:x.r.de,k})});
 return s.length>1?s:null}
