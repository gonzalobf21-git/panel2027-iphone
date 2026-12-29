// Arranque: menú lateral, atajos, avisos de datos y cambio de día.
import {$,$$,esc,hhmm,nowM,today,corta,str,cap,pad} from './util.js';
import {S,st,load} from './datos.js';
import {V,A,draw,deshacer,dlg,main,banda,toast,cerrarCapa,hayCapa,abrirDlg,commit,quieto,prefs,ponLateral,plegada} from './nucleo.js';
import {ic} from './comp.js';
import {trasRestaurar} from './ajustes.js';
import {secciones,ponAspecto} from './nucleo.js';
import {novedades} from './novedades.js';
import {estrena,avisa} from './primero.js';
import {cabecera} from './hoy.js';
import {anio} from './anio.js';
import './cuerpo.js';import './mapas.js';import './notas.js';import './enfoque.js';import './estudios.js';import './planear.js';import {preparaCaptura} from './fuera.js';import './buscador.js';
import {queEstudia,reloj} from './enfoque.js';
import {arranca,alEstado,calEstado,cambiaDia} from './calendario.js';
import {tras} from './nucleo.js';
const api=window.api;

/* ---------- Menú lateral ---------- */
const ICO={bien:'cloud-check',mal:'triangle-alert',gira:'refresh-cw',nada:'cloud'};let menu='';
function lateral(){
  const p=plegada(),L=secciones(),e=calEstado(),v={dia:'',componentes:'ajustes',planear:'estudios'}[st.view]??st.view,b=(id,n,i,k)=>`<button type="button" class="nav" data-act="view" data-id="${id}" ${v===id?'aria-current="page"':''} ${p?`data-tip="${n}" data-tecla="${k}"`:''} aria-label="${n}" aria-keyshortcuts="${k}">${ic(i,18)}<span>${n}</span>${p?'':`<kbd aria-hidden="true">${k}</kbd>`}</button>`;
  const h=`<div class="marca"><span>Panel 2027</span><button class="icb" type="button" data-act="plegar" aria-label="${p?'Abrir':'Plegar'} el menú" data-tip="${p?'Abrir':'Plegar'} el menú" data-tecla="Ctrl+B">${ic('panel-left',18)}</button></div><button type="button" class="nav bus-l" data-act="buscar" ${p?'data-tip="Buscar" data-tecla="Ctrl+K"':''} aria-label="Buscar" aria-keyshortcuts="Control+K">${ic('search',18)}<span>Buscar</span>${p?'':'<kbd aria-hidden="true">Ctrl K</kbd>'}</button>${L.map(([id,n,i],k)=>b(id,n||anio(),i,k+1)).join('')}<div class="hueco"></div>${S.run?`<button type="button" class="estado crono" data-act="crover" data-tip="${esc(queEstudia(S.run))}" aria-label="Sesión en marcha: ${esc(queEstudia(S.run))}">${ic('timer',18)}<span><b class="num" data-ft>${reloj()}</b><small>${esc(queEstudia(S.run))}</small></span></button>`:''}
  <button type="button" class="estado ${e.t}" data-act="kestado" data-tip="${e.t==='bien'?'Sincronizar ahora':esc(e.b+'. '+e.s)}" aria-label="${esc(e.b+'. '+e.s)}">${ic(ICO[e.t],18)}<span><b>${esc(e.b)}</b><small>${esc(e.s)}</small></span></button>${b('ajustes','Ajustes','settings',L.length+1)}`;
  if(h===menu)return;menu=h;const foco=$('#lateral').contains(document.activeElement)&&document.activeElement.dataset.id;$('#lateral').innerHTML=h;if(foco)$(`#lateral [data-id="${foco}"]`)?.focus()}
A.plegar=()=>A.lateral(plegada()?'abierta':'plegada');
tras.push(lateral);alEstado(lateral);const verLateral=A.lateral;A.lateral=v=>{verLateral(v);lateral()};
addEventListener('resize',()=>{const a=document.body.classList.contains('plegada');ponLateral();if(a!==plegada())lateral()});

