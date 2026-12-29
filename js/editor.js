// Editor de notas: se ve con formato mientras se escribe. Lo que hay en pantalla ES el Markdown: los signos siguen en el texto, escondidos, así que no se puede perder una letra. Pruebas: tests/editor.test.js y tests/notas-ui.js
import {esc,flat} from './util.js';

/* ---------- Puro: qué es cada línea y cada trozo ---------- */
const BLOQUE=/^(\s*)(?:([-*+]) \[([ xX])\] |([-*+]) |(\d{1,9})([.)]) )/,PAL=/[\p{L}\p{N}]/u,LARGA=4000;
// t: p, h1 a h3, ul, ol, ck (casilla), q (cita), cod (dentro de ```), val (la línea de ```), hr. m: cuánto ocupa el signo del principio
export function tipos(l){let dentro=false;return l.map(x=>{
  if(/^\s*```/.test(x)){dentro=!dentro;return{t:'val',m:0}}if(dentro)return{t:'cod',m:0};
  let r=/^(#{1,6}) +/.exec(x);if(r)return{t:'h'+Math.min(3,r[1].length),m:r[0].length};
  if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(x))return{t:'hr',m:0};
  if(r=BLOQUE.exec(x))return r[2]?{t:'ck',m:r[0].length,on:r[3]!==' ',s:sangra(r[1])}:r[4]?{t:'ul',m:r[0].length,s:sangra(r[1])}:{t:'ol',m:r[0].length,s:sangra(r[1]),n:r[5]+r[6]};
  if(r=/^> ?/.exec(x))return{t:'q',m:r[0].length};return{t:'p',m:0}})}
const sangra=s=>Math.min(6,Math.floor(s.replace(/\t/g,'  ').length/2));
const m=s=>`<span class="m">${esc(s)}</span>`,tk=(k,a,b,h)=>`<span class="tk" data-k="${k}" data-i="${a}" data-f="${b}">${h}</span>`;
// Dónde se cierra un signo que se abre en i. Pegado a letras por los dos lados no es formato: 2*3*4 y mi_variable_x se quedan como están
function cierra(s,i,c,n){const v=s[i+n];if(!v||/\s/.test(v))return-1;const libre=!i||!PAL.test(s[i-1]);if(c==='_'&&!libre)return-1;
  for(let j=i+n+1;j<=s.length-n;j++){if(s[j-1]==='\\'&&s[j-2]!=='\\')continue;if(s.startsWith(c.repeat(n),j)&&s[j+n]!==c&&!/\s/.test(s[j-1])&&(n>1||s[j-1]!==c)){const fuera=j+n>=s.length||!PAL.test(s[j+n]);if(c==='_'?fuera:libre||fuera)return j}}return-1}
const url=s=>{let u=/^https?:\/\/[^\s<>"`]+/i.exec(s)?.[0]||'';while(/[.,;:!?'»\]]$/.test(u)||u.endsWith(')')&&u.split(')').length>u.split('(').length)u=u.slice(0,-1);return/^https?:\/\/.+/i.test(u)?u:''};
// Una línea ya con formato. d: por dónde empieza dentro de su línea
export function linea(s,d=0){if(s.length>LARGA)return esc(s);let h='',t='',i=0;const echa=()=>{h+=esc(t);t=''};
  while(i<s.length){const c=s[i];
    if(c==='\\'&&/[\\`*_~[\]()#>+.!-]/.test(s[i+1]||'')){echa();h+=tk('e',d+i,d+i+2,m('\\')+esc(s[i+1]));i+=2;continue}
    if(c==='`'){const n=/^`+/.exec(s.slice(i))[0].length;let j=i+n;for(;;){j=s.indexOf('`'.repeat(n),j);if(j<0||s[j+n]!=='`')break;while(s[j]==='`')j++}
      if(j>i+n){echa();h+=tk('c',d+i,d+j+n,m(s.slice(i,i+n))+`<code>${esc(s.slice(i+n,j))}</code>`+m(s.slice(j,j+n)));i=j+n;continue}t+=s.slice(i,i+n);i+=n;continue}
    if(c==='*'||c==='_'||c==='~'){let n=1;while(s[i+n]===c)n++;const j=n<4&&(c!=='~'||n===2)?cierra(s,i,c,n):-1;
      if(j>0){const g=linea(s.slice(i+n,j),d+i+n);echa();h+=tk(c==='~'?'s':['i','b','bi'][n-1],d+i,d+j+n,m(s.slice(i,i+n))+(c==='~'?`<s>${g}</s>`:n===1?`<em>${g}</em>`:n===2?`<strong>${g}</strong>`:`<strong><em>${g}</em></strong>`)+m(s.slice(j,j+n)));i=j+n;continue}t+=s.slice(i,i+n);i+=n;continue}
    if(c==='['){const r=/^\[([^[\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/.exec(s.slice(i));if(r){echa();h+=tk('a',d+i,d+i+r[0].length,m('[')+`<a data-url="${esc(r[2])}">${linea(r[1],d+i+1)}</a>`+m(`](${r[2]})`));i+=r[0].length;continue}}
    if((c==='h'||c==='H')&&(!i||!PAL.test(s[i-1]))){const u=url(s.slice(i));if(u){echa();h+=`<a data-url="${esc(u)}">${esc(u)}</a>`;i+=u.length;continue}}
    t+=c;i++}
  echa();return h}
const CLASE=x=>`l ${x.t}${x.on?' hecha':''}`;
function fila(s,x){const c=x.t==='cod'||x.t==='val'||x.t==='hr'?esc(s):(x.m?m(s.slice(0,x.m)):'')+linea(s.slice(x.m),x.m);
  return `<div class="${CLASE(x)}"${x.s?` style="--s:${x.s}"`:''}${x.n?` data-n="${x.n}"`:''}>${x.t==='ck'?`<input type="checkbox" tabindex="-1" contenteditable="false" aria-label="Hecho"${x.on?' checked':''}>`:''}${c}${s.length>x.m?'':'<br>'}</div>`}
export const pagina=t=>{const l=t.split('\n'),x=tipos(l);return l.map((s,i)=>fila(s,x[i])).join('')};
// Sin signos, para buscar, resumir y enseñar en listas
const desnuda=s=>/[\\`*_~[]/.test(s)?linea(s).replace(/<span class="m">[^<]*<\/span>|<[^>]*>/g,'').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)):s;
export const plano=t=>{const l=t.split('\n'),x=tipos(l);return l.map((s,i)=>x[i].t==='val'||x[i].t==='hr'?'':x[i].t==='cod'?s:desnuda(s.slice(x[i].m))).join('\n')};
// Para el PDF: lo mismo, sin signos ni nada que pulsar
export const quieta=t=>pagina(t).replace(/<span class="m">[^<]*<\/span>/g,'').replace(/<input type="checkbox"[^>]*?( checked)?>/g,(_,c)=>`<i class="cj${c?' si':''}"></i>`);
// Al pulsar Intro: qué signo lleva la línea nueva
const sigue=(s,x)=>x.t==='ck'?s.slice(0,x.m).replace(/\[[xX]\]/,'[ ]'):x.t==='ul'||x.t==='q'?s.slice(0,x.m):x.t==='ol'?s.slice(0,x.m).replace(/\d+/,n=>+n+1):'';
const SIGNO={h1:'# ',h2:'## ',h3:'### ',ul:'- ',ck:'- [ ] ',q:'> '};

/* ---------- El editor ---------- */
export function monta({texto='',alCambiar=()=>{},alMover=()=>{},abrir=()=>{},nombre='Texto de la nota',ayuda=''}={}){
  const ed=document.createElement('div');Object.assign(ed,{className:'md',contentEditable:'plaintext-only',spellcheck:true,lang:'es'});for(const[k,v]of Object.entries({role:'textbox','aria-multiline':'true','aria-label':nombre,'data-ph':ayuda}))ed.setAttribute(k,v);
  let T=texto,L=[],X=[],sel=[0,0],compone=false,atras=[],alante=[],ultimo={k:'',t:0},buscado='';
  const base=i=>{let n=0;for(let k=0;k<i;k++)n+=L[k].length+1;return n},donde=o=>{let i=0;while(i<L.length-1&&o>L[i].length){o-=L[i].length+1;i++}return[i,Math.min(o,L[i].length)]};
  // De la pantalla al texto y al revés
  const filaDe=n=>{while(n&&n.parentNode!==ed)n=n.parentNode;return n};
  function off(n,o){if(n===ed)return o>=L.length?T.length:base(o);const f=filaDe(n);if(!f)return T.length;const i=[...ed.children].indexOf(f),r=document.createRange();r.setStart(f,0);r.setEnd(n,o);return base(i)+Math.max(Math.min(X[i].m,L[i].length),Math.min(L[i].length,r.toString().length))}
  function punto(o){const[i,c]=donde(o),f=ed.children[i];let q=c,ult=null;const w=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const v=n.parentNode.className==='m'&&n.parentNode.parentNode===f;if(q<n.length||q===n.length&&!v)return[n,q];q-=n.length;ult=v?ult:n}
    return ult?[ult,ult.length]:[f,[...f.childNodes].findIndex(n=>n.nodeName==='BR')]}
  const lee=()=>{const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode))return null;return[off(s.anchorNode,s.anchorOffset),off(s.focusNode,s.focusOffset)]};
  function ponSel(a,b=a){sel=[a,b];if(!ed.isConnected)return;marca();const[n,o]=punto(a),[n2,o2]=punto(b);getSelection().setBaseAndExtent(n,o,n2,o2)}
  // Los signos del trozo donde está el cursor se ven; los demás, no
  function marca(){for(const e of ed.querySelectorAll('.on'))e.classList.remove('on');const[i,c]=donde(sel[1]),f=ed.children[i];if(f)for(const e of f.querySelectorAll('.tk'))if(+e.dataset.i<=c&&c<=+e.dataset.f)e.classList.add('on');alMover()}
  function pinta(){const l=T.split('\n'),x=tipos(l);ed.classList.toggle('larga',l.length>300);ed.classList.toggle('vacio',!T);const igual=(i,j)=>L[i]===l[j]&&X[i].t===x[j].t&&X[i].on===x[j].on;if(!ed.children.length){L=l;X=x;ed.innerHTML=pagina(T);return resalta()}
    let a=0,z=0;while(a<L.length&&a<l.length&&igual(a,a))a++;while(z<L.length-a&&z<l.length-a&&igual(L.length-1-z,l.length-1-z))z++;
    const tope=ed.children[L.length-z]||null;for(let k=L.length-z-1;k>=a;k--)ed.children[k].remove();const d=document.createElement('template');d.innerHTML=l.slice(a,l.length-z).map((s,k)=>fila(s,x[a+k])).join('');ed.insertBefore(d.content,tope);L=l;X=x;resalta()}
  // Todo cambio pasa por aquí
  function cambia(a,b,s,ca=a+s.length,cb=ca,k=''){const n=T.slice(0,a)+s+T.slice(b);if(n===T&&!k)return ponSel(ca,cb);const t=Date.now();if(!k||k!==ultimo.k||t-ultimo.t>900||a!==ultimo.p&&k==='pon'){atras.push([T,...sel]);if(atras.length>400)atras.shift()}
    alante=[];ultimo={k,t,p:ca};T=n;pinta();ponSel(ca,cb);alCambiar(T)}
  const vuelve=(de,a)=>{const x=de.pop();if(!x)return;a.push([T,...sel]);T=x[0];ultimo={k:'',t:0};pinta();ponSel(x[1],x[2]);alCambiar(T);asoma()};
  const orden=()=>sel[0]<sel[1]?sel:[sel[1],sel[0]],asoma=()=>{const s=getSelection(),n=s.focusNode;(n?.nodeType===3?n.parentNode:n)?.scrollIntoView?.({block:'nearest'})};
  function escribe(s){const[a,b]=orden();
    if(s===' '&&a===b){const[i,c]=donde(a),r=/^(\s*)(?:[-*+] )?\[(|x|X)\]$/.exec(L[i].slice(0,c));if(r&&X[i].t!=='cod'){const p=`${r[1]}- [${r[2]||' '}] `;return cambia(base(i),a,p,base(i)+p.length)}}   // «[] » es una casilla
    cambia(a,b,s,a+s.length,a+s.length,s.length===1&&s!==' '?'pon':'');asoma()}
  function intro(solo){const[a,b]=orden(),[i,c]=donde(a),x=X[i];if(!solo&&a===b&&x.m&&L[i].length===x.m)return cambia(base(i),a,'',base(i));   // en un punto vacío, se acaba la lista
    const p=solo||c<x.m?'':sigue(L[i],x);cambia(a,b,'\n'+p)}
  function borra(e){let[a,b]=orden();if(a!==b)return cambia(a,b,'',a);const at=!/Forward/.test(e.inputType),[i,c]=donde(a);
    if(at&&X[i].m&&c<=X[i].m){const s=/^\s{1,2}/.exec(L[i])?.[0];return s?cambia(base(i),base(i)+s.length,'',a-s.length):cambia(base(i),base(i)+X[i].m,'',base(i))}   // al principio, quita el signo antes que juntar líneas
    const r=e.getTargetRanges?.()[0];if(r){a=off(r.startContainer,r.startOffset);b=off(r.endContainer,r.endOffset)}if(a>b)[a,b]=[b,a];if(a===b){if(at){if(!a)return;a--}else{if(b>=T.length)return;b++}}cambia(a,b,'',a,a,'quita')}
  const limpio=s=>s.replace(/\r\n?/g,'\n').replace(/[\u200B\uFEFF]/g,'').replace(/\u00A0/g,' ');
  function pega(s){s=limpio(s);if(!s)return;const[a,b]=orden(),q=T.slice(a,b);if(a!==b&&!q.includes('\n')&&url(s.trim())===s.trim()&&!/[[\]]/.test(q))return cambia(a,b,`[${q}](${s.trim()})`);cambia(a,b,s);asoma()}
  const copia=()=>{let[a,b]=orden();const[i,c]=donde(a);if(T.slice(a,b).includes('\n')&&X[i].m&&c<=X[i].m)a=base(i);return T.slice(a,b)};
  ed.addEventListener('beforeinput',e=>{if(compone||e.inputType==='insertCompositionText'||!e.cancelable)return;e.preventDefault();sel=lee()||sel;const t=e.inputType;
    if(t==='historyUndo')return vuelve(atras,alante);if(t==='historyRedo')return vuelve(alante,atras);if(t==='insertParagraph')return intro();if(t==='insertLineBreak')return intro(true);if(t.startsWith('delete'))return borra(e);if(t==='formatBold'||t==='formatItalic')return accion(t==='formatBold'?'b':'i');
    if(t==='insertReplacementText'||t==='insertFromDrop'){const r=e.getTargetRanges()[0];if(r)sel=[off(r.startContainer,r.startOffset),off(r.endContainer,r.endOffset)];return pega(e.data??e.dataTransfer?.getData('text/plain')??'')}
    if(e.data)escribe(limpio(e.data))});
  ed.addEventListener('compositionstart',()=>{sel=lee()||sel;if(sel[0]!==sel[1]){const[a,b]=orden();cambia(a,b,'')}compone=true});
  ed.addEventListener('compositionend',()=>{compone=false;const n=[...ed.childNodes].map(x=>x.textContent).join('\n').replace(/\u00A0/g,' '),s=getSelection(),f=filaDe(s.focusNode)||ed.lastChild,i=[...ed.childNodes].indexOf(f),r=document.createRange();r.setStart(f,0);if(f.contains(s.focusNode))r.setEnd(s.focusNode,s.focusOffset);else r.setEnd(f,f.childNodes.length);const c=r.toString().length;
    atras.push([T,...sel]);alante=[];T=n;L=[];X=[];ed.replaceChildren();pinta();ponSel(Math.min(T.length,base(i)+c));alCambiar(T)});
  ed.addEventListener('paste',e=>{e.preventDefault();sel=lee()||sel;pega(e.clipboardData.getData('text/plain'))});
  for(const k of['copy','cut'])ed.addEventListener(k,e=>{e.preventDefault();sel=lee()||sel;if(sel[0]===sel[1])return;e.clipboardData.setData('text/plain',copia());if(k==='cut'){const[a,b]=orden();cambia(a,b,'')}});
  ed.addEventListener('dragstart',e=>e.preventDefault());
  const alSel=()=>{if(compone||!ed.isConnected)return;const s=lee();if(s&&(s[0]!==sel[0]||s[1]!==sel[1])){sel=s;ultimo.k='';marca()}};document.addEventListener('selectionchange',alSel);
  ed.addEventListener('click',e=>{const f=filaDe(e.target);if(e.target.type==='checkbox'){e.preventDefault();return setTimeout(()=>casilla([...ed.children].indexOf(f)))}const a=e.target.closest('a[data-url]');if(a&&(e.ctrlKey||e.metaKey)){e.preventDefault();abrir(a.dataset.url)}});
  ed.addEventListener('keydown',e=>{if(e.isComposing)return;const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),hace=f=>{e.preventDefault();e.stopPropagation();sel=lee()||sel;f()};
    if(c&&!e.altKey){if(k==='z')return hace(()=>e.shiftKey?vuelve(alante,atras):vuelve(atras,alante));if(k==='y')return hace(()=>vuelve(alante,atras));if(k==='b'||k==='i'&&!e.shiftKey)return hace(()=>accion(k));if(k==='e')return hace(()=>accion('c'));if(k==='enter')return hace(()=>casilla(donde(sel[1])[0]))}
    if(k==='enter'&&!c&&!e.altKey)return hace(()=>{intro(e.shiftKey);asoma()});
    if(k==='tab'&&!c&&!e.altKey){const[i,z]=[donde(orden()[0])[0],donde(orden()[1])[0]];sel=lee()||sel;if(['ul','ol','ck'].includes(X[donde(sel[1])[0]].t))hace(()=>renglones((s,x)=>['ul','ol','ck'].includes(x.t)?e.shiftKey?s.replace(/^ {1,2}|^\t/,''):x.s<6?'  '+s:s:s,i,z))}});
  // Cambia renglones enteros y deja la selección en su sitio
  function renglones(f,i=donde(orden()[0])[0],z=donde(orden()[1])[0]){const n=L.slice(i,z+1).map((s,k)=>f(s,X[i+k],k)),a=base(i),b=a+L.slice(i,z+1).join('\n').length,mueve=o=>{const[r,c]=donde(o);if(r<i||r>z)return o;let p=a;for(let k=i;k<r;k++)p+=n[k-i].length+1;return p+Math.max(0,Math.min(n[r-i].length,c+n[r-i].length-L[r].length))};cambia(a,b,n.join('\n'),mueve(sel[0]),mueve(sel[1]))}
  const casilla=i=>{const x=X[i];if(!x||x.t!=='ck')return;const[a,b]=sel,p=base(i)+L[i].indexOf('[')+1;cambia(p,p+1,x.on?' ':'x',a,b)};
  function accion(k){sel=lee()||sel;const[a,b]=orden(),[i,c]=donde(a);
    if(['ul','ol','ck','q','h'].includes(k)){const de=X[i].t,q=k==='h'?{h1:'h2',h2:'h3',h3:''}[de]??'h1':'',z=donde(b)[0],todas=X.slice(i,z+1).every(x=>x.t===k);return renglones((s,x,n)=>{if(x.t==='cod'||x.t==='val')return s;const r=s.slice(x.m),g=/^\s*/.exec(s)[0];return k==='h'?(SIGNO[q]||'')+r:todas?r:k==='ol'?g+(n+1)+'. '+r:g+SIGNO[k]+r},i,z)}
    if(k==='a'){const q=T.slice(a,b).replace(/\n/g,' ')||'texto',u='https://';return cambia(a,b,`[${q}](${u})`,a+q.length+3,a+q.length+3+u.length)}
    const S={b:'**',i:'*',c:'`',s:'~~'}[k],n=S.length;
    if(a===b){const t=[...ed.children[i].querySelectorAll('.tk')].filter(e=>e.dataset.k===k&&+e.dataset.i<=c&&c<=+e.dataset.f).at(-1);if(t){const p=base(i),x=+t.dataset.i,y=+t.dataset.f;return cambia(p+x,p+y,L[i].slice(x+n,y-n),Math.max(p+x,Math.min(a-n,p+y-2*n)))}
      let x=c,y=c;while(x>X[i].m&&PAL.test(L[i][x-1]))x--;while(y<L[i].length&&PAL.test(L[i][y]))y++;const p=base(i);return x<y?cambia(p+x,p+y,S+L[i].slice(x,y)+S,a+n):cambia(a,b,S+S,a+n)}
    const q=T.slice(a,b);if(!q.includes('\n')){if(q.startsWith(S)&&q.endsWith(S)&&q.length>2*n)return cambia(a,b,q.slice(n,-n),a,b-2*n);if(T.slice(a-n,a)===S&&T.slice(b,b+n)===S)return cambia(a-n,b+n,q,a-n,b-n)}
    const r=q.split('\n').map((s,j)=>{const y=a===base(i)||j?tipos([s])[0].m:0,o=s.slice(y),[,g,w,f]=/^(\s*)(.*?)(\s*)$/.exec(o);return w?s.slice(0,y)+g+S+w+S+f:s}).join('\n');cambia(a,b,r,a,a+r.length)}
  function resalta(q=buscado){buscado=q;if(!window.CSS?.highlights)return;const f=flat(q.trim());CSS.highlights.delete('busca');if(!f||!ed.children.length)return;const h=new Highlight();[...ed.children].forEach((e,i)=>{const t=flat(L[i]);for(let p=t.indexOf(f),v=0;p>=0&&v<50;p=t.indexOf(f,p+f.length),v++){const r=document.createRange(),en=o=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){if(o<=n.length)return[n,o];o-=n.length}return[e,0]};r.setStart(...en(p));r.setEnd(...en(p+f.length));h.add(r)}});CSS.highlights.set('busca',h)}
  pinta();
  return{nodo:ed,texto:()=>T,sel:()=>[...sel],foco:(o)=>{ed.focus({preventScroll:true});ponSel(...(o==null?sel:[o]))},pon:t=>{sel=[0,0];cambia(0,T.length,t,0)},accion:k=>{ed.focus({preventScroll:true});ponSel(...sel);accion(k)},busca:resalta,
    estado:()=>{const[i]=donde(sel[1]);return{t:X[i]?.t,k:[...ed.querySelectorAll('.tk.on')].map(e=>e.dataset.k)}},fuera:()=>document.removeEventListener('selectionchange',alSel)}}
