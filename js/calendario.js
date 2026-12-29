// Calendario: día, semana, mes y año con lo de iCloud, lo de este PC y lo que llega por enlace.
/* global ICS, ENLACE, DAV */
import {$,$$,esc,uid,cap,pad,lim,pl,nf,ent,kg1,signed,today,add,str,monday,corta,dur,hhmm,DIA,MES} from './util.js';
import {S as P,st,save,day} from './datos.js';
import {V,A,F,I,tras,draw,commit,change,toast,abrirDlg,dlg,abrirCapa,cerrarCapa,hayCapa,est,preguntar,hueco,elegida} from './nucleo.js';
import {btn,icb,seg,campo,vacio,ops,ic,etiqueta,pliega} from './comp.js';
import {parse} from './interprete.js';
import {detecta,asignaturas,tipoClase} from './estudios-datos.js';
import {ramaDe} from './mapas-datos.js';
const api=window.api,DAY=864e5;
let HH=48;const altoHora=()=>Math.max(48,Math.floor((innerHeight-129)/24));   // alto de una hora; en pantallas muy altas crece hasta llenar la ventana
// Colores que se ofrecen para un calendario: los mismos que en el iPhone. Son datos de cada calendario, no del diseño.
const COLORES=[['#ff3b30','Rojo'],['#ff9500','Naranja'],['#ffcc00','Amarillo'],['#34c759','Verde'],['#00c7be','Turquesa'],['#007aff','Azul'],['#af52de','Morado'],['#a2845e','Marrón']];
const errTxt=e=>String(e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,'');

/* ---------- Fechas ---------- */
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()),addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),lead=d=>(d.getDay()+6)%7,lunes=d=>addD(sod(d),-lead(d)),mismo=(a,b)=>+sod(a)===+sod(b);
const hm=ms=>{const d=new Date(ms);return pad(d.getHours())+':'+pad(d.getMinutes())},toD=ms=>str(new Date(ms)),fromD=v=>{const[y,m,d]=v.split('-').map(Number);return+new Date(y,m-1,d)},nextDay=ms=>+addD(new Date(ms),1);
const atTime=(dia,t)=>{const x=new Date(dia),[h,m]=(t||'00:00').split(':').map(Number);return+new Date(x.getFullYear(),x.getMonth(),x.getDate(),h,m)},minDe=ms=>{const d=new Date(ms);return d.getHours()*60+d.getMinutes()};   // hora de reloj: vale también los días de cambio de hora
const mes3=d=>MES[d.getMonth()].slice(0,3);
const cuandoTxt=(s,e,ad)=>{const a=toD(s),b=toD(ad?+addD(new Date(e),-1):Math.max(s,e-1));if(ad)return a===b?`${corta(a)}, todo el día`:`${corta(a)} a ${corta(b)}, todo el día`;return a===b?`${corta(a)}, ${hm(s)} a ${hm(e)}`:`${corta(a)}, ${hm(s)} a ${corta(b)}, ${hm(e)}`};
const sello=t=>{const d=toD(t);return(d===today()?'hoy':d===add(today(),-1)?'ayer':corta(d))+' a las '+hm(t)};

/* ---------- Estado ---------- */
let K={calendars:[],events:[],tombstones:[],dav:null},listo=false,version=0,reloj=null,scroll=null;
const W={mode:'week',date:sod(new Date())};   // la fecha del calendario es suya: ver otro día en Hoy o en Cuerpo no la mueve
const guarda=()=>{if(!reloj)return;clearTimeout(reloj);reloj=null;return api.save(K).catch(e=>toast('No se ha podido guardar el calendario. '+errTxt(e),null,8000))};
const persist=()=>{version++;dispatchEvent(new Event('calendario'));clearTimeout(reloj);reloj=setTimeout(guarda,250)};
addEventListener('pagehide',guarda);
const calDe=id=>K.calendars.find(c=>c.id===id),evDe=id=>K.events.find(e=>e.id===id);
// Tal como está ahora: una sincronización con el diálogo abierto puede haberlo reemplazado
const actual=e=>evDe(e.id)||(e.uid&&K.events.find(x=>x.uid===e.uid&&x.calId===e.calId&&(x.recId??null)===(e.recId??null)))||null;
// Adónde va lo nuevo: «Calendari» si existe; si no, el primero de iCloud o de este PC. Nunca uno que se actualiza desde un enlace.
const destino=()=>{const l=K.calendars.filter(c=>!c.feed);return l.find(c=>/^calendari$/i.test(c.name.trim()))||l.find(c=>c.dav)||l[0]};
const fijo=e=>{const f=(calDe(e.calId)||{}).feed;return!!(e.uid&&f&&!f.pending)};
const esExamen=t=>ICS.titulo(t).exa,tit=i=>ICS.titulo(i.title,i.enl),nomb=t=>(t.exa?'Examen: ':'')+t.nombre,detalle=i=>[tit(i).grupo,i.loc].filter(Boolean).map(esc).join(' · ');
const pinta=()=>{if(['semana','hoy','dia'].includes(st.view)&&!dlg.open)draw();else pendiente=true};let pendiente=false;
dlg.addEventListener('close',()=>{if(pendiente){pendiente=false;pinta()}});

// Una sesión de estudio lleva el color de su asignatura
const claveC=()=>version+Object.entries(P.est.cursos).map(([c,x])=>c+(x.color||'')).join();let memoC={};
const colores=()=>{const k=claveC();if(memoC.k!==k)memoC={k,m:Object.fromEntries(asignaturas(detecta(paraEstudios(),P.est.cursos),P.est.cursos).map(a=>[a.cod,a.color]))};return memoC.m};
const colorSes=e=>{const s=P.est.ses[e.uid];return s&&`var(--c${colores()[s.c]||1})`};
function instancias(from,to){
  const out=[];for(const e of K.events){const c=calDe(e.calId);if(!c||!c.visible)continue;for(const i of ICS.expand(e,from,to))out.push({id:e.id,uid:e.uid,title:e.title,loc:(e.location||'').trim(),allDay:e.allDay,rep:!!e.rrule,start:i.start,end:i.end,color:colorSes(e)||c.color,cal:c.name,enl:!!c.feed,ses:P.est.ses[e.uid]})}
  return out.sort((a,b)=>b.allDay-a.allDay||a.start-b.start||b.end-a.end)}

/* ---------- Barra ---------- */
function titulo(){const d=W.date;
  const con=(t,y)=>`<span class="tx">${t}</span>${y?`<span class="an"> ${y}</span>`:''}`;   // si no cabe, se esconde el año; si aún no cabe, puntos suspensivos
  if(W.mode==='year')return con(d.getFullYear());if(W.mode==='day')return con(cap(corta(toD(d))),d.getFullYear());if(W.mode==='month')return con(cap(MES[d.getMonth()]),d.getFullYear());
  const a=lunes(d),b=addD(a,6);return con(a.getMonth()===b.getMonth()?`${a.getDate()}-${b.getDate()} ${mes3(b)}`:`${a.getDate()} ${mes3(a)} - ${b.getDate()} ${mes3(b)}`,b.getFullYear())}
const NOMBRE={day:['Día','un día'],week:['Semana','una semana'],month:['Mes','un mes'],year:['Año','un año']},MODOS=Object.keys(NOMBRE);
/* Cada día mide al menos 96 px. Si no caben los siete, primero se pliega el menú lateral; si aún no caben, el panel va por encima y se cierra con Esc o tocando fuera */
let panel=localStorage.getItem('panel-semana')==='1',sobre=false,vio='',izq=null,anioY=null;   // vio: cómo está ahora el panel, al lado, por encima o cerrado
const conModo=()=>W.mode==='week'||W.mode==='day',cabe=(menu,p)=>innerWidth-menu-(innerWidth>900?32:16)-84-(p?316:0)>=(W.mode==='week'?7:4)*96;
const alLado=()=>cabe(elegida()?64:216,1)||!hueco.terco&&cabe(64,1),modoPanel=()=>!conModo()?'':alLado()?panel?'lado':'':sobre?'encima':'';
hueco.pide=()=>conModo()&&!hueco.terco&&!cabe(216,modoPanel()==='lado')&&cabe(64,modoPanel()==='lado');
function cierraSobre(devolver){sobre=false;vio='';$('#panels')?.remove();$('.semw')?.classList.remove('encima');const b=$('[data-act=kpanel]');b?.setAttribute('aria-pressed','false');if(devolver)b?.focus({preventScroll:true})}
document.addEventListener('pointerdown',e=>{if(vio==='encima'&&st.view==='semana'&&!e.target.closest('#panels,[data-act=kpanel],dialog,.capa,.aviso-t')){est.cerro=true;cierraSobre()}},true);
// Reparte en carriles lo que ocupa uno o varios días: una barra es una sola pieza. Lo que no cabe en k carriles se cuenta en «más»; un examen, nunca el primero en caer
function carriles(l,dias,k,corto){
  const fin=dias.map(nextDay),oc=dias.map(()=>[]),it=[];
  for(const i of l){const e=Math.max(i.end,i.start+1);if(corto&&!i.allDay&&e-i.start<DAY&&i.start<+dias[0])continue;const a=dias.findIndex((d,j)=>e>+d&&i.start<fin[j]);if(a<0)continue;let b=a;while(b+1<dias.length&&e>+dias[b+1])b++;if(corto&&!i.allDay&&e-i.start<DAY)b=a;it.push({i,a,b,dia:dias[a],ant:i.start<+dias[a],sig:e>fin[b],pun:!i.allDay&&a===b})}
  it.sort((x,y)=>esExamen(y.i.title)-esExamen(x.i.title)||(y.i.allDay||y.b>y.a)-(x.i.allDay||x.b>x.a)||x.a-y.a||(y.b-y.a)-(x.b-x.a)||x.i.start-y.i.start);
  for(const x of it){let c=0;while(oc.slice(x.a,x.b+1).some(d=>d[c]))c++;x.c=c;for(let d=x.a;d<=x.b;d++)oc[d][c]=x}
  const lleno=oc.map(d=>d.length>k),fuera=it.filter(x=>x.c>=k||(x.c===k-1&&lleno.slice(x.a,x.b+1).some(Boolean)));
  return{vis:it.filter(x=>!fuera.includes(x)),mas:dias.map((_,d)=>fuera.filter(x=>x.a<=d&&x.b>=d).length),filas:Math.min(k,Math.max(0,...oc.map(d=>d.length)))}}
function barraEv(x,fila,col){const i=x.i,exa=esExamen(i.title);
  return `<button type="button" class="k-ev sm k-ba ${exa?'exa':''} ${i.ses?'estu':''} ${x.pun?'pun':''} ${x.ant?'at':''} ${x.sig?'sg':''}" data-act="calev" data-id="${esc(i.id)}" data-on="${i.start}" data-day="${+x.dia}" aria-label="${esc(nombreEv(i))}"${breve(i)!==tit(i).nombre?` data-tip="${esc(nombreEv(i))}"`:''} style="--c:${esc(i.color)};grid-row:${fila+x.c};grid-column:${col+x.a}/span ${x.b-x.a+1}"><b>${exa?ic('graduation-cap',14):x.pun?'<i></i>':''}${esc(breve(i))}</b>${i.allDay||x.ant?'':`<small>${hm(i.start)}</small>`}</button>`}
const masEv=(m,d,fila,col)=>m?`<button type="button" class="k-more" style="grid-row:${fila};grid-column:${col}" data-act="kmas" data-id="${+d}">${m} más</button>`:'';

V.semana=()=>{
  const mal=K.calendars.some(c=>c.feed?.err&&!c.feed.pending);vio=modoPanel();
  return `<header class="cab sbar">${icb('chevron-left','Atrás '+NOMBRE[W.mode][1],{act:'kmover',id:-1,tecla:'←'})}${btn('Hoy',{t:'p hoyb',act:'khoy',tip:'Ir a hoy',tecla:'T'})}${icb('chevron-right','Adelante '+NOMBRE[W.mode][1],{act:'kmover',id:1,tecla:'→'})}<h1 class="ti num">${titulo()}</h1>
  ${conModo()?icb('panel-left','Notas y números de la semana',{act:'kpanel',t:'esp',x:{'aria-pressed':String(!!vio)}}):''}${seg('kmodo',MODOS.map((m,i)=>[m,NOMBRE[m][0],'Ctrl+'+(i+1)]),W.mode,'Vista')}${icb('search','Buscar eventos',{act:'kbuscar',tecla:'Ctrl+F'})}${icb('list-checks',mal?'Calendarios. Uno no se ha podido actualizar':'Calendarios',{act:'kcals',t:mal?'ojo':''})}${btn('Evento',{t:'pri',i:'plus',act:'knuevo',tip:'Evento nuevo',tecla:'Ctrl+N'})}</header>
  ${listo&&!K.events.length?`<div class="banda inv">${ic('calendar-days',18)}<p>Aquí verás tus clases, citas y planes. Pulsa un hueco para crear el primero o trae el calendario que ya usas.</p>${btn('Conectar mi calendario',{t:'p',act:'kimportar'})}</div>`:''}
  <div class="semw ${vio}"><section id="kal" aria-label="Calendario"><div id="k-view">${vista()}</div></section>${vio?lateral():''}</div>`};
