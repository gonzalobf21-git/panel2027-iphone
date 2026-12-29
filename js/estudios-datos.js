// Estudios: todo lo que se calcula. Puro: sin pantalla, sin reloj y sin tocar el calendario. Pruebas: tests/estudios.test.js
import {flat,isDate,add,diff,str,lim} from './util.js';
// Nombre en español y nombre corto de las asignaturas de este curso. En las demás vale el del calendario.
export const NOMBRES={EI1004:['Estructura de Computadores','Computadores'],EI1011:['Ampliación de Matemáticas','Matemáticas'],EI1012:['Estadística y Optimización','Estadística'],EI1013:['Estructuras de Datos'],EI1014:['Sistemas Operativos'],EI1015:['Introducción a Redes','Redes']};
export const ESTADOS=['Sin empezar','En curso','Estudiado','Repasado'],CONFIANZA=['Floja','Regular','Buena'],DIFICULTAD=['Fácil','Normal','Difícil'],HORAS=[8,12,16],CERCA=60;
const COD=/^[A-Z]{2,4}\d{3,5}/,TIPO={TE:'teoría',PR:'problemas',LA:'laboratorio',TEO:'teoría',PRA:'práctica'};
export const tipoClase=g=>TIPO[String(g||'').replace(/\d+$/,'')]||'';

/* ---------- Asignaturas y exámenes, del calendario ---------- */
// l: [{uid,ini,fin,ad,loc,enl,t:{exa,clave,grupo,nombre}}], ordenada por hora. Los exámenes de una asignatura el mismo día (teoría y práctica) son uno.
export function detecta(l,cursos={}){
  const m={},de=c=>m[c]??={cod:c,oficial:'',clases:[],examenes:[]},sueltos=[];for(const c in cursos)de(c);
  const exa=(d,i)=>{const dia=str(new Date(i.ini)),u=d.examenes.find(x=>x.dia===dia),t=tipoClase(i.t.grupo);if(!u)d.examenes.push({id:i.uid,c:d.cod,dia,ini:i.ini,fin:i.fin,ad:!!i.ad,tipos:t?[t]:[],loc:i.loc||''});else{if(u.ad&&!i.ad)Object.assign(u,{ini:i.ini,fin:i.fin,ad:false});else if(!i.ad){u.ini=Math.min(u.ini,i.ini);u.fin=Math.max(u.fin,i.fin)}if(t&&!u.tipos.includes(t))u.tipos.push(t);u.loc||=i.loc||''}};
  for(const i of l){const c=COD.exec(i.t.clave||'')?.[0];if(!c){if(i.t.exa)sueltos.push(i);continue}if(!i.enl&&!i.t.exa&&!i.t.grupo)continue;const d=de(c);if(i.t.exa){exa(d,i);d.oficial||=i.t.nombre}else{d.clases.push({uid:i.uid,ini:i.ini,fin:i.fin,tipo:i.t.grupo||'',loc:i.loc||''});if(!d.clase)d.oficial=d.clase=i.t.nombre}}
  // Un examen puesto a mano, «Examen de Estadística»: se reconoce por el nombre
  const alias=Object.values(m).flatMap(d=>[cursos[d.cod]?.n,cursos[d.cod]?.l,d.oficial,...(NOMBRES[d.cod]||[])].filter(n=>n&&n.length>3).map(n=>[flat(n),d]));
  for(const i of sueltos){const t=flat(i.t.nombre),a=alias.filter(([n])=>t.includes(n)).sort((a,b)=>b[0].length-a[0].length)[0];if(a)exa(a[1],i)}
  for(const d of Object.values(m))d.examenes.sort((a,b)=>a.ini-b.ini);return m}
// Una asignatura con lo suyo encima: lo que ha escrito manda; si no, el nombre en español; si no, el del calendario. El color sale del orden de los códigos.
export function asignaturas(det,cursos={}){return Object.keys(det).sort().map((c,i)=>{const d=det[c],u=cursos[c]||{},b=NOMBRES[c]||[],l=u.l||b[0]||d.oficial||u.n||c;return{cod:c,n:u.n||b[1]||b[0]||l,largo:l,oficial:d.oficial,color:u.color||i%8+1,meta:u.meta||0,temas:u.temas||[],notas:u.notas||[],carpeta:u.carpeta||'',arch:!!u.arch,mano:!!u.mano,clases:d.clases,examenes:d.examenes}})}
// Las de ahora: clase en tres semanas, examen en dos meses, horas recientes, o puesta a mano y sin fechas
export function deAhora(a,hoy,reg=[]){const t0=+new Date(hoy+'T00:00'),D=864e5;return a.examenes.some(e=>e.ini>=t0&&e.ini<t0+CERCA*D)||a.clases.some(c=>Math.abs(c.ini-t0)<21*D)||reg.some(r=>r.c===a.cod&&r.ini>t0-21*D)||!a.clases.length&&!a.examenes.length}
export const proximos=(l,ahora)=>l.filter(a=>!a.arch).flatMap(a=>a.examenes.filter(e=>(e.ad?e.fin:e.ini)>ahora)).sort((a,b)=>a.ini-b.ini||(a.id<b.id?-1:1));

