// El año: palabra, áreas de vida, rueda, un cuadro por día, patrones y objetivos. Vale para cualquier año.
import {$,$$,esc,uid,cap,nf,lim,pl,today,add,dow,monday,dt,long,corta,larga,MES} from './util.js';
import {S,st,save,day,byId,score,pct,logged,aimP,aimV,palabra} from './datos.js';
import {V,A,F,I,C,tras,commit,change,draw,toast,abrirDlg,dlg,abrirCapa,cerrarCapa} from './nucleo.js';
import {btn,icb,seg,casilla,campo,barra,vacio,tar,cab,ops,ic} from './comp.js';
import {medible,desde,hasta,ritmo,entiende,limpiaAim,CAPAS,capa,extremos,patrones,MINIMO,tocaMes,mesDe,otroMes,diasDe} from './anio-datos.js';
import {numeros,filas,paso} from './calendario.js';
import {cursos} from './estudios.js';
import {ramaDe} from './mapas-datos.js';
// El año en curso, salvo mientras se está mirando otro
export const anio=()=>st.anio??Math.max(2027,+today().slice(0,4));
tras.push(()=>{if(st.view!=='anio')st.anio=st.calor=null});
// Las notas de las áreas van por mes: este año, el actual; los demás, su último mes
const mes=()=>{const y=anio(),h=today().slice(0,7);return y===+h.slice(0,4)?h:y<+h.slice(0,4)?y+'-12':h};
// La rueda se dibuja a su tamaño real: la letra no encoge y el círculo usa el sitio que quede
let RT=[440,330],R=100;const pinta=document.createElement('canvas').getContext('2d'),corto=s=>s.length>16?s.slice(0,15)+'…':s;
const parte=t=>{const m=t.length/2,p=t.length<13?undefined:[...t.matchAll(/ /g)].map(x=>x.index).sort((a,b)=>Math.abs(a-m)-Math.abs(b-m))[0];return p===undefined?[corto(t)]:[corto(t.slice(0,p)),corto(t.slice(p+1))]};
function midela(){const s=$('#wheel svg');if(!s)return;const r=s.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(w<80||h<80||w===RT[0]&&h===RT[1])return;RT=[w,h];$('#wheel').innerHTML=rueda()}
tras.push(midela);addEventListener('resize',()=>requestAnimationFrame(midela));
function rueda(){const l=S.areas,n=l.length;if(n<3)return vacio('Con tres áreas o más aparece la rueda.',btn('Añadir áreas',{t:'p',act:'ajustes',id:'areas'}));
  const[W,H]=RT,cx=W/2,cy=H/2,est=getComputedStyle(document.documentElement),tx=parseFloat(est.getPropertyValue('--tx'))||1,lh=17*tx,pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]},poly=f=>l.map((a,i)=>pt(i,f(a)).map(v=>v.toFixed(1)).join()).join(' '),v=a=>score(a,mes()),an=otroMes(mes(),-1),va=a=>score(a,an),hay=l.some(a=>va(a)&&va(a)!==v(a));
  pinta.font=`600 ${13*tx}px ${est.getPropertyValue('--letra')}`;const tit=l.map((a,i)=>{const t=parte(a.name),u=v(a)||'–',g=-Math.PI/2+i*2*Math.PI/n;return{t,u,c:Math.cos(g),s:Math.sin(g),h:t.length*lh,w:Math.max(...t.map((x,j)=>pinta.measureText(j<t.length-1?x:x+' '+u).width))}});
  R=lim(Math.min(...tit.map(({c,s,w,h})=>Math.min(Math.abs(c)<.1?1e3:(W/2-2-w)/Math.abs(c)-14,Math.abs(s)<.1?1e3:(H/2-2-h*(1+Math.abs(s))/2)/Math.abs(s)-14))),56,170);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rueda de la vida: ${l.map(a=>esc(a.name)+' '+v(a)).join(', ')}">${[2,4,6,8,10].map(k=>`<polygon points="${poly(()=>R*k/10)}" fill="none" stroke="${k===10?'var(--borde2)':'var(--borde)'}"/>`).join('')}${l.map((_,i)=>{const p=pt(i,R);return`<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="var(--borde)"/>`}).join('')}
  ${hay?`<polygon class="antes" points="${poly(a=>R*va(a)/10)}" fill="none" stroke="var(--t-2)" stroke-width="1.5" stroke-dasharray="5 5" stroke-linejoin="round"/>`:''}
  <polygon points="${poly(a=>R*v(a)/10)}" fill="var(--c1)" fill-opacity=".22" stroke="var(--c1)" stroke-width="2" stroke-linejoin="round"/>${l.map((a,i)=>{const p=pt(i,R*v(a)/10);return`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="var(--c1)" stroke="var(--sup1)" stroke-width="2" style="cursor:grab"/>`}).join('')}
  ${tit.map((q,i)=>{const p=pt(i,R+14),y=p[1]-q.h*(1-q.s)/2+lh*.76;return`<text text-anchor="${Math.abs(q.c)<.1?'middle':q.c>0?'start':'end'}">${q.t.map((x,j)=>`<tspan x="${p[0].toFixed(1)}" y="${(y+j*lh).toFixed(1)}">${esc(x)}${j<q.t.length-1?'':` <tspan class="ru-n">${q.u}</tspan>`}</tspan>`).join('')}</text>`}).join('')}</svg>${hay?`<p class="ley ter"><i></i>${cap(MES[+mes().slice(5)-1])}<i class="disc"></i>${cap(MES[+an.slice(5)-1])}</p>`:''}`}
function info(){const v=S.areas.map(a=>[score(a,mes()),a.name]).filter(i=>i[0]);if(!v.length)return['','Mueve una barra o arrastra la rueda para puntuar cada área.'];const l=v.filter(i=>i[0]===Math.min(...v.map(i=>i[0])));return['media '+nf(v.reduce((a,i)=>a+i[0],0)/v.length),`Lo más bajo ahora: <b>${esc(l[0][1])}</b>. Puede ser un buen sitio por el que empezar.`]}
function puntua(id,v,mio){const a=byId('areas',id);if(v)a.scores[mes()]=v;else delete a.scores[mes()];save();$('#wheel').innerHTML=rueda();const[i,l]=info();$('#wavg').textContent=i;$('#wlow').innerHTML=l;const r=$(`[data-score="${CSS.escape(id)}"]`),s=score(a,mes());r.closest('.area').querySelector('b').textContent=s||'–';if(!mio)r.value=s;r.style.setProperty('--p',(s||0)*10+'%')}
I.score=t=>puntua(t.dataset.score,+t.value,true);

/* ---------- Un cuadro por día ---------- */
const laCapa=()=>{const k=localStorage.getItem('panel-mapa')||'dia';return CAPAS.some(c=>c[0]===k)||k.startsWith('h:')&&byId('habits',k.slice(2))?k:'dia'};
function calor(y,q){const t=today(),ver=capa(S,q,pct,logged),foco=+t.slice(0,4)===y?t:y+'-01-01';let h='LXV'.split('').map((l,i)=>`<span style="grid-row:${i*2+2};grid-column:1">${l}</span>`).join(''),n=0,c=monday(y+'-01-01'),k=2,um=-1;
  while(c<=y+'-12-31'){const f=add(c,6),m=dt(f).getMonth(),yy=+f.slice(0,4);if(yy===y&&m!==um){h+=`<span style="grid-row:1;grid-column:${k}">${cap(MES[m]).slice(0,3)}</span>`;um=m}
    for(let i=0;i<7;i++,c=add(c,1)){if(+c.slice(0,4)!==y)continue;const x=ver(c),fu=c>t,l=corta(c)+(fu?'':': '+x.t);if(x.p!=null)n++;h+=`<button type="button" tabindex="${c===foco?0:-1}" data-act="day" data-id="${c}" data-tip="${l}" aria-label="${l}" class="${fu?'fut':x.p==null?'no':''}${c===t?' hoy':''}" style="grid-row:${i+2};grid-column:${k};--v:${x.p==null?0:x.p?20+x.p*.8:8}%"></button>`}k++}
  return[h,n,k-1]}
// Con el teclado: flechas por días y semanas, Inicio y Fin, y Re Pág y Av Pág por meses
document.addEventListener('keydown',e=>{const b=e.target.closest?.('.heat button');if(!b||e.ctrlKey||e.altKey||e.metaKey)return;const y=b.dataset.id.slice(0,4),d=b.dataset.id,m=n=>{const x=dt(d);return x.getMonth()+n<0?y+'-01-01':x.getMonth()+n>11?y+'-12-31':`${y}-${String(x.getMonth()+n+1).padStart(2,0)}-01`},a={ArrowUp:()=>add(d,-1),ArrowDown:()=>add(d,1),ArrowLeft:()=>add(d,-7),ArrowRight:()=>add(d,7),Home:()=>y+'-01-01',End:()=>y+'-12-31',PageUp:()=>m(-1),PageDown:()=>m(1)}[e.key]?.();if(!a)return;e.preventDefault();e.stopPropagation();const z=$(`.heat [data-id="${a}"]`);if(z){b.tabIndex=-1;z.tabIndex=0;z.focus()}},true);

/* ---------- Patrones ---------- */
function tarPatrones(){const p=patrones(S),n=Object.values(S.days).filter(d=>d.mood||d.energy).length;return tar('Patrones',p.length?`<div class="pats">${p.map(x=>`<div><p>Los días que <b>${esc(x.t)}</b>, ${x.n==='ánimo'?'el ánimo':'la energía'} ${x.a>x.b?'sube':'baja'}. <span class="ter">Pasa ${x.de7||'menos de 1'} de cada 7 días.</span></p>${[['Sí',x.a,x.y],['No',x.b,x.z]].map(([l,v,c])=>`<div class="pb"><span class="ter">${l}</span>${barra(v*20,l)}<b class="num">${nf(v)}</b><span class="ter">${pl(c,'día')}</span></div>`).join('')}</div>`).join('')}</div><p class="ter" style="margin-top:12px">Primero, lo que más te puede ayudar. Son coincidencias en tus registros, no prueban una causa. Escala del 1 al 5.</p>`:vacio(`Aquí verás qué coincide con tus mejores días. Hacen falta ${MINIMO} días con cada cosa y ${MINIMO} sin ella, con el ánimo o la energía anotados.${n?` Llevas ${n} en total.`:''}`,btn('Anotar hoy',{t:'p',act:'view',id:'hoy'})),{der:p.length?`<span class="ter">sobre ${n} días</span>`:''})}

/* ---------- Objetivos ---------- */
const linea=(a,v)=>medible(a)?`${nf(v)} de ${nf(a.a)}${a.un?' '+esc(a.un):''}`:a.steps.length?`${a.steps.filter(s=>s.done).length} de ${pl(a.steps.length,'paso')}`:'';
const origen=a=>!a.l?'':a.l.startsWith('h:')?`Avanza con «${byId('habits',a.l.slice(2))?.name||'un hábito borrado'}»`:a.l==='apr'?'Avanza con tus notas de Estudios':`Avanza con tus horas${a.l==='est'?' de estudio':' de '+(cursos().find(c=>c.cod===a.l.slice(4))?.n||'una asignatura')}`;
function meta(a){const v=aimV(a),p=aimP(a),r=ritmo(a,v,today()),hechos=a.steps.filter(s=>s.done),li=linea(a,v),paso=s=>`<div class="fila ${s.done?'he':''}">${casilla(s.done,'step',s.id,s.text,{'data-aim':a.id})}<span class="g">${esc(s.text)}</span>${icb('trash-2','Borrar paso',{t:'p mas',act:'delstep',id:s.id,x:{'data-aim':a.id}})}</div>`,faltan=a.steps.filter(s=>!s.done);
  return`<div class="meta"><div class="acc" style="flex-wrap:nowrap"><b class="mt">${esc(a.text)}</b>${(r=>r?icb('waypoints','Ver en el mapa: '+r.name,{t:'p',act:'mapver',id:r.id}):'')(ramaDe(S.map,'aim',a.id))}${icb('pencil','Editar objetivo',{t:'p',act:'aimedit',id:a.id})}${icb('ellipsis','Más opciones del objetivo',{t:'p',act:'aimmenu',id:a.id})}</div>
  <div class="mv"><span class="num">${li||p+' %'}</span>${li?`<span class="ter num">${p} %</span>`:''}</div>${barra(p,a.text)}${r.t?`<p class="sec ri">${r.t}</p>`:''}${a.l?`<p class="ter ri">${esc(origen(a))}</p>`:''}
  ${medible(a)&&!a.l&&r.k!=='hecho'?`<form class="mapu" data-form="aimv" data-id="${esc(a.id)}"><label for="av-${esc(a.id)}">Ahora llevo</label><input class="in" type="number" step="any" id="av-${esc(a.id)}" value="${v}">${a.un?`<span class="ter">${esc(a.un)}</span>`:''}${btn('Apuntar',{t:'p',tipo:'submit'})}</form>`:''}
  <div class="mp">${faltan.length?`<p class="sub">Próximo paso</p>${paso(faltan[0])}${faltan.length>1?`<p class="sub">Después</p>${faltan.slice(1).map(paso).join('')}`:''}`:''}${hechos.map(paso).join('')}<form data-form="step" data-id="${esc(a.id)}"><input class="in" id="st-${esc(a.id)}" data-keep placeholder="${faltan.length?'Añadir otro paso':'¿Cuál es el próximo paso?'}" aria-label="Añadir un paso a ${esc(a.text)}" maxlength="160" autocomplete="off"></form></div>
  ${a.si||a.ent?`<p class="sec plan"><b>Si</b> ${esc(a.si||'…')}, <b>entonces</b> ${esc(a.ent||'…')}.</p>`:''}</div>`}
function editaAim(i,nuevo){const a=byId('aims',i),m=!medible(a)?'p':!a.l?'n':a.l==='apr'?'x':a.l[0]==='h'?'h':'e',de=medible(a)?a:{de:0,a:'',un:'',v:0},g=(k,h)=>`<div class="medir" data-m="${k}" ${k===m?'':'hidden'}>${h}</div>`,nu=(id,n,v,x='')=>campo(n,`<input type="number" step="any" id="${id}" value="${v}" ${x}>`),c=cursos();
  abrirDlg(`<form data-form="aimname" data-id="${esc(i)}"><h2>${nuevo?'¿Cómo sabrás que lo has conseguido?':'Editar objetivo'}</h2>${campo('Objetivo',`<input id="aim-t" value="${esc(a.text)}" maxlength="160" required ${nuevo?'':'autofocus'}>`)}
  ${campo('Cómo se mide',`<select id="aim-m" data-aimm ${nuevo?'autofocus':''}>${ops([['n','Con un número que apunto yo'],...(S.habits.length?[['h','Con un hábito, avanza solo']]:[]),['e','Con las horas de estudio, avanza solo'],...(c.length?[['x','Con las asignaturas aprobadas, avanza solo']]:[]),['p','Por pasos o a ojo']],m)}</select>`)}
  ${g('n',`<div class="cuatro">${nu('aim-de','De',de.de)}${nu('aim-a','A',de.a)}${campo('Unidad',`<input id="aim-un" value="${esc(de.un)}" maxlength="24" placeholder="km" autocomplete="off">`)}${nu('aim-v','Ahora',de.v)}</div>`)}
  ${g('h',`<div class="dos">${campo('Hábito',`<select id="aim-h">${ops(S.habits.map(h=>[h.id,h.name]),m==='h'?a.l.slice(2):'')}</select>`)}${nu('aim-hd','Cuántos días',m==='h'?a.a:100,'min="1" max="366"')}</div>`)}
  ${g('e',`<div class="dos">${campo('Asignatura',`<select id="aim-c">${ops([['','Todas'],...c.map(x=>[x.cod,x.n])],m==='e'?a.l.slice(4):'')}</select>`)}${nu('aim-eh','Cuántas horas',m==='e'?a.a:200,'min="1"')}</div>`)}${g('x',nu('aim-xn','Cuántas asignaturas',m==='x'?a.a:Math.max(1,c.filter(x=>!x.arch).length),'min="1" max="60"'))}
  ${a.steps.length?'':g('p',nu('aim-p','Avance (%)',a.p,'min="0" max="100"'))}
  <div class="dos">${campo('Desde',`<input type="date" id="aim-i" value="${desde(a)}">`)}${campo('Hasta',`<input type="date" id="aim-f" value="${hasta(a)}">`)}</div>
  <div class="dos">${campo('Si pasa esto…',`<input id="aim-si" value="${esc(a.si||'')}" maxlength="160" placeholder="llueve por la mañana" autocomplete="off">`)}${campo('…entonces haré esto',`<input id="aim-en" value="${esc(a.ent||'')}" maxlength="160" placeholder="corro en la cinta" autocomplete="off">`)}</div>
  <div class="acc">${btn(nuevo?'Ahora no':'Cancelar',{t:'fan d',act:'close'})}${btn('Guardar',{t:'pri',tipo:'submit'})}</div></form>`,'medio')}
C.aimm=e=>{for(const d of $$('.medir'))d.hidden=d.dataset.m!==e.value};
/* ---------- Revisión del mes ---------- */
const nomMes=ym=>MES[+ym.slice(5)-1];let Q=null;
const aRevisar=()=>tocaMes(S.months,today())||(+today().slice(8)<=7?otroMes(mesDe(today()),-1):mesDe(today()));
function tarMes(y){const ym=mesDe(today()),f=(S.months[ym]?.foco||[]).filter(q=>q.t),hechas=Object.keys(S.months).filter(k=>(k.startsWith(y+'')||k===y-1+'-12')&&S.months[k].rev).sort(),u=hechas.includes(st.mesR)?st.mesR:hechas.at(-1),m=u&&S.months[u],r=aRevisar();if(!m&&y!==+today().slice(0,4)&&y!==Math.max(2027,+today().slice(0,4)))return'';
  return tar('Revisión del mes',`${f.length?`<p class="sub">Lo importante de ${nomMes(ym)}</p>${S.months[ym].foco.map((q,i)=>q.t?`<div class="fila ${q.d?'he':''}">${casilla(q.d,'mfoco',i,q.t)}<span class="g">${esc(q.t)}</span></div>`:'').join('')}`:''}${m?`<div class="g2 mrev">${[['Qué fue bien',m.win],['Qué cambiar',m.fix]].map(([n,v])=>`<div><p class="sub">${n}</p><p>${v?esc(v):'<span class="ter">Sin escribir</span>'}</p></div>`).join('')}</div>`:'<p class="sec">Tres preguntas para cerrar el mes y elegir lo importante del siguiente. Menos de tres minutos.</p>'}<div class="acc" style="margin-top:12px">${btn(S.months[r]?.rev?`Repasar ${nomMes(r)} otra vez`:`Repasar ${nomMes(r)}`,{t:'p',i:S.months[r]?.rev?'check':'list-checks',act:'mrev',id:r})}</div>`,{der:hechas.length>1?`<select class="in" id="mver" data-mver aria-label="Mes que se ve">${ops(hechas.map(k=>[k,cap(nomMes(k))]),u)}</select>`:m?`<span class="ter">${cap(nomMes(u))}</span>`:''})}
C.mver=e=>{st.mesR=e.value;draw()};
function revisa(){const n=nomMes(Q.m),s=otroMes(Q.m,1),pie=u=>`<div class="acc">${Q.p?btn('Atrás',{t:'fan',act:'mratras'}):btn('Ahora no',{t:'fan',act:'close'})}${btn(u||'Seguir',{t:'pri d',act:u?'mrfin':'mrsig'})}</div>`,x=numeros(Q.m+'-01',diasDe(Q.m));
  if(!Q.p)return abrirDlg(`<div class="k-form">${paso(3,0)}<h2>${cap(n)}, en números</h2>${x.length?`<div class="regs">${filas(x)}</div>`:'<p class="sec">Este mes no hay nada anotado. Puedes seguir igualmente.</p>'}<label>¿Qué ha ido bien?<textarea data-mrev="win" rows="3" maxlength="2000" autofocus>${esc(Q.win)}</textarea></label>${pie()}</div>`);
  if(Q.p===1)return abrirDlg(`<div class="k-form">${paso(3,1)}<h2>Una cosa que ajustar</h2><label>¿Qué quieres hacer de otra forma?<textarea data-mrev="fix" rows="4" maxlength="2000" autofocus>${esc(Q.fix)}</textarea></label><p class="sec">Una basta. Cuanto más pequeña, más fácil que salga.</p>${pie()}</div>`);
  abrirDlg(`<div class="k-form">${paso(3,2)}<h2>¿Qué es lo más importante en ${nomMes(s)}?</h2>${['Lo primero','Lo segundo','Lo tercero'].map((k,i)=>`<label>${k}<input data-mfoc="${i}" value="${esc(Q.foco[i])}" maxlength="120" autocomplete="off" ${i?'':'autofocus'}></label>`).join('')}<p class="sec">Lo verás en esta sección durante todo ${nomMes(s)}. Después puedes puntuar la rueda.</p>${pie('Terminar')}</div>`)}
I.mrev=e=>{Q[e.dataset.mrev]=e.value};I.mfoc=e=>{Q.foco[e.dataset.mfoc]=e.value.trim()};

/* ---------- Pantalla ---------- */
V.anio=()=>{const y=anio(),yc=st.calor||Math.min(y,Math.max(+today().slice(0,4),y-1)),q=laCapa(),[wa,wl]=info(),[h,n,cols]=calor(yc,q),ex=extremos(S,q),l=S.aims.filter(a=>a.y===y);
  return cab(y,`${icb('chevron-left','Año anterior',{act:'anio',id:y-1})}${icb('chevron-right','Año siguiente',{act:'anio',id:y+1})}${btn('Copiar para Claude',{t:'fan',i:'upload',act:'prompt',ocul:1,tip:'Copia la palabra, la rueda y los objetivos para planificar con Claude'})}`)+`<div class="cuerpo"><div class="cols c2"><div class="pila">
  ${tar(`Mi palabra para ${y}`,`<input class="word-in" id="word" value="${esc(palabra(y))}" placeholder="Constancia" aria-label="Mi palabra para ${y}" maxlength="24" autocomplete="off">`)}
  ${tar('Áreas de vida',S.areas.length?`<div class="areas">${S.areas.map(a=>{const v=score(a,mes());return`<div class="area"><p><span>${esc(a.name)}</span><b class="num">${v||'–'}</b></p><input type="range" min="0" max="10" value="${v}" style="--p:${v*10}%" id="s-${esc(a.id)}" data-score="${esc(a.id)}" aria-label="${esc(a.name)}, del 0 al 10"></div>`}).join('')}</div>`:vacio('Añade las áreas que quieres cuidar este año.',btn('Añadir áreas',{t:'p',act:'ajustes',id:'areas'})),{der:`<span class="ter">${MES[+mes().slice(5)-1]} de ${mes().slice(0,4)}</span>`})}</div>
  ${tar('Rueda de la vida',`<div id="wheel">${rueda()}</div><p id="wlow" class="sec">${wl}</p>`,{c:'t-rueda',der:`<span class="ter" id="wavg">${wa}</span>`})}</div>
  ${tar('Objetivos',`<form class="acc" data-form="aim" style="flex-wrap:nowrap;margin-bottom:12px"><input class="in" id="newaim" data-keep placeholder="Añadir un objetivo: correr una media maratón" aria-label="Añadir un objetivo" maxlength="160" autocomplete="off">${btn('Añadir',{tipo:'submit',t:'pri'})}</form>${l.length?`<div class="metas">${l.map(meta).join('')}</div>`:vacio('Tres como máximo, concretos, con una fecha y un próximo paso pequeño.')}`,{der:l.length?`<span class="ter">${l.filter(a=>aimP(a)>=100).length} de ${l.length} cumplidos</span>`:''})}
  ${tarMes(y)}
  ${tar('Un cuadro por día',`<div class="calor"><div class="heat" role="group" aria-label="Mapa de ${yc}. Con las flechas te mueves y con Intro abres el día" style="--n:${cols}">${h}</div></div><div class="leyenda ter">${seg('calor',[[y-1,y-1],[y,y]],yc,'Año del mapa')}<span class="ley1">${ex?`<span>${ex[0]}</span>${[20,40,60,80,100].map(v=>`<i style="--v:${v}%"></i>`).join('')}<span>${ex[1]}</span>`:'<i style="--v:100%"></i><span>Hecho</span><i style="--v:8%"></i><span>No</span>'}</span><span class="ley1"><i class="no"></i><span>Sin registro</span></span><span class="ley1"><i class="fut"></i><span>Por venir</span></span></div>`,{der:`<span class="ter mdias">${pl(n,'día')} con registro</span><select class="in" id="mcapa" data-mcapa aria-label="Qué se pinta en el mapa">${ops(CAPAS,q)}${S.habits.length?`<optgroup label="Hábitos">${ops(S.habits.map(h=>['h:'+h.id,h.name]),q)}</optgroup>`:''}</select>`})}
  ${tarPatrones()}</div>`};
C.mcapa=e=>{localStorage.setItem('panel-mapa',e.value);draw()};
I.word=t=>{(S.years[anio()]??={}).word=t.value;save()};
const texto=()=>{const y=anio(),l=S.aims.filter(a=>a.y===y);return`Quiero planificar mi ${y}. Esto es lo que tengo:

