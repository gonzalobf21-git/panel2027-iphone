// Cronómetro de estudio y de enfoque. Cuenta con horas de inicio y fin: aguanta suspender el PC, ocultar la ventana y reiniciar.
import {$,esc,nf,pad,today,str,add,monday,dur,uid,pl} from './util.js';
import {S,st,day,edit,save} from './datos.js';
import {A,F,C,tras,draw,commit,toast,dlg,abrirDlg} from './nucleo.js';
import {btn,seg,tar,campo,ops,icb,ic} from './comp.js';
import {asignaturas,detecta,deAhora} from './estudios-datos.js';
import {paraEstudios} from './calendario.js';
// Con final (len en minutos, end) o libre (len 0: cuenta desde ini, más los segundos de hecho). left: segundos que quedaban al pausar. des: descanso.
export const MODOS=[[25,5],[50,10],[90,15],[0,0]];const nomModo=([a,b])=>a?`${a} + ${b}`:'Libre';
const t60=s=>s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60):pad(Math.floor(s/60))+':'+pad(s%60),libre=()=>S.run&&!S.run.len;
const secs=()=>{const r=S.run;if(!r)return 0;return libre()?Math.floor((r.hecho||0)+(r.left==null?Math.max(0,Date.now()-r.ini)/1000:0)):r.left??Math.max(0,Math.ceil((r.end-Date.now())/1000))},hechos=()=>libre()?secs():S.run.len*60-secs();
const cursos=()=>asignaturas(detecta(paraEstudios(),S.est.cursos),S.est.cursos),nombre=c=>c?cursos().find(a=>a.cod===c)?.n||'':'',tema=(c,t)=>S.est.cursos[c]?.temas?.find(x=>x.id===t);
export const reloj=()=>S.run?t60(secs())+(S.run.left!=null?' en pausa':''):'';   // para pintarlo ya puesto, sin esperar al siguiente segundo
const quien=r=>r.des?['Descanso','']:r.c?[nombre(r.c)||r.c,tema(r.c,r.t)?.t||r.task||'']:[r.task||'Sesión de enfoque',''];
export const queEstudia=r=>quien(r).filter(Boolean).join(', ');

/* ---------- Registro de horas ---------- */
// Cada rato suma también a los minutos de enfoque de su día, donde está el historial de siempre
export function apunta({c='',t='',ini,min,q='',s=''}){const r={id:uid(),c,ini,min,...(t?{t}:{}),...(q?{q}:{}),...(s?{s}:{})};S.est.reg.push(r);const d=str(new Date(ini));edit(d).focus=(day(d).focus||0)+min;const x=tema(c,t);if(x&&!x.e)x.e=1;return r}
export function quitaReg(id){const r=S.est.reg.find(x=>x.id===id);if(!r)return;S.est.reg=S.est.reg.filter(x=>x!==r);const d=edit(str(new Date(r.ini))),n=(d.focus||0)-r.min;if(n>0)d.focus=n;else delete d.focus}

