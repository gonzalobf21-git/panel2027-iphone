// Búsqueda sin acentos ni mayúsculas, por palabras y perdonando una errata. Se prepara al abrir; con cada tecla solo se mira el vocabulario.
export const llano=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const palabras=s=>llano(s).match(/[a-z0-9]+/g)||[];
// l: [{t: título, x: lo demás que se puede escribir para encontrarlo, w: preferencia}]
export function indice(l){const v=new Map(),pon=(i,s,c)=>palabras(s).forEach((w,n)=>{const a=v.get(w);if(a)a.push(i,c,n);else v.set(w,[i,c,n])});l.forEach((o,i)=>{pon(i,o.t,0);if(o.x)pon(i,o.x,1)});return{l,v:[...v]}}
// q se queda a un solo cambio del principio de w: una letra cambiada, de más, de menos o dos del revés
export function casi(q,w){let i=0;while(i<q.length&&q[i]===w[i])i++;if(i===q.length)return true;const e=(a,b)=>w.startsWith(q.slice(a),b);return e(i+1,i+1)||e(i+1,i)||e(i,i+1)||q[i]===w[i+1]&&q[i+1]===w[i]&&e(i+2,i+2)}
const directa=(q,w)=>w===q?100:w.startsWith(q)?82-Math.min(20,w.length-q.length):q.length>2&&w.includes(q)?40:0;
export function busca(texto,ix){
  const qs=palabras(texto);if(!qs.length)return[];
  const una=(q,errata)=>{const m=new Map();for(const[w,a]of ix.v){const p=errata?q.length>3&&casi(q,w)?26:0:directa(q,w);if(p)for(let j=0;j<a.length;j+=3){const n=p+(a[j+1]?0:14)-Math.min(6,a[j+2]);if(n>(m.get(a[j])||0))m.set(a[j],n)}}return m};
  const cruza=ms=>{const[a,...r]=ms.sort((x,y)=>x.size-y.size),s=[];for(const[i,p]of a){let t=p;if(r.every(m=>{const n=m.get(i);if(n)t+=n;return n}))s.push([i,t/ms.length])}return s};
  let l=cruza(qs.map(q=>{const m=una(q);return m.size?m:una(q,true)}));if(!l.length&&qs.some(q=>q.length>3))l=cruza(qs.map(q=>{const m=una(q);for(const[i,p]of una(q,true))if(!m.has(i))m.set(i,p);return m}));
  const f=qs.join(' ');return l.map(([i,p])=>{const o=ix.l[i];return{o,p:p+(o.w||0)+(palabras(o.t).join(' ').startsWith(f)?22:0)}}).sort((a,b)=>b.p-a.p)}
// Marca en el título lo que coincide
export function marca(t,q,esc){const qs=palabras(q);return String(t).split(/([\p{L}\p{N}]+)/u).map((s,i)=>{if(i%2===0)return esc(s);const w=llano(s),k=qs.filter(x=>w.startsWith(x)).sort((a,b)=>b.length-a.length)[0];return k?`<mark>${esc(s.slice(0,k.length))}</mark>${esc(s.slice(k.length))}`:esc(s)}).join('')}
