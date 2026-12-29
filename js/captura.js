// Ventanita de captura rápida. La abre el panel y comparte su proceso: él interpreta y guarda; aquí solo se escribe y se elige.
import {$,esc} from './util.js';
import {ic,seg} from './comp.js';
const panel=()=>{try{return opener&&!opener.closed?opener.paraCapta:null}catch{return null}},L=[['evento','Evento'],['tarea','Tarea'],['nota','Nota']],IC={evento:'calendar-days',tarea:'circle-check',nota:'notebook-pen'},f=$('#cf');
const w=window.capta||{on:g=>g({}),visto(){},cierra:()=>close(),hecho:()=>setTimeout(()=>close(),1100),panel:()=>{opener?.focus();close()}};   // sin escritorio: la demostración en el navegador
let tipo='tarea',fijo=false,hecho=false;
f.innerHTML=`<div class="cq"><span id="ci" aria-hidden="true"></span><input id="cq" type="text" maxlength="400" spellcheck="false" placeholder="Apunta algo: dentista mar 16h" aria-label="Captura rápida. Tab cambia entre evento, tarea y nota, Intro guarda y Escape cierra" aria-describedby="ct"></div><p class="ct" id="ct" aria-live="polite"></p><div class="cp"><div id="cs"></div><span><kbd>Tab</kbd> cambia</span><span class="hueco"></span><span><kbd>Intro</kbd> guarda</span><span><kbd>Esc</kbd> cierra</span></div>`;
const q=$('#cq');
function pinta(){const t=q.value.trim(),p=panel();if(!fijo)tipo=t&&p?p.propuesto(t):'tarea';const x=t&&p?p.interpreta(tipo,t):null;
  $('#ci').innerHTML=ic(IC[tipo],20);$('#cs').innerHTML=seg('tipo',L,tipo,'Qué es');$('#ct').innerHTML=x?`<b>${esc(x.t)}</b><span>${esc(x.d)}</span>`:'<span>Con día u hora es un evento. Sin ellos, una tarea.</span>'}
function limpia(){q.value='';tipo='tarea';fijo=hecho=false;f.classList.remove('hecho');pinta()}
function guarda(){const t=q.value.trim(),p=panel();if(!t||hecho)return;if(!p)return w.panel();const r=p.crea(tipo,t);if(!r){limpia();return w.panel()}   // falta el día o no hay calendario: se acaba en el panel
  hecho=true;f.classList.add('hecho');$('#ct').innerHTML=`${ic('check',16)}<b>${esc(r)}</b>`;w.hecho();setTimeout(()=>{if(hecho)limpia()},1300)}
const elige=k=>{if(hecho)return;tipo=k;fijo=true;pinta();q.focus()};
q.addEventListener('input',pinta);f.addEventListener('submit',e=>{e.preventDefault();guarda()});f.addEventListener('click',e=>{const b=e.target.closest('[data-act=tipo]');if(b)elige(b.dataset.id)});
addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Escape'){e.preventDefault();limpia();w.cierra()}else if(e.key==='Tab'){e.preventDefault();const i=L.findIndex(x=>x[0]===tipo);elige(L[(i+(e.shiftKey?2:1))%3][0])}});
// Si se cerró al ir a otra ventana, lo escrito sigue ahí
w.on(({tipo:t})=>{if(hecho)limpia();try{const a=opener.document.documentElement,b=document.documentElement;b.style.cssText=a.style.cssText;b.dataset.anim=a.dataset.anim||''}catch{}   // mismo tamaño de texto que el panel
  if(t){tipo=t;fijo=true}pinta();q.focus();q.select();requestAnimationFrame(()=>requestAnimationFrame(()=>w.visto()))});
pinta();