function vista(){return W.mode==='week'?rejilla(Array.from({length:7},(_,i)=>addD(lunes(W.date),i))):W.mode==='day'?rejilla([W.date]):W.mode==='month'?mensual():anual()}

/* --- Semana y día --- */
function reparte(l){const out=[];let g=[],fin=0;
  const cierra=()=>{const c=[];for(const i of g){let k=0;while(c[k]>i.s)k++;c[k]=i.e;i.col=k}for(const i of g){i.n=c.length;i.w=1;while(i.col+i.w<i.n&&!g.some(o=>o.col===i.col+i.w&&o.s<i.e&&o.e>i.s))i.w++}out.push(...g);g=[];fin=0};
  for(const i of l){if(g.length&&i.s>=fin)cierra();g.push(i);fin=Math.max(fin,i.e)}cierra();return out}
// En Mes, «Administració de…» y «Administració i…» quedarían iguales: la primera palabra larga de una clase se abrevia
const breve=i=>{const t=tit(i);return t.clave&&!t.exa&&t.nombre.length>15?t.nombre.replace(/^(\p{L}{3})(\p{L})\p{L}{5,}(?=\s)/u,(_,a,b)=>a+(/[aeiouàèéíòóú]/i.test(b)?'':b)+'.'):t.nombre};
const nombreEv=i=>`${nomb(tit(i))}${tit(i).clave?', '+tit(i).clave:''}, ${cuandoTxt(i.start,i.end,i.allDay)}${i.loc?', '+i.loc:''}. ${i.cal}`;
const dentro=i=>[esExamen(i.title)?`<span class="exi">${ic('graduation-cap',14)}<span>Examen</span></span>`:'',esc(tit(i).nombre)];
function rejilla(dias){
  HH=altoHora();
  const from=+dias[0],to=nextDay(dias.at(-1)),hoy=new Date(),l=instancias(from,to),ad=l.filter(i=>i.allDay),con=l.filter(i=>!i.allDay),pasado=Date.now(),uno=dias.length===1,ba=carriles(ad,dias,4),lug=i=>uno&&detalle(i)?' · '+detalle(i):'';
  const cols=dias.map(d=>{const a=+d,b=nextDay(d);
    const it=reparte(con.filter(i=>i.start<b&&Math.max(i.end,i.start+9e5)>a).map(i=>{const e=Math.max(i.end,i.start+9e5),s=i.start<=a?0:minDe(i.start);return{i,s,e:Math.max(e>=b?1440:minDe(e),Math.min(s+30,1440))}}));
    return `<div class="k-col ${mismo(d,hoy)?'now':''}" data-day="${a}">${it.map(({i,s,e,col,n,w})=>{const h=(e-s)/60*HH-2,x=esExamen(i.title),lin=h<30,[eti,t]=dentro(i);
      return `<button type="button" class="k-ev ${lin?'sm':h<40?'me':h>=(x?90:74)?'alto':''} ${x?'exa':''} ${i.ses?'estu':''} ${i.end<=pasado?'pas':''}" data-act="calev" data-id="${esc(i.id)}" data-on="${i.start}" aria-label="${esc(nombreEv(i))}" style="--c:${esc(i.color)};top:${s/60*HH+1}px;height:${h}px;left:calc(${col/n*100}% + 1px);width:calc(${w/n*100}% - 2px)">${lin?`<b>${x?ic('graduation-cap',14):''}${t}</b><small>${hm(i.start)}${lug(i)}</small>`:`${h>=54?eti:''}<b>${x&&h<54?ic('graduation-cap',14):''}${t}</b><small>${hm(i.start)}<span class="fin"> a ${hm(i.end)}</span>${lug(i)}</small>${detalle(i)&&!uno&&h>=(x?70:54)?`<small class="lug">${detalle(i)}</small>`:''}`}${i.start>=a&&i.end<=b&&!fijo(evDe(i.id))?'<span class="rs"></span>':''}</button>`}).join('')}${mismo(d,hoy)?'<div class="tl"></div>':''}</div>`}).join('');
  return `<div class="k-scroll" id="k-scroll"><div class="k-grid ${uno?'uno':''}" style="--n:${dias.length};--hh:${HH}px"><div class="k-top" style="--l:${Math.max(1,ba.filas)}"><div></div>${dias.map((d,j)=>`<button type="button" class="dh ${mismo(d,hoy)?'now':''}" style="grid-row:1;grid-column:${j+2}" data-act="kdia" data-id="${+d}" data-tip="${W.mode==='day'?'Abrir el registro de este día':'Abrir este día'}" aria-label="${corta(toD(d))}">${DIA[d.getDay()].slice(0,3)}<b>${d.getDate()}</b></button>`).join('')}
    <span class="k-ad-l">Todo el día</span>${dias.map((d,j)=>`<div class="k-ad" data-day="${+d}" style="grid-column:${j+2}"></div>`).join('')}${ba.vis.map(x=>barraEv(x,2,2)).join('')}${ba.mas.map((m,j)=>masEv(m,dias[j],5,j+2)).join('')}</div>
    <div class="hrs" style="height:${24*HH}px">${Array.from({length:23},(_,i)=>`<span style="top:${(i+1)*HH}px" data-h="${i+1}">${pad(i+1)}:00</span>`).join('')}<span class="ah" hidden></span></div>${cols}</div></div>`}
const ahora=()=>{const m=minDe(Date.now()),y=m/60*HH;$$('.tl').forEach(e=>{e.style.top=y+'px';e.parentElement.querySelectorAll('.k-ev').forEach(v=>v.classList.toggle('tapa',y>v.offsetTop-3&&y<v.offsetTop+Math.max(0,...[...v.children].map(c=>c.matches('.rs')?0:c.offsetTop+c.offsetHeight))+2))});   // la línea pasa por detrás mientras tacharía el texto
  const a=$('.hrs .ah');if(!a)return;const on=!!$('.tl');a.hidden=!on;a.style.top=y+'px';a.textContent=hhmm(m);$$('.hrs [data-h]').forEach(h=>{h.style.visibility=on&&Math.abs(h.dataset.h*60-m)<14?'hidden':''})};
const dista=(e,s,k)=>e.getBoundingClientRect()[k]-s.getBoundingClientRect()[k]+(k==='top'?s.scrollTop:s.scrollLeft);
const hoyVisto=sc=>{const h=$('.k-col.now');izq=h?Math.max(0,dista(h,sc,'left')-70):0;sc.scrollLeft=izq};   // si los siete días no caben, hoy queda a la vista
tras.push(antes=>{if(st.view!=='semana'){sobre=hueco.terco=false;vio='';return}const sc=$('#k-scroll'),an=$('.k-year');if(sc){
    if(scroll==null||antes!=='semana'){const pri=Math.min(...$$('.k-col .k-ev').map(e=>e.offsetTop),8*HH)-HH/2,y=minDe(Date.now())/60*HH,al=sc.clientHeight-$('.k-top').offsetHeight;scroll=Math.max(0,!$('.tl')||y>pri+HH&&y<pri+al-3*HH?pri:y-al*.4)}   // si lo primero del día y la hora actual caben juntos, se ven los dos
    sc.scrollTop=scroll;if(izq==null||antes!=='semana')hoyVisto(sc);else sc.scrollLeft=izq;sc.addEventListener('scroll',()=>{if(sc.isConnected){scroll=sc.scrollTop;izq=sc.scrollLeft}},{passive:true})}
  if(an){const k=W.date.getFullYear(),m=an.querySelector('.act');if(antes!=='semana'||anioY?.k!==k)anioY={k,y:m?Math.max(0,dista(m,an,'top')-12):0};an.scrollTop=anioY.y;an.addEventListener('scroll',()=>{if(an.isConnected&&anioY)anioY.y=an.scrollTop},{passive:true})}else anioY=null;   // si los doce meses no caben, se abre en el actual
  ahora()});

/* --- Mes y año --- */
function mensual(){
  const f=new Date(W.date.getFullYear(),W.date.getMonth(),1),dim=new Date(f.getFullYear(),f.getMonth()+1,0).getDate(),n=Math.ceil((lead(f)+dim)/7)*7,ini=addD(f,-lead(f)),hoy=new Date(),l=instancias(+ini,+addD(ini,n)),k=Math.max(3,Math.floor(((innerHeight-124)/(n/7)-32)/24));let c='';
  for(let s=0;s<n;s+=7){const dias=Array.from({length:7},(_,j)=>addD(ini,s+j)),q=carriles(l,dias,k,true);
    c+=`<div class="k-sem" style="--l:${k}">${dias.map((d,j)=>`<div class="k-cell ${d.getMonth()!==f.getMonth()?'out':''} ${mismo(d,hoy)?'now':''}" style="grid-column:${j+1}" data-day="${+d}"><button type="button" class="k-num" data-act="kdia" data-id="${+d}" aria-label="Abrir ${corta(toD(d))}">${d.getDate()}</button></div>`).join('')}${q.vis.map(x=>barraEv(x,2,1)).join('')}${q.mas.map((m,j)=>masEv(m,dias[j],k+1,j+1)).join('')}</div>`}
  return `<div class="k-scroll-x"><div class="k-month">${Array.from({length:7},(_,i)=>`<div class="k-wd">${DIA[(i+1)%7].slice(0,3)}</div>`).join('')}${c}</div></div>`}
function anual(){const y=W.date.getFullYear(),hoy=new Date(),oc=new Map();
  for(const i of instancias(+new Date(y,0,1),+new Date(y+1,0,1))){const x=esExamen(i.title);for(let d=sod(new Date(i.start));+d<Math.max(i.end,i.start+1);d=addD(d,1)){const o=oc.get(+d)||{k:0,c:''};o.k++;if(x)o.c=i.color;oc.set(+d,o)}}
  return `<div class="k-year">${MES.map((m,q)=>{const f=new Date(y,q,1),dim=new Date(y,q+1,0).getDate();return `<div ${y===hoy.getFullYear()&&q===hoy.getMonth()?'class="act"':''}><button type="button" class="k-mn" data-act="kmes" data-id="${q}">${cap(m)}</button><div class="k-mm">${['L','M','X','J','V','S','D'].map(x=>`<span>${x}</span>`).join('')}${'<i></i>'.repeat(lead(f))}${Array.from({length:dim},(_,i)=>{const d=new Date(y,q,i+1),o=oc.get(+d),k=o?.k||0,tx=k?`${o.c?'Examen, ':''}${pl(k,'evento')}`:'';return `<button type="button" tabindex="-1" data-act="kdia" data-id="${+d}" class="${mismo(d,hoy)?'now':''} ${o?.c?'exa':k?'busy':''}" ${o?.c?`style="--c:${esc(o.c)}"`:''} aria-label="${corta(toD(d))}${tx?', '+tx:''}" ${tx?`data-tip="${tx}"`:''}><b>${i+1}</b></button>`}).join('')}</div></div>`}).join('')}</div>`}
let anchoV=0;addEventListener('resize',()=>{clearTimeout(anchoV);anchoV=setTimeout(()=>{if(st.view!=='semana'||dlg.open)return;
  if(vio==='lado'&&!modoPanel())sobre=true;else if(vio==='encima'&&modoPanel()!=='encima'){panel=true;sobre=false}   // el panel abierto sigue a la vista al cambiar de tamaño
  if(modoPanel()!==vio||W.mode==='month'||W.mode!=='year'&&altoHora()!==HH)draw();const sc=$('#k-scroll');if(sc&&sc.scrollWidth>sc.clientWidth+1)hoyVisto(sc)},150)});

