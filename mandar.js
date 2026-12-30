// Los papeles como archivos sueltos, para mandarlos por WhatsApp o guardarlos. Todo en PDF: conserva el nombre y no achica los QR
const te=new TextEncoder;
export const TANDA=10,TOPE=45e6;// Chrome en Android no comparte más de 10 archivos ni 50 MB por vez
// Alto, ancho y colores de una foto JPEG. null si no lo es
export function medida(b){if(b[0]!==255||b[1]!==216)return null;for(let i=2;i<b.length-9;){if(b[i]!==255){i++;continue}const m=b[i+1];if(m===255){i++;continue}if(m>=0xC0&&m<=0xCF&&![0xC4,0xC8,0xCC].includes(m))return{h:b[i+5]<<8|b[i+6],w:b[i+7]<<8|b[i+8],c:b[i+9]};if(m>=0xD0&&m<=0xD9||m===1){i+=2;continue}i+=2+(b[i+2]<<8|b[i+3])}return null}
// Una hoja por foto, sin volver a comprimir
export function pdfDe(fotos){const P=[],pos=[];let n=0;const pon=x=>{const u=typeof x==='string'?te.encode(x):x;P.push(u);n+=u.length},obj=(i,...x)=>{pos[i]=n;pon(`${i} 0 obj\n`);x.forEach(pon);pon('\nendobj\n')};pon('%PDF-1.4\n');pon(new Uint8Array([37,226,227,207,211,10]));
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${fotos.length}/Kids[${fotos.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 fotos.forEach((b,i)=>{const m=medida(b),k=3+i*3,W=595,H=Math.round(W*m.h/m.w*100)/100,t=`q ${W} 0 0 ${H} 0 0 cm /F Do Q`;obj(k,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</F ${k+1} 0 R>>>>/Contents ${k+2} 0 R>>`);obj(k+1,`<</Type/XObject/Subtype/Image/Width ${m.w}/Height ${m.h}/BitsPerComponent 8/ColorSpace/${m.c===1?'DeviceGray':'DeviceRGB'}/Filter/DCTDecode/Length ${b.length}>>\nstream\n`,b,'\nendstream');obj(k+2,`<</Length ${t.length}>>\nstream\n${t}\nendstream`)});
 const x=n,z=pos.length;pon(`xref\n0 ${z}\n0000000000 65535 f \n`);for(let i=1;i<z;i++)pon(String(pos[i]).padStart(10,'0')+' 00000 n \n');pon(`trailer\n<</Size ${z}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(P,{type:'application/pdf'})}
// "Ana - Tarjeta de embarque - MDZ a LIM.pdf", sin repetir nombres
export function nombrar(l,tipo){const ya=new Map;return l.map(d=>{const t=(d.titulo||'').trim(),n=tipo(d),q=d.de?d.de.split(' ')[0]:'',T=t.toLowerCase(),b=[q&&!T.includes(q.toLowerCase())?q:'',T.includes(n.toLowerCase())?'':n,t].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90).trim()||'Papel',k=b.toLowerCase(),v=(ya.get(k)||0)+1;ya.set(k,v);return b+(v>1?` (${v})`:'')+'.pdf'})}
