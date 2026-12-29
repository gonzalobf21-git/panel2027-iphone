// Mapas mentales: el árbol se coloca solo; se mueve, se acerca y se recorre con ratón, panel táctil o teclado, y sus ramas pasan al resto de la app.
import {$,$$,esc,uid,lim,pl,today,hhmm,corta,str} from './util.js';
import {S,st,save,byId,aimP} from './datos.js';
import {V,A,tras,draw,commit,change,toast,apila,pulsado,abrirCapa,cerrarCapa,calOk} from './nucleo.js';
import {btn,icb,cab,ic} from './comp.js';
import {AUTO,halla,cuenta,colorDe,renglones,coloca,vecina,mueve} from './mapas-datos.js';
import {limpiaAim} from './anio-datos.js';
import {uidEvento,porUid} from './calendario.js';
import {parse} from './interprete.js';
let foco='',sel='',edita=null,antes=null,cam=null,L=null,enfoca=false,auto=false,dentro=false;
const TONOS=['Azul','Naranja','Turquesa','Amarillo','Rosa','Verde','Morado','Rojo'],cur=()=>foco&&halla(S.map,foco)?.n||S.map,cual=id=>L?.nodos.find(q=>q.n.id===id);
export const editando=()=>edita;
const plegada=(n,v)=>n.f!=null?n.f===1:auto&&v===1&&cur()===S.map;

/* ---------- Lo que ha salido de cada rama ---------- */
const QUE={todo:['circle-check',o=>o.done?'Pendiente hecho':'En Pendientes'],aim:['target',o=>`Objetivo de ${o.y}, al ${aimP(o)} %`],ev:['calendar-days',o=>`En el calendario, ${corta(str(new Date(o.ini)))}`]};
const enlaces=n=>(n.l||[]).map((x,i)=>{const o=x.k==='todo'?byId('todos',x.id):x.k==='aim'?byId('aims',x.id):porUid(x.id);return o&&{i,k:x.k,o,ic:x.k==='todo'&&!o.done?'circle':QUE[x.k][0],t:QUE[x.k][1](o)}}).filter(Boolean);

/* ---------- Colocar y pintar ---------- */
const ctx=document.createElement('canvas').getContext('2d');let FU=[];
function letras(){const d=document.createElement('div');d.className='probeta';d.innerHTML='<i class="rama n0">x</i><i class="rama n1">x</i><i class="rama n2">x</i>';document.body.append(d);FU=[...d.children].map(e=>{const c=getComputedStyle(e);return{f:c.font,a:parseFloat(c.lineHeight)||20}});d.remove()}
function dispone(){letras();const c=cur(),suyo=c===S.map?-1:colorDe(S.map,c.id);
  const mide=(n,v)=>{const k=Math.min(v,2),g=FU[k],e=enlaces(n).length;ctx.font=g.f;const an=t=>ctx.measureText(t).width;if(n.id===edita)return{l:[n.name],w:240,h:Math.round(g.a+16)};const l=renglones(n.name||'…',an,k?180:200);return{l,w:Math.ceil(Math.max(k?24:80,...l.map(an))+(k?28:48)+(e?e*20+2:0)),h:Math.round(l.length*g.a+[28,16,12][k])}};
  L=coloca(c,{mide,plegada,color:(n,i)=>suyo<0?n.c??i%8:suyo})}
