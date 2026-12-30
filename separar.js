// Un PDF con documentos de varias personas se parte en uno por persona. Funciones puras.
import{mrz,persona,norm}from'./buscar.js';
const ID=['pasaporte','dni'],lindo=s=>s.toLowerCase().replace(/(^|\s)\S/g,x=>x.toUpperCase());
// Portada o contratapa: dice pasaporte, pero no trae los datos de nadie
export const esTapa=t=>{const x=norm(t).replace(/[^a-z0-9<]+/g,' ');return!/p<[a-z]{3}|apellido|surname|given names|nombre del go|the govern|gouvernement|governo da|autoridad|autorite|passeport|solicita a|titular|bearer/.test(x)&&/pasaporte|passport|carece de validez/.test(x)};
// La misma línea leída dos veces puede salir con alguna letra cambiada
const parecido=(a,b)=>{if(Math.abs(a.length-b.length)>2||Math.min(a.length,b.length)<8)return false;let f=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const g=[i];for(let j=1;j<=b.length;j++)g[j]=Math.min(g[j-1]+1,f[j]+1,f[j-1]+(a[i-1]!==b[j-1]));f=g}return f.at(-1)<=2};
// Pasaportes que hay en una hoja, por su línea codificada: [{n:nombre,id,t:su parte del texto}]
export function pasaportes(t,hoy){const z=(t||'').toUpperCase().replace(/[^A-Z0-9<\n]/g,''),r=[],L=[...z.matchAll(/P[<A-Z][A-Z]{3}([A-Z]+(?:<[A-Z]+)*)<<([A-Z]+(?:<[A-Z]+)*)/g)];
 L.forEach((m,i)=>{const n=lindo((m[2]+' '+m[1]).replace(/</g,' ')),s=z.slice(m.index,L[i+1]?.index),d=mrz(s.slice(m[0].length),hoy),id=d?.num||norm(n),nu=!!d?.num,ya=r.find(x=>x.id===id||norm(x.n)===norm(n)||!(x.nu&&nu)&&parecido(norm(x.b),norm(n)));if(!ya)r.push({n:persona(n)?n:'',b:n,nu,id,t:s});else if(nu&&!ya.nu)Object.assign(ya,{n:persona(n)?n:ya.n,b:n,nu,id,t:s})});return r}
// l trae por hoja {t:texto,r:lo reconocido}; deUno: el nombre del archivo ya dice de quién es. Devuelve null si no hay que partir, o [{hojas,tipo,de,t}]
export function porPersona(l,hoy,deUno=false){
 if(l.length>1&&l.every(x=>x.r.tipo==='embarque'&&x.r.seguro))return l.map((x,i)=>({hojas:[i],tipo:'embarque',de:x.r.de}));
 if(deUno&&l.length<3)return null;if(l.some(x=>!ID.includes(x.r.tipo)&&x.r.seguro)||!l.some(x=>ID.includes(x.r.tipo)))return null;const s=[];let tapas=[];
 l.forEach((x,i)=>{if(ID.includes(x.r.tipo)&&!x.r.de&&l.length>1&&esTapa(x.t)){tapas.push(i);return}const a=s.at(-1);if(x.r.tipo==='otro'&&a?.tipo==='dni'&&a.hojas.length<2&&/idarg|lugar de nacimiento|dactilar/.test(norm(x.t))){a.hojas.push(i);return}// dorso del DNI que no se reconoció solo
  const ps=x.r.tipo==='pasaporte'?pasaportes(x.t,hoy):[];if(ps.length>1){for(const p of ps)s.push({hojas:[i],tipo:'pasaporte',de:'',k:p.id,t:p.t});return}
  const dni=x.r.tipo==='dni',k=norm(x.r.de)||(dni?'':ps[0]?.id||mrz(x.t,hoy)?.num||''),u=s.at(-1);
  // La misma persona sigue en la otra hoja, o es el dorso del DNI. Lo que no se reconoce queda aparte para revisar: nunca escondido en el de otro
  if(u&&u.tipo===x.r.tipo&&(k&&u.k===k||dni&&!(k&&u.k)&&u.hojas.length<2)){u.hojas.push(i);if(k&&!u.k){u.k=k;u.de=x.r.de}}else {s.push({hojas:[i,...(x.r.tipo==='pasaporte'?tapas:[])],tipo:x.r.tipo,de:x.r.de,k});if(x.r.tipo==='pasaporte')tapas=[]}});
 // Una portada va con los datos que siguen; si no sigue ninguno, con los anteriores
 if(tapas.length){const u=s.findLast?.(x=>x.tipo==='pasaporte')||s.at(-1);if(u)u.hojas.push(...tapas);else return null}
 return s.length>1?s:null}
