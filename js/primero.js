// Primer uso: cuatro pasos que se pueden saltar y, si se prefiere mirar antes, datos de ejemplo que se quitan de un clic.
import {$,esc,uid,cap,pl,today} from './util.js';
import {S,setS,clean,base} from './datos.js';
import {A,F,commit,toast,abrirDlg,dlg,banda,prefs,preguntar,SECCIONES} from './nucleo.js';
import {btn,seg,campo,casilla,interruptor,ic} from './comp.js';
import {paso,calendarios,calListo,ponEjemplo,quitaEjemplo} from './calendario.js';
import {anio} from './anio.js';
import {limpiaAim,entiende} from './anio-datos.js';
import {ejemplo,propio} from './ejemplo.js';
const PARA={semana:'Clases, citas y planes, junto a los del iPhone',estudios:'Exámenes, horas y un plan que cabe en tus huecos',anio:'Objetivos, hábitos y cómo va tu año',cuerpo:'Comidas, peso, sueño y movimiento',mapas:'Ideas en ramas que luego pasan a tareas',notas:'Apuntes y listas, con etiquetas y papelera'};
const HABS=['Moverme 30 minutos','Leer antes de dormir','Sin móvil después de las 22','Planificar mañana','Beber más agua','Estudiar una hora'];
let P=null,espera=false;
const PASOS=[
  ()=>`<h2>Este es tu panel</h2><p class="sec">Tu día, tu semana y tu año en un solo sitio. Todo se queda en este PC.</p>${campo('Cómo quieres que te llame',`<input id="hola-n" maxlength="40" autocomplete="off" value="${esc(P.n)}" autofocus>`)}<div class="campo"><span>Aspecto</span>${seg('pritema',[['light','Claro'],['dark','Oscuro'],['system','El de Windows']],prefs.tema,'Aspecto')}</div>
    <div class="fila alta"><span class="g">¿Prefieres mirar antes?<span class="ter" style="display:block">Con datos de ejemplo, que se quitan de un clic.</span></span>${btn('Ver un ejemplo',{t:'p',act:'priver'})}</div><div class="fila alta"><span class="g">¿Vienes de otro PC?<span class="ter" style="display:block">Trae lo que tenías con una copia exportada.</span></span>${btn('Traer mi copia',{t:'p',act:'importar'})}</div>`,
  ()=>`<h2>¿Qué quieres tener a mano?</h2><p class="sec">Apaga lo que no vayas a usar. Nada se borra, y se cambia cuando quieras en Ajustes.</p><div>${SECCIONES.filter(([k])=>k!=='hoy').map(([k,n,i])=>`<div class="fila alta">${ic(i,18)}<span class="g">${n||anio()}<span class="ter" style="display:block">${PARA[k]}</span></span>${interruptor(!S.menu.oculto.includes(k),'prisec',k,n||String(anio()))}</div>`).join('')}</div>`,
  ()=>{const c=calendarios().filter(c=>c.dav||c.feed);return`<h2>Tu calendario</h2><p class="sec">${c.length?`Ya tienes ${pl(c.length,'calendario conectado','calendarios conectados')}. Puedes añadir más o seguir.`:'Puedes conectarlo ahora o dejarlo para luego: la app funciona igual sin conectar nada.'}</p><div class="fila alta">${ic('cloud',18)}<span class="g">iCloud<span class="ter" style="display:block">Lo que cambies aquí sale en tu iPhone, y al revés. Hace falta una contraseña de app de Apple.</span></span>${btn('Conectar',{t:'p',act:'prical',id:'kicloud',x:{'aria-label':'Conectar iCloud'}})}</div><div class="fila alta">${ic('link',18)}<span class="g">Un enlace o un archivo<span class="ter" style="display:block">Para las clases o para Google. Los enlaces se actualizan solos.</span></span>${btn('Añadir',{t:'p',act:'prical',id:'kimportar',x:{'aria-label':'Añadir un enlace o un archivo'}})}</div>`},
  ()=>`<h2>Empieza por poco</h2><p class="sec">Dos o tres hábitos pequeños funcionan mejor que diez grandes.</p><div>${P.h.map((h,i)=>`<div class="fila">${casilla(h.on,'prihab',i,h.n)}<span class="g">${esc(h.n)}</span></div>`).join('')}</div>${campo('Otro hábito (opcional)',`<input id="pri-h" maxlength="60" autocomplete="off" value="${esc(P.otro)}">`)}${campo(`Un objetivo para ${anio()} (opcional)`,`<input id="pri-o" maxlength="120" autocomplete="off" value="${esc(P.obj)}" placeholder="Leer 12 libros">`)}<p class="ter">Si pones una cantidad, verás a qué ritmo vas y cuándo llegas.</p>`];