const curva=q=>{const m=(q.x0+q.x1)/2;return[q.x0,q.y0,m,q.y0,m,q.y1,q.x1,q.y1]},tinta=c=>c<0?'':`--c:var(--c${c+1})`;
function pinta(q,ini){const n=q.n,en=enlaces(n),e=`left:${q.x}px;top:${q.y-q.h/2}px;width:${q.w}px;height:${q.h}px;${tinta(q.col)}`,c=`rama n${Math.min(q.niv,2)}${n.id===sel?' sel':''}`;
  if(n.id===edita)return`<div class="${c} ed" style="${e}"><input id="mapin" data-node="${esc(n.id)}" value="${esc(n.name)}" maxlength="120" aria-label="Nombre de la rama" autocomplete="off"></div>`;
  return`<div class="${c}" role="treeitem" tabindex="${n.id===ini?0:-1}" aria-selected="${n.id===sel}" aria-level="${q.niv+1}" aria-posinset="${q.pos}" aria-setsize="${q.tot}" ${n.kids.length&&q.niv?`aria-expanded="${!q.oc}"`:''} aria-label="${esc([n.name||'Sin nombre',...en.map(x=>x.t)].join('. '))}" ${q.l.at(-1).endsWith('…')&&n.name?`data-tip="${esc(n.name)}"`:''} data-act="mapsel" data-id="${esc(n.id)}" style="${e}"><span>${q.l.map(esc).join('<br>')}</span>${en.length?`<span class="els" aria-hidden="true">${en.map(x=>`<span data-act="mapir" data-id="${esc(n.id)}" data-on="${x.i}" data-tip="${esc(x.t)}. Pulsa para abrirlo">${ic(x.ic,16)}</span>`).join('')}</span>`:''}</div>`
  +(n.kids.length&&q.niv?`<button type="button" class="pli ${q.oc?'':'ab'}" tabindex="-1" aria-hidden="true" aria-label="${q.oc?'Desplegar':'Plegar'}" style="left:${q.dir>0?q.x+q.w+15:q.x-15}px;top:${q.y}px;${tinta(q.col)}" data-act="mappli" data-id="${esc(n.id)}" data-tip="${q.oc?`Desplegar ${pl(q.oc,'rama')}`:'Plegar'}">${q.oc||ic('minus',12)}</button>`:'')}
function barra(){const q=cual(sel);if(!q||edita)return'';const n=q.n,raiz=n===S.map,h=halla(S.map,n.id),id=n.id;
  return`<div class="mbar" role="toolbar" aria-label="Rama: ${esc(n.name)}">${icb('plus','Añadir dentro',{act:'mapadd',id,tecla:'Insert'})}${icb('pencil','Cambiar el nombre',{act:'mapedit',id,tecla:'F2'})}${n.kids.length&&q.niv?icb(q.oc?'chevron-down':'chevron-up',q.oc?'Desplegar':'Plegar',{act:'mappli',id,tecla:'Espacio'}):''}${raiz?'':icb('arrow-right','Pasar a pendientes, objetivos o calendario',{act:'mappasa',id})}${h?.p===S.map?icb('palette','Color de la rama',{act:'mapcol',id}):''}${n.kids.length&&q.niv?icb('maximize','Ver solo esta rama',{act:'focus',id}):''}${raiz?'':icb('trash-2','Borrar',{act:'mapdel',id,tecla:'Supr'})}</div>`}
V.mapas=()=>{if(!dentro)auto=cuenta(S.map)>AUTO;const c=cur();if(c===S.map)foco='';dispone();if(!cual(sel))sel='';const t=[S.map,...S.map.kids];if(!t.includes(c))t.push(c);
  return cab('Mapas',icb('ellipsis','Más opciones del mapa',{act:'mapmas'})+btn('Añadir rama',{t:'pri',i:'plus',act:'mapadd',id:c.id}))+`<div class="tabs">${t.map(k=>`<button type="button" data-act="focus" data-id="${esc(k.id)}" aria-current="${k===c}">${esc(k.name)||'Sin nombre'}</button>`).join('')}</div>
  <section class="mapa" aria-label="Mapa"><div class="stage" id="stage"><div class="world" id="world" role="tree" aria-label="${esc(c.name)}" aria-describedby="mapayuda"><svg aria-hidden="true">${L.lineas.map(q=>{const p=curva(q);return`<path d="M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}" stroke="var(--c${q.col+1})" stroke-width="${q.niv===1?3:1.5}" fill="none"/>`}).join('')}</svg>${L.nodos.map(q=>pinta(q,sel||c.id)).join('')}</div></div><div id="mbar">${barra()}</div>
  <p class="tip ter" id="mapayuda">Pulsa una rama para ver qué puedes hacer con ella y dos veces para cambiarle el nombre. Con el teclado, las flechas te llevan de una a otra.</p><div class="zoom">${icb('minus','Alejar',{act:'zoom',id:.8,tecla:'-'})}${btn('Ajustar',{t:'p fan',act:'fit',tip:'Ver el mapa entero',tecla:'0'})}${icb('plus','Acercar',{act:'zoom',id:1.25,tecla:'+'})}</div></section>`};

