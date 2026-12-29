// Lo nuevo de cada versión: sale una sola vez tras actualizar, y se vuelve a abrir desde Acerca de.
import {esc} from './util.js';
import {A,abrirDlg,dlg,prefs} from './nucleo.js';
import {btn,ic} from './comp.js';
import {teclas} from './ajustes.js';
const api=window.api;
// Quien viene de la 1.0 ve lo más grande de las dos versiones; quien viene de la 2, lo de la 3
const L=()=>/^[23]\./.test(prefs.novedades||'')?[
  ['notebook-pen','Notas con formato','Negrita, listas y casillas mientras escribes, etiquetas, papelera y versiones.',()=>A.view('notas')],
  ['target','Objetivos con ritmo','Ponles cifra y fecha, y verás si vas por delante o por detrás.',()=>A.view('anio')],
  ['heart-pulse','Tendencias en Cuerpo','Sueño, movimiento, ánimo y energía de 30 días, y tus comidas de siempre a un clic.',()=>A.view('cuerpo')],
  ['waypoints','Mapas que llevan a algo','Pliega ramas y pásalas a Pendientes, a un objetivo o al calendario.',()=>A.view('mapas')],
  ['info','Ayuda con F1','Diez respuestas cortas, y qué pasa con tus datos.',()=>A.ajustes('ayuda')]]:de1();
const de1=()=>{const c=prefs.atajos?.captura;return[
  ['graduation-cap','Estudios','Reúne tus exámenes y asignaturas, y reparte las horas de estudio en tus huecos.',()=>A.view('estudios')],
  ['search','Buscar con Ctrl K','Encuentra, crea o hace lo que escribas, aunque se te escape una errata.',()=>A.buscar()],
  ['zap','Captura rápida',c?.on===false?'Apunta algo desde cualquier programa. Ahora tienes su atajo apagado.':`${teclas(c?.k||'Control+Shift+Space').join(' ')} apunta algo desde cualquier programa.`,()=>api.atajos.captura()],
  ['bell','Avisos de Windows','Te avisa antes de cada clase, evento y examen, aunque la ventana esté cerrada.',()=>A.ajustes('avisos')],
  ['notebook-pen','Notas con formato','Negrita, listas y casillas mientras escribes, etiquetas, papelera y versiones.',()=>A.view('notas')]]};
A.novprueba=i=>{const f=L()[+i][3];dlg.close();f()};
A.novedades=()=>abrirDlg(`<div class="k-form"><h2>Novedades de la versión ${esc(prefs.version.replace(/\.0$/,''))}</h2><div class="nov">${L().map(([i,t,d],n)=>`<div class="fila">${ic(i,20)}<span class="g"><b>${t}</b><span>${esc(d)}</span></span>${btn('Probar',{t:'p',act:'novprueba',id:n,x:{'aria-label':'Probar: '+t}})}</div>`).join('')}</div><div class="acc">${btn('Listo',{t:'pri d',act:'close',x:{autofocus:true}})}</div></div>`);
// Con la ventana escondida espera a que se vea, y a que no haya otra cosa abierta
export function novedades(){const sale=()=>{if(document.hidden||dlg.open)return false;api.panel.ajuste('novedades',prefs.version);A.novedades();return true};if(!sale()){const v=setInterval(()=>{if(sale())clearInterval(v)},1500)}}