/* ---------- Empezar, pausar y terminar ---------- */
// Se abre para sonar y se cierra: un canal de sonido abierto tarda en empezar y gasta procesador
function pitido(){try{const audio=new AudioContext();setTimeout(()=>audio.close().catch(()=>{}),2500);[0,.25,.5].forEach(t=>{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=t?880:660;g.gain.setValueAtTime(.12,audio.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t+.3);o.connect(g).connect(audio.destination);o.start(audio.currentTime+t);o.stop(audio.currentTime+t+.3)})}catch{}}
export function empezar({c='',t='',s='',len=S.est.plan.ses,task='',des}={}){if(S.run&&!S.run.des)return panelCro('Termina esta antes de empezar otra.');quitaFin();const a=Date.now();S.run={len,end:len?a+len*6e4:a,left:null,task,ini:a,...(c?{c}:{}),...(t?{t}:{}),...(s?{s}:{}),...(des?{des:1}:{pau:MODOS.find(m=>m[0]===len)?.[1]||(len?Math.max(5,Math.round(len/5)):0)}),...(len?{}:{visto:a})};commit();if(!des)toast(`En marcha: ${queEstudia(S.run)}${len?'. '+dur(len):''}`)}
function fin(entera){const r=S.run;if(!r)return;if(dlg.open&&/^cro/.test(dlg.className))dlg.close();const m=entera&&r.len?r.len:Math.floor(hechos()/60),a=r.len?(entera&&r.left==null?r.end-r.len*6e4:r.ini||Date.now()-m*6e4):Date.now()-m*6e4;S.run=null;
  if(r.des){save();if(!dlg.open)draw();if(entera)window.api?.avisos?.fin?.({des:1});return toast(entera?'Se acabó el descanso':'Descanso terminado')}
  let reg=null;if(m>0){reg=apunta({c:r.c,t:r.t,s:r.s,ini:Math.min(r.ini||a,a),min:m,q:r.c?'':r.task});if(r.s&&S.est.ses[r.s]&&entera)S.est.ses[r.s].h=1}save();if(!dlg.open)draw();
  if(!reg)return toast('Menos de un minuto: no se ha apuntado nada');finCro(reg,r)}
// Al acabar: lo guardado, una línea por si se quiere apuntar qué se ha hecho y el descanso que toca. No interrumpe.
const quitaFin=()=>$('.fincro')?.remove(),guardado=(reg,r)=>`${dur(reg.min)}${r.c?' de '+nombre(r.c):' de enfoque'}, guardados`;
function finCro(reg,r){quitaFin();window.api?.avisos?.fin?.({t:guardado(reg,r),pau:r.pau||0});$('.aviso-t')?.remove();const d=document.createElement('div');d.className='fincro';d.setAttribute('role','status');
  d.innerHTML=`<div class="h"><b>${esc(guardado(reg,r))}</b>${icb('x','Cerrar',{act:'fcierra',t:'p'})}</div><form data-form="fque" data-id="${reg.id}"><input class="in" id="cro-q" maxlength="300" autocomplete="off" placeholder="¿Qué has hecho? Si quieres" aria-label="Qué has hecho, opcional">${btn('Guardar',{t:'p',tipo:'submit'})}</form>${r.pau?`<div class="acc">${btn(`Descansar ${r.pau} min`,{t:'p',i:'coffee',act:'fdescansa',id:r.pau})}</div>`:''}`;
  document.body.append(d);setTimeout(()=>{if(!d.contains(document.activeElement))d.remove()},12e4)}
F.fque=i=>{const r=S.est.reg.find(x=>x.id===i),v=$('#cro-q').value.trim();quitaFin();if(r&&v){r.q=v;commit();toast('Apuntado')}};
let ult=0;
export function pulso(){const r=S.run,n=r?t60(secs()):'';document.title=r?`${n}${r.left!=null?' en pausa':''} · ${queEstudia(r)} · Panel 2027`:'Panel 2027';if(!r)return;
  if(libre()&&r.left==null){const a=Date.now();if(r.visto&&a-r.visto>3e5){r.hecho=(r.hecho||0)+Math.max(0,r.visto-r.ini)/1000;r.left=0;commit();return toast('El cronómetro se paró cuando el PC dejó de estar encendido. Dale a Seguir cuando vuelvas.',null,1e4)}if(a-ult>6e4){ult=a;r.visto=a;save()}}
  for(const e of document.querySelectorAll('[data-ft]'))e.textContent=reloj();for(const e of document.querySelectorAll('[data-reloj]'))e.textContent=n;for(const e of document.querySelectorAll('[data-prog] i'))e.style.width=hechos()/(r.len*60)*100+'%';const t=$('#ft');if(t){t.textContent=n;const b=$('#fb2');if(b)b.style.width=r.len?hechos()/(r.len*60)*100+'%':'0'}if(r.len&&r.left==null&&secs()<=0){pitido();fin(true)}}
