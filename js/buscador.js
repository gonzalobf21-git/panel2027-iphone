// Buscador y comandos: Ctrl+K o Buscar en el menú lateral. Se prepara al abrirlo; no guarda nada salvo lo último que se abrió desde aquí.
import {$,$$,esc,cap,corta,diff,today,add,str,hhmm,MES,pl} from './util.js';
import {S,st,day,aimP} from './datos.js';
import {A,I,dlg,abrirDlg,draw,prefs,secciones} from './nucleo.js';
import {ic} from './comp.js';
import {indice,busca,marca,palabras} from './busca.js';
import {TIPOS,propuesto,interpreta,crea,apunte} from './crear.js';
import {parse} from './interprete.js';
import {paraBuscar,sesiones} from './calendario.js';
import {cursos,curso,examenes,verCurso,deTipo} from './estudios.js';
import {empezar} from './enfoque.js';
import {CONCRETOS,vaAjuste,teclas} from './ajustes.js';
import {porCerrar} from './hoy.js';
import {anio} from './anio.js';
import {plano} from './editor.js';

const api=window.api,toD=t=>str(new Date(t)),hm=t=>{const d=new Date(t);return hhmm(d.getHours()*60+d.getMinutes())};

/* ---------- Lo que se puede hacer ---------- */
const tras=(f,sel)=>()=>{f();const e=sel&&$(sel);if(e){e.focus();e.scrollIntoView({block:'center'})}},ver=v=>()=>A.view(v);
const tecla=k=>{const i=secciones().findIndex(s=>s[0]===k);return i<0?'':String(i+1)};
const ACC=()=>{const r=S.run;return[
  ...secciones(true).map(([k,n,i])=>[k,'Ir a '+(n||anio()),{hoy:'inicio panel principal',semana:'calendario agenda',estudios:'examenes asignaturas universidad',anio:'año objetivos rueda areas',cuerpo:'peso comidas calorias',mapas:'mapa mental ideas',notas:'apuntes'}[k],i,tecla(k),ver(k)]),['ajustes','Ir a Ajustes','configuracion opciones preferencias','settings',String(secciones().length+1),ver('ajustes')],
  ...(prefs.atajos?[['capta','Captura rápida','apuntar ventanita desde cualquier programa','zap',prefs.atajos.captura.on?teclas(prefs.atajos.captura.k).join(' '):'',()=>api.atajos.captura()]]:[]),['evento','Evento nuevo','crear añadir cita reunion','calendar-plus','',()=>{A.view('semana');A.knuevo()}],['tarea','Tarea nueva','crear añadir pendiente','circle-check','',tras(ver('hoy'),'#newtodo')],['apuntar','Apuntar algo en Hoy','captura vaciar cabeza','pencil','N',tras(ver('hoy'),'#draft')],['nota','Nota nueva','crear añadir','notebook-pen','',()=>{A.view('notas');A.newnote()}],['objetivo','Objetivo nuevo','crear añadir meta año','target','',tras(ver('anio'),'#newaim')],['fecha','Fecha nueva en Cuenta atrás','crear añadir dias para','hourglass','',tras(ver('hoy'),'#newdate')],
  ...(r?[['pausa',r.left!=null?'Seguir con la sesión':'Pausar la sesión','cronometro estudio enfoque',r.left!=null?'play':'pause','',()=>A.fpause()],['fin','Terminar la sesión','cronometro parar guardar','check','',()=>A.fstop()],['conc','Modo concentración','cronometro reloj pantalla entera','maximize','',()=>A.croconc()],['desc','Descartar la sesión','cronometro borrar no guardar','trash-2','',()=>A.crdesc()]]:[['estudiar','Empezar a estudiar','cronometro sesion enfoque pomodoro','timer','',()=>A.crono()],...cursos().filter(a=>!a.arch).map(a=>['e:'+a.cod,'Estudiar '+a.n,'empezar sesion cronometro '+a.l,'play','',()=>empezar({c:a.cod})])]),
  ['planear','Planificar exámenes','plan de estudio sesiones repartir','calendar-plus','',()=>A.planear()],['reorganiza','Reorganizar lo pendiente','sesiones estudio replanificar','refresh-cw','',()=>A.plreorganiza()],
  ['dia','Planificar el día','plan importante hoy','list-checks','',()=>{A.view('hoy');A.planificar()}],['cerrar','Cerrar el día','terminar noche repaso','moon','',()=>{A.view('hoy');A.cerrar(porCerrar()||today())}],
  ['sinc','Sincronizar ahora','icloud iphone actualizar calendario','cloud-check','',()=>A.kestado()],['icloud','iPhone e iCloud','conectar cuenta contraseña','cloud','',()=>A.kicloud()],['importar','Importar un calendario o un enlace','ics ical clases google','download','',()=>A.kimportar()],['copia','Hacer una copia de seguridad','guardar datos respaldo backup','shield-check','',()=>A.copiahacer()],['exportar','Exportar el panel','guardar archivo datos','upload','',()=>A.exportar()],
  ...[['dark','oscuro','noche'],['light','claro','dia'],['system','el de Windows','automatico sistema']].filter(t=>t[0]!==prefs.tema).map(([k,n,x])=>['tema'+k,`Tema: ${n}`,'cambiar aspecto modo color '+x,'palette','',()=>A.tema(k)]),
  ['menu','Plegar o abrir el menú lateral','barra','panel-left','Ctrl B',()=>A.plegar()],['personalizar','Personalizar Hoy','tarjetas orden ocultar','sliders-horizontal','',()=>{A.view('hoy');A.personalizar()}],['atajos','Atajos de teclado','ayuda teclas','keyboard','?',()=>A.atajos()],['nov','Novedades','nuevo cambios version','star','',()=>A.novedades()]]
  .map(([k,t,x,i,r,f])=>({g:'com',k:'c:'+k,t,x,i,r,f,w:6}))};

