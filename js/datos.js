// Modelo del panel (esquema 3): validar, migrar, cargar y guardar.
import {isDate,isTime,hhmm,mins,lim,add,dow,today} from './util.js';
import {baseEst,limpiaEst} from './estudios-datos.js';
import {nota} from './notas-datos.js';
import {limpiaAim,limpiaMeses,avance,valor} from './anio-datos.js';
import {limpiaMapa} from './mapas-datos.js';
export const METERS={water:['Agua','vasos',30],sleep:['Sueño','horas',24],move:['Movimiento','minutos',1440],read:['Lectura','páginas',2000]};
// Vista y día elegidos, compartidos por todas las pantallas
export const st={view:'hoy',sel:'',avisar:()=>{}};
export const AREAS=['Cuerpo','Mente','Trabajo','Dinero','Amor','Familia','Diversión','Crecimiento'];
export const base=()=>({v:3,name:'',years:{},hoy:{orden:[],oculto:[]},menu:{orden:[],oculto:[]},perdon:2,draft:'',book:'',goals:{water:8,sleep:8,move:30,read:20},
  habits:['Moverme 30 minutos','Leer antes de dormir','Sin móvil después de las 22','Planificar mañana'].map((name,i)=>({id:'h'+i,name})),
  areas:AREAS.map((name,i)=>({id:'r'+i,name,scores:{}})),
  days:{},events:[],todos:[],aims:[],streaks:[],notes:[],weeks:{},foods:[],meals:[],dates:[],run:null,months:{},favs:[],est:baseEst(),
  body:{sex:'',age:0,height:0,act:1.375,goal:'keep',level:15,formula:'msj',manual:0,real:0,target:0,macros:{p:20,c:50,f:30}},
  map:{id:'root',name:'Mi foco 2027',kids:['Cuerpo y entrenamiento','Trabajo','Viajes','Pareja','Dinero e inversión'].map((name,i)=>({id:'m'+i,name,kids:[]}))}});
