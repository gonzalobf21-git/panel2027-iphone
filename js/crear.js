// Crear un evento, una tarea o una nota con lo escrito, desde el buscador o desde la captura rápida. El lenguaje natural es el de siempre.
import {uid,cap,hhmm,today} from './util.js';
import {S} from './datos.js';
import {nota} from './notas-datos.js';
import {change,calOk,calNombre,addEvent} from './nucleo.js';
import {parse} from './interprete.js';
import {cuando,entender} from './hoy.js';
export const TIPOS={evento:'calendar-days',tarea:'circle-check',nota:'notebook-pen'};
// Con fecha u hora es un evento; sin ellas, una tarea
export const propuesto=t=>parse(t).timed?'evento':'tarea';
const limpio=t=>t.trim().replace(/\s+/g,' ');
export function interpreta(tipo,texto){const t=limpio(texto),p=parse(t);
  if(tipo==='evento')return p.timed?{t:p.title,d:`${cap(cuando(p))} · ${calNombre()}`}:{t:cap(t),d:'Elige el día y la hora',falta:true};
  return tipo==='nota'?{t:cap(t),d:'A tus notas'}:{t:cap(t),d:'A los pendientes'}}
// Devuelve lo que se dice al terminar, o nada si hace falta la ventana para acabarlo
export function crea(tipo,texto){const t=limpio(texto);if(!t)return'';
  if(tipo==='nota'){change('Nota guardada',()=>S.notes.push(nota({id:uid(),text:cap(t),at:Date.now()})));return'Nota guardada'}
  if(tipo==='tarea'){change('Pendiente: '+cap(t),()=>S.todos.push({id:uid(),text:cap(t),done:false,at:null}));return'Pendiente guardado'}
  if(!calOk())return'';const p=parse(t);if(!p.timed){const h=Math.min(22,new Date().getHours()+1)*60;window.calNuevo({title:cap(t),date:today(),start:hhmm(h),end:hhmm(h+60)});return''}
  const m=`${p.title}, ${cuando(p)}`;change(m,()=>addEvent(p));return m}
// Peso y comidas, si es eso lo que se ha escrito
export const apunte=t=>{const x=entender(t)[0];return x&&!x.ev&&x.i!=='circle'?{t:x.t,i:x.i,f:()=>change(cap(x.r),x.f)}:null};