/* ---------- Moverse ---------- */
const irA=(d,m)=>{W.date=sod(d);if(m)W.mode=m;if(!conModo())sobre=false;izq=null;cerrarCapa(false);draw()};
export const cambiaDia=(de,a)=>{if(toD(W.date)===de){W.date=new Date(fromD(a));scroll=izq=null}};   // a medianoche, si estaba en hoy, sigue en hoy
const pasa=n=>{const d=W.date;irA(W.mode==='day'?addD(d,n):W.mode==='week'?addD(d,7*n):W.mode==='month'?new Date(d.getFullYear(),d.getMonth()+n,1):new Date(d.getFullYear()+n,d.getMonth(),1))};
Object.assign(A,{
  kmover:n=>pasa(+n),khoy:()=>{scroll=null;irA(new Date())},kmodo:m=>irA(W.date,m),kmes:m=>irA(new Date(W.date.getFullYear(),+m,1),'month'),
  kdia:t=>{const d=new Date(+t);if(W.mode==='day'){st.sel=toD(+t);st.view='dia';return draw()}scroll=null;irA(d,'day')},
  kmas:(t,b)=>{const a=+t,l=instancias(a,nextDay(a));abrirCapa(`<h3 class="sub" style="margin:4px 8px 8px">${cap(corta(toD(a)))}</h3><div class="k-lis">${l.map(x=>`<button type="button" class="k-ev sm ${esExamen(x.title)?'exa':''} ${x.ses?'estu':''}" data-act="calev" data-id="${esc(x.id)}" data-on="${x.start}" aria-label="${esc(nombreEv(x))}" style="--c:${esc(x.color)}"><b>${esExamen(x.title)?ic('graduation-cap',14):''}${dentro(x)[1]}</b>${x.allDay?'':`<small>${hm(x.start)}</small>`}</button>`).join('')}</div>`,b,{nombre:'Eventos del día',ancho:280})},
  kpanel:()=>{if(vio==='encima')return cierraSobre(true);if(alLado()){panel=!panel;localStorage.setItem('panel-semana',panel?'1':'0')}else sobre=true;draw();if(vio==='encima')$('#panels').focus({preventScroll:true})},
  knuevo:(_,b)=>{const h=new Date(),n=mismo(W.date,h)?Math.min(1380,(h.getHours()+1)*60):540,s=atTime(W.date,hhmm(n));if(puede())rapida({start:s,end:s+36e5},b?.getBoundingClientRect?b:$('.sbar .pri'))}});
const puede=()=>{if(!listo){toast('El calendario todavía se está cargando');return false}if(!destino()){toast('Crea primero un calendario');return false}return true};

/* ---------- Buscar ---------- */
A.kbuscar=()=>A.buscar();
// Cada evento de los calendarios visibles, un año atrás y otro por delante, con su próxima vez o la última
export function paraBuscar(){const h=Date.now(),l=[];for(const e of K.events){const c=calDe(e.calId);if(!c||!c.visible)continue;const r=ICS.expand(e,h-366*DAY,h+366*DAY);if(!r.length)continue;const i=e.rrule?r.find(i=>i.end>h)||r.at(-1):r[0],t=ICS.titulo(e.title,c.feed);
  l.push({id:e.id,ini:i.start,fin:i.end,ad:e.allDay,n:r.length,nom:t.nombre,exa:t.exa,clave:t.clave,loc:(e.location||'').trim(),notas:(e.notes||'').slice(0,300),cal:c.name,color:colorSes(e)||c.color,ses:!!P.est.ses[e.uid]})}return l}

/* ---------- Ficha de un evento ---------- */
const RREPS=[['','No'],['FREQ=DAILY','Cada día'],['FREQ=WEEKLY','Cada semana'],['FREQ=WEEKLY;INTERVAL=2','Cada 2 semanas'],['FREQ=MONTHLY','Cada mes'],['FREQ=YEARLY','Cada año']],WDS=['SU','MO','TU','WE','TH','FR','SA'];
function repTxt(r){if(!r)return'';const k=RREPS.find(x=>x[0]===r);if(k)return k[1];const o=Object.fromEntries(r.split(';').map(x=>x.split('='))),n=+o.INTERVAL||1,u={DAILY:['día','días'],WEEKLY:['semana','semanas'],MONTHLY:['mes','meses'],YEARLY:['año','años']}[o.FREQ]||['vez','veces'],d=(o.BYDAY||'').split(',').map(x=>WDS.indexOf(x.slice(-2))).filter(x=>x>=0),h=/^(\d{4})(\d\d)(\d\d)/.exec(o.UNTIL||'');
  return (n>1?`Cada ${n} ${u[1]}`:`Cada ${u[0]}`)+(d.length?', '+(d.length===5&&!d.includes(0)&&!d.includes(6)?'de lunes a viernes':d.map(x=>DIA[x].slice(0,3)).join(', ')):'')+(h?`, hasta el ${+h[3]} ${MES[h[2]-1].slice(0,3)} ${h[1]}`:o.COUNT?`, ${o.COUNT} veces`:'')}
// En la ficha de una sesión: sus temas, empezarla, marcarla y fijarla
function sesFicha(ev){const s=P.est.ses[ev.uid];if(!s)return'';const t=(P.est.cursos[s.c]?.temas||[]).filter(x=>s.t.includes(x.id)).map(x=>x.t),ya=ev.end<=Date.now(),u=ev.uid;
  return `${t.length?`<div class="lin">${ic('book-open',16)}<div>${esc(t.join(', '))}</div></div>`:''}<div class="acc ses-f">${s.h!=null?`${etiqueta(s.h?'Hecha':'No hecha',s.h?'check':'x')}${btn('Quitar la marca',{t:'fan p',act:'esmarca',id:u})}`:ya?`${btn('Hecha',{t:'p',i:'check',act:'eshecha',id:u})}${btn('No hecha',{t:'fan p',act:'esnohecha',id:u})}`:`${btn('Empezar',{t:'p',i:'play',act:'essesion',id:u})}${btn(s.f?'Fijada':'Fijar',{t:'fan p',i:'pin',act:'esfija',id:u,tip:'Fijada, al reorganizar no se mueve',x:{'aria-pressed':String(!!s.f)}})}`}</div>`}
const delMapa=u=>{const r=u&&ramaDe(P.map,'ev',u);return r?`<div class="lin">${ic('waypoints',16)}<div><button type="button" class="enl" data-act="mapver" data-id="${esc(r.id)}">Del mapa: ${esc(r.name)}</button></div></div>`:''};
function ficha(ev,on,junto){
  const c=calDe(ev.calId),s=ev.rrule?on:ev.start,e=s+(ev.end-ev.start),t=ICS.titulo(ev.title,c.feed),x=t.exa,b=fijo(ev),f=(i,h)=>`<div class="lin">${ic(i,16)}<div>${h}</div></div>`;
  abrirCapa(`<div class="k-ficha" style="--c:${esc(c.color)}"><h3>${x?`<span class="exi">${ic('graduation-cap',14)}Examen</span>`:''}${esc(t.nombre)}</h3>${f('clock',`${cap(cuandoTxt(s,e,ev.allDay))}${ev.allDay?'':` <span class="ter">${dur(Math.round((e-s)/6e4))}</span>`}`)}${ev.rrule?f('refresh-cw',esc(repTxt(ev.rrule))):''}${ev.location?f('map-pin',esc(ev.location)):''}${t.clave?f('tag',esc(t.clave)):''}${ev.notes&&(!t.clave||ICS.titulo(ev.notes.trim()).nombre!==t.clave)?f('notebook-pen',`<p class="k-notes">${esc(ev.notes)}</p>`):''}${sesFicha(ev)}${delMapa(ev.uid)}<div class="lin"><i class="pto"></i><div>${esc(c.name)}${b?'<span class="ter" style="display:block">Se actualiza desde su enlace, así que se cambia en su sitio de origen.</span>':''}</div></div>
    ${b?'':`<div class="acc">${btn('Borrar',{t:'pel p',act:'kborrar',id:ev.id,x:{'data-on':s},tecla:'Supr',tip:'Borrar'})}${btn('Editar',{t:'p d',i:'pencil',act:'keditar',id:ev.id,x:{'data-on':s,autofocus:true}})}</div>`}</div>`,junto,{nombre:ev.title,ancho:320,lado:!!junto.closest?.('#k-view')})}
window.calOpen=(id,b)=>{const ev=evDe(id);if(!ev)return;let on=+b?.dataset?.on;if(!on||ev.rrule&&!ICS.expand(ev,on-1,on+1).some(i=>i.start===on))on=ev.start;b?.getBoundingClientRect?ficha(ev,on,b):editor(ev,null,on)};
A.keditar=(i,b)=>{const ev=evDe(i),on=+b.dataset.on;cerrarCapa(false);if(ev)editor(ev,null,on)};
A.kborrar=(i,b)=>{const ev=evDe(i),on=+b.dataset.on;cerrarCapa(false);if(ev)borrar(ev,on)};

/* ---------- Cambios, con deshacer ---------- */
const hecho=ms=>{persist();pinta();cola(ms)};
function marca(e,old){const c=calDe(e.calId);
  if(old&&old.href&&old.calId!==e.calId){const o=calDe(old.calId);if(o&&o.dav)K.tombstones.push({calId:old.calId,href:old.href,etag:old.etag});e.href=null;e.etag=null}
  if(c&&c.dav){e.dirty=true;if(!e.uid)e.uid=uid()+'@calendario';if(e.rrule&&!e.allDay&&!e.tzid)e.tzid=Intl.DateTimeFormat().resolvedOptions().timeZone}else e.dirty=false}
function quita(e){const c=calDe(e.calId),g=e.href?K.events.filter(x=>x.calId===e.calId&&x.href===e.href):[];if(c&&c.dav&&e.href)K.tombstones.push({calId:e.calId,href:e.href,etag:e.etag});const ids=new Set([e.id,...g.map(x=>x.id)]),l=K.events.filter(x=>ids.has(x.id));K.events=K.events.filter(x=>!ids.has(x.id));return l}
// Si ya se borró en iCloud, vuelve a subirse como nuevo
function repon(l){const h=l[0]?.href,t=h?K.tombstones.findIndex(x=>x.href===h):-1;if(t>=0)K.tombstones.splice(t,1);else if(h)for(const e of l){e.href=null;e.etag=null;e.dirty=true}const ya=new Set(K.events.map(e=>e.id));K.events.push(...l.filter(e=>!ya.has(e.id)))}
async function borrar(ev,on){
  let modo='si';if(ev.rrule){modo=await preguntar(`«${ev.title}» se repite. ¿Qué quieres borrar?`,'Toda la serie',{otra:'Solo este día',peligro:1});if(!modo)return}
  const e=actual(ev);if(!e)return;
  if(modo==='otra'){e.exdates=[...(e.exdates||[]),on];marca(e,null);hecho(1e4);toast(`Borrado solo el ${corta(toD(on))}: ${e.title}`,()=>{const c=actual(e);if(!c)return;c.exdates=c.exdates.filter(x=>x!==on);marca(c,null);hecho()})}
  else{const l=quita(e);hecho(1e4);toast(`Evento borrado: ${e.title}`,()=>{repon(l);hecho()})}}
const suelto=(ev,m)=>{const o={...ev,id:uid(),uid:uid()+'@calendario',rrule:'',exdates:[],ovr:[],recId:null,...m,x:(ev.x||[]).filter(l=>!/^(ATTENDEE|ORGANIZER|SEQUENCE)\b/i.test(l))};   // sin invitados: no se manda otra invitación a nadie
  delete o.href;delete o.etag;return o};
function mueve(ev,de,s,e){const txt=cuandoTxt(s,e,ev.allDay);
  if(ev.rrule){   // solo esta vez: ese día sale de la serie y queda como evento suelto
    const o=suelto(ev,{start:s,end:e});ev.exdates=[...(ev.exdates||[]),de];marca(ev,null);marca(o,null);K.events.push(o);hecho();
    toast(`${ev.title}: ${txt} (solo esta vez)`,()=>{const c=actual(ev),x=actual(o);if(x)quita(x);if(c){c.exdates=c.exdates.filter(q=>q!==de);marca(c,null)}hecho()})}
  else{const era=[ev.start,ev.end];ev.start=s;ev.end=e;marca(ev,null);hecho();toast(`${ev.title}: ${txt}`,()=>{const c=actual(ev);if(!c)return;[c.start,c.end]=era;marca(c,null);hecho()})}}
