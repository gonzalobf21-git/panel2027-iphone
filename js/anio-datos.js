// El año, sin pantalla: objetivos medibles y su ritmo, qué se pinta en el mapa y los patrones. Pruebas: tests/anio.test.js
import {isDate,add,diff,dt,str,nf,pl,lim,dur,long,MES} from './util.js';
const t=(x,n=160)=>typeof x==='string'?x.trim().slice(0,n):'',num=(x,a=-1e7,z=1e7)=>x===''||x==null||!(+x>=a&&+x<=z)?null:+x,min=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/* ---------- Objetivos ---------- */
// De cuánto a cuánto (de, a, un), lo que se lleva (v), de cuándo a cuándo (ini, fin), el plan (si, ent) y de dónde avanza solo (l): h:<hábito>, est, est:<asignatura> o apr
export function limpiaAim(a){const y=/^20\d\d$/.test(a.y)?+a.y:2027,r={id:a.id,y,text:t(a.text),p:lim(+a.p||0,0,100),steps:(Array.isArray(a.steps)?a.steps:[]).filter(s=>s&&typeof s==='object'&&s.id!=null).map(s=>({id:s.id,text:typeof s.text==='string'?s.text:'',done:!!s.done}))};
  if(isDate(a.ini))r.ini=a.ini;if(isDate(a.fin)&&(!r.ini||a.fin>r.ini))r.fin=a.fin;if(t(a.si))r.si=t(a.si);if(t(a.ent))r.ent=t(a.ent);
  const A=num(a.a),de=num(a.de)??0;if(A!=null&&A!==de){Object.assign(r,{de,a:A,un:t(a.un,24),v:num(a.v)??de});if(/^(h:.+|est(:.+)?|apr)$/.test(a.l||''))r.l=a.l;const g=(Array.isArray(a.reg)?a.reg:[]).filter(x=>x&&isDate(x.d)&&num(x.v)!=null).map(x=>({d:x.d,v:+x.v})).slice(-400);if(g.length)r.reg=g}
  return r}
export const medible=a=>a.a!=null,desde=a=>a.ini||a.y+'-01-01',hasta=a=>a.fin||a.y+'-12-31';
const aprobada=u=>{const l=(u?.notas||[]).filter(n=>n.w>0),w=l.reduce((s,n)=>s+n.w,0);return w>=99&&l.every(n=>n.v!=null)&&l.reduce((s,n)=>s+n.w*n.v,0)/w>=5};
export function valor(a,S,hoy){if(!a.l)return a.v;const i=desde(a),f=hasta(a)<hoy?hasta(a):hoy;
  if(a.l.startsWith('h:')){const h=a.l.slice(2);let n=0;for(const d in S.days)if(d>=i&&d<=f&&S.days[d].h?.[h])n++;return n}
  if(a.l==='apr')return Object.values(S.est.cursos).filter(aprobada).length;
  const c=a.l.slice(4),x=+dt(i),z=+dt(add(f,1));return Math.round(S.est.reg.reduce((s,r)=>r.ini>=x&&r.ini<z&&(!c||r.c===c)?s+r.min:s,0)/6)/10}
export const avance=(a,v)=>medible(a)?lim(Math.round((v-a.de)/(a.a-a.de)*100),0,100):a.steps.length?Math.round(a.steps.filter(s=>s.done).length/a.steps.length*100):a.p;
const enMes=(d,hoy)=>'en '+MES[+d.slice(5,7)-1]+(d.slice(0,4)!==hoy.slice(0,4)?' de '+d.slice(0,4):''),espacio=n=>n>=14?pl(Math.round(n/7),'semana'):pl(n,'día'),red=n=>nf(n>=20?Math.ceil(n-1e-6):Math.ceil(n*10-1e-6)/10);
// El ritmo, contado sin regañar: cuánto por delante o por detrás, cuándo llega así y qué haría falta
export function ritmo(a,v,hoy){const i=desde(a),f=hasta(a);
  if(!medible(a))return avance(a)>=100?{k:'hecho',t:'Conseguido.'}:a.fin?{k:'fecha',t:f<hoy?`La fecha era el ${long(f)}. Si sigue en pie, ponle otra.`:f===hoy?'Es para hoy.':`Para el ${long(f)}: quedan ${espacio(diff(hoy,f))}.`}:{k:'',t:''};
  const he=(v-a.de)/(a.a-a.de),tot=Math.max(1,diff(i,f)),van=diff(i,hoy)+1,u=a.un?' '+a.un:'';if(he>=1)return{k:'hecho',t:'Conseguido.'};
  if(van<1)return{k:'antes',t:`Empieza el ${long(i)}.`};if(f<hoy)return{k:'fuera',t:`La fecha era el ${long(f)}. Si sigue en pie, ponle otra.`};
  const sem=Math.abs(a.a-v)/Math.max(1,diff(hoy,f)/7),nec=`Con ${red(sem)}${u} por semana llegas a tiempo.`;
  if(he<=0)return{k:'nuevo',t:van<8?`Recién empezado. ${nec}`:nec,sem};
  const d=Math.round(he*tot-van),llega=add(i,Math.min(36500,Math.ceil(van/he)));
  if(van<8)return{k:'nuevo',t:`Buen comienzo. ${nec}`,sem};
  const cuando=llega.slice(0,4)>+hoy.slice(0,4)+4+''?'':`al ritmo de ahora llegas ${enMes(llega,hoy)}`;
  if(d>=4)return{k:'delante',t:`Vas ${espacio(d)} por delante${cuando?': '+cuando:''}.`,llega,d,sem};if(d>-4)return{k:'justo',t:'Vas justo al ritmo que hace falta.',llega,d,sem};
  return{k:'detras',t:`Vas ${espacio(-d)} por detrás${cuando?': '+cuando:''}. ${nec}`,llega,d,sem}}