/* ---------- Cámara ---------- */
const pon=()=>{const w=$('#world');if(!w||!cam)return;w.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.k})`;w.style.setProperty('--k',cam.k);const b=$('.mbar'),q=cual(sel);if(!b||!q)return;const r=$('#stage').getBoundingClientRect(),a=b.offsetWidth,h=b.offsetHeight,y0=cam.y+(q.y-q.h/2)*cam.k-h-10,x=lim(cam.x+(q.x+q.w/2)*cam.k-a/2,8,Math.max(8,r.width-a-8));b.style.transform=`translate(${x}px,${lim(y0<8?cam.y+(q.y+q.h/2)*cam.k+10:y0,8,Math.max(8,r.height-h-8))}px)`};
function ajusta(primera){const r=$('#stage').getBoundingClientRect(),[a,b,c,d]=L.caja,k=lim(Math.min((r.width-48)/(c-a),(r.height-48)/(d-b)),primera===true?12/parseFloat(/[\d.]+(?=px)/.exec(FU[2].f)[0]):.15,1.25);cam={k,x:r.width/2-((c-a)*k<=r.width?(a+c)/2*k:0),y:r.height/2-((d-b)*k<=r.height?(b+d)/2*k:0)};pon()}   // al abrir, nunca por debajo de 12 px reales: si no cabe, el tema en el centro
function zoom(f,px,py){const r=$('#stage').getBoundingClientRect(),x=px==null?r.width/2:px-r.left,y=py==null?r.height/2:py-r.top,k=lim(cam.k*f,.15,3);cam={k,x:x-(x-cam.x)*k/cam.k,y:y-(y-cam.y)*k/cam.k};pon()}
function asoma(id){const q=cual(id);if(!q||!cam)return;const r=$('#stage').getBoundingClientRect(),g=Math.min(72,r.width/6),m=(a,b,t)=>b-a>t-2*g?(t-a-b)/2:a<g?g-a:b>t-g?t-g-b:0;cam.x+=m(cam.x+q.x*cam.k,cam.x+(q.x+q.w)*cam.k,r.width);cam.y+=m(cam.y+(q.y-q.h/2)*cam.k,cam.y+(q.y+q.h/2)*cam.k,r.height);pon()}
tras.push(de=>{if(!$('#stage')){dentro=false;return}dentro=true;if(de!=='mapas'&&de)cam=null;if(cam)pon();else ajusta(true);const i=$('#mapin');if(i){asoma(edita);i.focus({preventScroll:true});i.select()}else if(enfoca&&sel){$(`.rama[data-id="${CSS.escape(sel)}"]`)?.focus({preventScroll:true});asoma(sel)}enfoca=false});
addEventListener('resize',()=>requestAnimationFrame(()=>$('#stage')&&L&&ajusta(true)));
let P=null;document.addEventListener('pointerdown',e=>{const s=e.target.closest('#stage');if(!s||e.button>1||e.target.closest('button,input,.rama'))return;if(sel&&!edita)elige('');P={x:e.clientX-cam.x,y:e.clientY-cam.y}});
document.addEventListener('pointermove',e=>{if(P&&$('#stage')){cam.x=e.clientX-P.x;cam.y=e.clientY-P.y;pon()}});for(const n of['pointerup','pointercancel'])document.addEventListener(n,()=>{P=null});
// La rueda acerca y dos dedos en el panel táctil mueven: lo decide el primer paso de cada gesto. Pellizcar, o Ctrl y la rueda, siempre acerca
let G={t:-1e3,z:false};document.addEventListener('wheel',e=>{if(!e.target.closest('#stage')||!cam)return;e.preventDefault();const p=e.deltaMode===1?33:1,dy=e.deltaY*p,dx=e.deltaX*p,t=performance.now();if(t-G.t>180)G.z=Math.abs(dy)>=60&&!dx;G.t=t;
  if(e.ctrlKey)zoom(Math.exp(-dy*(Math.abs(dy)<50?.01:.002)),e.clientX,e.clientY);else if(G.z)zoom(Math.exp(-dy*.0015),e.clientX,e.clientY);else{cam.x-=dx;cam.y-=dy;pon()}},{passive:false});

/* ---------- Cambios ---------- */
const pone=m=>{S.map=JSON.parse(m);edita=null;commit()},guarda=()=>JSON.stringify(S.map);
function elige(id,foca){sel=id;for(const e of $$('.rama[role]')){const s=e.dataset.id===id;e.classList.toggle('sel',s);e.setAttribute('aria-selected',s);if(id)e.tabIndex=s?0:-1;if(s&&foca)e.focus({preventScroll:true})}$('#mbar').innerHTML=barra();if(id)asoma(id);else pon()}
function nueva(pid,tras_){const r=halla(S.map,pid);if(!r)return commit();antes={m:guarda(),nueva:true};const n={id:uid(),name:'',kids:[]},k=r.n.kids;if(tras_)k.splice(k.findIndex(q=>q.id===tras_)+1,0,n);else k.push(n);if(cual(pid)?.oc)r.n.f=0;edita=sel=n.id;commit()}
export function acaba(){if(!edita)return;const id=edita,a=antes,i=$('#mapin'),r=halla(S.map,id),v=i?i.value.trim().replace(/\s+/g,' '):r?.n.name;edita=antes=null;if(!r)return;
  if(v){if(v!==r.n.name&&a)apila(()=>pone(a.m));r.n.name=v}else if(r.p&&!r.n.kids.length&&!r.n.name){r.p.kids=r.p.kids.filter(k=>k!==r.n);sel=r.p.id}}
const ver=A.view;A.view=i=>{if(edita){acaba();save()}ver(i)};
const liga=(n,k,id)=>(n.l??=[]).push({k,id}),nombre=n=>n.name.slice(0,200);
Object.assign(A,{
  focus:i=>{acaba();foco=i;cam=null;sel='';commit()},mapsel:i=>{if(edita){acaba();sel=i;enfoca=true;commit()}else elige(i,true)},
  mapedit:i=>{acaba();if(halla(S.map,i)){antes={m:guarda()};edita=sel=i}commit()},mapadd:i=>{acaba();nueva(i)},
  mapdel:i=>{const r=halla(S.map,i);if(!r?.p)return;const n=cuenta(r.n);edita=null;if(i===foco){foco=r.p===S.map?'':r.p.id;cam=null}sel=r.p.id;enfoca=true;change(n?`Rama borrada, con ${pl(n,'rama')} dentro`:'Rama borrada',()=>r.p.kids=r.p.kids.filter(k=>k!==r.n))},
  mappli:i=>{const q=cual(i);if(!q?.n.kids.length||!q.niv)return;acaba();q.n.f=q.oc?0:1;sel=i;commit();asoma(i)},zoom:f=>zoom(+f),fit:()=>ajusta(),
  mapmas:(_,b)=>abrirCapa(`<div class="menu">${btn('Desplegar todo',{t:'fan',i:'chevron-down',act:'maptodo',id:0})}${btn('Plegar todo',{t:'fan',i:'chevron-up',act:'maptodo',id:1})}<hr>${btn('Guardar como imagen',{t:'fan',i:'download',act:'mapimg'})}</div>`,b,{nombre:'Opciones del mapa'}),
  maptodo:v=>{cerrarCapa(false);const baja=(n,d)=>{if(n.kids.length&&d)n.f=+v;n.kids.forEach(k=>baja(k,d+1))};baja(cur(),0);cam=null;commit()},
  mapcol:(i,b)=>{const c=colorDe(S.map,i);abrirCapa(`<div class="menu">${TONOS.map((n,j)=>`<button type="button" class="btn fan" data-act="mapcolor" data-id="${j}" data-on="${esc(i)}" aria-pressed="${j===c}"><i class="pto" style="--k:var(--c${j+1})"></i>${n}${j===c?ic('check',16):''}</button>`).join('')}</div>`,b,{nombre:'Color de la rama'})},
  mapcolor:(j,b)=>{const a=guarda(),r=halla(S.map,b.dataset.on);cerrarCapa(false);if(!r)return;r.n.c=+j;apila(()=>pone(a));enfoca=true;commit()},
  mappasa:(i,b)=>{const n=halla(S.map,i).n,en=enlaces(n),k=n.kids.filter(q=>q.name&&!enlaces(q).some(x=>x.k==='todo')).length,y=Math.max(2027,+today().slice(0,4)),de=k=>en.some(x=>x.k===k);
    abrirCapa(`<div class="menu">${en.map(x=>btn(x.t,{t:'fan',i:x.ic,act:'mapir',id:i,tip:'Abrirlo',x:{'data-on':x.i}})).join('')}${en.length?'<hr>':''}${de('todo')?'':btn('A Pendientes',{t:'fan',i:'circle-check',act:'mapa1',id:i})}${de('aim')?'':btn(`A objetivos de ${y}`,{t:'fan',i:'target',act:'mapa2',id:i})}${btn('Al calendario…',{t:'fan',i:'calendar-plus',act:'mapa3',id:i})}${k?btn(k===1?'La rama de dentro, a Pendientes':`Las ${k} ramas de dentro, a Pendientes`,{t:'fan',i:'list-checks',act:'mapa4',id:i}):''}${en.length?'<hr>'+btn('Quitar los enlaces',{t:'fan',i:'link',act:'mapsuelta',id:i}):''}</div>`,b,{nombre:'Pasar la rama a',ancho:310})},
  mapa1:i=>{cerrarCapa(false);const n=halla(S.map,i).n;enfoca=true;change('En Pendientes: '+nombre(n),()=>{const t={id:uid(),text:nombre(n),done:false,at:null};S.todos.push(t);liga(n,'todo',t.id)})},
  mapa2:i=>{cerrarCapa(false);const n=halla(S.map,i).n,y=Math.max(2027,+today().slice(0,4)),k=n.kids.filter(q=>q.name);enfoca=true;change(`Objetivo de ${y}: ${nombre(n)}${k.length?`, con ${pl(k.length,'paso')}`:''}`,()=>{const a=limpiaAim({id:uid(),y,text:nombre(n),p:0,steps:k.map(q=>({id:uid(),text:nombre(q),done:false}))});S.aims.push(a);liga(n,'aim',a.id)})},
  mapa3:i=>{cerrarCapa(false);if(!calOk())return;const n=halla(S.map,i).n,p=parse(n.name),h=Math.min(22,new Date().getHours()+1)*60,s=p.timed&&p.start||hhmm(h),f=p.timed&&p.start&&p.end||hhmm(Math.min(1439,+s.slice(0,2)*60+ +s.slice(3)+60));
    window.calNuevo({title:p.timed?p.title:nombre(n),date:p.timed&&p.date||today(),start:s,end:f,alGuardar:e=>{const u=uidEvento(e),r=halla(S.map,i);if(!u||!r)return;liga(r.n,'ev',u);commit()}})},
  mapa4:i=>{cerrarCapa(false);const l=halla(S.map,i).n.kids.filter(q=>q.name&&!enlaces(q).some(x=>x.k==='todo'));enfoca=true;change(`${pl(l.length,'rama')} en Pendientes`,()=>l.forEach(n=>{const t={id:uid(),text:nombre(n),done:false,at:null};S.todos.push(t);liga(n,'todo',t.id)}))},
  mapsuelta:i=>{cerrarCapa(false);const n=halla(S.map,i).n;enfoca=true;change('Enlaces quitados. Lo enlazado sigue en su sitio',()=>delete n.l)},
  mapir:(i,b)=>{cerrarCapa(false);const x=enlaces(halla(S.map,i).n).find(x=>x.i===+b.dataset.on);if(!x)return;if(x.k==='ev')return window.calVer(x.o.id,x.o.ini);const v=x.k==='todo'?['hoy',`[data-act=todo][data-id="${CSS.escape(x.o.id)}"]`]:['anio',`[data-act=aimedit][data-id="${CSS.escape(x.o.id)}"]`];A.view(v[0]);if(x.k==='aim')A.anio(x.o.y);const e=$(v[1]);if(e){e.scrollIntoView({block:'center'});e.focus({preventScroll:true})}else toast(x.k==='todo'&&x.o.done?'Ya está hecho, por eso no sale en Hoy':'No está a la vista. Mira si tienes oculta esa tarjeta en Hoy')},
  mapver:i=>{cerrarCapa(false);const r=halla(S.map,i);if(!r)return toast('Esa rama ya no está en el mapa');acaba();foco='';cam=null;const g=cuenta(S.map)>AUTO;r.cam.forEach((n,v)=>{if(v&&(n.f===1||n.f==null&&g&&v===1))n.f=0});sel=i;enfoca=true;save();A.view('mapas')},
  mapimg:()=>{cerrarCapa(false);imagen()}});

/* ---------- Imagen ---------- */
async function imagen(){acaba();dispone();const[a,b,c,d]=L.caja,m=32,w=c-a+2*m,h=d-b+2*m,k=Math.min(2,12000/w,12000/h),lz=document.createElement('canvas');lz.width=Math.ceil(w*k);lz.height=Math.ceil(h*k);const g=lz.getContext('2d'),memo={};
  const tono=v=>memo[v]??=(()=>{const e=document.createElement('i');e.style.color=v;document.body.append(e);const r=getComputedStyle(e).color;e.remove();return r})(),caja=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
  g.fillStyle=tono('var(--sup1)');g.fillRect(0,0,lz.width,lz.height);g.scale(k,k);g.translate(m-a,m-b);g.textAlign='center';g.textBaseline='middle';
  for(const q of L.lineas){const p=curva(q);g.strokeStyle=tono(`var(--c${q.col+1})`);g.lineWidth=q.niv===1?3:1.5;g.beginPath();g.moveTo(p[0],p[1]);g.bezierCurveTo(...p.slice(2));g.stroke()}
  for(const q of L.nodos){const n=Math.min(q.niv,2),v=`var(--c${q.col+1})`;caja(q.x,q.y-q.h/2,q.w,q.h,n?12:16);g.fillStyle=tono(n===0?'var(--sup3)':n===1?`color-mix(in srgb,${v} 20%,var(--sup1))`:'var(--sup1)');g.fill();if(n){g.strokeStyle=tono(n===1?v:`color-mix(in srgb,${v} 50%,var(--sup1))`);g.lineWidth=1;g.stroke()}
    g.fillStyle=tono('var(--t-1)');g.font=FU[n].f;q.l.forEach((t,i)=>g.fillText(t,q.x+q.w/2,q.y+(i-(q.l.length-1)/2)*FU[n].a+1));
    if(q.oc){const t='+'+q.oc;g.font=FU[2].f;const an=Math.max(20,g.measureText(t).width+10),x=q.dir>0?q.x+q.w+15:q.x-15;caja(x-an/2,q.y-10,an,20,10);g.fillStyle=tono(v);g.fill();g.fillStyle=tono('var(--sup1)');g.fillText(t,x,q.y+1)}}
  const f=await new Promise(r=>lz.toBlob(r,'image/png'));if(!f)return toast('No se ha podido hacer la imagen. Pliega alguna rama y prueba otra vez.');const e=document.createElement('a');e.href=URL.createObjectURL(f);e.download=`Mapa ${cur().name.replace(/[\\/:*?"<>|]/g,' ').trim().slice(0,60)||'sin nombre'}.png`;e.click();setTimeout(()=>URL.revokeObjectURL(e.href),5000)}

/* ---------- Teclado y nombres ---------- */
document.addEventListener('dblclick',e=>{const r=e.target.closest('.rama[role]');if(r&&!e.target.closest('.els'))A.mapedit(r.dataset.id)});
document.addEventListener('focusout',e=>{if(e.target.id==='mapin'&&e.target.dataset.node===edita&&document.hasFocus())setTimeout(()=>{if(e.target.dataset.node===edita&&document.activeElement!==e.target&&!pulsado()){acaba();commit()}},250)});
document.addEventListener('keydown',e=>{const t=e.target,k=e.key;
  if(t.id==='mapin'){if(!['Enter','Tab','Escape'].includes(k))return;e.preventDefault();e.stopImmediatePropagation();const id=edita,r=halla(S.map,id),era=antes?.nueva;if(!r)return;enfoca=true;if(k==='Escape'){t.value=r.n.name;acaba();return commit()}acaba();if(!halla(S.map,id))return commit();return k==='Tab'?nueva(id):era&&r.p&&!e.shiftKey?nueva(r.p.id,id):commit()}
  const m=t.closest?.('.rama[role]');if(!m||!L)return;const id=m.dataset.id,q=cual(id),c=e.ctrlKey||e.metaKey,ar=k==='ArrowUp'||k==='ArrowDown';if(!q)return;
  if(k.startsWith('Arrow')){if(c){cam.x+=k==='ArrowLeft'?80:k==='ArrowRight'?-80:0;cam.y+=k==='ArrowUp'?80:k==='ArrowDown'?-80:0;pon()}
    else if(e.altKey){if(ar&&q.niv){const a=guarda();if(mueve(S.map,id,k==='ArrowDown'?1:-1,q.niv===1)){apila(()=>pone(a));enfoca=true;commit()}}}else{const v=vecina(L,id,k);if(v==='abre')A.mappli(id);else if(v)elige(v,true)}}
  else if(c||e.altKey)return;else if(k==='Enter'||k==='F2')A.mapedit(id);else if(k==='Insert')A.mapadd(id);else if(k===' ')A.mappli(id);else if(k==='Delete')A.mapdel(id);else if(k==='Home')elige(cur().id,true);else if(k==='+')zoom(1.25);else if(k==='-')zoom(.8);else if(k==='0')ajusta();else return;
  e.preventDefault();e.stopImmediatePropagation()});
