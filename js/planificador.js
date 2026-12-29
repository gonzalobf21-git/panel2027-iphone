// Reparte el estudio hasta cada examen. Puro y determinista: todo entra por parámetros, sin reloj ni azar. Pruebas: tests/planificador.test.js
// Entrada: {ahora, examenes:[{id,c,ini,fin,min,hechas,sim,temas:[{id,e}]}], otros:[{ini,fin}] (exámenes que no se planifican), ocupado:[{ini,fin}], franjas:[{de,a}] (minutos del día), max (min al día), sesion:{trabajo,pausa}, libres:['AAAA-MM-DD'], semanal:0-6|null, mananas:[fechas], nada:[vísperas libres del todo], fijas:[{x,c,k,ini,fin}], margen}
// Salida: {sesiones:[{x,c,k,ini,fin,t:[temas]}], resumen:{id:{pide,hay,falta}}, falta, avisos:[{t,x,…}]}   (todo en minutos)
// Si no se puede todo, manda este orden: 1, nunca encima de un evento ni antes de las 17:00 el día de un examen; 2, la víspera y el simulacro; 3, el máximo al día; 4, el reparto: los días antes de un examen, al menos el 60 % es suyo, y dos asignaturas al día, tres si pasa de 3 h.
export const TIPOS={aprender:'Aprender',repasar:'Repasar',practicar:'Practicar',simulacro:'Simulacro',vispera:'Víspera'};
const M=6e4,p2=n=>String(n).padStart(2,'0');
export const clave=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const dia0=(t,n=0)=>{const d=new Date(t);return +new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)},minuto=(t0,m)=>{const d=new Date(t0);return +new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,m)},entre=(a,b)=>Math.round((b-a)/864e5),suma=l=>l.reduce((s,x)=>s+(x.fin-x.ini)/M,0);
export const LIGERA=120,CORTO=90;                     // la víspera y la tarde de un examen, dos horas como mucho; si la víspera era libre, hora y media
const TRAS=17*60,NOCHE=20*60,COMER=14*60;             // el día de un examen, desde las 17:00; la víspera, hasta las 20:00; «solo por la mañana», hasta las 14:00
const CERCA=4,PARTE=.6,SIM=60,SEGUIDAS=60*M;          // «cerca» de un examen: los tres días antes de la víspera. Un simulacro, una hora al menos. Dos sesiones van «seguidas» si las separa menos de una hora

// Lo libre de un día: franjas menos lo ocupado con su margen
function resta(l,a,b){const r=[];for(const[x,y]of l){if(b<=x||a>=y){r.push([x,y]);continue}if(a>x)r.push([x,a]);if(b<y)r.push([b,y])}return r}
export function huecos(t0,{franjas,ocupado,margen=15,desde=0}){
  let l=[];for(const f of [...franjas].sort((a,b)=>a.de-b.de)){const a=minuto(t0,f.de),b=minuto(t0,f.a),u=l.at(-1);if(b<=a)continue;if(u&&a<=u[1])u[1]=Math.max(u[1],b);else l.push([a,b])}
  const pri=t0-margen*M,ult=minuto(t0,1440)+margen*M;for(const o of ocupado)if(o.fin>pri&&o.ini<ult)l=resta(l,o.ini-margen*M,o.fin+margen*M);
  if(desde>t0)l=resta(l,t0-1,Math.ceil(desde/(5*M))*5*M);
  return l.filter(([a,b])=>b-a>=5*M)}