/* ---------- Lo que se puede encontrar ---------- */
const este=()=>today().slice(0,4),fecha=(t,ad)=>`${cap(corta(toD(t)))}${toD(t).slice(0,4)===este()||Math.abs(diff(today(),toD(t)))<200?'':' '+toD(t).slice(0,4)}${ad?'':', '+hm(t)}`;
const senala=q=>{const e=$(q);if(!e)return;const f=e.closest('.fila,.tar')||e;f.scrollIntoView({block:'center'});f.classList.add('mira');setTimeout(()=>f.classList.remove('mira'),1800);if(e.matches('button,input,textarea'))e.focus({preventScroll:true})};
function eventos(){const h=Date.now(),m=new Map(),corto=Object.fromEntries(cursos().map(a=>[a.cod,a.n]));
  for(const e of paraBuscar()){const k=e.nom.toLowerCase()+'|'+(e.exa?1:0)+(e.ses?e.id:''),a=m.get(k);if(a)a.push(e);else m.set(k,[e])}
  const una=(e,n)=>({g:'ev',k:`e:${e.id}|${e.ini}`,t:(e.exa?'Examen: ':'')+e.nom,x:`${corto[(e.clave||'').split(/[- ]/)[0]]||''} ${e.exa?'examen':e.clave?'clase':''} ${e.ses?'sesion de estudio':''} ${e.loc} ${e.notas} ${e.cal} ${MES[new Date(e.ini).getMonth()]}`,d:`${n>1&&e.ini>=h?'La próxima, ':''}${n>1&&e.ini>=h?fecha(e.ini,e.ad).toLowerCase():fecha(e.ini,e.ad)}${e.loc?' · '+e.loc:''}${n>1?` · ${n} en total`:''}`,c:e.color,f:()=>window.calVer(e.id,e.ini),w:(e.fin>h?8:0)-Math.min(8,Math.abs(e.ini-h)/864e5/30)});
  return[...m.values()].flatMap(l=>{const n=l.reduce((a,e)=>a+e.n,0);if(n<=3)return l.map(e=>una(e,1));l.sort((a,b)=>a.ini-b.ini);return[una(l.find(e=>e.fin>h)||l.at(-1),n)]})}