const nuevo=x=>({id:uid(),calId:destino().id,title:'',location:'',notes:'',allDay:false,rrule:'',exdates:[],ovr:[],alarms:[],uid:'',...x});
function anade(l){for(const e of l){marca(e,null);K.events.push(e);const c=calDe(e.calId);if(c)c.visible=true}hecho();return()=>{for(const e of l){const x=actual(e);if(x)quita(x)}hecho()}}

/* ---------- Creación rápida ---------- */
const regla=p=>({daily:'FREQ=DAILY',weekdays:'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',yearly:'FREQ=YEARLY',weekly:'FREQ=WEEKLY'+(p.days&&p.days.length>1?';BYDAY='+p.days.map(x=>WDS[x]).join(','):'')}[p.rep]||'');
function dePlan(p){let d=new Date(fromD(p.date));if(p.rep==='weekdays')while(!(d.getDay()%6))d=addD(d,1);return{title:p.title,allDay:!p.start,start:p.start?atTime(d,p.start):+d,end:p.start?atTime(d,p.end):nextDay(d),rrule:regla(p)}}
let R=null;
// Lo escrito manda sobre el hueco elegido: «cena vie 21h» cambia el día y la hora
function lee(t){const b=R.base;if(!t.trim())return{...b,title:'',rrule:''};const p=parse(t,toD(b.start));if(!p.timed)return{...b,title:p.title,rrule:''};
  if(p.start||b.allDay)return dePlan(p);const x=dePlan({...p,start:hm(b.start),end:'00:00'});x.end=x.start+(b.end-b.start);return x}
function rapida(base,junto){
  cerrarCapa(false);R={base:{start:base.start,end:base.end,allDay:!!base.allDay},cal:destino().id};
  abrirCapa(`<form class="k-rap" data-form="krap"><input class="in" id="k-rt" placeholder="Título, o «cena vie 21h»" aria-label="Título del evento" autocomplete="off" autofocus maxlength="200"><p class="sec" id="k-rc" aria-live="polite"></p><label class="nove" for="k-rk">Calendario</label><div class="k-sel"><i class="pto" id="k-rp"></i><select class="in" id="k-rk">${selCals(R.cal)}</select></div><div class="acc">${btn('Más opciones',{t:'p fan',act:'krmas'})}${btn('Guardar',{t:'pri p d',tipo:'submit'})}</div></form>`,junto,{nombre:'Evento nuevo',ancho:320,alCerrar:()=>{$('.k-ghost')?.remove()}});rpinta()}
const selCals=v=>K.calendars.filter(c=>!c.feed||c.id===v).map(c=>`<option value="${esc(c.id)}" ${c.id===v?'selected':''}>${esc(c.name)}</option>`).join('');
function rpinta(){const x=lee($('#k-rt').value);R.x=x;$('#k-rc').innerHTML=`${ic(x.allDay?'calendar-days':'clock',14)}<span>${cap(cuandoTxt(x.start,x.end,x.allDay))}${x.rrule?'. '+esc(repTxt(x.rrule)):''}</span>`;$('#k-rp').style.setProperty('--c',calDe(R.cal)?.color||'');
  const g=$('.k-ghost');if(g&&!x.allDay){const col=$(`.k-col[data-day="${+sod(new Date(x.start))}"]`);if(col){if(g.parentNode!==col)col.append(g);const a=minDe(x.start),b=x.end>=nextDay(sod(new Date(x.start)))?1440:minDe(x.end);g.style.top=a/60*HH+1+'px';g.style.height=Math.max(20,(b-a)/60*HH-2)+'px';g.innerHTML=`<b>${esc(x.title)||'Evento nuevo'}</b><small>${hm(x.start)} a ${hm(x.end)}</small>`}}}
I['k-rt']=rpinta;I['k-rk']=t=>{R.cal=t.value;rpinta()};
F.krap=()=>{const x={...R.x,title:R.x.title||'Evento nuevo',calId:R.cal};cerrarCapa(false);const u=anade([nuevo(x)]);toast(`${x.title}: ${cuandoTxt(x.start,x.end,x.allDay)}`,u)};
A.krmas=()=>{const x={...R.x,calId:R.cal};cerrarCapa(false);editor(null,x)};

/* ---------- Editor ---------- */
let alOk=null;F.kdlg=()=>alOk?.();
function modal(html,monta,clase=''){alOk=null;abrirDlg(`<form class="k-form" data-form="kdlg">${html}</form>`,clase);alOk=monta(s=>dlg.querySelector(s))||null}
const cierra=()=>dlg.close(),ok=(t,x={})=>btn(t,{t:'pri',tipo:'submit',x:{id:'k-ok',...x}}),no=(t='Cancelar')=>btn(t,{t:'fan d',act:'close',x:{id:'k-no'}}),err='<p class="err" id="k-err" role="alert"></p>';
function editor(ev,pre,on,alGuardar){
  if(ev&&fijo(ev))return ficha(ev,on??ev.start,{x:innerWidth/2-160,y:innerHeight/3});if(!puede())return;
  const nue=!ev,e=ev?{...ev}:nuevo(pre),serie=!!e.rrule&&!nue;let solo=serie;const largo=e.end-e.start,s0=on??e.start,t={s:solo?s0:e.start,e:solo?s0+largo:e.end,ad:e.allDay};
  const conocida=RREPS.some(r=>r[0]===e.rrule);
  modal(`<h2>${nue?'Evento nuevo':'Editar evento'}</h2>${serie?`<div class="seg" role="group" aria-label="Qué se cambia"><button type="button" data-solo="1" aria-pressed="true">Solo este día</button><button type="button" data-solo="0" aria-pressed="false">Toda la serie</button></div>`:''}
    <label>Título<input id="k-t" value="${esc(e.title)}" autocomplete="off" maxlength="300" autofocus></label><label>Lugar<input id="k-loc" value="${esc(e.location)}" autocomplete="off" maxlength="300"></label>
    <label class="k-check"><input type="checkbox" id="k-ad" ${t.ad?'checked':''}>Todo el día</label>
    <div class="g2"><label>Empieza<span class="k-dt"><input type="date" id="k-sd" required aria-label="Día de inicio"><input type="time" id="k-st" aria-label="Hora de inicio"></span></label><label>Termina<span class="k-dt"><input type="date" id="k-ed" required aria-label="Día de fin"><input type="time" id="k-et" aria-label="Hora de fin"></span></label>
    <label id="k-repl">Se repite<select id="k-rep">${ops(RREPS,e.rrule)}${conocida?'':`<option value="__keep" selected>${esc(repTxt(e.rrule))}</option>`}</select></label><label>Calendario<select id="k-c">${selCals(e.calId)}</select></label></div>
    <label>Notas<textarea id="k-n" rows="3">${esc(e.notes)}</textarea></label><div class="acc">${nue?'':btn('Borrar',{t:'pel',x:{id:'k-del'}})}${no()}${ok('Guardar')}</div>`,q=>{
    const pon=()=>{q('#k-st').hidden=q('#k-et').hidden=t.ad;q('#k-sd').value=toD(t.s);q('#k-ed').value=toD(t.ad?+addD(new Date(t.e),-1):t.e);q('#k-st').value=hm(t.s);q('#k-et').value=hm(t.e);if(serie){q('#k-repl').hidden=solo;q('#k-c').disabled=solo}};
    const dias=()=>Math.max(1,Math.round((t.e-t.s)/DAY));
    const leeS=()=>{const d=q('#k-sd').value;if(!d)return;const l=t.e-t.s,n=dias();t.s=t.ad?fromD(d):atTime(fromD(d),q('#k-st').value||'09:00');t.e=t.ad?+addD(new Date(t.s),n):t.s+l;pon()},leeE=()=>{const d=q('#k-ed').value;if(!d)return;t.e=t.ad?nextDay(fromD(d)):atTime(fromD(d),q('#k-et').value||hm(t.e));if(t.e<=t.s)t.e=t.ad?nextDay(t.s):t.s+36e5;pon()};
    pon();q('#k-sd').onchange=q('#k-st').onchange=leeS;q('#k-ed').onchange=q('#k-et').onchange=leeE;
    q('#k-ad').onchange=x=>{t.ad=x.target.checked;if(t.ad){const u=sod(new Date(Math.max(t.s,t.e-1)));t.s=+sod(new Date(t.s));t.e=nextDay(u)}else{t.s=atTime(t.s,'09:00');t.e=t.s+36e5}pon()};
    dlg.querySelectorAll('[data-solo]').forEach(b=>b.onclick=()=>{const v=b.dataset.solo==='1';if(v===solo)return;solo=v;dlg.querySelectorAll('[data-solo]').forEach(x=>x.setAttribute('aria-pressed',x===b));t.s=solo?s0:e.start;t.e=t.s+largo;t.ad=e.allDay;q('#k-ad').checked=t.ad;pon()});
    if(!nue)q('#k-del').onclick=()=>{cierra();const c=actual(e);if(c)borrar(c,s0)};
    return()=>{const rep=q('#k-rep').value,m={title:q('#k-t').value.trim()||'Evento nuevo',location:q('#k-loc').value.trim(),notes:q('#k-n').value,calId:q('#k-c').value,allDay:t.ad,start:t.s,end:t.e,rrule:rep==='__keep'?e.rrule:rep},c=nue?null:actual(e);cierra();
      if(!c){const u=anade([{...e,...m,href:undefined,etag:undefined}]);if(nue){alGuardar?.(e.id);return toast(`${m.title}: ${cuandoTxt(m.start,m.end,m.allDay)}`,u)}return}
      if(serie&&solo){const o=suelto(c,{...m,calId:c.calId,rrule:''});c.exdates=[...(c.exdates||[]),s0];marca(c,null);marca(o,null);K.events.push(o);hecho();return toast('Cambiado solo este día',()=>{const a=actual(c),x=actual(o);if(x)quita(x);if(a){a.exdates=a.exdates.filter(z=>z!==s0);marca(a,null)}hecho()})}
      const era={...c};Object.assign(c,m);marca(c,era);hecho();toast('Evento guardado',()=>{const a=actual(c);if(!a)return;const ah={...a};for(const k of['title','location','notes','calId','allDay','start','end','rrule'])a[k]=era[k];marca(a,ah);hecho()})}})}
window.calNuevo=({title='',date,start,end,alGuardar})=>editor(null,{title,start:atTime(fromD(date),start),end:atTime(fromD(date),end)},null,alGuardar);

/* ---------- Calendarios ---------- */
const ocultos=()=>(K.quitados||[]).map(x=>x.url),cuandoOk=c=>c.feed.pending?c.feed.err:c.feed.ok?'Actualizado '+sello(c.feed.ok):'Todavía no se ha actualizado ninguna vez';
const origen=c=>c.feed?(c.feed.pending?'Enlace a la espera':c.feed.err?'No se ha podido actualizar':cuandoOk(c)):c.dav?'iCloud':'Solo en este PC';
const listaCals=()=>`${K.calendars.map(c=>`<div class="k-cal" style="--c:${esc(c.color)}"><button type="button" role="checkbox" aria-checked="${!!c.visible}" data-act="kver" data-id="${esc(c.id)}"><i>${c.visible?ic('check',12):''}</i><span><b>${esc(c.name)}</b><small class="${c.feed?.err&&!c.feed.pending?'av':''}">${esc(origen(c))}</small></span></button>${icb('ellipsis','Ajustes de '+c.name,{t:'p',act:'kcal',id:c.id})}</div>`).join('')}<hr><button type="button" class="op" data-act="kcalnuevo">${ic('plus',16)}Calendario nuevo</button><button type="button" class="op" data-act="kimportar">${ic('download',16)}Importar o añadir un enlace</button><button type="button" class="op" data-act="kicloud">${ic('cloud',16)}iPhone e iCloud</button>`;
Object.assign(A,{
  kcals:(_,b)=>{const c=abrirCapa(listaCals(),b||$('[data-act=kcals]'),{nombre:'Calendarios',ancho:320});if(c)c.id='k-cals'},
  kver:i=>{const c=calDe(i);c.visible=!c.visible;persist();draw();const q=$('#k-cals');if(q){q.innerHTML=listaCals();q.querySelector(`[data-act=kver][data-id="${CSS.escape(i)}"]`)?.focus()}},
  kcal:i=>{cerrarCapa(false);ajustesCal(i)},kcalnuevo:()=>{cerrarCapa(false);calNuevo()},kimportar:()=>{cerrarCapa(false);importar()},kicloud:()=>{cerrarCapa(false);icloud()}});