// Qué se puede hacer un día. clase: normal, manana, libre, corto (víspera en día libre), vispera o examen. sig: los exámenes que vienen, a tantos días (dist). solo: si no es null, solo se estudia para esos
export function reglaDia(t0,{examenes,otros=[],libres=[],semanal=null,mananas=[],nada=[],max=240,margen=15}){
  const d=clave(t0),hoy=[...examenes,...otros].filter(e=>dia0(e.ini)===t0),tras=examenes.filter(e=>dia0(e.ini)>t0),prox=Math.min(...tras.map(e=>dia0(e.ini))),sig=tras.filter(e=>dia0(e.ini)===prox),dist=sig.length?entre(t0,prox):1/0,visp=dist===1,libre=libres.includes(d)||semanal===new Date(t0).getDay();
  const r={d,sig,dist,visp,libre,examen:!!hoy.length,solo:visp||hoy.length?sig:null,tope:max,de:t0,a:minuto(t0,1440),clase:'normal'};
  if(mananas.includes(d)){r.a=minuto(t0,COMER);r.clase='manana'}
  if(hoy.length){r.de=Math.max(minuto(t0,TRAS),...hoy.map(e=>e.fin+margen*M));r.tope=dist>7?0:Math.min(max,LIGERA);r.clase='examen'}   // si el siguiente está lejos, esa tarde se descansa
  if(visp){r.a=Math.min(r.a,minuto(t0,NOCHE));r.tope=Math.min(max,libre?CORTO:LIGERA);r.clase=libre?'corto':hoy.length?'examen':'vispera'}
  if(libre&&(!visp||nada.includes(d))){r.tope=0;r.clase='libre'}
  return r}

