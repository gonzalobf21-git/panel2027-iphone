// Mapas, la parte sin pantalla: el árbol de ramas, su colocación y lo que ha salido de cada una.
// Rama: {id,name,kids} y, si hace falta, f (1 plegada, 0 abierta a mano), c (color 0 a 7) y l ([{k:'todo'|'aim'|'ev',id}])
export const COLS=8,AUTO=60;   // con más ramas que esto, un mapa se abre plegado por el primer nivel
const txt=v=>typeof v==='string'?v:v==null?'':String(v);let n0=0;
export function limpiaMapa(o){const ya=new Set();
  const una=n=>{let id=txt(n.id);if(!id||ya.has(id))id='r'+Date.now().toString(36)+(++n0).toString(36);ya.add(id);
    const r={id,name:txt(n.name),kids:(Array.isArray(n.kids)?n.kids:[]).filter(k=>k&&typeof k==='object').map(una)};
    if(n.f===0||n.f===1)r.f=n.f;if(Number.isInteger(n.c)&&n.c>=0&&n.c<COLS)r.c=n.c;
    const l=(Array.isArray(n.l)?n.l:[]).filter(x=>x&&['todo','aim','ev'].includes(x.k)&&x.id!=null).map(x=>({k:x.k,id:txt(x.id)})).slice(0,20);if(l.length)r.l=l;return r};return una(o)}
export function halla(raiz,id){let r=null;(function baja(n,cam){if(r)return;if(n.id===id){r={n,p:cam.at(-1)||null,cam};return}for(const k of n.kids)baja(k,[...cam,n])})(raiz,[]);return r}
export const cuenta=n=>n.kids.reduce((a,k)=>a+1+cuenta(k),0);
export const ramaDe=(raiz,k,id)=>{let r=null;(function baja(n){if(r)return;if(n.l?.some(x=>x.k===k&&x.id===id))r=n;else n.kids.forEach(baja)})(raiz);return r};
export const colorDe=(raiz,id)=>{const r=halla(raiz,id),p=r&&(r.cam[1]||r.n);return!r||p===raiz?-1:p.c??raiz.kids.indexOf(p)%COLS};
// Parte un nombre en renglones que quepan. Si no cabe en los que hay, acaba en puntos suspensivos y entero se lee al pasar el ratón
export function renglones(t,mide,max=220,tope=3){const l=[];let r='';
  for(let w of txt(t).split(/\s+/).filter(Boolean)){while(mide(w)>max){const c=[...w];let i=c.length;while(i>1&&mide(c.slice(0,i).join(''))>max)i--;if(r){l.push(r);r=''}if(i===c.length)break;l.push(c.slice(0,i).join(''));w=c.slice(i).join('')}
    const s=r?r+' '+w:w;if(r&&mide(s)>max){l.push(r);r=w}else r=s}
  if(r||!l.length)l.push(r);if(l.length>tope){l.length=tope;let u=[...l[tope-1]];while(u.length&&mide(u.join('')+'…')>max)u.pop();l[tope-1]=u.join('').trimEnd()+'…'}return l}
// Colocación sin solapes: cada rama ocupa una franja tan alta como todo lo que lleva dentro, y las franjas van una debajo de otra.
// Las impares van a la derecha y las pares a la izquierda, para que añadir una al final no mueva las demás de lado
export function coloca(cur,{mide,plegada=()=>false,color=(n,i)=>i%COLS,hueco=34,aire=12}){
  const nodos=[],lineas=[],m=new Map(),M=(n,v)=>{let x=m.get(n);if(!x)m.set(n,x=mide(n,v));return x},hijos=(n,v)=>v&&plegada(n,v)?[]:n.kids;
  const alto=(n,v)=>{const x=M(n,v);return x.a??=Math.max(x.h+aire,hijos(n,v).reduce((a,k)=>a+alto(k,v+1),0))};
  const c=M(cur,0),caja=[-c.w/2,-c.h/2,c.w/2,c.h/2];nodos.push({n:cur,p:null,niv:0,dir:0,x:-c.w/2,y:0,w:c.w,h:c.h,l:c.l,col:-1,pos:1,tot:1});
  const lado=(l,p,niv,dir,ax,ay,col)=>{let y=ay-l.reduce((a,[k])=>a+alto(k,niv),0)/2;
    for(const[k,i]of l){const al=alto(k,niv),x=M(k,niv),cy=y+al/2,x0=ax+dir*hueco,x1=dir>0?x0:x0-x.w,co=col??color(k,i),pl=k.kids.length&&plegada(k,niv);y+=al;
      lineas.push({x0:ax,y0:ay,x1:x0,y1:cy,col:co,niv});nodos.push({n:k,p,niv,dir,x:x1,y:cy,w:x.w,h:x.h,l:x.l,col:co,oc:pl?cuenta(k):0,pos:i+1,tot:p.kids.length});
      caja[0]=Math.min(caja[0],x1-30);caja[1]=Math.min(caja[1],cy-x.h/2);caja[2]=Math.max(caja[2],x1+x.w+30);caja[3]=Math.max(caja[3],cy+x.h/2);
      const kk=hijos(k,niv);if(kk.length)lado(kk.map((q,j)=>[q,j]),k,niv+1,dir,dir>0?x1+x.w:x1,cy,co)}};
  const l=cur.kids.map((k,i)=>[k,i]);lado(l.filter(([,i])=>!(i%2)),cur,1,1,c.w/2,0);lado(l.filter(([,i])=>i%2),cur,1,-1,-c.w/2,0);return{nodos,lineas,caja}}
// A dónde lleva cada flecha: hacia fuera entra en la rama, hacia dentro vuelve, y arriba o abajo pasa a la de al lado en la misma columna
export function vecina(L,id,tecla){const a=L.nodos.find(q=>q.n.id===id);if(!a)return null;const dir=tecla==='ArrowRight'?1:tecla==='ArrowLeft'?-1:0;
  if(dir){if(!a.dir)return L.nodos.filter(q=>q.p===a.n&&q.dir===dir).sort((x,y)=>Math.abs(x.y)-Math.abs(y.y))[0]?.n.id||null;if(dir!==a.dir)return a.p?.id||null;return a.oc?'abre':L.nodos.filter(q=>q.p===a.n).sort((x,y)=>Math.abs(x.y-a.y)-Math.abs(y.y-a.y))[0]?.n.id||null}
  const s=tecla==='ArrowDown'?1:-1;return L.nodos.filter(q=>q.dir===a.dir&&q.niv===a.niv&&(q.y-a.y)*s>0).sort((x,y)=>(x.y-y.y)*s)[0]?.n.id||null}
// Cambia de sitio una rama entre sus hermanas. En el primer nivel salta de dos en dos, porque se reparten a los dos lados
export function mueve(raiz,id,s,deDos){const r=halla(raiz,id);if(!r?.p)return false;const k=r.p.kids,i=k.indexOf(r.n),j=i+s*(deDos?2:1);if(j<0||j>=k.length)return false;if(deDos)[k[i],k[j]]=[k[j],k[i]];else{k.splice(i,1);k.splice(j,0,r.n)}return true}