setInterval(pulso,500);tras.push(pulso);
Object.assign(A,{fstart:n=>{const i=$('#ftask'),c=$('#fcur')?.value||'',v=i?.value.trim()||'';if(i)i.value='';empezar({c,len:+n,task:v||(c?'':i?.dataset.prox||'')})},
  fpause:()=>{const r=S.run;if(!r)return draw();const a=Date.now();if(r.left!=null){if(r.len)r.end=a+r.left*1000;else{r.ini=r.visto=a}r.left=null}else if(r.len)r.left=secs();else{r.hecho=secs();r.left=0}commit()},
  fstop:()=>fin(false),fcierra:quitaFin,fdescansa:n=>empezar({len:+n,des:1})});

/* ---------- Diálogo: qué y cuánto ---------- */
let Q={c:'',len:50};const deQue=(l,v)=>ops([['','Sin asignatura'],...l.map(a=>[a.cod,a.n])],v),opsT=c=>{const l=S.est.cursos[c]?.temas||[];return l.length?campo('Tema, si quieres',`<select id="cr-t">${ops([['','Ninguno en concreto'],...l.map(t=>[t.id,t.t])],l.find(t=>t.e===1)?.id||'')}</select>`):''};
export const activas=()=>{const h=today(),t=Date.now(),pr=a=>a.examenes.find(e=>e.ini>t)?.ini??9e15;return cursos().filter(a=>!a.arch&&deAhora(a,h,S.est.reg)).sort((a,b)=>pr(a)-pr(b))};   // primero, la del examen más cercano
// La sesión en marcha: un panel pequeño para pausar, terminar o descartar, y el modo concentración, con la ventana entera para el reloj
const colorRun=r=>{const a=r.c&&cursos().find(a=>a.cod===r.c);return a?`<i class="pto" style="--k:var(--c${a.color})"></i>`:''},botonPausa=(act,x)=>{const p=S.run.left!=null;return btn(p?'Seguir':'Pausar',{t:'pri',act,i:p?'play':'pause',x:{autofocus:true,...x}})};
function panelCro(nota=''){const r=S.run;if(!r)return A.crono();const[q,t]=quien(r),h=new Date(r.ini);
  abrirDlg(`<div class="k-form"><div class="cro-h"><h2>${r.left!=null?'En pausa':r.des?'Descansando':'Estudiando'}</h2>${icb('x','Cerrar',{act:'close',t:'p'})}</div>${nota?`<p class="sec">${esc(nota)}</p>`:''}<p class="cro-t num" data-reloj role="timer" aria-label="Tiempo">${t60(secs())}</p><p class="cro-q">${colorRun(r)}<span><b>${esc(q)}</b>${t?`<span class="sec bl">${esc(t)}</span>`:''}</span></p>
  ${r.len?`<div class="bar" data-prog role="img" aria-label="Llevas ${dur(Math.floor(hechos()/60))} de ${dur(r.len)}"><i style="width:${hechos()/(r.len*60)*100}%"></i></div>`:''}<p class="ter num">${r.len?dur(r.len)+', desde':'Desde'} las ${pad(h.getHours())}:${pad(h.getMinutes())}</p>
  <div class="acc cro-a">${botonPausa('crpausa')}${btn(r.des?'Terminar el descanso':'Terminar y guardar',{act:'crfin',i:'check'})}</div><div class="acc cro-b">${btn('Modo concentración',{t:'fan',act:'croconc',i:'maximize'})}${r.des?'':btn('Descartar',{t:'pel d',act:'crdesc',i:'trash-2'})}</div></div>`,'cro')}
