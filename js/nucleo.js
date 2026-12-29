// Dibujo, avisos, diálogos y reparto de eventos. Cada pantalla registra aquí lo suyo.
import {$,$$,esc,today,add,lim} from './util.js';
import {S,setS,st,save,clean} from './datos.js';
import {ic} from './iconos.js';
export const V={},A={},F={},I={},C={};   // vistas, acciones, formularios, entradas (input) y cambios (change)
export const tras=[];                    // se ejecuta después de cada dibujo
export const FIJAS=new Set(['semana','mapas','notas']);
export const dlg=$('#dlg'),main=$('#main'),avisos=$('#avisos');
export const prefs={tema:'dark',lateral:'',texto:100,anim:'',version:''};
const menos=matchMedia('(prefers-reduced-motion:reduce)');export const quieto={get matches(){return prefs.anim?prefs.anim==='no':menos.matches}};
export const ponAspecto=()=>{const r=document.documentElement;r.style.setProperty('--tx',prefs.texto/100);r.classList.toggle('grande',prefs.texto>100);r.dataset.anim=prefs.anim};
// Secciones del menú, en el orden elegido. El nombre del año lo pone quien las pinta
export const SECCIONES=[['hoy','Hoy','sun'],['estudios','Estudios','graduation-cap'],['anio','','target'],['cuerpo','Cuerpo','heart-pulse'],['mapas','Mapas','waypoints'],['notas','Notas','notebook-pen']];
export const secciones=todas=>{const o=S.menu.orden;return SECCIONES.map((s,i)=>[o.includes(s[0])?o.indexOf(s[0]):100+i,s]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter(s=>todas||!S.menu.oculto.includes(s[0]))};

/* ---------- Menú lateral ---------- */
// Semana puede pedir sitio: entonces el menú se pliega solo, sin cambiar lo elegido, salvo que se abra a propósito (terco)
export const hueco={pide:()=>false,terco:false};
export const elegida=()=>prefs.lateral?prefs.lateral==='plegada':innerWidth<1100;
export const plegada=()=>elegida()||st.view==='semana'&&hueco.pide();
export const ponLateral=()=>document.body.classList.toggle('plegada',plegada());

const claveDe=e=>!e||e===document.body?'':e.id?'#'+CSS.escape(e.id):e.dataset.act?`[data-act="${CSS.escape(e.dataset.act)}"]`+(e.dataset.id!=null?`[data-id="${CSS.escape(e.dataset.id)}"]`:'')+(e.dataset.on?`[data-on="${CSS.escape(e.dataset.on)}"]`:''):'';
let ultima,abajo=false,espera=false;
export const pulsado=()=>abajo;
export function draw(){
  if(abajo){espera=true;return}espera=false;   // con el botón pulsado se espera, para no perder el clic
  if(st.view==='hoy')st.sel=today();else if(st.view==='dia'&&st.sel===today())st.view='hoy';   // Hoy es siempre el día del sistema
  const a=document.activeElement,k=main.contains(a)?claveDe(a):'',pos=a&&a.matches('textarea,input:not([type]),input[type=text],input[type=search]')?a.selectionStart:null;
  const quedan=$$('#main [data-keep]').map(i=>[i.id,i.value]),y=main.scrollTop,abiertos=$$('#main details[open]').map(d=>d.id);
  ponLateral();main.className=FIJAS.has(st.view)?'fija':'';main.innerHTML=V[st.view]();
  for(const[i,v]of quedan){const e=v&&document.getElementById(i);if(e)e.value=v}
  for(const i of abiertos){const d=document.getElementById(i);if(d)d.open=true}
  main.scrollTop=ultima===st.view?y:0;
  tras.forEach(f=>f(ultima));
  if(k&&!dlg.open){const e=!main.contains(document.activeElement)&&$('#main '+k);   // si la sección ya ha puesto el foco en otro sitio, se respeta
    if(e){e.focus({preventScroll:true});if(pos!=null&&e.setSelectionRange)try{e.setSelectionRange(pos,pos)}catch{}}}
  else if(ultima&&ultima!==st.view&&!dlg.open&&(document.activeElement===document.body))main.focus({preventScroll:true});
  ultima=st.view;ocultarTip()}
export const commit=()=>{save();draw()};
addEventListener('pointerdown',()=>{abajo=true},true);
for(const n of['pointerup','pointercancel','blur','dragend'])addEventListener(n,()=>{abajo=false;setTimeout(()=>espera&&draw())},true);

/* ---------- Avisos y deshacer ---------- */
export const est={arrastrado:false,cerro:false};
let reloj;const pila=[];
export function toast(msg,deshacer,ms){
  $('.aviso-t')?.remove();clearTimeout(reloj);const t=document.createElement('div');t.className='aviso-t';t.setAttribute('role','status');const s=document.createElement('span');s.textContent=msg;t.append(s);
  if(deshacer){pila.push(deshacer);if(pila.length>30)pila.shift();const b=document.createElement('button');b.type='button';b.textContent='Deshacer';b.onclick=()=>{const i=pila.lastIndexOf(deshacer);if(i>=0)pila.splice(i,1);t.remove();deshacer()};t.append(b)}
  const abierto=$$('dialog[open]').pop();(abierto||document.body).append(t);reloj=setTimeout(()=>t.remove(),ms||(deshacer?9000:4500))}
export const apila=f=>{pila.push(f);if(pila.length>30)pila.shift()};   // un cambio pequeño: se deshace con Ctrl+Z, sin aviso
export function deshacer(){const f=pila.pop();if(!f)return toast('No hay nada que deshacer');$('.aviso-t')?.remove();f();toast('Deshecho')}
st.avisar=m=>toast(m,null,8000);
let nuevos=[],extra=[];
export const calOk=()=>!!window.calReady?.()||(toast('El calendario se cambia en la app Calendario del iPhone o en el PC.'),false);
export const calNombre=()=>window.calTarget?.()||'Calendari';
export const addEvent=p=>nuevos.push(p);
// Cambio que se puede deshacer; los eventos añadidos dentro van al calendario
export const tambien=f=>extra.push(f);   // dentro de change: otra cosa que se deshace a la vez
export function change(msg,fn){const b=JSON.stringify(S);nuevos=[];extra=[];fn();const x=extra.reverse(),u=nuevos.length?window.calAdd(nuevos):null;extra=[];commit();toast(msg+(nuevos.length?` · en ${calNombre()}`:''),()=>{u?.();setS(clean(JSON.parse(b)));x.forEach(f=>f());commit()})}

/* ---------- Diálogos ---------- */
// El nombre del diálogo es su título; si no tiene, el de su campo
const nombra=()=>{const h=dlg.querySelector('h1,h2,h3');if(h){h.id||='dlg-t';dlg.setAttribute('aria-labelledby',h.id);dlg.removeAttribute('aria-label')}else{dlg.removeAttribute('aria-labelledby');dlg.setAttribute('aria-label',dlg.querySelector('input[aria-label]')?.getAttribute('aria-label')||'Panel 2027')}};
new MutationObserver(nombra).observe(dlg,{childList:true});
export function abrirDlg(html,clase=''){const a=document.activeElement,k=dlg.open&&dlg.contains(a)&&a.dataset.id!=null?claveDe(a):'',av=dlg.querySelector('.aviso-t');dlg.className=clase;dlg.innerHTML=html;if(av)dlg.append(av);nombra();if(!dlg.open)dlg.showModal();const f=k&&dlg.querySelector(k)||dlg.querySelector('[autofocus]');if(f){f.focus();if(f.matches('input'))f.select()}}
dlg.addEventListener('mousedown',e=>{if(e.target!==dlg)return;const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()});
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.innerHTML=''});
A.close=()=>dlg.close();
// Pregunta por encima de cualquier otro diálogo: devuelve 'si', 'otra' o ''
export function preguntar(msg,si,{otra,peligro}={}){return new Promise(fin=>{const d=document.createElement('dialog');let r='';d.innerHTML=`<div class="k-form"><p>${esc(msg)}</p><div class="acc"><button type="button" class="btn fan d" data-a="0" autofocus>Cancelar</button>${otra?`<button type="button" class="btn" data-a="otra">${esc(otra)}</button>`:''}<button type="button" class="btn ${peligro?'pel':'pri'}" data-a="1">${esc(si)}</button></div></div>`;d.className='preg';document.body.append(d);d.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{r={0:'',1:'si',otra:'otra'}[b.dataset.a];d.close()});d.addEventListener('close',()=>{d.remove();fin(r)});d.showModal()})}