/* ---------- Temario ---------- */
// Un índice pegado: un tema por línea, sin numeración, viñetas ni números de página
export function separa(txt){
  let l=String(txt||'').split(/\r?\n/);if(l.filter(x=>x.trim()).length===1&&(l.join('').match(/(?:^|\s)\d+[.)]\s+\S/g)||[]).length>2)l=l.join('').split(/\s+(?=\d+[.)]\s+\S)/);
  return l.map(x=>{const a=x.replace(/(?:\s*\.{2,}\s*|\s*…\s*|\t+|\s{2,})\d{1,4}\s*$/,'').trim(),b=a.replace(/^[-–—•·*▪◦‣]+\s*/,'').replace(/^(?:(?:tema|unidad|unitat|cap[ií]tulo|cap[ií]tol|lecci[oó]n|lli[cç]ó|bloque|bloc|parte|part|m[oòó]dul[oe]?|sesi[oó]n?|sessi[oó])\s*\.?\s*(?:\d+(?:\.\d+)*|[ivxl]+)|(?:t|u|ud|cap)\.?\s*\d+(?:\.\d+)*)\b\s*[.):\-–—]*\s*/i,'').replace(/^(?:\d+(?:\.\d+)*(?:\s*[.):\-–—]+)?\s+|\d+(?:\.\d+)*[.):]\s*(?=\S)|[ivxl]+[.)]\s+|[a-z]\)\s*)/i,'').trim();return(b||a).slice(0,160)}).filter(x=>/\p{L}/u.test(x)).slice(0,200)}
// Estudiado: repasar a los dos días. Repasado: otra vez a la semana, si queda examen.
export const tocaRepasar=(t,hoy,examen)=>!!t.r&&(t.e===2?diff(t.r,hoy)>=2:t.e===3&&!!examen&&examen>hoy&&diff(t.r,hoy)>=7);

/* ---------- Calificaciones ---------- */
const abajo=x=>Math.floor(x*10+1e-6)/10,arriba=x=>Math.ceil(x*10-1e-6)/10;   // lo que tienes, hacia abajo; lo que necesitas, hacia arriba
export const enPalabra=n=>n<5?'Suspenso':n<7?'Aprobado':n<9?'Notable':'Sobresaliente';
const abajo2=x=>Math.floor(x*100+1e-6)/100;
export function calcula(l){
  const p=l.filter(x=>x.w>0),W=Math.round(p.reduce((a,x)=>a+x.w,0)*100)/100,T=Math.max(100,W),con=p.filter(x=>x.v!=null),hecho=con.reduce((a,x)=>a+x.w,0),suma=con.reduce((a,x)=>a+x.w*x.v,0),resto=T-hecho,fin=!!p.length&&resto<.01;
  const para=t=>{if(fin||!p.length)return null;const x=(t*T-suma)/resto;return x<=0?{t,ya:1}:x>10+1e-6?{t,no:1}:{t,x:arriba(x)}},pend=p.filter(x=>x.v==null&&x.min);
  return{W,hecho,actual:hecho?abajo2(suma/hecho):null,puntos:abajo(suma/T),final:fin?abajo2(suma/T):null,tope:abajo((suma+Math.max(0,resto)*10)/T),bajo:con.filter(x=>x.min&&x.v<x.min),minimos:pend.sort((a,b)=>b.min-a.min),para:[5,7,9].map(para).filter(Boolean)}}

/* ---------- Horas y preparación ---------- */
export function horas(reg,desde,hasta){const dias={},cursos={};let total=0;for(const r of reg){const d=str(new Date(r.ini));if(d<desde||d>hasta)continue;dias[d]=(dias[d]||0)+r.min;cursos[r.c||'']=(cursos[r.c||'']||0)+r.min;total+=r.min}return{dias,cursos,total}}
// Lo estudiado para un examen: desde el anterior de esa asignatura, y como mucho dos meses antes
export function hechasPara(e,a,reg){const antes=a.examenes.filter(x=>x.ini<e.ini).at(-1),de=Math.max(antes?antes.fin:0,e.ini-CERCA*864e5);return reg.reduce((s,r)=>s+(r.c===e.c&&r.ini>=de&&r.ini<e.ini?r.min:0),0)}
// Minutos que se proponen: 8, 12 o 16 horas; con temario, hora y media por cada tema sin repasar, más o menos según la dificultad
export function propuesta(a,dif=1){const n=a.temas.filter(t=>t.e<3).length;return n?Math.max(120,Math.round(n*90*HORAS[dif]/12/30)*30):HORAS[dif]*60}
export const REGLA='Al día: lo que has estudiado y lo que tienes planificado cubren casi todas las horas del examen. Vas justo: falta por cubrir más de una décima parte. Sin plan: no tienes sesiones puestas.';
export const estado=(pide,hechas,previstas)=>hechas+previstas>=pide*.9?'dia':previstas?'justo':'sin';
export const preparado=(a,pide,hechas)=>a.temas.length?{p:a.temas.filter(t=>t.e===3).length/a.temas.length*100,txt:`${a.temas.filter(t=>t.e===3).length} de ${a.temas.length} temas repasados`}:{p:pide?Math.min(100,hechas/pide*100):0,txt:''};

