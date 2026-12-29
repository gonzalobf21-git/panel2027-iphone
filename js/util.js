// Fechas, números y textos. Sin estado.
export const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const DIA=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
export const INI=['D','L','M','X','J','V','S'];
export const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
export const pad=n=>String(n).padStart(2,'0');
export const nf=n=>n.toLocaleString('es',{maximumFractionDigits:1,useGrouping:'always'});
export const lim=(v,a,b)=>Math.min(b,Math.max(a,v));

/* Fechas locales, como texto AAAA-MM-DD */
export const str=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const dt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
export const add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return str(d)};
export const today=()=>str(new Date());
export const diff=(a,b)=>Math.round((dt(b)-dt(a))/864e5);
export const dow=s=>dt(s).getDay();
export const monday=s=>add(s,-((dow(s)+6)%7));
export const long=s=>dt(s).getDate()+' de '+MES[dt(s).getMonth()];
export const short=s=>cap(DIA[dow(s)]).slice(0,3)+' '+dt(s).getDate();
export const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&str(dt(s))===s;
export const isTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
export const hhmm=m=>{m=lim(Math.round(m),0,1439);return pad(Math.floor(m/60))+':'+pad(m%60)};
export const nowM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
export const dur=m=>m<60?m+' min':(Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''));
export const num=v=>{const n=parseFloat(String(v).trim().replace(',','.'));return isFinite(n)?n:NaN};
export const kg1=n=>n.toLocaleString('es',{minimumFractionDigits:1,maximumFractionDigits:1});
export const ent=n=>Math.round(n).toLocaleString('es',{useGrouping:'always'});
export const flat=s=>[...s].map(c=>{const n=c.normalize('NFD')[0].toLowerCase();return n.length===c.length?n:c}).join('');
export const signed=(n,u=' kg')=>(n>0?'+':n<0?'−':'')+nf(Math.abs(Math.round(n*100)/100))+u;
// «jue, 24 dic»
export const corta=s=>DIA[dow(s)].slice(0,3)+', '+dt(s).getDate()+' '+MES[dt(s).getMonth()].slice(0,3);
export const larga=s=>cap(DIA[dow(s)])+', '+long(s);
export const pl=(n,a,b=a+'s')=>n+' '+(n===1?a:b);