// Los planes del panel anterior quedan archivados en oldPlans; todo lo nuevo va al calendario.
export function clean(o){
  if(!o||typeof o!=='object'||![1,2,3].includes(o.v)||!o.days||typeof o.days!=='object')throw Error('formato');
  const b=base(),obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},arr=(x,d=[])=>Array.isArray(x)?x.filter(i=>i&&typeof i==='object'&&i.id):d,t=x=>typeof x==='string'?x:'';
  const H=obj(o.hoy),N=obj(o.menu),txt=l=>Array.isArray(l)?l.filter(x=>typeof x==='string'):[],r={v:3,name:t(o.name).trim(),years:{},hoy:{orden:txt(H.orden),oculto:txt(H.oculto)},menu:{orden:txt(N.orden),oculto:txt(N.oculto).filter(k=>k!=='hoy')},perdon:+o.perdon>=0&&+o.perdon<=10&&o.perdon!==''&&o.perdon!=null?Math.trunc(+o.perdon):2,draft:t(o.draft),book:t(o.book),goals:{},days:{},weeks:obj(o.weeks)};
  for(const[y,x]of Object.entries(obj(o.years)))if(/^20\d\d$/.test(y))r.years[y]={word:t(obj(x).word)};if(o.v<3&&t(o.word))r.years[2027]={word:t(o.word)};
  for(const k in METERS){const n=+(obj(o.goals)[k]??NaN);r.goals[k]=n>=0?n:b.goals[k]}
  r.habits=arr(o.habits,b.habits).map(h=>o.v<3&&h.name==='Sin celular después de las 22'?{...h,name:'Sin móvil después de las 22'}:h);
  r.areas=arr(o.areas,b.areas).map(a=>({...a,scores:obj(a.scores)}));
  clean.plans=l=>l.filter(e=>isDate(e.date)).map(e=>{const s=isTime(e.start)?e.start:null;
    return{id:e.id,title:t(e.title),date:e.date,start:s,end:s?(isTime(e.end)&&e.end>s?e.end:hhmm(mins(s)+60)):null,rep:['daily','weekdays','weekly','yearly'].includes(e.rep)?e.rep:'',days:Array.isArray(e.days)?e.days.filter(n=>n>=0&&n<7):[],done:obj(e.done),ex:obj(e.ex)}});r.events=clean.plans(arr(o.events));
  const plans=r.events,ids=new Set(plans.map(e=>e.id));o.oldPlans&&clean.plans(arr(o.oldPlans)).forEach(e=>ids.has(e.id)||plans.push(e));
  if(plans.length){r.oldPlans=plans;r.events=[]}
  r.todos=arr(o.todos).map(x=>({id:x.id,text:t(x.text),done:!!x.done,at:isDate(x.at)?x.at:null}));
  r.streaks=arr(o.streaks).filter(x=>isDate(x.start)).map(x=>({id:x.id,name:t(x.name),start:x.start,best:+x.best||0}));
  r.notes=arr(o.notes).map(nota);
  r.aims=arr(o.aims).map(limpiaAim);r.months=limpiaMeses(o.months);r.favs=[...new Set(txt(o.favs))].slice(0,60);if(isDate(o.ejemplo))r.ejemplo=o.ejemplo;
  const pos=(v,a,z)=>+v>=a&&+v<=z?+v:0,eats=l=>arr(l).map(x=>({id:x.id,m:o.v<3?[0,2,3,4,5][lim(Math.trunc(+x.m)||0,0,4)]:lim(Math.trunc(+x.m)||0,0,5),n:t(x.n).slice(0,120)||'Alimento',g:pos(x.g,0,5000),k:pos(x.k,0,20000),p:pos(x.p,0,5000),c:pos(x.c,0,5000),f:pos(x.f,0,5000),u:t(x.u),ug:pos(x.ug,0,5000)}));
  const B=obj(o.body),mc=obj(B.macros);r.body={sex:['h','m'].includes(B.sex)?B.sex:'',age:pos(B.age,14,110),height:pos(B.height,100,250),act:[1.2,1.375,1.55,1.725,1.9].includes(B.act)?B.act:1.375,goal:['lose','keep','gain'].includes(B.goal)?B.goal:'keep',level:[10,15,20,25].includes(B.level)?B.level:15,formula:B.formula==='hb'?'hb':'msj',manual:pos(B.manual,500,10000),real:pos(B.real,500,10000),target:pos(B.target,25,350),macros:mc.p>=0&&mc.c>=0&&mc.f>=0?{p:pos(mc.p,0,100),c:pos(mc.c,0,100),f:pos(mc.f,0,100)}:{p:20,c:50,f:30}};
  if(B.sin)r.body.sin=1;   // calorías ocultas
  r.foods=arr(o.foods).map(x=>({id:String(x.id),n:t(x.n)||'Alimento',k:pos(x.k,0,950),p:pos(x.p,0,100),c:pos(x.c,0,100),f:pos(x.f,0,100),u:t(x.u),g:pos(x.g,0,5000)||100,x:''}));
  r.meals=arr(o.meals).map(x=>({id:x.id,n:t(x.n),items:eats(x.items)}));
  r.dates=arr(o.dates).filter(x=>isDate(x.date)).map(x=>({id:x.id,name:t(x.name),date:x.date}));
  // Cronómetro: con final (len>0) o libre (len 0: cuenta desde ini, con lo ya hecho en hecho). c, t y s: asignatura, tema y sesión
  const u=obj(o.run);r.run=u.end>0&&(u.len>0||u.len===0&&u.ini>0)?{end:+u.end,len:+u.len,left:u.left>=0&&u.left!=null?+u.left:null,task:t(u.task),...Object.fromEntries(['c','t','s'].filter(k=>t(u[k])).map(k=>[k,t(u[k])])),...Object.fromEntries(['ini','pau','hecho','visto','des'].filter(k=>+u[k]>0).map(k=>[k,+u[k]]))}:null;
  r.est=limpiaEst(o.est);

  r.map=o.map&&o.map.id?limpiaMapa(o.map):b.map;
  for(const[k,d]of Object.entries(o.days))if(isDate(k)&&d&&typeof d==='object'){
    const n={h:obj(d.h)};
    for(const m in METERS)if(+d[m]>0)n[m]=+d[m];
    for(const m of['mood','energy'])if(+d[m]>=1&&+d[m]<=5)n[m]=+d[m];
    if(d.line)n.line=String(d.line);if(d.plan)n.plan=1;if(d.cierre)n.cierre=1;if(pos(d.kg,25,350))n.kg=+d.kg;if(+d.focus>0)n.focus=+d.focus;const fd=eats(d.food);if(fd.length)n.food=fd;
    if(Array.isArray(d.top))n.top=[0,1,2].map(i=>({t:t(obj(d.top[i]).t),d:!!obj(d.top[i]).d,...(obj(d.top[i]).m?{m:1}:{})}));
    r.days[k]=n}
  if(o.v===1){ // versión anterior del panel: los objetivos por trimestre pasan a la lista de objetivos
    r.aims=arr(o.targets).map(x=>({id:x.id,y:2027,text:t(x.text),p:lim(+x.p||0,0,100),steps:[]}));
    if(!r.aims.length&&r.areas.length===6&&r.areas.every((a,i)=>a.id==='a'+i&&!Object.keys(a.scores).length))r.areas=b.areas}
  return r}