function todo(){const h=today(),l=[],p=x=>l.push(x);
  for(const a of cursos()){const e=a.examenes?.find(e=>e.ini>Date.now());p({g:'asig',k:'a:'+a.cod,t:a.n,x:`${a.l||''} ${a.cod} asignatura`,d:e?`Examen ${fecha(e.ini,e.ad).toLowerCase()}`:a.arch?'Archivada':'Asignatura',c:`var(--c${a.color||1})`,f:()=>verCurso(a.cod),w:9});
    for(const t of S.est.cursos[a.cod]?.temas||[])p({g:'tema',k:`t:${a.cod}|${t.id}`,t:t.t,x:a.n+' tema',d:'Tema de '+a.n,i:'book-open',f:()=>{verCurso(a.cod);senala(`[data-tn="${CSS.escape(t.id)}"]`)},w:2})}
  for(const t of S.todos)if(!t.done||t.at===h)p({g:'tarea',k:'p:'+t.id,t:t.text,x:'tarea pendiente',d:t.done?'Hecha hoy':'Pendiente',i:'circle',f:()=>{A.view('hoy');senala(`[data-act=todo][data-id="${CSS.escape(t.id)}"]`)},w:3});
  for(let i=0;i<=365;i++){const d=add(h,-i);(S.days[d]?.top||[]).forEach((t,n)=>{if(t.t)p({g:'tarea',k:`i:${d}|${n}`,t:t.t,x:'importante',d:`${t.d?'Hecho. ':''}Lo importante del ${corta(d)}`,i:'star',f:()=>{if(d===h){A.view('hoy');senala('#top'+n)}else A.day(d)},w:-Math.min(4,i/30)})})}
  for(const n of S.notes){if(n.del)continue;const x=plano(n.text.slice(0,6000)).replace(/\s+/g,' ').trim(),a=n.t||x.slice(0,80);if(a)p({g:'nota',k:'n:'+n.id,t:a.slice(0,120),x:`${n.t?x.slice(0,4000):x.slice(80,4000)} ${n.tags.join(' ')} nota`,d:n.at?`Nota del ${corta(toD(n.at))}`:'Nota',i:'notebook-pen',f:()=>{A.view('notas');A.note(n.id)},w:2})}
  for(const a of S.aims){const ir=()=>{A.view('anio');A.anio(a.y)};p({g:'obj',k:'o:'+a.id,t:a.text,x:`objetivo ${a.y}`,d:`Objetivo de ${a.y}, al ${aimP(a)} %`,i:'target',f:ir,w:3});for(const s of a.steps)p({g:'obj',k:`o:${a.id}|${s.id}`,t:s.text,x:'paso '+a.y,d:`${s.done?'Hecho. ':''}Paso de «${a.text}»`,i:'target',f:ir})}
  (function baja(n,r){for(const k of n.kids){if(k.name)p({g:'mapa',k:'m:'+k.id,t:k.name,x:'mapa rama',d:r.length?'Mapas, en '+r.join(', '):'Mapas',i:'waypoints',f:()=>A.mapver(k.id)});baja(k,[...r,k.name])}})(S.map,[]);
  for(const x of CONCRETOS)p({g:'aj',k:'s:'+x.t,t:x.t,x:`ajustes configuracion ${x.x}`,d:'Ajustes, '+x.a,i:'settings',f:()=>vaAjuste(x.s,x.q)});
  return[...l,...eventos(),...ACC()]}
const GR={com:['Acciones',6],asig:['Asignaturas',4],ev:['Eventos',7],tarea:['Tareas',5],nota:['Notas',4],tema:['Temas',4],obj:['Objetivos',4],mapa:['Mapas',4],aj:['Ajustes',4],rec:['Recientes',5],sug:['Sugerencias',6],crear:['Crear',4]};

/* ---------- Recientes y sugerencias ---------- */
const REC='panel-buscador',leeRec=()=>{try{const l=JSON.parse(localStorage.getItem(REC));return Array.isArray(l)?l:[]}catch{return[]}};
const recuerda=k=>{if(k)try{localStorage.setItem(REC,JSON.stringify([k,...leeRec().filter(x=>x!==k)].slice(0,8)))}catch{}};
function sugiere(){const c=k=>L.find(x=>x.k==='c:'+k),h=new Date().getHours(),t=Date.now(),s=S.run?null:sesiones().find(s=>s.h==null&&s.fin>t&&s.ini<t+864e5),a=s&&curso(s.c);
  return[...(S.run?[c('pausa'),c('fin')]:[]),...(a?[{k:'',t:`Empezar ${a.n}: ${(deTipo[s.k]||'estudiar').toLowerCase()}`,d:`Tu siguiente sesión, ${fecha(s.ini).toLowerCase()}`,i:'play',f:()=>A.essesion(s.uid)}]:S.run?[]:[c('estudiar')]),porCerrar()&&!day(porCerrar()).cierre?c('cerrar'):!day(today()).plan&&h<20?c('dia'):null,examenes().length&&!sesiones().length?c('planear'):null,c('evento'),c('nota'),c('sinc')].filter(Boolean).slice(0,6)}