/* ---------- Teclado ---------- */
document.addEventListener('keydown',e=>{
  const t=e.target,k=e.key,c=e.ctrlKey||e.metaKey,escribe=t.matches('input,textarea,select')||t.isContentEditable;if(e.defaultPrevented)return;
  if(k==='Enter'&&t.id==='draft'&&!e.shiftKey&&!e.altKey&&!e.isComposing){e.preventDefault();return t.form.requestSubmit()}   // Mayús+Intro hace otra línea
  if(document.querySelector('dialog[open]')||e.altKey)return;
  if(k==='Escape'&&escribe&&!c&&!hayCapa()&&!(t.type==='search'&&t.value)){t.blur();return}   // lo escrito se queda; los números vuelven a cambiar de sección
  if(c&&!e.shiftKey){const q=k.toLowerCase();if(q==='z'&&!escribe)deshacer();else if(q==='b')A.plegar();else if(q==='k')A.buscar();else return;e.preventDefault();return}
  if(c||escribe||hayCapa())return;
  const v=[...secciones().map(n=>n[0]),'ajustes'][+k-1],s=k==='ArrowLeft'?-1:k==='ArrowRight'?1:0;
  if(v)A.view(v);else if(k==='?')A.atajos();else if(k==='F1')A.ajustes('ayuda');else if(k==='n'||k==='N'){A.view('hoy');$('#draft').focus()}
  else if(st.view==='semana'&&(s||k==='t'||k==='T'))window.calKey(k);
  else if(s){if(st.view==='anio')A.anio(anio()+s);else if(st.view==='dia'||st.view==='cuerpo')A.go(s);else return}
  else if(k==='t'||k==='T')A.today();else return;
  e.preventDefault()});

/* ---------- Reloj: la hora, lo siguiente y el cambio de día ---------- */
let minuto=nowM(),dia=today();
function tic(){const m=nowM(),d=today();if(m===minuto&&d===dia)return;if(document.querySelector('dialog[open]')){const h=$('#hhora');if(h)h.textContent=hhmm(m);return}   // con un diálogo abierto se espera
  const otro=d!==dia,seguia=st.sel===dia;if(otro)cambiaDia(dia,d);minuto=m;dia=d;if(otro&&seguia)st.sel=d;if(otro)return draw();if(st.view!=='hoy')return;
  const a=document.activeElement;if(main.contains(a)&&(a.matches('input,textarea')||a.isContentEditable)||hayCapa()){const h=$('.hcab');if(h&&!h.contains(a))h.outerHTML=cabecera()}else draw()}
setInterval(tic,1000);addEventListener('focus',tic);document.addEventListener('visibilitychange',tic);

/* ---------- Datos ---------- */
const cuando=t=>`${corta(str(new Date(t)))} a las ${pad(new Date(t).getHours())}:${pad(new Date(t).getMinutes())}`;
const ir='<button type="button" class="enl" data-act="ajustes" data-id="datos">Ver las copias</button>';
api.panel.alCambiar(e=>{
  if('fallo'in e)banda('fallo',e.fallo?`${esc(e.fallo)} Tus últimos cambios siguen aquí y se van a guardar solos en cuanto se pueda. No cierres la app.`:'');
  if(e.caida)banda('caida','La ventana ha fallado y se ha vuelto a abrir sola. Tus datos están guardados. Si se repite, en <button type="button" class="enl" data-act="ajustes" data-id="acerca">Acerca de</button> puedes copiar el diagnóstico.');
  if(e.calendarioRestaurado)banda('cal',`El archivo del calendario estaba dañado. Se ha recuperado la copia del ${cuando(e.calendarioRestaurado)} y lo de iCloud se vuelve a bajar.`)});
const soloVer=()=>toast('El calendario se cambia en la app Calendario del iPhone o en el PC');
window.empieza=1;(async()=>{
  if(api.visor)await import('./componentes.js');
  let r;try{r=await load()}catch{r={aviso:{tipo:'ilegible'},ajustes:{}}}
  Object.assign(prefs,r.ajustes,{version:r.version||''});ponAspecto();ponLateral();st.sel=today();document.body.classList.add('lista');draw();performance.mark('lista');
  const a=r.aviso;
  if(a?.tipo==='restaurado')banda('datos',`El archivo de tus datos estaba dañado. Se ha recuperado la última copia buena, del ${cuando(a.fecha)}. El dañado se conserva como «${esc(a.archivo)}». ${ir}`);
  else if(a?.tipo==='perdido')banda('datos',`El archivo de tus datos estaba dañado y no había ninguna copia. Se conserva como «${esc(a.archivo)}». ${ir}`);
  else if(a?.tipo==='ilegible')banda('datos',`No se pueden leer tus datos ahora mismo, así que no se guardará nada para no pisarlos. Cierra la app y vuelve a abrirla. ${ir}`);
  if(r.migracion)banda('migra',`No se han podido traer los datos de la versión anterior. Siguen intactos: si tienes una copia exportada, impórtala. ${ir}`);
  
  trasRestaurar();await arranca();window.calReady=()=>false;window.calOpen=window.calNuevo=window.calVer=window.calGo=soloVer;if(r.nueva&&!a){if(r.datos)novedades();else api.panel.ajuste('novedades',prefs.version)}   // quien estrena la app no necesita novedades
  api.panel.lista();setTimeout(preparaCaptura,900)})().catch(e=>api.fallo({m:`${e?.name}: ${e?.message}`,s:e?.stack,grave:true}));
