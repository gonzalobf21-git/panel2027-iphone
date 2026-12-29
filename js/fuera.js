// Lo que se ve fuera de la ventana: bandeja, barra de tareas y widget. Se manda al proceso principal cuando cambia, y de allí llegan las órdenes.
import {S,day} from './datos.js';
import {A,tras} from './nucleo.js';
import {queEstudia,empezar,pulso,activas} from './enfoque.js';
import {examenes,curso,deTipo} from './estudios.js';
import {sesiones,calListo,viene} from './calendario.js';
import {$,hhmm,today} from './util.js';
import {propuesto,interpreta,crea} from './crear.js';
// Captura rápida: su ventanita comparte proceso con el panel, que es quien interpreta y guarda
window.paraCapta={propuesto,interpreta,crea};export const preparaCaptura=()=>{if(!api.visor)window.open('captura.html','captura')};
const api=window.api,hm=t=>{const d=new Date(t);return hhmm(d.getHours()*60+d.getMinutes())};let antes='',antesA='';
// Para los avisos: lo que viene y cómo va el día
function cuentaAvisos(){if(!api.avisos?.viene)return;const d=today(),x={cosas:viene(),dia:{d,hab:S.habits.filter(h=>!day(d).h[h.id]).map(h=>h.name),cierre:!!day(d).cierre}},j=JSON.stringify(x);if(j!==antesA){antesA=j;api.avisos.viene(x)}}
export function cuenta(){if(!api.estudio||!calListo())return;cuentaAvisos();const r=S.run,t=Date.now(),s=sesiones().find(s=>s.h==null&&s.fin>t&&s.ini<t+864e5);
  const x={marcha:r?{que:queEstudia(r),len:r.len,ini:r.ini,end:r.end,left:r.left??null,hecho:r.hecho||0,des:!!r.des}:null,cursos:activas().slice(0,12).map(a=>({c:a.cod,n:a.n})),
    sig:s?{s:s.uid,txt:`${curso(s.c)?.n||s.c}: ${(deTipo[s.k]||'estudiar').toLowerCase()}, ${new Date(s.ini).getDate()===new Date(t).getDate()?'':'mañana '}${hm(s.ini)}`}:null,
    examenes:examenes().slice(0,4).map(e=>({n:e.a.n,ini:e.ini}))},j=JSON.stringify(x);if(j!==antes){antes=j;api.estudio(x)}}
tras.push(cuenta);let espera;addEventListener('calendario',()=>{clearTimeout(espera);espera=setTimeout(cuenta,300)});
const ORDEN={pausa:()=>A.fpause(),termina:()=>A.fstop(),pulso:()=>pulso(),empieza:x=>x.s?A.essesion(x.s):empezar({c:x.c||''}),estudiar:()=>A.crono(),estudios:()=>A.view('estudios'),descansa:x=>empezar({len:+x.n||10,des:1}),cuenta,
  evento:x=>window.calVer(x.id,x.ini),buscar:()=>A.buscar(),hoy:()=>A.view('hoy'),cierre:()=>{if(document.querySelector('dialog[open]'))return;A.view('hoy');A.cerrar()},hecho:()=>{const q=$('#cro-q');if(q)q.focus();else if(!document.querySelector('dialog[open]'))A.esver2(S.est.reg.at(-1)?.c||'')}};
api.alOrdenar?.(x=>{if(Object.hasOwn(ORDEN,x.o))ORDEN[x.o](x)});