function concentra(){const r=S.run;if(!r)return;const[q,t]=quien(r);abrirDlg(`<h2 class="conc-q">${colorRun(r)}${esc(q)}</h2>${t?`<p class="sec">${esc(t)}</p>`:''}<p class="conc-t num" data-reloj role="timer" aria-label="Tiempo">${t60(secs())}</p><div class="acc">${botonPausa('crpausa2')}</div><p class="ter">Esc para salir</p>`,'cro-conc')}
Object.assign(A,{crover:()=>panelCro(),crpausa:()=>{A.fpause();panelCro()},crpausa2:()=>{A.fpause();concentra()},croconc:concentra,crdesc:()=>{const r=S.run;dlg.close();if(!r)return;S.run=null;commit();toast('Sesión descartada. No se ha apuntado nada.',()=>{if(!S.run){S.run=r;commit()}})}});
A.crono=c=>{if(S.run&&!S.run.des)return panelCro();
  const l=activas(),u=S.est.reg.at(-1)?.c,v=c||(l.some(a=>a.cod===u)?u:l[0]?.cod)||'';Q={c:v,len:Q.len??S.est.plan.ses};
  abrirDlg(`<form class="k-form" data-form="crono"><h2>Empezar a estudiar</h2>${campo('Asignatura',`<select id="cr-c">${deQue(c&&!l.some(a=>a.cod===c)?[...l,cursos().find(a=>a.cod===c)].filter(Boolean):l,v)}</select>`)}<div id="cr-tt">${opsT(v)}</div><div class="campo">Cuánto${seg('crlen',MODOS.map(m=>[m[0],nomModo(m)]),Q.len,'Cuánto')}</div><p class="ter" id="cr-n">${explica(Q.len)}</p><div class="acc">${btn('Cancelar',{t:'fan d',act:'close'})}${btn('Empezar',{t:'pri',i:'play',tipo:'submit',x:{autofocus:true}})}</div></form>`)};
const explica=n=>n?`${dur(n)} de estudio y ${MODOS.find(m=>m[0]===n)[1]} de descanso.`:'Cuenta hacia delante hasta que la termines.';
A.crlen=n=>{Q.len=+n;dlg.querySelectorAll('[data-act=crlen]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===n));$('#cr-n').textContent=explica(Q.len)};A.crfin=()=>{dlg.close();fin(false)};
C['cr-c']=e=>{$('#cr-tt').innerHTML=opsT(e.value)};
F.crono=()=>{const c=$('#cr-c').value,t=$('#cr-t')?.value||'';dlg.close();empezar({c,t,len:Q.len})};

/* ---------- Tarjeta de Hoy ---------- */
export const tarEnfoque=()=>{const R=S.run,n=day(st.sel).focus||0,sem=[0,1,2,3,4,5,6].reduce((a,i)=>a+(day(add(monday(st.sel),i)).focus||0),0),prox=(day(today()).top||[]).find(t=>t.t&&!t.d)?.t||'',l=R?[]:activas();
  return tar('Enfoque',R?`<p class="med num" id="ft">${t60(secs())}</p><div class="zona"><p class="sec">${esc(queEstudia(R))}</p>${R.len?'<div class="bar"><i id="fb2"></i></div>':''}</div><div class="acc pie">${btn(R.left!=null?'Seguir':'Pausar',{act:'fpause',i:R.left!=null?'play':'pause'})}${btn('Terminar',{t:'fan',act:'fstop'})}</div>`
  :`<p class="med num">${nf(n)} <small>min ${st.sel===today()?'hoy':'ese día'}${sem>n?` · ${dur(sem)} esta semana`:''}</small></p><div class="zona ${l.length?'enf':''}">${l.length?`<select class="in" id="fcur" aria-label="Asignatura">${deQue(l,'')}</select>`:''}<input class="in" id="ftask" data-keep placeholder="${esc(prox||(l.length?'¿En qué?':'¿En qué te concentras?'))}" data-prox="${esc(prox)}" aria-label="En qué te vas a concentrar" maxlength="80" autocomplete="off"></div><div class="acc pie">${[25,50,90].map(m=>btn(m+' min',{act:'fstart',id:m})).join('')}${btn('Libre',{t:'fan',act:'fstart',id:0,tip:'Cuenta hacia delante hasta que lo termines'})}</div>`,{der:R?`<span class="ter num">${nf(n)} min</span>`:''})};