Mi palabra del año: ${palabra(y)||'(todavía no la he elegido)'}

Rueda de la vida, del 1 al 10:
${S.areas.map(a=>`- ${a.name}: ${score(a,mes())||'sin puntuar'}`).join('\n')}

Objetivos:
${l.length?l.map(a=>`- ${a.text} (${medible(a)?`${linea(a,aimV(a))}, para el ${long(hasta(a))}`:aimP(a)+' %'})${a.steps.map(s=>`\n  - [${s.done?'x':' '}] ${s.text}`).join('')}`).join('\n'):'- (todavía no tengo)'}

Hazme preguntas de una en una para completar lo que falta. Después propón como máximo tres objetivos concretos, con el próximo paso de cada uno y los hábitos diarios que los sostienen.`};
Object.assign(A,{anio:y=>{if(y<2020||y>2099)return;st.anio=+y;st.calor=null;draw()},calor:y=>{st.calor=+y;draw()},
  prompt:async()=>{try{await window.api.copiar(texto());toast('Copiado. Pégalo en una conversación nueva con Claude.')}catch{abrirDlg(`<div class="k-form"><h2>Copia este texto</h2><textarea rows="12" readonly>${esc(texto())}</textarea><div class="acc">${btn('Listo',{t:'pri d',act:'close'})}</div></div>`);dlg.querySelector('textarea').select()}},
  aimedit:i=>{cerrarCapa(false);editaAim(i)},aimmenu:(i,b)=>{const a=byId('aims',i);abrirCapa(`<div class="menu">${btn(`Pasar a ${a.y+1}`,{t:'fan',i:'arrow-right',act:'aimsig',id:i})}<hr>${btn('Borrar objetivo',{t:'fan pel',i:'trash-2',act:'delaim',id:i})}</div>`,b,{nombre:'Opciones del objetivo'})},
  aimsig:i=>{cerrarCapa(false);change(`Objetivo pasado a ${byId('aims',i).y+1}`,()=>{const a=byId('aims',i);a.y++;delete a.ini;delete a.fin})},
  mrev:m=>{const x=S.months[m]||{},n=S.months[otroMes(m,1)]||{};Q={p:0,m,win:x.win||'',fix:x.fix||'',foco:[0,1,2].map(i=>n.foco?.[i]?.t||'')};revisa()},mrsig:()=>{Q.p++;revisa()},mratras:()=>{Q.p--;revisa()},
  mrfin:()=>{const q=Q;dlg.close();change('Revisión guardada. Buen mes.',()=>{const a=S.months[q.m]??={win:'',fix:'',foco:[]},b=S.months[otroMes(q.m,1)]??={win:'',fix:'',foco:[]},v=b.foco;a.win=q.win.trim();a.fix=q.fix.trim();a.rev=1;delete a.no;b.foco=q.foco.map((t,i)=>({t,d:!!(v[i]&&v[i].t===t&&v[i].d)}));st.mesR=q.m})},
  mrevno:m=>change('Hecho. Volverá a salir al acabar el mes.',()=>{(S.months[m]??={win:'',fix:'',foco:[]}).no=1}),mfoco:i=>{const q=S.months[mesDe(today())].foco[i];q.d=!q.d;commit()},
  delaim:i=>{cerrarCapa(false);change('Objetivo borrado',()=>S.aims=S.aims.filter(a=>a.id!==i))},step:(i,b)=>{const s=byId('aims',b.dataset.aim).steps.find(s=>s.id===i);s.done=!s.done;commit()},delstep:(i,b)=>change('Paso borrado',()=>{const a=byId('aims',b.dataset.aim);a.steps=a.steps.filter(s=>s.id!==i)})});
F.aim=()=>{const i=$('#newaim'),v=i.value.trim();if(!v)return;i.value='';const a=limpiaAim({id:uid(),y:anio(),text:cap(v),p:0,steps:[],...(anio()===+today().slice(0,4)?{ini:today()}:{}),...entiende(v,anio())});S.aims.push(a);commit();editaAim(a.id,true)};
F.aimv=id=>{const a=byId('aims',id),e=$('#av-'+CSS.escape(id)),v=+e.value;if(e.value===''||!isFinite(v)||v===a.v)return;change('Apuntado',()=>{const a=byId('aims',id),h=today();a.v=v;a.reg=[...(a.reg||[]).filter(x=>x.d!==h),{d:h,v}].slice(-400)})};
F.step=id=>{const i=$('#st-'+CSS.escape(id)),v=i.value.trim();if(!v)return;i.value='';byId('aims',id).steps.push({id:uid(),text:cap(v),done:false});commit()};
F.aimname=id=>{const a=byId('aims',id),v=$('#aim-t').value.trim();if(!v)return;const m=$('#aim-m').value,x=i=>$('#'+i)?.value??'',i=x('aim-i'),f=x('aim-f');if(f&&i&&f<=i)return toast('La fecha final tiene que ser posterior a la inicial');if(m==='n'&&(x('aim-a')===''||+x('aim-a')===+x('aim-de')))return toast('Pon de cuánto a cuánto quieres llegar, o elige «Por pasos o a ojo»');
  const {de,a:_,un,v:__,l,reg,...z}=a,n={...z,text:v,si:x('aim-si'),ent:x('aim-en'),ini:i===a.y+'-01-01'?'':i,fin:f===a.y+'-12-31'?'':f,p:m==='p'&&$('#aim-p')?x('aim-p'):a.p};
  Object.assign(n,m==='n'?{de:x('aim-de'),a:x('aim-a'),un:x('aim-un'),v:x('aim-v'),reg}:m==='h'?{de:0,a:x('aim-hd'),un:'días',l:'h:'+x('aim-h')}:m==='e'?{de:0,a:x('aim-eh'),un:'h',l:'est'+(x('aim-c')?':'+x('aim-c'):'')}:m==='x'?{de:0,a:x('aim-xn'),un:'asignaturas',l:'apr'}:{});
  S.aims[S.aims.indexOf(a)]=limpiaAim(n);dlg.close();commit()};

// Si el mapa no cabe entero, empieza en el día de hoy
tras.push(antes=>{const c=$('.calor'),h=c?.querySelector('.hoy');if(c&&antes!=='anio')c.scrollLeft=h?h.offsetLeft-c.clientWidth*.7:0});

/* Arrastrar la rueda */
let D=null;
const gira=e=>puntua(D.id,lim(Math.round(((e.clientX-D.x)*Math.cos(D.a)+(e.clientY-D.y)*Math.sin(D.a))/D.R*10),1,10));
document.addEventListener('pointerdown',e=>{const w=e.target.closest('#wheel');if(!w||e.button||!w.querySelector('svg'))return;const r=w.querySelector('svg').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,n=S.areas.length,a=Math.atan2(e.clientY-y,e.clientX-x)+Math.PI/2,i=(Math.round(a/(2*Math.PI/n))+n)%n;if(Math.hypot(e.clientX-x,e.clientY-y)>R+37)return;D={id:S.areas[i].id,x,y,R,a:-Math.PI/2+i*2*Math.PI/n};w.setPointerCapture(e.pointerId);gira(e)});
document.addEventListener('pointermove',e=>{if(D)gira(e)});for(const n of['pointerup','pointercancel'])document.addEventListener(n,()=>{D=null});