/* ---------- La hoja ---------- */
let L=[],IX=null,R=[],on=0;
function lista(q){const g=[],pon=(k,l)=>{if(l.length)g.push([k,l])};
  if(!q){const v=new Map(L.map(x=>[x.k,x])),r=leeRec().map(k=>v.get(k)).filter(Boolean).slice(0,5);pon('rec',r);pon('sug',sugiere().filter(x=>!r.includes(x)));return g}
  const m=new Map();for(const{o,p}of busca(q,IX??=indice(L))){const a=m.get(o.g);if(!a)m.set(o.g,[p,[o]]);else if(a[1].length<GR[o.g][1])a[1].push(o)}
  const p=parse(q),dia=p.timed&&!p.start&&!p.rep&&palabras(p.title).join()===palabras(q).join();if(dia)pon('com',[{t:`Ver el ${corta(p.date)}`,d:'En Semana',i:'calendar-days',f:()=>window.calGo(+new Date(p.date+'T12:00'),'week')}]);
  for(const[k,[,l]]of[...m].sort((a,b)=>b[1][0]-a[1][0]))pon(k,l);
  const x=apunte(q),pr=propuesto(q);pon('crear',[...(x?[{t:x.t,d:'En Cuerpo, hoy',i:x.i,f:x.f}]:[]),...[pr,...Object.keys(TIPOS).filter(t=>t!==pr)].map(t=>{const y=interpreta(t,q);return{t:`Crear ${t} «${y.t}»`,d:y.d,i:TIPOS[t],f:()=>crea(t,q)}})]);return g}
function pinta(){const q=$('#bq').value.trim();R=[];const h=lista(q).map(([k,l])=>`<div role="group" aria-label="${GR[k][0]}"><p class="bg" aria-hidden="true">${GR[k][0]}</p>${l.map(x=>{const i=R.push(x)-1;return`<div class="bo" role="option" id="bo${i}" data-act="bir" data-id="${i}">${x.c?`<i class="pto hue" style="--k:${esc(x.c)};--c:${esc(x.c)}"></i>`:ic(x.i||'search',16)}<span class="g"><b>${q&&k!=='crear'?marca(x.t,q,esc):esc(x.t)}</b>${x.d?`<small>${esc(x.d)}</small>`:''}</span>${x.r?`<kbd>${esc(x.r)}</kbd>`:''}</div>`}).join('')}</div>`).join('');
  $('#bl').innerHTML=h;on=0;elige(0);$('#bn').textContent=q?pl(R.length-3,'resultado','resultados'):''}
function elige(i){if(!R.length)return;on=(i+R.length)%R.length;for(const e of $$('#bl .bo'))e.setAttribute('aria-selected',String(+e.dataset.id===on));const e=$('#bo'+on);$('#bq').setAttribute('aria-activedescendant','bo'+on);if(on)e.scrollIntoView({block:'nearest'});else $('#bl').scrollTop=0}
A.bir=i=>{const x=R[+i];if(!x)return;dlg.close();recuerda(x.k);x.f()};
A.buscar=(t='')=>{if(dlg.open)return;L=todo();IX=null;setTimeout(()=>{if(dlg.open)IX??=indice(L)},80);
  abrirDlg(`<div class="bq">${ic('search',18)}<input id="bq" type="text" role="combobox" aria-expanded="true" aria-controls="bl" aria-autocomplete="list" aria-label="Buscar, hacer algo o crear" placeholder="Busca, haz algo o crea: cena vie 21h" autocomplete="off" spellcheck="false" maxlength="200" autofocus value="${esc(typeof t==='string'?t:'')}"><kbd aria-hidden="true">Esc</kbd></div><div class="bus-r" id="bl" role="listbox" aria-label="Resultados"></div><p class="sr" role="status" id="bn"></p>`,'bus');pinta()};
I.bq=()=>pinta();
dlg.addEventListener('keydown',e=>{if(!dlg.open||!dlg.classList.contains('bus')||e.isComposing)return;const k=e.key,s={ArrowDown:1,ArrowUp:-1,PageDown:6,PageUp:-6}[k];
  if(s){e.preventDefault();elige(Math.abs(s)>1?Math.min(R.length-1,Math.max(0,on+s)):on+s)}else if(k==='Enter'){e.preventDefault();A.bir(on)}else if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='k'){e.preventDefault();dlg.close()}});
dlg.addEventListener('pointermove',e=>{if(!dlg.classList.contains('bus')||!e.movementX&&!e.movementY)return;const o=e.target.closest('.bo');if(o&&+o.dataset.id!==on)elige(+o.dataset.id)});