export let S=base(),bloqueado=false;
export const setS=x=>{S=x};
let antes='';
export function save(){if(bloqueado)return;const t=JSON.stringify(S);if(t===antes)return;antes=t;api.panel.save(S).catch(()=>st.avisar('No se han podido guardar los últimos cambios. Se volverá a intentar.'))}
export async function load(){const r=await api.panel.load();
  if(r.datos){try{S=clean(r.datos)}catch{bloqueado=true;r.aviso??={tipo:'ilegible'}}}
  else if(r.aviso?.tipo==='ilegible')bloqueado=true;
  antes=r.datos?JSON.stringify(r.datos):'';return r}
export const desbloquear=()=>{bloqueado=false};
export const day=d=>S.days[d]||{h:{}},edit=d=>S.days[d]??={h:{}};
export function pct(d){ // promedio de hábitos, agua, sueño y movimiento
  const x=day(d),p=[];
  if(S.habits.length)p.push(S.habits.filter(h=>x.h[h.id]).length/S.habits.length);
  for(const k of['water','sleep','move'])if(S.goals[k]>0)p.push(Math.min(1,(x[k]||0)/S.goals[k]));
  return p.length?Math.round(p.reduce((a,b)=>a+b,0)/p.length*100):0}
export const logged=d=>{const x=S.days[d];return !!x&&(Object.values(x.h).some(Boolean)||Object.keys(METERS).some(m=>x[m])||!!x.mood||!!x.energy||!!x.line||!!x.kg||!!x.food?.length||!!x.focus)};
export function streak(id,d){let n=0;if(!day(d).h[id])d=add(d,-1);while(day(d).h[id]){n++;d=add(d,-1)}return n}
export function occurs(e,d){
  if(d<e.date||e.ex[d])return false;
  if(d===e.date||e.rep==='daily')return true;
  const w=dow(d);
  return e.rep==='weekly'?(e.days.length?e.days.includes(w):w===dow(e.date)):e.rep==='weekdays'?w>0&&w<6:e.rep==='yearly'?d.slice(5)===e.date.slice(5):false}
export const agenda=d=>S.events.filter(e=>occurs(e,d)).sort((a,b)=>(a.start||'').localeCompare(b.start||'')||(a.end||'').localeCompare(b.end||''));
export const byId=(l,id)=>S[l].find(i=>i.id===id);
export const score=(a,ym)=>{const k=Object.keys(a.scores).filter(k=>k<=ym).sort().pop();return k?lim(+a.scores[k]||0,0,10):0};
export const aimV=a=>valor(a,S,today()),aimP=a=>avance(a,aimV(a));
// Hábitos con perdón: cada mes, los primeros días sin marcar que caben en S.perdon no rompen la racha
const primero=id=>{let p='';for(const k in S.days)if(S.days[k].h[id]&&(!p||k<p))p=k;return p};
export function diaLibre(id,d,ini=primero(id)){if(!ini||d<ini||day(d).h[id])return false;let n=0;for(let k=d.slice(0,8)+'01';k<=d;k=add(k,1))if(k>=ini&&!day(k).h[id])n++;return n<=S.perdon}
export function racha(id,d){const ini=primero(id);if(!ini)return 0;let n=0;if(!day(d).h[id])d=add(d,-1);for(;d>=ini;d=add(d,-1)){if(day(d).h[id])n++;else if(!diaLibre(id,d,ini))break}return n}
export const constancia=(id,d,n=30)=>{let c=0;for(let i=0;i<n;i++)if(day(add(d,-i)).h[id])c++;return c};
export const palabra=y=>S.years[y]?.word||'';