export function planifica(q){
  const {ahora,ocupado=[],otros=[],franjas,max=240,sesion={trabajo:50,pausa:10},fijas=[],margen=15}=q,{trabajo,pausa}=sesion,minimo=Math.min(30,trabajo),ex=q.examenes.filter(e=>e.ini>ahora).map(e=>({...e,dia:dia0(e.ini)})).sort((a,b)=>a.ini-b.ini||(a.id<b.id?-1:1));
  const resumen={},sesiones=[],avisos=[],hechas={};for(const f of fijas)hechas[f.x]=(hechas[f.x]||0)+(f.fin-f.ini)/M;
  for(const e of ex){e.pide=e.falta=Math.max(0,Math.round(e.min-(hechas[e.id]||0)));e.sim=e.sim||fijas.some(f=>f.x===e.id&&f.k==='simulacro');resumen[e.id]={pide:e.min,hay:Math.min(e.min,Math.round(hechas[e.id]||0)),falta:0}}
  if(!ex.length)return{sesiones,resumen,falta:0,avisos};
  const todo=[...ocupado,...fijas,...ex,...otros],dias=[];
  for(let n=0,t0=dia0(ahora);t0<ex.at(-1).dia;t0=dia0(ahora,++n)){
    const g=reglaDia(t0,{...q,examenes:ex}),fin=minuto(t0,1440),puestas=fijas.filter(f=>f.ini>=t0&&f.ini<fin);let l=g.tope?huecos(t0,{franjas,ocupado:todo,margen,desde:ahora}):[];
    if(g.de>t0)l=resta(l,t0-1,g.de);if(g.a<fin)l=resta(l,g.a,fin+1);
    dias.push({t0,n,...g,l:l.filter(([a,b])=>b-a>=minimo*M),queda:Math.max(0,g.tope-suma(puestas)),ses:puestas.map(f=>({...f,fija:true}))})}
  const pon=(d,e,k,ini,min,tras=pausa)=>{const s={x:e.id,c:e.c,k,ini,fin:ini+min*M,t:[]};d.ses.push(s);d.ses.sort((a,b)=>a.ini-b.ini);sesiones.push(s);d.l=resta(d.l,ini-pausa*M,s.fin+tras*M).filter(([a,b])=>b-a>=minimo*M);d.queda=Math.max(0,d.queda-min);e.falta=Math.max(0,e.falta-min);resumen[e.id].hay+=min;return s};
  // Más de dos seguidas de la misma asignatura no; un simulacro ya vale por dos
  const seguidas=(d,e,ini,fin,peso=1)=>{const l=[...d.ses,{ini,fin,c:e.c,peso,yo:1}].sort((a,b)=>a.ini-b.ini),i=l.findIndex(s=>s.yo),p=s=>s.peso??(s.k==='simulacro'?2:1);let t=p(l[i]);for(let j=i;j>0&&l[j-1].c===e.c&&l[j].ini-l[j-1].fin<SEGUIDAS;j--)t+=p(l[j-1]);for(let j=i;j<l.length-1&&l[j+1].c===e.c&&l[j+1].ini-l[j].fin<SEGUIDAS;j++)t+=p(l[j+1]);return t<=2};
  const caben=d=>{let q=d.queda,t=0;for(const[a,b]of d.l)for(let h=(b-a)/M;h>=minimo&&q>=minimo;){const m=Math.min(trabajo,h,q);t+=m;q-=m;h-=m+pausa}return t};
  const otra=(d,e,m)=>{const s=new Set(d.ses.map(x=>x.c));return s.has(e.c)||s.size<2||s.size===2&&suma(d.ses)+m>180},de=(d,l)=>suma(d.ses.filter(s=>l.some(e=>e.c===s.c)));   // ¿cabe otra asignatura ese día? Minutos del día para unos exámenes
  const suyo=(d,e)=>d.sig.includes(e)&&(!!d.solo||d.dist<=CERCA),vale=(d,e)=>!d.visp&&d.t0<dia0(e.ini,-1)&&(!d.solo||d.solo.includes(e));
  const sinTocar=e=>trabajo*dias.filter(x=>vale(x,e)&&suyo(x,e)&&!de(x,[e])&&caben(x)>=minimo).length;   // con pocas horas, la víspera deja una sesión para cada uno de los días de antes

  // 1. Lo que tiene su día. El simulacro, dos o tres días antes y de dos a tres horas; si no hay sitio, antes o más corto, y solo en último caso por encima del máximo
  const opciones=e=>{if(e.sim||e.falta<SIM)return[];const r=[],quiero=e.falta>=180?Math.min(180,Math.max(120,Math.round(e.falta/45)*15)):Math.max(SIM,Math.floor((e.falta-60)/15)*15);
    for(let n=2;n<=7;n++){const d=dias.find(x=>x.t0===dia0(e.ini,-n));if(!d||!vale(d,e))continue;const ajeno=!d.solo&&d.dist<=CERCA&&!d.sig.includes(e),cabe=suma(d.ses)+caben(d);
      for(const[a,b]of d.l)for(const tope of new Set([quiero,...(ajeno?[Math.max(SIM,Math.floor(cabe*(1-PARTE)/15)*15)]:[])])){let m=Math.floor(Math.min(tope,(b-a)/M,d.queda)/15)*15,pasa=false;if(m<SIM){if((b-a)/M<SIM||d.examen)continue;m=SIM;pasa=true}
        if(!seguidas(d,e,a,a+m*M,2))continue;const junto=d.ses.some(s=>s.k==='simulacro'&&s.ini-(a+m*M)<SEGUIDAS&&a-s.fin<SEGUIDAS),pronto=a<minuto(d.t0,COMER);
        r.push({d,a,m,n,pasa,p:[,,.5,0,2,3,4,5][n]+(m<120?Math.max(0,Math.min(quiero,120)-m)/15:(quiero-m)/150)+(d.examen?3:0)+(ajeno?2+(m>cabe*(1-PARTE)?3:0)+(pronto?.6:0):pronto?0:.3)+(d.ses.some(s=>s.k==='simulacro')?junto?4:1:0)+(otra(d,e,m)?0:6)+(pasa?20:0)})}}
    return r.sort((x,y)=>x.p-y.p||x.d.t0-y.d.t0||x.a-y.a)};
  for(let quedan=[...ex];quedan.length;){const l=quedan.map(e=>[e,opciones(e)]).filter(x=>x[1].length).sort((a,b)=>new Set(a[1].map(o=>o.d)).size-new Set(b[1].map(o=>o.d)).size||a[0].ini-b[0].ini);if(!l.length)break;   // primero, el que menos días tiene para elegir
    const[e,[o]]=l[0];pon(o.d,e,'simulacro',o.a,o.m,Math.max(30,pausa));e.sim=true;if(o.m<120&&e.pide>=180)avisos.push({t:'corto',x:e.id,m:o.m});if(o.n>3)avisos.push({t:'antes',x:e.id,n:o.n});if(o.pasa)avisos.push({t:'max',x:e.id,d:o.d.d});quedan=quedan.filter(x=>x!==e)}
  for(const e of ex)if(!e.sim&&e.pide>=SIM&&dia0(e.ini,-1)>dia0(ahora))avisos.push({t:'simulacro',x:e.id});
  // La víspera, corta y por la tarde si se puede
  for(const d of dias){if(!d.visp||!d.tope)continue;const l=d.sig.filter(e=>e.falta>=minimo),tarde=minuto(d.t0,15*60);
    l.forEach((e,i)=>{let da=Math.min(Math.floor(d.queda/(l.length-i)),e.falta,Math.max(trabajo,e.falta-sinTocar(e))),n=0;for(let v=0;v<8&&da>=minimo;v++){let puesto=false;for(const[a,b]of[...d.l.filter(h=>h[0]>=tarde),...d.l.filter(h=>h[0]<tarde)]){const m=Math.floor(Math.min(trabajo,da,(b-a)/M)/5)*5;if(m>=minimo&&seguidas(d,e,a,a+m*M)){pon(d,e,'vispera',a,m);da-=m;n++;puesto=true;break}}if(!puesto)break}
      if(!n&&!de(d,[e]))avisos.push({t:'vispera',x:e.id})})}

  // 2. El resto, día a día. Cada examen se guarda horas para sus días de antes; lo demás se reparte según lo que falta y el sitio que queda, y si sobra tiempo no se llena el día: se espacia
  // paso 0: con ese ritmo; 1: llena lo que quede sin tocar lo guardado; 2: cede el reparto
  let resto=0;const llena=(d,paso)=>{const suelta=paso===2;if(d.visp||!d.l.length||d.queda<minimo)return;
    const cap=dias.map(x=>x.n<=d.n||x.visp?0:caben(x)),hoy=caben(d),ajeno=!d.solo&&d.dist<=CERCA,W=new Map(),cupo=new Map();let quiere=0,lleno=paso>0;
    // Qué parte de las horas libres hace falta para llegar a cada examen o a alguno de los que le siguen. Si aprieta, los días de antes se llenan y hay que guardarles más; si sobra, basta con una sesión al día
    const carga=e=>{let s=hoy,p=0;for(const x of dias)if(x.n>d.n&&x.t0<dia0(e.ini,-1))s+=cap[x.n];for(const o of ex)if(o.dia<=e.dia)p+=o.falta;return p/Math.max(1,s)},ap=ex.map(e=>e.dia>d.t0?carga(e):0);for(let i=ex.length-2;i>=0;i--)ap[i]=Math.max(ap[i],ap[i+1]);if(ap.some(x=>x>=.8))lleno=true;
    for(const[i,e]of ex.entries()){if(e.falta<minimo||!vale(d,e))continue;let mio=0,fuera=0,guarda=0;const aprieta=Math.min(1,Math.max(0,(ap[i]-.6)/.35));
      for(const x of dias){if(x.n<=d.n||!cap[x.n]||!vale(x,e))continue;if(suyo(x,e)){mio+=cap[x.n];guarda+=x.solo?cap[x.n]*aprieta:Math.min(cap[x.n],Math.max(0,Math.max(trabajo,.625*aprieta*(cap[x.n]+suma(x.ses)))-de(x,[e])))}else fuera+=x.dist<=CERCA?cap[x.n]*.375:cap[x.n]}
      const mia=suyo(d,e),va=ajeno&&!mia?hoy*.375:hoy,f=mia?d.solo?e.falta:e.falta*hoy/(hoy+mio):e.falta-Math.min(e.falta,guarda);if(!suelta&&f<minimo)continue;const w=suelta?e.falta/(hoy+mio+fuera):mia?Math.min(1,e.falta/(hoy+mio)):f/(va+fuera);W.set(e,w);cupo.set(e,suelta?e.falta:f);quiere+=Math.min(1,w)*va}
    const meta=lleno?1/0:Math.min(hoy,1.15*quiere+(ajeno?0:resto)),quedan=ex.filter(e=>e.dia>d.t0);let t=0,puesto=0;const veces=new Map();
    for(let v=0;v<120;v++){const h=d.l.map(([a,b])=>[Math.max(a,t),b]).find(([a,b])=>b-a>=minimo*M);if(!h||d.queda<minimo)break;
      if(h[1]-h[0]<Math.min(trabajo,d.queda)*M&&caben({...d,l:d.l.filter(x=>x[0]>=h[1])})>=d.queda-15){t=h[1];continue}   // un hueco corto se salta si lo de hoy cabe mejor después
      const mide=e=>{const m=Math.floor(Math.min(trabajo,(h[1]-h[0])/M,d.queda)/5)*5;return e.falta<m?Math.max(minimo,Math.ceil(e.falta/5)*5):m},ult=d.ses.filter(s=>s.fin<=h[0]).at(-1);
      const l=[...W.keys()].filter(e=>e.falta>=minimo&&cupo.get(e)>=minimo&&otra(d,e,mide(e))&&(suelta||!ajeno||d.sig.includes(e)||(suma(d.ses)-de(d,d.sig)+mide(e))*PARTE<=de(d,d.sig)*(1-PARTE)+1e-6));if(!l.length)break;
      const peso=e=>{const n=veces.get(e)||0,antes=dias.slice(0,d.n).findLast(x=>x.ses.some(s=>s.c===e.c));return W.get(e)*(ult?.c===e.c&&n===1?2.5:n>1?.5:1)*(!n&&new Set(d.ses.map(s=>s.c)).size===2?.5:1)*(antes&&d.n-antes.n>2?1.25:1)*(suyo(d,e)?2:1)*(1+5/(1+quedan.indexOf(e)))*(!puesto&&e===quedan[0]?1.5:1)};
      const e=l.sort((a,b)=>peso(b)-peso(a)||a.ini-b.ini||(a.id<b.id?-1:1)).find(x=>seguidas(d,x,h[0],h[0]+mide(x)*M));if(!e){t=Math.max(h[0]+5*M,ult?ult.fin+SEGUIDAS:0);continue}   // toca descansar de esa asignatura
      const m=mide(e);if(puesto+m/2>meta)break;pon(d,e,'',h[0],m);puesto+=m;cupo.set(e,cupo.get(e)-m);veces.set(e,(veces.get(e)||0)+1)}
    if(!paso)resto=lleno?0:Math.max(-trabajo,Math.min(2*trabajo,meta-puesto))};
  for(const paso of[0,1,2])if(ex.some(e=>e.falta>=minimo))for(const d of dias)llena(d,paso);
  for(const e of ex){const l=dias.filter(d=>d.dist<=CERCA&&d.sig.includes(e)),mio=l.reduce((a,d)=>a+de(d,d.sig),0),tot=l.reduce((a,d)=>a+suma(d.ses),0);if(mio<PARTE*tot-1e-6&&l.some(d=>d.ses.some(s=>!s.fija&&!d.sig.some(x=>x.c===s.c))))avisos.push({t:'reparto',x:e.id,todas:e.falta<minimo})}

  // 3. Para qué es cada una, por orden: aprender primero; repaso al día siguiente o al otro, y otra vez entre cuatro y siete días después; practicar al final. Después del simulacro ya no se empieza nada nuevo
  sesiones.sort((a,b)=>a.ini-b.ini);const nDia=s=>entre(dias[0].t0,dia0(s.ini));
  for(const e of ex){const l=sesiones.filter(s=>s.x===e.id&&!s.k),p=(e.temas||[]).filter(x=>(x.e||0)<2).map(x=>x.id),sim=[...sesiones,...fijas].find(s=>s.x===e.id&&s.k==='simulacro')?.ini??1/0,ya=(e.hechas||0)/trabajo,mitad=Math.max(1,Math.floor(l.length/2)),nuevo=e.temas?.length?Math.min(p.length,mitad):ya?Math.max(0,Math.floor((l.length-ya)/2)):mitad,repasos=Math.max(1,Math.round(l.length*.3)),uni=[];let n=0,nr=0,dia=-1,rep=false;   // la mitad para aprender, un tercio como mucho para repasar y el resto para practicar
    for(const s of l){const T=nDia(s);if(T!==dia){dia=T;rep=false}const debe=uni.some(u=>!u.r1&&T>=u.n+2),otraVez=uni.some(u=>u.r1&&!u.r2&&T>=u.n+4),falta=n<nuevo&&(s.ini<sim||!n);
      if(!rep&&nr<repasos&&(debe||otraVez&&(!falta||uni.some(u=>u.r1&&!u.r2&&T>=u.n+6))))s.k='repasar';else if(falta)s.k='aprender';else s.k=!rep&&nr<repasos&&uni.some(u=>!u.r1&&T>u.n)?'repasar':'practicar';
      if(s.k==='aprender'){n++;uni.push({n:T,s})}if(s.k==='repasar'){rep=true;nr++;s.de=uni.filter(u=>!u.r1&&T>u.n||u.r1&&!u.r2&&T>=u.n+4).map(u=>{if(!u.r1)u.r1=T;else u.r2=T;return u.s})}}
    // Los temas, en orden: se reparten entre las sesiones de aprender, y cada repaso lleva los de lo que repasa
    const a=l.filter(s=>s.k==='aprender'),k=a.length;if(p.length&&k){if(p.length>=k)p.forEach((id,i)=>a[Math.floor(i*k/p.length)].t.push(id));else a.forEach((s,i)=>s.t.push(p[Math.floor(i*p.length/k)]))}
    for(const s of l)if(s.de){s.t=[...new Set(s.de.flatMap(x=>x.t))];delete s.de}}
  let falta=0;for(const e of ex){resumen[e.id].falta=e.falta<minimo?0:e.falta;falta+=resumen[e.id].falta}
  return{sesiones,resumen,falta,avisos}}

