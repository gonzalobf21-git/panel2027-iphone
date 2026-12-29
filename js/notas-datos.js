// Notas: la forma de los datos, sin pantalla. Pruebas: tests/editor.test.js
export const DIAS=30;                                 // lo que aguanta la papelera
const t=x=>typeof x==='string'?x:x==null?'':String(x);
// El resumen de una nota en una línea: cada renglón, separado con un punto medio
export const enLinea=t=>t.split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).reduce((a,x)=>a?a+(/[:,;.!?…]$/.test(a)?' ':' · ')+x:x,'');
export const etiqueta=s=>t(s).replace(/[#,\n]/g,' ').replace(/\s+/g,' ').trim().slice(0,30);
// Una nota de antes solo tenía texto: su primera línea pasa a ser el título, salvo que sea un párrafo entero
export function nota(n){let titulo=t(n.t),text=t(n.text);
  if(typeof n.t!=='string'){const x=text.replace(/^(?:[^\S\n]*\n)+/,''),i=x.indexOf('\n'),a=(i<0?x:x.slice(0,i)).trim();if(a.length<=200){titulo=a;text=i<0?'':x.slice(i+1)}}
  return{id:String(n.id),t:titulo.replace(/\s*\n\s*/g,' ').slice(0,300),text,at:+n.at||0,cr:+n.cr||+n.at||0,tags:[...new Set((Array.isArray(n.tags)?n.tags:[]).map(etiqueta).filter(Boolean))].slice(0,12),c:t(n.c).slice(0,20),f:n.f?1:0,del:+n.del||0}}

export const vivas=l=>l.filter(n=>!n.del),borradas=l=>l.filter(n=>n.del),caducadas=(l,ahora)=>l.filter(n=>n.del&&ahora-n.del>=DIAS*864e5);