/* ---------- Capas flotantes ---------- */
let capa=null,capaDe=null,capaFin=null;
export function cerrarCapa(devolver=true){if(!capa)return;const d=capaDe,f=capaFin;capa.remove();capa=null;capaDe=null;capaFin=null;f?.();if(d?.isConnected){d.setAttribute('aria-expanded','false');if(devolver)d.focus({preventScroll:true})}}
// Junto a un botón, a su lado o a un punto {x,y}; se coloca sin salirse de la ventana
export function abrirCapa(html,junto,{nombre='Opciones',ancho=260,lado,arriba,alCerrar}={}){
  const mismo=capaDe&&capaDe===junto;cerrarCapa(false);if(mismo)return null;capaFin=alCerrar||null;
  capa=document.createElement('div');capa.className='capa';capa.setAttribute('role','dialog');capa.setAttribute('aria-label',nombre);capa.style.width=ancho+'px';capa.innerHTML=html;document.body.append(capa);
  const r=junto.getBoundingClientRect?junto.getBoundingClientRect():{left:junto.x+10,right:junto.x+10,top:junto.y-20,bottom:junto.y-20},w=capa.offsetWidth,h=capa.offsetHeight;
  let x=lado?r.right+8:junto.getBoundingClientRect?r.right-w:r.left,y=lado?lim(r.top,52,Math.max(52,innerHeight-h-8)):arriba?r.top-h-6:r.bottom+6+h>innerHeight-8?Math.max(48,innerHeight-h-8):r.bottom+6;if(arriba)x=r.left;if(x+w>innerWidth-8)x=lado?r.left-w-8:junto.getBoundingClientRect?innerWidth-w-8:junto.x-w-10;
  capa.style.left=lim(x,8,Math.max(8,innerWidth-w-8))+'px';capa.style.top=y+'px';
  if(junto.setAttribute){capaDe=junto;junto.setAttribute('aria-expanded','true')}
  ocultarTip();(capa.querySelector('[autofocus]')||capa.querySelector('button,input'))?.focus();return capa}