const lee=()=>{for(const[k,i]of[['n','#hola-n'],['otro','#pri-h'],['obj','#pri-o']]){const e=$(i);if(e)P[k]=e.value.trim()}};
function pinta(){const i=P.i,u=i===PASOS.length-1;abrirDlg(`<form class="k-form" data-form="primero">${paso(PASOS.length,i)}${PASOS[i]()}<div class="acc">${i?btn('Atrás',{t:'fan',act:'priatras'}):''}${btn(u?'Saltar y empezar':'Saltar',{t:'fan d',act:'prisalta'})}${btn(u?'Empezar':'Siguiente',{t:'pri',tipo:'submit'})}</div></form>`)}
export function estrena(i=0){P={i,n:S.name,h:HABS.map((n,j)=>({n,on:j<2})),otro:'',obj:''};pinta()}
const fin=()=>{P=null;dlg.close();commit();$('#draft')?.focus()};
F.primero=()=>{lee();if(P.i===0)S.name=P.n;
  if(P.i===PASOS.length-1){S.habits=[...P.h.filter(h=>h.on).map(h=>h.n),...(P.otro?[cap(P.otro)]:[])].map(name=>({id:'h'+uid(),name}));const y=anio();if(P.obj)S.aims.push(limpiaAim({id:uid(),y,text:cap(P.obj),p:0,steps:[],...(y===+today().slice(0,4)?{ini:today()}:{}),...entiende(P.obj,y)}));return fin()}
  P.i++;commit();pinta()};
Object.assign(A,{
  prisalta:()=>{if(P.i===PASOS.length-1)return fin();P.i++;pinta()},priatras:()=>{lee();P.i--;pinta()},
  pritema:v=>{lee();A.tema(v);pinta();$(`[data-act=pritema][data-id=${v}]`)?.focus()},
  prisec:k=>{A.sver(k);pinta();$(`[data-act=prisec][data-id=${k}]`)?.focus()},prihab:i=>{lee();P.h[+i].on=!P.h[+i].on;pinta();$(`[data-act=prihab][data-id="${i}"]`)?.focus()},
  prical:k=>{const i=P.i,p=P;P=null;dlg.close();setTimeout(()=>{A[k]();if(!dlg.open)return;P=p;P.i=i;espera=true},60)},
  priver:()=>{lee();const x=ejemplo(today(),P.n);P=null;dlg.close();setS(clean(x.panel));commit();avisa();const t=setInterval(()=>{if(!calListo())return;clearInterval(t);if(S.ejemplo)ponEjemplo(x.eventos)},80)},
  ejemplofuera:async()=>{const{l,n,dias,est}=propio(S);let queda=false;if(n){const r=await preguntar(`Mientras mirabas el ejemplo has añadido ${pl(n,'cosa tuya','cosas tuyas')}. ¿Qué hago con ${n===1?'ella':'ellas'}?`,'Conservar lo mío',{otra:'Quitar todo'});if(!r)return;queda=r!=='otra'}
    const b=base(),o={...b,name:S.name,menu:S.menu,hoy:S.hoy,goals:S.goals};if(queda){for(const k in l)if(k!=='map')o[k]=k==='habits'?[...b.habits,...l[k]]:l[k];o.map={...b.map,kids:[...b.map.kids,...l.map]};o.days=dias;o.est=est}
    setS(clean(o));quitaEjemplo();commit();avisa();toast('Datos de ejemplo quitados. Ahora sí, empieza lo tuyo.');estrena(0)}});
// Cerrar el paseo con Esc también vale: no vuelve a salir. Si se ha ido a conectar un calendario, al terminar se sigue por donde iba
dlg.addEventListener('close',()=>{if(!P)return;if(espera){espera=false;setTimeout(()=>{if(P&&!dlg.open)pinta()},150)}else setTimeout(()=>{if(P&&!dlg.open){P=null;commit()}},0)});
export const avisa=()=>banda('ejemplo',S.ejemplo?'Estás mirando datos de ejemplo, que no salen de este PC. <button type="button" class="enl" data-act="ejemplofuera">Quitarlos y empezar</button>':'',{i:'info',fija:true});