/* ---------- Días libres que se proponen ---------- */
const FIESTAS=['12-25','01-01','01-06'];
export function libresPropuestos(hoy,fin){const l=[];for(let d=hoy;d<fin;d=add(d,1))if(FIESTAS.includes(d.slice(5)))l.push(d);return l}
export const FIESTA={'12-24':'Nochebuena','12-25':'Navidad','12-31':'Nochevieja','01-01':'Año Nuevo','01-06':'Reyes'};
export function mananasPropuestas(hoy,fin){const l=[];for(let d=hoy;d<fin;d=add(d,1))if(['12-24','12-31'].includes(d.slice(5)))l.push(d);return l}   // Nochebuena y Nochevieja, solo por la mañana
// El domingo, salvo que sea víspera de algún examen; entonces, el sábado
export function semanalPropuesto(examenes){const v=new Set(examenes.map(e=>new Date(add(e.dia,-1)+'T12:00').getDay()));return[0,6].find(d=>!v.has(d))??null}

/* ---------- Lo guardado ---------- */
export const baseEst=()=>({cursos:{},plan:{franjas:[{de:570,a:810},{de:960,a:1200}],max:240,ses:50,libres:null,mananas:null,nada:[],hasta:'',semanal:-1,no:[],donde:''},ses:{},reg:[],ex:{}});
export function limpiaEst(o){
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},l=x=>Array.isArray(x)?x.filter(i=>i&&typeof i==='object'):[],t=(x,n=200)=>typeof x==='string'?x.slice(0,n):'',n=(v,a,b,d=0)=>v!==''&&v!=null&&+v>=a&&+v<=b?+v:d,r=baseEst();o=obj(o);
  for(const[c,u]of Object.entries(obj(o.cursos)))if(u&&typeof u==='object'){const x={};if(t(u.n))x.n=t(u.n,80);if(t(u.l))x.l=t(u.l,160);if(n(u.color,1,8))x.color=Math.trunc(u.color);if(n(u.meta,0,100))x.meta=+u.meta;if(t(u.carpeta))x.carpeta=t(u.carpeta,1000);if(u.arch)x.arch=1;if(u.mano)x.mano=1;
    const T=l(u.temas).filter(i=>i.id&&t(i.t)).map(i=>({id:String(i.id),t:t(i.t,160),e:Math.trunc(n(i.e,0,3)),...(n(i.c,1,3)?{c:Math.trunc(i.c)}:{}),...(isDate(i.r)?{r:i.r}:{})})),N=l(u.notas).filter(i=>i.id).map(i=>({id:String(i.id),n:t(i.n,80),w:n(i.w,0,1000),v:i.v===null||i.v===undefined||i.v===''?null:n(i.v,0,10,null),...(n(i.min,0,10)?{min:+i.min}:{})}));if(T.length)x.temas=T;if(N.length)x.notas=N;r.cursos[c]=x}
  const p=obj(o.plan),f=l(p.franjas).filter(x=>x.de>=0&&x.a<=1440&&x.a>x.de).map(x=>({de:Math.trunc(x.de),a:Math.trunc(x.a)}));r.plan={franjas:f.length?f:r.plan.franjas,max:n(p.max,30,960,240),ses:[25,50,90].includes(p.ses)?p.ses:50,libres:Array.isArray(p.libres)?p.libres.filter(isDate):null,mananas:Array.isArray(p.mananas)?p.mananas.filter(isDate):null,nada:Array.isArray(p.nada)?p.nada.filter(isDate):[],hasta:isDate(p.hasta)?p.hasta:'',semanal:p.semanal===null?null:Math.trunc(n(p.semanal,-1,6,-1)),no:Array.isArray(p.no)?p.no.filter(x=>typeof x==='string'):[],donde:t(p.donde)};
  for(const[u,s]of Object.entries(obj(o.ses)))if(s&&typeof s==='object'&&t(s.c))r.ses[u]={x:t(s.x,500),c:t(s.c),k:t(s.k,20)||'aprender',t:Array.isArray(s.t)?s.t.map(String).slice(0,60):[],...(+s.i>0?{i:+s.i}:{}),...(s.f?{f:1}:{}),...(s.h===1||s.h===0?{h:s.h}:{})};
  r.reg=l(o.reg).filter(x=>x.id&&+x.ini>0&&+x.min>0).map(x=>({id:String(x.id),c:t(x.c),ini:+x.ini,min:lim(Math.round(+x.min),1,1440),...(t(x.t)?{t:t(x.t)}:{}),...(t(x.q)?{q:t(x.q,300)}:{}),...(t(x.s,500)?{s:t(x.s,500)}:{})}));
  for(const[u,x]of Object.entries(obj(o.ex)))if(x&&typeof x==='object')r.ex[u]={...(n(x.dif,0,2,-1)>=0?{dif:Math.trunc(x.dif)}:{}),...(n(x.min,30,6000)?{min:+x.min}:{}),...(x.no?{no:1}:{})};
  return r}