// «Correr 21 km antes de junio» ya dice la cantidad, la unidad y la fecha
export function entiende(s,y){const r={},m=/(?:^|\s)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?\s*(€|%|\p{L}+)/u.exec(s),x=min(s),f=new RegExp(`\\b(antes de|para|en|hasta)\\s+(?:el\\s+)?(?:(\\d{1,2})\\s+de\\s+)?(${MES.map(min).join('|')})\\b`).exec(x);
  if(m&&!/^(de|en|y|o|a|por|al)$/i.test(m[3])){r.de=0;r.a=+(m[1].replace(/\./g,'')+(m[2]?'.'+m[2]:''));r.un=m[3]==='€'?'euros':m[3]}
  if(f){const k=MES.map(min).indexOf(f[3]),d=f[2]?new Date(y,k,+f[2]):f[1]==='antes de'?new Date(y,k,0):new Date(y,k+1,0);if(d.getFullYear()===y)r.fin=str(d)}return r}
/* ---------- Mapa del año ---------- */
export const CAPAS=[['dia','Día completo'],['focus','Estudio'],['move','Movimiento'],['sleep','Sueño'],['mood','Ánimo'],['energy','Energía']];
// Devuelve cómo se pinta un día: p de 0 a 100 (null, sin registro) y lo que se lee al pasar por encima
export function capa(S,k,pct,hay){const G=S.goals,de=(x,m)=>lim(Math.round(x/m*100),4,100);
  if(k.startsWith('h:')){const i=k.slice(2);return d=>S.days[d]?.h?.[i]?{p:100,t:'hecho'}:hay(d)?{p:0,t:'no'}:{p:null,t:'sin registro'}}
  const f={dia:d=>hay(d)?{p:pct(d),t:pct(d)+' %'}:null,focus:x=>({p:de(x,240),t:dur(x)}),move:x=>({p:de(x,G.move||30),t:x+' min'}),sleep:x=>({p:de(x,G.sleep||8),t:nf(x)+' h'}),mood:x=>({p:x*20,t:x+' de 5'}),energy:x=>({p:x*20,t:x+' de 5'})}[k];
  return k==='dia'?d=>f(d)||{p:null,t:'sin registro'}:d=>{const x=S.days[d]?.[k];return x?f(x):{p:null,t:'sin registro'}}}
export const extremos=(S,k)=>k.startsWith('h:')?null:k==='dia'?['0 %','100 %']:k==='focus'?['0 h','4 h o más']:k==='move'?['0',`${S.goals.move||30} min`]:k==='sleep'?['0 h',`${nf(S.goals.sleep||8)} h`]:['1','5'];
/* ---------- Patrones ---------- */
export const MINIMO=14;
// Lo útil: cuánto subiría la media si se hiciera siempre. Una costumbre que ya se cumple casi a diario tiene poco que dar, por mucho que se note
export function patrones(S){const G=S.goals,m=l=>l.reduce((a,b)=>a+b,0)/l.length,va=(l,k)=>l.reduce((a,b)=>a+(b-k)**2,0)/(l.length-1),out=[],D=Object.values(S.days);
  const fs=[[`duermes ${nf(G.sleep)} h o más`,d=>d.sleep?d.sleep>=G.sleep:null],[`te mueves ${nf(G.move)} min o más`,d=>(d.move||0)>=G.move],[`bebes ${nf(G.water)} vasos o más`,d=>d.water?d.water>=G.water:null],['lees',d=>!!d.read],['estudias con el cronómetro',d=>!!d.focus],...S.habits.map(h=>[`cumples «${h.name}»`,d=>!!d.h?.[h.id]])];
  for(const[k,n]of [['mood','ánimo'],['energy','energía']])for(const[tx,fn]of fs){const y=[],z=[];for(const x of D){if(!x[k])continue;const r=fn(x);if(r!=null)(r?y:z).push(x[k])}
    if(y.length<MINIMO||z.length<MINIMO)continue;const a=m(y),b=m(z),d=a-b,e=Math.sqrt(va(y,a)/y.length+va(z,b)/z.length);if(Math.abs(d)<.3||Math.abs(d)<1.6*e)continue;
    out.push({n,t:tx,a,b,y:y.length,z:z.length,de7:Math.round(y.length/(y.length+z.length)*7),util:d>0?d*z.length/(y.length+z.length):0})}
  return out.sort((a,b)=>b.util-a.util||Math.abs(b.a-b.b)-Math.abs(a.a-a.b)).slice(0,6)}
/* ---------- Revisión del mes ---------- */
export const mesDe=d=>d.slice(0,7),otroMes=(ym,n)=>{const d=new Date(+ym.slice(0,4),+ym.slice(5)-1+n,1);return str(d).slice(0,7)},diasDe=ym=>new Date(+ym.slice(0,4),+ym.slice(5),0).getDate();
// Toca los dos últimos días del mes y los siete primeros del siguiente
export function tocaMes(M,hoy){const ym=mesDe(hoy),d=+hoy.slice(8),x=d>=diasDe(ym)-1?ym:d<=7?otroMes(ym,-1):'';return x&&!M[x]?.rev&&!M[x]?.no?x:''}
export const limpiaMeses=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'&&!Array.isArray(o)?o:{}).filter(([k,v])=>/^20\d\d-(0[1-9]|1[0-2])$/.test(k)&&v&&typeof v==='object').map(([k,v])=>[k,{win:t(v.win,2000),fix:t(v.fix,2000),foco:(Array.isArray(v.foco)?v.foco:[]).slice(0,3).map(q=>({t:t(q?.t,120),d:!!q?.d})),...(v.rev?{rev:1}:{}),...(v.no?{no:1}:{})}]));