// Quitar un calendario de iCloud solo de esta app: no se borra nada en iCloud ni en el iPhone
function escondeCal(c){if(c.dav){K.quitados=[...(K.quitados||[]).filter(x=>x.url!==c.dav.url),{url:c.dav.url,name:c.name,color:c.color}];if(K.dav)K.dav.ignore=[...new Set([...(K.dav.ignore||[]),c.dav.url])];K.tombstones=K.tombstones.filter(t=>t.calId!==c.id)}K.calendars=K.calendars.filter(x=>x.id!==c.id);K.events=K.events.filter(e=>e.calId!==c.id)}
function sinTrabajo(){if(K.sinTrabajo)return false;const c=K.calendars.find(c=>c.dav&&/^trabajo$/i.test(c.name.trim()));if(!c||K.tombstones.some(t=>t.calId===c.id)||K.events.some(e=>e.calId===c.id&&e.dirty))return false;escondeCal(c);return K.sinTrabajo=true}
const paleta=v=>`<div class="rot"><span>Color</span><div class="k-sw">${COLORES.concat(COLORES.some(c=>c[0]===v)?[]:[[v,'El de ahora']]).map(([x,n])=>`<button type="button" data-col="${esc(x)}" aria-label="${n}" data-tip="${n}" aria-pressed="${x===v}" style="--c:${esc(x)}"></button>`).join('')}</div></div>`;
const alColor=f=>dlg.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>{f(b.dataset.col);dlg.querySelectorAll('[data-col]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
const ocupada=()=>davOcup&&(toast('Espera a que termine la sincronización y vuelve a pulsar.'),true);
function ajustesCal(id){
  const c=calDe(id);if(!c)return;let color=c.color;const F_=c.feed,n=K.events.filter(e=>e.calId===c.id).length;
  modal(`<h2>Ajustes del calendario</h2><label>Nombre<input id="k-name" value="${esc(c.name)}" autocomplete="off" maxlength="80"></label>${paleta(color)}
    ${c.dav?'<p class="sec">Sincronizado con iCloud: lo que cambies aquí aparece en tu iPhone, y al revés. Si lo quitas de esta app, no se borra de iCloud ni del iPhone.</p>':''}
    ${F_?.pending?`<p class="sec">Enlace guardado y a la espera. Se prueba al abrir la app y cada hora; cuando responda, te avisará para que revises los cambios antes de aplicarlos.</p>${F_.err?`<p class="err">${esc(F_.err)}</p>`:''}`:F_?`<p class="sec">Se actualiza solo desde su enlace, al abrir la app y cada hora. ${cuandoOk(c)}.${F_.changed?` Último cambio, ${sello(F_.changed)}: ${esc(F_.what)}.`:''}</p>${F_.err?`<p class="err">${esc(F_.err)} Se conserva lo que ya había.</p>`:''}`:''}
    ${c.dav?'':`<label>${F_?'Cambiar el enlace':'Enlace iCal para que se actualice solo'}<input type="password" id="k-link" placeholder="https://… o webcal://…" autocomplete="off"></label><p class="ter">${F_?'':'Ahora es una copia fija, guardada solo en este PC. '}El enlace se guarda cifrado en este equipo.</p>${err}${btn('Guardar el enlace y reintentar solo',{t:'p',x:{id:'k-keep',hidden:true}})}`}
    <div class="acc">${F_?btn('Actualizar',{t:'p',i:'refresh-cw',x:{id:'k-sync'}})+btn('Desenlazar',{t:'p',x:{id:'k-stop'}}):''}${!c.dav&&(!F_||F_.pending)?btn('Actualizar con un .ics',{t:'p',i:'upload',tip:'Aplica solo las diferencias',x:{id:'k-fromfile'}}):''}${K.dav&&!c.dav&&!F_?btn('Subir a iCloud',{t:'p',i:'cloud',x:{id:'k-up'}}):''}${K.dav&&c.dav?btn('Borrar también de iCloud',{t:'p pel',x:{id:'k-unlink'}}):''}</div>
    <div class="acc">${btn(c.dav?'Quitar de esta app':'Eliminar',{t:'pel',x:{id:'k-del'}})}${no()}${ok('Guardar')}</div>`,q=>{
    alColor(x=>color=x);
    if(F_){q('#k-sync').onclick=()=>{cierra();leeEnlace(c,true)};q('#k-stop').onclick=async()=>{if(!await preguntar(`¿Dejar de actualizar «${c.name}»? Sus eventos se quedan como están y se olvida el enlace.`,'Desenlazar'))return;await api.feed.forget(c.id);delete c.feed;persist();cierra();pinta();avisaEstado()}}
    if(q('#k-fromfile'))q('#k-fromfile').onclick=async()=>{try{const f=(await api.openIcs())[0];if(!f)return;const d=await revisa(c,ICS.parse(ENLACE.check(f.text)));if(!d)return;await api.backup();ENLACE.apply(K,c.id,d,uid);persist();cierra();pinta();toast(`«${c.name}»: ${ENLACE.say(d)}`)}catch(e){q('#k-err').textContent=errTxt(e)}};
    q('#k-del').onclick=async()=>{if(ocupada())return;if(!await preguntar(c.dav?`¿Quitar «${c.name}» de esta app? En iCloud y en el iPhone sigue igual.`:`¿Eliminar «${c.name}» y ${n===1?'su evento':`sus ${ent(n)} eventos`}?`,c.dav?'Quitar':'Eliminar',{peligro:1}))return;await api.backup();if(c.feed)await api.feed.forget(c.id);escondeCal(c);persist();cierra();pinta();avisaEstado()};
    if(q('#k-unlink'))q('#k-unlink').onclick=async()=>{if(ocupada()||!await preguntar(`¿Borrar «${c.name}» de iCloud y del iPhone? En este PC se conserva con todos sus eventos.`,'Borrar de iCloud',{peligro:1})||ocupada())return;davOcup=true;
      try{const r=await api.dav.request({method:'DELETE',url:c.dav.url,headers:{}});if(![200,204,404].includes(r.status))throw new Error('iCloud respondió '+r.status);delete c.dav;K.events.filter(e=>e.calId===c.id).forEach(e=>{delete e.href;delete e.etag;e.dirty=false});K.tombstones=K.tombstones.filter(t=>t.calId!==c.id);persist();cierra();pinta();toast('Borrado de iCloud. Sigue en este PC.')}
      catch(e){toast('No se ha podido borrar: '+errTxt(e),null,8000)}finally{davOcup=false;avisaEstado()}};
    if(q('#k-up'))q('#k-up').onclick=async()=>{if(ocupada()||!await preguntar(`Se creará el calendario «${c.name}» en iCloud con ${pl(n,'evento')} y aparecerá en tu iPhone. Si ya lo ves allí por otra cuenta, como la de la UJI, saldrá repetido.`,'Subir'))return;cierra();toast('Subiendo a iCloud…',null,6e4);try{await cliente().uploadCalendar(K,c);persist();await sincDav(true)}catch(e){toast('No se ha podido subir: '+errTxt(e),null,8000);pinta()}};
    return async()=>{const url=q('#k-link')?.value.trim();c.name=q('#k-name').value.trim()||c.name;c.color=color;persist();if(!url){cierra();return pinta()}
      const b=q('#k-ok'),mal=t=>{if(!b.isConnected)return toast(t,null,8000);q('#k-err').textContent=t;b.disabled=false;b.removeAttribute('aria-busy')};b.disabled=true;b.setAttribute('aria-busy','true');q('#k-err').textContent='';
      try{const r=await api.feed.test(url),d=await revisa(c,ICS.parse(r.text));if(!d)return mal('');await api.backup();await api.feed.set(c.id,url);c.feed={etag:r.etag,mod:r.mod};aplica(c,d);cierra();pinta();avisaEstado();toast(`«${c.name}» enlazado: ${ENLACE.say(d)}`)}
      catch(e){mal(errTxt(e));const k=q('#k-keep');if(!k)return;k.hidden=!await api.feed.valid(url).catch(()=>false)||!!(c.feed&&!c.feed.pending);k.onclick=async()=>{try{await api.feed.set(c.id,url);c.feed={pending:true,err:errTxt(e),tried:Date.now()};persist();cierra();pinta();toast('Enlace guardado. Se volverá a probar solo.')}catch(x){mal(errTxt(x))}}}}})}
const otroColor=()=>COLORES[K.calendars.length%COLORES.length][0];
function calNuevo(){let color=otroColor();modal(`<h2>Calendario nuevo</h2><label>Nombre<input id="k-name" placeholder="Por ejemplo, Estudios" autocomplete="off" maxlength="80" autofocus></label>${paleta(color)}<div class="acc">${no()}${ok('Crear')}</div>`,q=>{alColor(x=>color=x);return()=>{K.calendars.push({id:uid(),name:q('#k-name').value.trim()||'Calendario',color,visible:true});persist();cierra();pinta()}})}

/* ---------- Enlaces y archivos ---------- */
const HORA=36e5,leyendo=new Set();
// Antes de aplicar algo nuevo a un calendario con eventos se enseña qué va a cambiar
async function revisa(c,p){if(!p.events.length)throw new Error('Ese calendario no tiene ningún evento. No se ha cambiado nada.');const d=ENLACE.diff(K.events.filter(e=>e.calId===c.id),p.events,Date.now()),raro=d.before&&d.matched<d.before/2?' Coinciden muy pocos: puede que no sea el mismo calendario.':'';if(d.before&&!await preguntar(`De los ${ent(d.before)} eventos de «${c.name}» coinciden ${ent(d.matched)}. Se aplicará: ${ENLACE.say(d)}.${raro}`,'Aplicar'))return null;return d}
function aplica(c,d){const n=ENLACE.apply(K,c.id,d,uid),t=Date.now();c.feed.ok=c.feed.tried=t;delete c.feed.err;if(n){c.feed.changed=t;c.feed.what=ENLACE.say(d)}persist();return n}
async function leeEnlace(c,avisar){
  if(leyendo.has(c.id))return;leyendo.add(c.id);avisaEstado();c.feed.tried=Date.now();
  try{const r=await api.feed.get(c.id,{etag:c.feed.etag,mod:c.feed.mod});if(calDe(c.id)!==c||!c.feed)return;let d=null;
    if(r.status!==304){const p=ICS.parse(r.text),hay=K.events.filter(e=>e.calId===c.id);
      if(c.feed.pending){if(!avisar)throw new Error('El enlace ya responde. Pulsa Actualizar para revisar los cambios y aplicarlos.');if(!(d=await revisa(c,p)))throw new Error('El enlace ya responde, pero no has aplicado los cambios.');await api.backup();delete c.feed.pending}
      else{if(!p.events.length&&hay.length)throw new Error('El enlace ha llegado sin ningún evento.');d=ENLACE.diff(hay,p.events,Date.now());
        if(d.suspicious){const t=`El enlace trae ${d.upcoming[1]} eventos próximos y antes había ${d.upcoming[0]}.`;if(!avisar)throw new Error(t+' Para aceptarlo, abre sus ajustes y pulsa Actualizar.');if(!await preguntar(t+` Se aplicará: ${ENLACE.say(d)}. ¿Es correcto?`,'Aplicar'))throw new Error(t)}}}
    const n=aplica(c,d||{add:[],change:[],remove:[],relabel:[]});if(r.status!==304){c.feed.etag=r.etag;c.feed.mod=r.mod}
    if(n)toast(`«${c.name}»: ${ENLACE.say(d)}`,null,6000);else if(avisar)toast(`«${c.name}» está al día`)}
  catch(e){if(c.feed){c.feed.err=errTxt(e);persist()}if(avisar)toast(`No se ha podido actualizar «${c.name}». ${errTxt(e)}`,null,8000)}
  finally{leyendo.delete(c.id);avisaEstado();pinta()}}
const mirar=()=>{for(const c of K.calendars)if(c.feed&&Date.now()-(c.feed.tried||0)>=HORA)leeEnlace(c,false)};
function importar(){
  modal(`<h2>Traer un calendario</h2><div class="seg" role="group" aria-label="De dónde"><button type="button" data-tab="url" aria-pressed="true">Enlace iCal</button><button type="button" data-tab="file" aria-pressed="false">Archivo .ics</button></div>
    <div id="k-url-tab" class="k-form"><p class="sec">Pega la dirección iCal. En Google Calendar está en Ajustes, el calendario, «Integrar el calendario». Se actualiza solo al abrir la app y cada hora, y el enlace se guarda cifrado en este equipo.</p><label>Enlace<input type="password" id="k-url" placeholder="https://… o webcal://…" autocomplete="off" autofocus></label><label>Nombre<input id="k-name" placeholder="El del propio calendario" autocomplete="off" maxlength="80"></label></div>
    <div id="k-file-tab" hidden><p class="sec">Elige uno o varios archivos .ics. Si los has exportado de Google, descomprime antes el .zip: trae un .ics por calendario. Se importan una sola vez y no se actualizan solos.</p></div>${err}<div class="acc">${no()}${ok('Importar')}</div>`,q=>{
    let tab='url';const nom=()=>tab==='url'?'Importar':'Elegir archivos',b=q('#k-ok'),mal=t=>{q('#k-err').textContent=t};
    dlg.querySelectorAll('[data-tab]').forEach(x=>x.onclick=()=>{tab=x.dataset.tab;dlg.querySelectorAll('[data-tab]').forEach(y=>y.setAttribute('aria-pressed',y===x));q('#k-url-tab').hidden=tab!=='url';q('#k-file-tab').hidden=tab!=='file';b.querySelector('span').textContent=nom();mal('')});
    return async()=>{mal('');try{
      if(tab==='url'){const url=q('#k-url').value.trim(),nombre=q('#k-name').value.trim();if(!url)return mal('Pega el enlace iCal.');b.disabled=true;b.setAttribute('aria-busy','true');
        const r=await api.feed.test(url),p=ICS.parse(r.text);if(!p.events.length)throw new Error('Ese calendario no tiene ningún evento.');const c={id:uid(),name:nombre||p.name||'Calendario',color:otroColor(),visible:true,feed:{etag:r.etag,mod:r.mod}};
        await api.feed.set(c.id,url);K.calendars.push(c);aplica(c,ENLACE.diff([],p.events,Date.now()));cierra();pinta();avisaEstado();toast(`${pl(p.events.length,'evento importado','eventos importados')} en «${c.name}»`)}
      else{const fs=await api.openIcs();if(!fs.length)return;let n=0;for(const f of fs){const p=ICS.parse(ENLACE.check(f.text)),c={id:uid(),name:p.name||f.name.replace(/\.(ics|ical|ifb)$/i,''),color:otroColor(),visible:true};K.calendars.push(c);ENLACE.apply(K,c.id,ENLACE.diff([],p.events,Date.now()),uid);n+=p.events.length}persist();cierra();pinta();toast(`${pl(n,'evento importado','eventos importados')} de ${pl(fs.length,'archivo')}`)}}
      catch(e){if(!b.isConnected)return toast(errTxt(e),null,8000);mal(errTxt(e));b.disabled=false;b.removeAttribute('aria-busy')}}})}

/* ---------- iCloud ---------- */
const cliente=()=>DAV.createClient(api.dav.request,{uid,color:otroColor});
let davGuardado=0,davOcup=false,otra=false,davReloj,claveMal=false,davErr='',oyente=()=>{};
const enlazado=()=>K.calendars.some(c=>c.dav);
// Lo que enseña la barra lateral. t: bien, mal, gira o nada
export function calEstado(){
  if(!listo)return{t:'gira',b:'Cargando',s:'El calendario se está abriendo'};if(davOcup||leyendo.size)return{t:'gira',b:'Sincronizando',s:'Un momento'};
  if(claveMal)return{t:'mal',b:'Revisa iCloud',s:'Apple ha rechazado la contraseña',a:'clave'};if(!K.dav&&enlazado())return{t:'mal',b:'Falta conectar iCloud',s:'Pulsa para arreglarlo',a:'clave'};
  if(davErr)return{t:'mal',b:'iCloud sin conexión',s:K.dav?.lastSync?'Datos de '+sello(K.dav.lastSync):'Pulsa para reintentar',a:'dav',m:davErr};
  const f=K.calendars.find(c=>c.feed?.err&&!c.feed.pending);if(f)return{t:'mal',b:'Revisa un calendario',s:f.name+' no se actualiza',a:'feed',m:f.feed.err,id:f.id};
  const u=Math.max(K.dav?.lastSync||0,...K.calendars.map(c=>c.feed?.ok||0));return K.dav||u?{t:'bien',b:'Al día',s:u?cap(sello(u)):'Sin sincronizar todavía'}:{t:'nada',b:'Solo en este PC',s:'Conecta tu iPhone'}}
export const alEstado=f=>{oyente=f};const avisaEstado=()=>oyente(calEstado());
A.kestado=(_,b)=>{const e=calEstado();if(e.t==='gira')return;if(e.t==='nada'||e.a==='clave')return conecta(claveMal);if(e.t==='bien')return A.ksync();
  abrirCapa(`<div class="k-ficha"><h3>${esc(e.b)}</h3><p class="sec">${esc(e.m||e.s)}</p><p class="ter">Mientras tanto se usan los últimos datos buenos y se sigue intentando solo.</p><div class="acc">${e.id?btn('Ajustes del calendario',{t:'p fan',act:'kcal',id:e.id}):btn('Ajustes de iCloud',{t:'p fan',act:'kicloud'})}${btn('Reintentar',{t:'p d',i:'refresh-cw',act:'ksync'})}</div></div>`,b,{nombre:'Estado de la sincronización',ancho:320,arriba:true})};
A.ksync=async()=>{cerrarCapa(false);const l=K.calendars.filter(c=>c.feed);if(!l.length&&!K.dav)return enlazado()?conecta(false):importar();for(const c of l)await leeEnlace(c,true);await sincDav(true)};
function cola(ms=4000){if(!K.dav)return;clearTimeout(davReloj);davReloj=setTimeout(()=>sincDav(false),ms)}
async function sincDav(avisar){
  if(!K.dav)return;if(davOcup){otra=true;return}if(claveMal){if(avisar)conecta(true);return}davOcup=true;avisaEstado();
  let cambia=true;try{const s=await cliente().syncAll(K);cambia=sinTrabajo()||!!(s.pulled||s.pushed||s.deleted||s.removed||s.conflicts||s.newCalendars||s.tocado);if(cambia)persist();else if(Date.now()-davGuardado>6e5){davGuardado=Date.now();clearTimeout(reloj);reloj=setTimeout(guarda,250)}davErr='';   // sin cambios no se repinta nada, y la hora de la última vez se guarda cada diez minutos
    const t=[];if(s.pulled)t.push(pl(s.pulled,'recibido'));if(s.pushed)t.push(pl(s.pushed,'enviado'));if(s.deleted+s.removed)t.push(pl(s.deleted+s.removed,'borrado'));
    if(s.errors.length){davErr=s.errors[0];toast('iCloud: '+s.errors[0],null,8000)}else if(s.conflicts)toast(`iCloud: ${pl(s.conflicts,'evento ha cambiado','eventos han cambiado')} en los dos sitios. Se conserva la versión del iPhone.`,null,8000);else if(avisar)toast('Sincronizado con iCloud'+(t.length?': '+t.join(', '):'. Todo al día.'))}
  catch(e){if(/incorrectos/.test(errTxt(e))){claveMal=true;if(!document.querySelector('dialog[open]'))conecta(true)}else{davErr=errTxt(e);if(avisar)toast('iCloud: '+davErr,null,8000)}}
  davOcup=false;avisaEstado();if(cambia||avisar)pinta();if(otra){otra=false;cola(1e3)}}   // lo cambiado mientras tanto no espera
const clave=`<label>Contraseña de app<input type="password" id="k-pass" placeholder="xxxx-xxxx-xxxx-xxxx" autocomplete="off"></label>`;
function conecta(mala){
  const mail=K.dav&&K.dav.email;
  modal(`<h2>${mala?'Apple ha rechazado la contraseña':'Conectar con el iPhone'}</h2>${mail?`<p>Cuenta: <b>${esc(mail)}</b></p>`:''}<ol class="k-ol"><li>Entra en account.apple.com, «Inicio de sesión y seguridad», «Contraseñas de apps».</li><li>Crea una y cópiala. La normal de tu cuenta de Apple no sirve.</li><li>Pégala aquí.</li>${mail?'':'<li>En el iPhone, en Ajustes, tu nombre, iCloud, comprueba que «Calendarios» está activado.</li>'}</ol>
    ${mail?'':'<label>Cuenta de Apple<input id="k-mail" placeholder="nombre@icloud.com" autocomplete="off" autofocus></label>'}${clave}<p class="ter">Se guarda cifrada en este equipo y solo se envía a Apple. No se borra ni se duplica nada.</p>${err}<div class="acc">${no('Ahora no')}${ok('Conectar')}</div>`,q=>{if(mail)q('#k-pass').focus();
    return async()=>{const e=mail||q('#k-mail').value.trim(),p=q('#k-pass').value.trim(),m=q('#k-err'),b=q('#k-ok');if(!e||!p){m.textContent=mail?'Pega la contraseña de app.':'Escribe la cuenta de Apple y la contraseña de app.';return}b.disabled=true;b.setAttribute('aria-busy','true');m.textContent='';
      try{await api.dav.connect(e,p)}catch(x){if(b.isConnected){b.disabled=false;b.removeAttribute('aria-busy');m.textContent=errTxt(x)}return}
      K.dav=K.dav&&K.dav.email===e?K.dav:{email:e,ignore:[...new Set([...((K.dav||{}).ignore||[]),...ocultos()])]};claveMal=false;davErr='';persist();cierra();pinta();sincDav(true)}})}
function icloud(){
  if(!K.dav||claveMal)return conecta(claveMal);
  modal(`<h2>iPhone e iCloud</h2><p>Conectado como <b>${esc(K.dav.email)}</b>.${K.dav.lastSync?` Última sincronización: ${sello(K.dav.lastSync)}.`:''}</p><p class="sec">Lo que cambies aquí llega al iPhone, y al revés. Para llevar al iPhone un calendario de este PC, abre sus ajustes y pulsa «Subir a iCloud».</p>
    ${(K.quitados||[]).length?`<div><span class="ter">Quitados de esta app; siguen en iCloud</span><div class="acc" style="margin-top:4px">${K.quitados.map((x,i)=>btn(`Volver a mostrar ${x.name}`,{t:'p',x:{'data-back':i}})).join('')}</div></div>`:''}
    <details>${pliega('Cambiar la contraseña','class="enl"')}<div class="k-form" style="padding-top:8px">${clave}<div>${btn('Guardar la contraseña',{t:'p',x:{id:'k-upd'}})}</div></div></details>${err}<div class="acc">${btn('Desconectar',{t:'pel',x:{id:'k-off'}})}${no('Cerrar')}${ok('Sincronizar ahora')}</div>`,q=>{
    dlg.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{const x=K.quitados.splice(+b.dataset.back,1)[0];K.dav.ignore=(K.dav.ignore||[]).filter(u=>u!==x.url);persist();cierra();sincDav(true)});
    q('#k-upd').onclick=async()=>{const p=q('#k-pass').value.trim(),m=q('#k-err');if(!p){m.textContent='Escribe la contraseña de app nueva.';return}m.textContent='Comprobando con Apple…';try{await api.dav.connect(K.dav.email,p)}catch(e){m.textContent=errTxt(e);return}claveMal=false;cierra();sincDav(true)};
    q('#k-off').onclick=async()=>{if(ocupada()||!await preguntar('¿Desconectar iCloud? Sus calendarios se quedan en este equipo y dejan de sincronizarse. No se borra nada del iPhone.','Desconectar',{peligro:1}))return;await api.dav.forget();K.calendars.forEach(c=>delete c.dav);K.events.forEach(e=>{delete e.href;delete e.etag;e.dirty=false});K.tombstones=[];K.dav=null;davErr='';persist();cierra();pinta();avisaEstado();toast('iCloud desconectado')};
    return()=>{cierra();sincDav(true)}})}

/* ---------- Ratón: crear, mover y alargar ---------- */
let D=null;
const cuarto=v=>Math.round(v/15)*15,enCol=(c,y)=>(y-c.getBoundingClientRect().top)/HH*60;
document.addEventListener('pointerdown',e=>{
  if(st.view!=='semana'||e.button||est.cerro||!listo)return;const ev=e.target.closest('.k-col .k-ev[data-id],.k-sem .k-ev[data-id]'),c=e.target.closest('.k-col'),m=e.target.closest('.k-cell'),ad=e.target.closest('.k-ad');
  if(ev){const x=evDe(ev.dataset.id);if(!x||fijo(x)||e.pointerType==='touch')return;const s=+ev.dataset.on,mes=!!ev.closest('.k-sem'),caja=mes?$(`.k-cell[data-day="${ev.dataset.day}"]`):ev.parentNode;if(!caja||s<+caja.dataset.day)return;const r=ev.getBoundingClientRect(),size=!!e.target.closest('.rs');
    D={t:mes?'mes':'ev',el:ev,id:x.id,s,l:x.end-x.start,col:caja,x:e.clientX,y:e.clientY,size,off:e.clientY-(size?r.bottom+1:r.top-1)}}
  else if(c)D={t:'crea',col:c,x:e.clientX,y:e.clientY};
  else if((m||ad)&&!e.target.closest('button'))D={t:'dia',col:m||ad,ad:!!ad,x:e.clientX,y:e.clientY}});
document.addEventListener('pointermove',e=>{
  if(!D||D.t==='dia')return;if(!D.g&&Math.hypot(e.clientX-D.x,e.clientY-D.y)<5)return;
  const sc=$('#k-scroll');if(sc&&D.t!=='mes'){const r=sc.getBoundingClientRect(),t=$('.k-top').getBoundingClientRect().bottom;if(e.clientY>r.bottom-28)sc.scrollTop+=10;else if(e.clientY<t+16)sc.scrollTop-=10}
  if(D.t==='crea'){const a=lim(cuarto(enCol(D.col,D.y)),0,1440),b=lim(cuarto(enCol(D.col,e.clientY)),0,1440);D.a=Math.min(a,b,1425);D.b=Math.max(a,b,D.a+15);if(!D.g)D.g=fantasma(D.col);sombra(D.g,D.a,D.b,'Evento nuevo');return}
  if(!D.g){D.g=D.el.cloneNode(true);D.g.classList.add('k-moving');D.g.removeAttribute('id');D.el.classList.add('from');getSelection()?.removeAllRanges()}
  const bajo=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.classList.contains(D.t==='mes'?'k-cell':'k-col'));if(bajo&&!D.size)D.col=bajo;
  if(D.t==='mes'){$$('.k-cell.sobre').forEach(x=>x.classList.remove('sobre'));D.col.classList.add('sobre');Object.assign(D.g.style,{position:'fixed',left:e.clientX+8+'px',top:e.clientY+8+'px',width:'160px'});if(!D.g.isConnected)$('#k-view').append(D.g);return}
  const y=enCol(D.col,e.clientY)-D.off/HH*60,s0=minDe(D.s);if(D.size){D.a=s0;D.b=lim(cuarto(y),s0+15,1440)}else{D.a=lim(cuarto(y),0,1425);D.b=Math.min(1440,D.a+Math.max(15,D.l/6e4))}
  const k=(D.b-D.a)/60*HH-2;Object.assign(D.g.style,{left:'1px',width:'calc(100% - 2px)',top:D.a/60*HH+1+'px',height:Math.max(18,k)+'px'});const sm=D.g.querySelector('small');if(sm)sm.textContent=`${hhmm(D.a)} a ${D.b===1440?'24:00':hhmm(D.b)}`;if(D.g.parentNode!==D.col)D.col.append(D.g)});