// Si no cabe todo: tres salidas, cada una con lo que quedaría sin sitio
export function salidas(d){
  const r=planifica(d);if(!r.falta)return null;let max=null,libre=null;
  for(let m=d.max+30;m<=480;m+=30){const f=planifica({...d,max:m}).falta;if(!max||f<max.falta)max={max:m,falta:f};if(!f)break}
  const fin=Math.max(...d.examenes.map(e=>e.ini)),dias=[];for(let n=0,t=dia0(d.ahora);t<fin;t=dia0(d.ahora,++n))if(d.libres?.includes(clave(t))||d.semanal===new Date(t).getDay())dias.push(clave(t));
  const antes=x=>{const t=+new Date(x+'T00:00');return d.examenes.some(e=>{const n=entre(t,dia0(e.ini));return n===2||n===3})?0:1};   // a igualdad, el que cae justo antes de un examen
  for(const x of dias){const s=abre(d,x),f=planifica(s).falta;if(!libre||f<libre.falta||f===libre.falta&&antes(x)<antes(libre.dia))libre={dia:x,falta:f}}
  return{falta:r.falta,max:max&&max.falta<r.falta?max:null,libre:libre&&libre.falta<r.falta?libre:null,recorte:Object.fromEntries(Object.entries(r.resumen).filter(([,x])=>x.falta).map(([k,x])=>[k,x.hay]))}}