export const hayCapa=()=>capa;
document.addEventListener('pointerdown',e=>{est.cerro=false;if(capa&&!capa.contains(e.target)&&!capaDe?.contains(e.target)){est.cerro=true;cerrarCapa(false)}},true);
document.addEventListener('keydown',e=>{if(!capa||!['ArrowDown','ArrowUp'].includes(e.key)||!capa.contains(e.target)||e.target.matches('textarea,select'))return;const l=[...capa.querySelectorAll('button:not(:disabled),input,select')],i=l.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);if(l[i]){e.preventDefault();l[i].focus()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&capa&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopPropagation();cerrarCapa()}},true);

/* ---------- Descripciones emergentes, también con el teclado ---------- */
const tip=$('#tip');let tipReloj;
export const ocultarTip=()=>{clearTimeout(tipReloj);tip.hidden=true};
const cortado=e=>{const b=e.querySelector('b'),s=e.querySelector('small');return !!b&&(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+2||!!s&&(!s.offsetWidth||s.offsetTop>=e.clientHeight))};   // un evento cuyo nombre o cuya hora no caben los enseña al pasar
function ponerTip(e){const t=e.dataset.tip||(e.matches('.k-ev')&&cortado(e)?e.getAttribute('aria-label'):'');if(!t){tip.hidden=true;return}tip.replaceChildren(t);if(e.dataset.tecla){const k=document.createElement('kbd');k.textContent=e.dataset.tecla;tip.append(k)}
  tip.hidden=false;const d=$$('dialog[open]').pop();(d||document.body).append(tip);const r=e.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,m=e.closest('#lateral')?.getBoundingClientRect();
  tip.style.left=(m?m.right+6:lim(r.left+r.width/2-w/2,4,innerWidth-w-4))+'px';tip.style.top=(m?lim(r.top+r.height/2-h/2,4,innerHeight-h-4):r.bottom+h+8>innerHeight?r.top-h-6:r.bottom+6)+'px'}   // en el menú lateral sale al lado, para no tapar la opción de abajo