const fantasma=c=>{$('.k-ghost')?.remove();const g=document.createElement('div');g.className='k-ev k-ghost';c.append(g);return g};
const sombra=(g,a,b,t)=>{g.style.top=a/60*HH+1+'px';g.style.height=Math.max(20,(b-a)/60*HH-2)+'px';g.innerHTML=`<b>${t}</b><small>${hhmm(a)} a ${b===1440?'24:00':hhmm(b)}</small>`};
const finDia=(d,m)=>m===1440?nextDay(d):atTime(d,hhmm(m));
const limpia=()=>{if(!D)return;$$('.k-cell.sobre').forEach(x=>x.classList.remove('sobre'));if(D.t!=='crea')D.g?.remove();else if(D.g)D.g.remove();D.el?.classList.remove('from');D=null};
document.addEventListener('pointerup',e=>{
  const d=D;if(!d)return;const dia=+d.col.dataset.day;if(d.g){est.arrastrado=true;setTimeout(()=>{est.arrastrado=false},50)}
  if(d.t==='crea'){D=null;let a=d.a,b=d.b;if(!d.g){a=Math.min(1410,Math.floor(enCol(d.col,e.clientY)/30)*30);b=Math.min(1440,a+60);d.g=fantasma(d.col);sombra(d.g,a,b,'Evento nuevo')}
    if(!puede())return d.g.remove();const g=d.g;rapida({start:atTime(dia,hhmm(a)),end:finDia(dia,b)},{x:e.clientX,y:e.clientY});if(!g.isConnected){const c=$(`.k-col[data-day="${dia}"]`);if(c)c.append(g)}rpinta();return}
  if(d.t==='dia'){D=null;if(!puede())return;return rapida(d.ad?{start:dia,end:nextDay(dia),allDay:true}:{start:atTime(dia,'09:00'),end:atTime(dia,'10:00')},{x:e.clientX,y:e.clientY})}
  const ev=evDe(d.id);limpia();if(!d.g||!ev)return;
  if(d.t==='mes'){const de=+sod(new Date(d.s));if(dia!==de){const s=ev.allDay?dia:atTime(dia,hm(d.s));mueve(ev,d.s,s,ev.allDay?+addD(new Date(s),Math.round(d.l/DAY)):s+d.l)}return}
  const s=atTime(dia,hhmm(d.a)),f=d.size?finDia(dia,d.b):s+d.l;if(s!==d.s||f!==d.s+d.l)mueve(ev,d.s,s,f)});