// Usar un día que estaba libre. El libre de cada semana pasa a lista de fechas para poder quitar solo uno
export function abre(d,x){const l=new Set(d.libres||[]);if(d.semanal!=null){const fin=Math.max(...d.examenes.map(e=>e.ini));for(let n=0,t=dia0(d.ahora);t<fin;t=dia0(d.ahora,++n))if(new Date(t).getDay()===d.semanal)l.add(clave(t))}l.delete(x);return{...d,libres:[...l].sort(),nada:(d.nada||[]).filter(y=>y!==x),semanal:null}}

// Una sesión movida a mano: qué lo impide, o ''
export function choca(s,{ahora,ocupado,examenes,otras=[],max=240}){
  const toca=l=>l.some(o=>o.ini<s.fin&&o.fin>s.ini),e=examenes.find(x=>x.id===s.x),t0=dia0(s.ini);
  if(s.ini<ahora)return'pasado';if(e&&s.ini>=dia0(e.ini))return'examen';if(examenes.some(x=>dia0(x.ini)===t0&&s.ini<x.fin))return'manana';if(toca(ocupado)||toca(examenes))return'evento';if(toca(otras))return'sesion';
  return otras.filter(o=>dia0(o.ini)===t0).reduce((t,o)=>t+(o.fin-o.ini)/M,0)+(s.fin-s.ini)/M>max?'max':''}