let andando=0;document.addEventListener('keydown',e=>{andando=/^(Tab|Arrow|Home|End|Page)/.test(e.key)?performance.now():0},true);   // el foco que vuelve solo al cerrar un menú no enseña nada
document.addEventListener('pointerover',e=>{const t=e.target.closest?.('[data-tip],.k-ev');clearTimeout(tipReloj);if(toque&&Math.hypot(e.clientX-toque.x,e.clientY-toque.y)>6)toque=null;if(!t||toque||capa&&!capa.contains(t)||e.pointerType==='touch'||abajo){tip.hidden=true;return}tipReloj=setTimeout(()=>t.isConnected&&ponerTip(t),t.closest('svg,.heat,.kbars')?60:450)});
document.addEventListener('focusin',e=>{const t=e.target.closest?.('[data-tip],.k-ev');if(t&&performance.now()-andando<150&&t.matches(':focus-visible'))ponerTip(t);else tip.hidden=true});
let toque=null;document.addEventListener('pointerdown',e=>{ocultarTip();toque={x:e.clientX,y:e.clientY}},true);   // tras pulsar no vuelve a salir hasta que el ratón se va

/* ---------- Reparto ---------- */
document.addEventListener('click',e=>{if(est.arrastrado){est.arrastrado=false;return}const b=e.target.closest('[data-act]');if(b&&!b.disabled&&A[b.dataset.act])A[b.dataset.act](b.dataset.id,b,e)});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;F[f.dataset.form]?.(f.dataset.id,f)});
document.addEventListener('input',e=>{const t=e.target;for(const k in I)if(t.id===k||t.dataset[k]!=null)return I[k](t)});
document.addEventListener('change',e=>{const t=e.target;for(const k in C)if(t.id===k||t.dataset[k]!=null)return C[k](t)});
export const toma=q=>{const i=$(q),v=i.value.trim();i.value='';return v};
tras.push(()=>{avisos.hidden=false;main.querySelector('.cab')?.after(avisos)});
export function banda(id,html,{i='triangle-alert',fija}={}){avisos.querySelector('#banda-'+id)?.remove();if(!html)return;const d=document.createElement('div');d.className='banda'+(fija?' inv':'');d.id='banda-'+id;d.setAttribute('role',fija?'status':'alert');d.innerHTML=ic(i,18)+`<p>${html}</p>${fija?'':'<button class="btn p" type="button">Entendido</button>'}`;if(!fija)d.querySelector('button:last-child').onclick=()=>d.remove();avisos.append(d)}
A.view=i=>{cerrarCapa(false);if(i!==st.view)st.sel=today();st.view=i;draw()};   // cada sección lleva su fecha: Hoy y Cuerpo empiezan en hoy, y Semana guarda la suya
A.go=n=>{st.sel=add(st.sel,+n);if(st.view==='hoy')st.view='dia';draw()};
A.today=()=>{st.sel=today();draw()};
A.day=i=>{st.sel=i;st.view='dia';draw()};