document.addEventListener('pointercancel',limpia);

/* ---------- Teclado ---------- */
function salta(k,de){const l=$$('#k-view .k-ev[data-act]'),c=x=>x.closest('[data-day]'),dia=x=>+c(x).dataset.day;if(!l.length)return false;if(!de){(l.find(x=>+x.dataset.on>=Date.now())||l[0]).focus();return true}
  const orden=x=>+x.dataset.on,mios=l.filter(x=>dia(x)===dia(de)).sort((a,b)=>orden(a)-orden(b)),i=mios.indexOf(de);
  if(k==='ArrowDown'||k==='ArrowUp'){(mios[i+(k==='ArrowDown'?1:-1)]||de).focus();return true}
  const s=k==='ArrowRight'?1:-1,otros=l.filter(x=>(dia(x)-dia(de))*s>0);if(!otros.length)return false;const m=Math.min(...otros.map(x=>Math.abs(dia(x)-dia(de)))),h=minDe(orden(de));otros.filter(x=>Math.abs(dia(x)-dia(de))===m).sort((a,b)=>Math.abs(minDe(orden(a))-h)-Math.abs(minDe(orden(b))-h))[0].focus();return true}
document.addEventListener('keydown',e=>{
  if(st.view!=='semana'||document.querySelector('dialog[open]'))return;const k=e.key;
  if(k==='Escape'&&D){limpia();return}if(k==='Escape'&&vio==='encima'){cierraSobre(true);return}if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey){const i=['1','2','3','4'].indexOf(k),q=k.toLowerCase();if(i>=0)A.kmodo(MODOS[i]);else if(q==='t')A.khoy();else if(q==='n')A.knuevo();else if(q==='f')A.kbuscar();else return;e.preventDefault();return}
  if(e.ctrlKey||e.metaKey||e.altKey||hayCapa()||e.target.matches('input,select,textarea')||e.target.isContentEditable)return;const ev=e.target.closest?.('#k-view .k-ev[data-act]');
  if(k==='Delete'&&ev){const x=evDe(ev.dataset.id);e.preventDefault();if(x)fijo(x)?toast('Este evento llega por un enlace: se borra en su sitio de origen.'):borrar(x,+ev.dataset.on);return}
  if(k==='ArrowUp'||k==='ArrowDown'||(ev&&k.startsWith('Arrow'))){if(salta(k,ev)){e.preventDefault();e.stopImmediatePropagation()}}});

/* ---------- Notas y números de la semana ---------- */
export function numeros(l,n=7){
  const ds=Array.from({length:n},(_,i)=>add(l,i)).filter(d=>d<=today()),x=ds.map(day),v=k=>x.map(d=>d[k]).filter(Boolean),m=k=>{const q=v(k);return q.length?q.reduce((a,b)=>a+b,0)/q.length:null},t=k=>v(k).reduce((a,b)=>a+b,0),out=[];
  if(P.habits.length&&ds.length)out.push(['check','Hábitos',Math.round(x.reduce((a,d)=>a+P.habits.filter(h=>d.h[h.id]).length,0)/(P.habits.length*ds.length)*100)+' %']);
  if(m('sleep'))out.push(['moon','Sueño de media',nf(m('sleep'))+' h']);if(t('move'))out.push(['footprints','Movimiento',dur(Math.round(t('move')))]);if(t('focus'))out.push(['timer','Enfoque',dur(t('focus'))]);if(t('read'))out.push(['book-open','Lectura',ent(t('read'))+' pág.']);
  if(m('mood'))out.push(['smile','Ánimo de media',nf(m('mood'))+' de 5']);const k=x.map(d=>d.kg).filter(Boolean);if(k.length)out.push(['weight','Peso',kg1(k.at(-1))+' kg'+(k.length>1?` (${signed(k.at(-1)-k[0],'')})`:'')]);
  const h=instancias(fromD(l),+addD(new Date(fromD(l)),n)).filter(i=>!i.allDay).reduce((a,i)=>a+(i.end-i.start)/6e4,0);if(h)out.push(['calendar-days','En el calendario',dur(Math.round(h))]);
  const top=x.flatMap(d=>d.top||[]).filter(q=>q.t&&!q.m);if(top.length)out.push(['star','Importantes hechas',`${top.filter(q=>q.d).length} de ${top.length}`]);return out}
export const filas=l=>l.map(([i,n,v])=>`<div class="reg">${ic(i)}<div>${n}</div><b class="num">${v}</b></div>`).join('');
const deSemana=l=>{const a=new Date(fromD(l)),b=addD(a,6);return a.getMonth()===b.getMonth()?`del ${a.getDate()} al ${b.getDate()} de ${MES[b.getMonth()]}`:`del ${a.getDate()} de ${MES[a.getMonth()]} al ${b.getDate()} de ${MES[b.getMonth()]}`};
const suLunes=()=>monday(toD(W.date));
function lateral(){const l=suLunes(),w=P.weeks[l]||{},n=numeros(l),f=(w.foco||[]).filter(q=>q.t);
  return `<aside id="panels" tabindex="-1" aria-label="Notas y números de la semana">${f.length?`<section class="tar"><div class="h"><h2>Focos de la semana</h2></div>${w.foco.map((q,i)=>q.t?`<div class="fila ${q.d?'he':''}"><button class="cas" type="button" role="checkbox" aria-checked="${!!q.d}" aria-label="Hecho: ${esc(q.t)}" data-act="kfoco" data-id="${i}">${ic('check',13)}</button><span class="g">${esc(q.t)}</span></div>`:'').join('')}</section>`:''}
  <section class="tar"><div class="h"><h2>Números</h2><span class="ter">${deSemana(l)}</span></div>${n.length?`<div class="regs">${filas(n)}</div>`:vacio('Aún no hay nada anotado esta semana.')}</section>
  <section class="tar"><div class="h"><h2>Notas</h2></div><label class="sub" for="w-win">Qué ha ido bien</label><textarea class="in" id="w-win" data-week="win" rows="3">${esc(w.win)}</textarea><label class="sub" for="w-fix">Qué cambiarías</label><textarea class="in" id="w-fix" data-week="fix" rows="3">${esc(w.fix)}</textarea><div class="acc" style="margin-top:12px">${btn(w.rev?'Repasar otra vez':'Revisión semanal',{t:'p',i:w.rev?'check':'list-checks',act:'krevision'})}</div></section></aside>`}
