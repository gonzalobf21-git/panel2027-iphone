// Entiende frases como «dentista mar 16h». Admite las variantes de España y de América.
import {MES,flat,cap,pad,hhmm,today,add,dow,isDate,nowM} from './util.js';
export const DW={dom:0,lun:1,mar:2,mie:3,jue:4,vie:5,sab:6},MW=MES.map(flat);
export function parse(raw,def){
  let s=raw.trim().normalize('NFC'),f=flat(s),date=null,start=null,len=null,rep='',days=[],m;
  const cut=(re,fn)=>{const m=re.exec(f);if(!m||fn(m)===false)return false;s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length);f=flat(s);return true};
  const hr=(h,mi,ap,part)=>{let n=+h;if(n>23||+mi>59)return null;
    if(ap==='pm'||part==='tarde'||part==='noche'){if(n<12)n+=12}else if(ap==='am'||part==='manana'){if(n===12)n=0}
    else if(n>0&&n<7&&h[0]!=='0')n+=12;
    return n*60+(+mi||0)};
  const now=today();
  cut(/\b(?:por|durante)\s+(?:(\d+)\s*(?:minutos?|mins?|m)|(\d+)(?:[.,](\d))?\s*(?:horas?|hs?)(\s+y\s+media)?|(media\s+hora)|una\s+hora)\b/,m=>{len=m[1]?+m[1]:m[2]?+m[2]*60+(m[3]?+m[3]*6:0)+(m[4]?30:0):m[5]?30:60;if(!len)return false});
  cut(/\b(?:todos\s+los\s+dias|cada\s+dia|diariamente|a\s+diario)\b/,()=>{rep='daily'});
  cut(/\b(?:de\s+)?(?:lunes|lun)\s+a\s+(?:viernes|vie)\b|\b(?:los\s+)?dias\s+de\s+semana\b/,()=>{rep='weekdays'});
  let part=null;
  if(m=/\b(?:de|por|a)\s+la\s+(manana|tarde|noche)\b/.exec(f))part=m[1];
  cut(/\bde\s+(\d{1,2})(?::(\d\d))?\s*(am|pm|hs?)?\s+a\s+(\d{1,2})(?::(\d\d))?\s*(am|pm|hs?)?\b/,m=>{
    const b=hr(m[4],m[5],m[6],part);let a=hr(m[1],m[2],m[3]||(/am|pm/.test(m[6]||'')&&+m[1]<+m[4]?m[6]:''),part);
    if(a==null||b==null)return false;if(a>=b&&a>=720)a-=720;if(b<=a)return false;start=a;len=b-a});
  start==null&&cut(/\b(?:a\s+las?\s+)?(\d{1,2})[:h](\d\d)\s*(am|pm|hs?)?\b/,m=>(start=hr(m[1],m[2],m[3],part))==null?false:0);
  start==null&&cut(/\b(?:a\s+las?\s+)?(\d{1,2})\s*(am|pm|hs|h)\b/,m=>(start=hr(m[1],0,m[2],part))==null?false:0);
  start==null&&cut(/\ba\s+las?\s+(\d{1,2})(?:\s+y\s+(media|cuarto))?\b/,m=>(start=hr(m[1],m[2]==='media'?30:m[2]?15:0,'',part))==null?false:0);
  start==null&&cut(/\b(?:al\s+)?mediodia\b/,()=>{start=720});
  if(start!=null)cut(/\b(?:de|por|a)\s+la\s+(manana|tarde|noche)\b/,()=>{});
  cut(/\bpasado\s+manana\b/,()=>{date=add(now,2)});
  date||cut(/(?<!\bla\s)\bmanana\b/,()=>{date=add(now,1)});
  date||cut(/\bhoy\b/,()=>{date=now});
  const put=(d,mo,y)=>{const yy=y?(y<100?2000+ +y:+y):+now.slice(0,4);let x=`${yy}-${pad(mo)}-${pad(d)}`;if(!isDate(x))return false;if(!y&&x<now)x=(yy+1)+x.slice(4);date=x};
  date||cut(new RegExp('\\b(?:el\\s+)?(\\d{1,2})\\s+de\\s+('+MW.join('|')+'|setiembre)(?:\\s+del?\\s+(\\d{4}))?\\b'),m=>put(m[1],(m[2]==='setiembre'?8:MW.indexOf(m[2]))+1,m[3]));
  date||cut(/\b(?:el\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d\d))?\b/,m=>put(m[1],m[2],m[3]));
  let every=false;
  if(!date&&!rep)while(cut(/(?:\b(todos\s+los|cada|el|los|este|proximo|y)\s+)?\b(lunes|lun|martes|mar|miercoles|mie|jueves|jue|viernes|vie|sabados?|sab|domingos?|dom)\b/,m=>{
    if(m[2]==='mar'&&start==null&&!days.length&&/\b(al?|del?|el|en)\s*$/.test(f.slice(0,m.index)+(m[1]||'')))return false;
    if(/todos|cada|los/.test(m[1]||'')||/^(sabados|domingos)$/.test(m[2]))every=true;
    const w=DW[m[2].slice(0,3)];if(!days.includes(w))days.push(w)}));
  if(days.length){
    if(every||days.length>1)rep='weekly';
    let d=now;while(!days.includes(dow(d))||(d===now&&start!=null&&start<nowM()))d=add(d,1);
    date=d;if(rep!=='weekly')days=[]}
  if(date&&/\bcumple/.test(f)&&!rep)rep='yearly';
  let title=s.replace(/\s+/g,' ').replace(/\s*,[\s,]*/g,', ').trim();
  for(let p;p!==title;){p=title;title=title.replace(/[\s,;.\-]+$/,'').replace(/\s+(?:a|al|el|los|las|la|de|del|por|y|en|cada|todos)$/i,'').replace(/^(?:[\s,;.\-]+|y\s+)/i,'')}
  title=cap(title)||cap(raw.trim());
  const timed=!!(date||rep||start!=null);
  if(!date)date=start!=null&&!def&&start<nowM()&&!rep?add(now,1):def||now;
  return{timed,title,date,start:start==null?null:hhmm(start),end:start==null?null:hhmm(Math.min(1439,start+(len||60))),rep,days}}