I.week=t=>{(P.weeks[suLunes()]??={})[t.dataset.week]=t.value;save()};
A.kfoco=i=>{const q=P.weeks[suLunes()].foco[i];q.d=!q.d;commit()};
let Q=null;
export const paso=(n,i)=>`<div class="pasos" role="img" aria-label="Paso ${i+1} de ${n}">${Array.from({length:n},(_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>`;
A.krevision=l=>{const s=l||suLunes(),w=P.weeks[s]||{},nx=P.weeks[add(s,7)]||{};Q={p:0,l:s,win:w.win||'',fix:w.fix||'',foco:[0,1,2].map(i=>nx.foco?.[i]?.t||'')};rev()};
function rev(){const hechas=[0,1,2,3,4,5,6].flatMap(n=>(day(add(Q.l,n)).top||[]).filter(t=>t.t&&t.d).map(t=>t.t)),pie=u=>`<div class="acc">${Q.p?btn('Atrás',{t:'fan',act:'kratras'}):btn('Ahora no',{t:'fan',act:'close'})}${btn(u||'Seguir',{t:'pri d',act:u?'krfin':'krsig',x:Q.p?{}:{autofocus:true}})}</div>`,n=numeros(Q.l);
  if(Q.p===0)return abrirDlg(`<div class="k-form">${paso(3,0)}<h2>Tu semana en números</h2><p class="sec">${cap(deSemana(Q.l))}</p>${n.length?`<div class="regs">${filas(n)}</div>`:'<p class="sec">Esta semana no has anotado nada. Puedes seguir igualmente.</p>'}${hechas.length?`<p class="sec">Has terminado: ${hechas.map(esc).join('; ')}.</p>`:''}${pie()}</div>`);
  if(Q.p===1)return abrirDlg(`<div class="k-form">${paso(3,1)}<h2>Mira atrás un momento</h2><label>¿Qué ha ido bien?<textarea data-krev="win" rows="3" autofocus>${esc(Q.win)}</textarea></label><label>¿Qué cambiarías la próxima?<textarea data-krev="fix" rows="3">${esc(Q.fix)}</textarea></label>${pie()}</div>`);
  abrirDlg(`<div class="k-form">${paso(3,2)}<h2>Tres focos para la próxima semana</h2>${['El más importante','El segundo','El tercero'].map((x,i)=>`<label>${x}<input data-kfoc="${i}" value="${esc(Q.foco[i])}" maxlength="120" autocomplete="off" ${i?'':'autofocus'}></label>`).join('')}<p class="sec">Los verás en el lateral de Semana, ${deSemana(add(Q.l,7))}.</p>${pie('Terminar')}</div>`)}
I.krev=t=>{Q[t.dataset.krev]=t.value};I.kfoc=t=>{Q.foco[t.dataset.kfoc]=t.value.trim()};A.krsig=()=>{Q.p++;rev()};A.kratras=()=>{Q.p--;rev()};
A.krfin=()=>{const q=Q;dlg.close();change('Revisión guardada. Buena semana.',()=>{const w=P.weeks[q.l]??={},x=P.weeks[add(q.l,7)]??={},v=x.foco||[];w.win=q.win;w.fix=q.fix;w.rev=1;x.foco=q.foco.map((t,i)=>({t,d:!!(v[i]&&v[i].t===t&&v[i].d)}))})};
// Toca revisar: domingo, o lunes si no se hizo
export const tocaRevisar=()=>{const d=new Date().getDay(),l=monday(d===1?add(today(),-1):today());const w=P.weeks[l]||{};return(d===0||d===1)&&!w.rev&&!w.no?l:''};
A.krevno=l=>change('Hecho. Volverá a salir el próximo domingo.',()=>(P.weeks[l]??={}).no=1);

/* ---------- Estudios ---------- */
// Clases y exámenes de hace cuatro meses a dentro de un año, esté o no a la vista su calendario
let memoE=null;
export function paraEstudios(){const h=today();if(memoE&&memoE.v===version&&memoE.h===h)return memoE.l;const t=fromD(h),l=[];for(const e of K.events){const c=calDe(e.calId);if(!c||P.est.ses[e.uid])continue;const x=ICS.titulo(e.title,true);if(!x.exa&&!(x.clave&&(c.feed||x.grupo)))continue;for(const i of ICS.expand(e,t-120*DAY,t+400*DAY))l.push({uid:(e.uid||e.id)+(e.rrule?'@'+i.start:''),id:e.id,ini:i.start,fin:i.end,ad:e.allDay,loc:(e.location||'').trim(),enl:!!c.feed,t:x})}
  l.sort((a,b)=>a.ini-b.ini||(a.uid<b.uid?-1:1));memoE={v:version,h,l};return l}
// Calendario de ejemplo: solo en este PC, y se va entero
export function quitaEjemplo(){const n=K.calendars.length;K.calendars=K.calendars.filter(c=>c.id!=='ejemplo');K.events=K.events.filter(e=>e.calId!=='ejemplo');if(K.calendars.length!==n)hecho()}
export function ponEjemplo(l){quitaEjemplo();K.calendars.push({id:'ejemplo',name:'Ejemplo',color:COLORES[5][0],visible:true});K.events.push(...l.map((e,i)=>({id:'ejemplo'+i,calId:'ejemplo',title:'',location:'',notes:'',allDay:false,rrule:'',exdates:[],ovr:[],alarms:[],uid:'ejemplo-'+i,...e})));hecho()}
// Para enlazar un evento desde un mapa: su identificador no cambia aunque iCloud lo devuelva como nuevo
export const uidEvento=id=>{const e=evDe(id);if(!e)return'';if(!e.uid){e.uid=uid()+'@calendario';persist()}return e.uid},porUid=u=>{const e=K.events.find(e=>e.uid===u);return e&&{id:e.id,ini:e.start,t:ICS.titulo(e.title,!!calDe(e.calId)?.feed).nombre}};
export const versionCal=()=>version,calListo=()=>listo;
// Sesiones de estudio: su hora es la de su evento, se mueva donde se mueva
export const sesiones=()=>K.events.filter(e=>e.uid&&P.est.ses[e.uid]).map(e=>({...P.est.ses[e.uid],uid:e.uid,id:e.id,calId:e.calId,ini:e.start,fin:e.end})).sort((a,b)=>a.ini-b.ini);
// Lo que ocupa la agenda entre dos horas. Lo de todo el día no bloquea nada. no: calendarios que no cuentan; sin: sesiones que se van a quitar
export const agendaDe=(a,b,{no=new Set(),sin=new Set()}={})=>{const l=[];for(const e of K.events){const c=calDe(e.calId);if(!c||sin.has(e.uid))continue;const t=ICS.titulo(e.title,!!c.feed);for(const i of ICS.expand(e,a,b))l.push({uid:e.uid,id:e.id,ini:i.start,fin:i.end,ad:e.allDay,t:t.nombre,exa:t.exa,color:c.color,cal:c.id,ses:P.est.ses[e.uid],cuenta:!e.allDay&&!no.has(c.id)})}return l.sort((x,y)=>x.ini-y.ini)};
const DONDE=/^estudio$/i,deEstudio=()=>K.calendars.find(c=>!c.dav&&!c.feed&&DONDE.test(c.name.trim()));
export function ponSesiones(l,donde){let c=calDe(donde),mio=null;if(!c||c.feed){c=deEstudio();if(!c){c=mio={id:uid(),name:'Estudio',color:COLORES[6][0],visible:true};K.calendars.push(c)}}
  const quitar=anade(l.map(s=>nuevo({calId:c.id,uid:s.uid,title:s.title,notes:s.notes||'',start:s.ini,end:s.fin})));return()=>{quitar();if(mio&&!K.events.some(e=>e.calId===mio.id)){K.calendars=K.calendars.filter(x=>x!==mio);hecho()}}}
export function quitaSesiones(us){const g=K.events.filter(e=>us.has(e.uid)).map(e=>quita(e));if(g.length)hecho(1e4);return()=>{g.forEach(repon);if(g.length)hecho()}}

/* ---------- Lo que usan las demás pantallas y el proceso principal ---------- */
let memo=new Map(),memoV='';
window.calDay=d=>{const v=claveC();if(memoV!==v){memo=new Map();memoV=v}if(memo.has(d))return memo.get(d);const a=fromD(d),b=nextDay(a),l=instancias(a,b).map(i=>({id:i.id,ini:i.start,title:i.title,titulo:tit(i).nombre,grupo:tit(i).grupo,exa:tit(i).exa,cal:i.cal,color:i.color,ses:!!i.ses,tinta:'var(--exa-t)',loc:i.loc,start:i.allDay?null:i.start<a?'00:00':hm(i.start),end:i.allDay?null:i.end>=b?'23:59':hm(i.end),rep:i.rep?'x':'',done:{}}));memo.set(d,l);return l};
window.calReady=()=>listo&&!!destino();window.calTarget=()=>{const c=listo&&destino();return c?c.name:'Calendari'};
window.calAdd=l=>anade(l.map(p=>nuevo(dePlan(p))));
window.calGo=(t,m)=>{if(document.querySelector('dialog[open]'))return;st.view='semana';irA(new Date(t),m||(W.mode==='year'?'week':undefined))};
// Desde fuera de la ventana: va a su semana y abre la ficha de ese evento
window.calVer=(id,t)=>{if(document.querySelector('dialog[open]'))return;st.view='semana';irA(new Date(t),W.mode==='year'||W.mode==='month'?'week':undefined);setTimeout(()=>{const b=document.querySelector(`.k-ev[data-id="${CSS.escape(id)}"][data-on="${+t}"]`);if(b){b.scrollIntoView({block:'center'});window.calOpen(id,b)}},120)};
// Lo que viene hoy y los tres días siguientes, para los avisos de Windows. Los calendarios ocultos no avisan
let memoA={};
export function viene(){const m=Object.values(P.est.ses),k=[claveC(),today(),m.length,m.filter(s=>s.h!=null).length,P.run?.s||''].join('|');if(memoA.k===k)return memoA.l;const temas=(c,l)=>(P.est.cursos[c]?.temas||[]).filter(t=>l?.includes(t.id)).map(t=>t.t).join(', ');
  const l=instancias(fromD(today()),fromD(add(today(),4))).filter(i=>!i.ses||i.ses.h==null&&i.uid!==P.run?.s).map(i=>{const t=tit(i),c=t.exa?'examen':i.ses?'sesion':t.clave||i.enl?'clase':'evento';return{id:i.id,ini:i.start,fin:i.end,ad:i.allDay,k:c,t:t.nombre,l:i.ses?temas(i.ses.c,i.ses.t):[i.loc,cap(tipoClase(t.grupo))].filter(Boolean).join(' · '),s:i.ses?i.uid:''}});memoA={k,l};return l}
window.calSync=async avisar=>{for(const c of K.calendars)if(c.feed)leeEnlace(c,false);await sincDav(!!avisar)};
window.calFlush=async()=>{for(let i=0;i<20&&davOcup;i++)await new Promise(r=>setTimeout(r,100));await guarda()};
window.calKey=k=>k==='ArrowLeft'?pasa(-1):k==='ArrowRight'?pasa(1):A.khoy();
export const calendarios=()=>K.calendars.map(c=>({id:c.id,name:c.name,color:c.color,visible:c.visible,origen:origen(c),dav:!!c.dav,feed:!!c.feed,mal:!!c.feed?.err&&!c.feed.pending}));
export async function arranca(){
  try{const d=await api.load();if(d&&d.calendars)K={...d,tombstones:d.tombstones||[],events:d.events||[]};const c=await api.dav.status();K.dav=c?(K.dav&&K.dav.email===c.email?K.dav:{email:c.email,ignore:[...new Set([...((K.dav||{}).ignore||[]),...ocultos()])]}):null}catch(e){toast('No se ha podido leer el calendario. '+errTxt(e),null,9000)}
  if(!K.calendars.length)K.calendars.push({id:uid(),name:'Personal',color:'#007aff',visible:true});
  for(const c of K.calendars.filter(c=>c.url)){try{await api.feed.set(c.id,c.url);c.feed={ok:c.lastSync};delete c.url;delete c.lastSync;persist()}catch{}}   // los enlaces pasan a guardarse cifrados
  if(!K.sinTrabajo&&K.calendars.some(c=>c.dav&&/^trabajo$/i.test(c.name.trim())))await api.backup();if(sinTrabajo())persist();
  listo=true;performance.mark('calendario');version++;pinta();avisaEstado();for(const c of K.calendars)if(c.feed)leeEnlace(c,false);if(K.dav)sincDav(false);
  setInterval(mirar,5*6e4);setInterval(()=>sincDav(false),12e4);setInterval(ahora,15e3);addEventListener('focus',()=>{cola(1500);mirar()});
  let dia=+sod(new Date());setInterval(()=>{const t=+sod(new Date());if(t===dia)return;if(+W.date===dia)W.date=new Date(t);dia=t;pinta()},5000)}
