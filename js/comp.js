// Componentes: todos los controles de la app salen de aquí.
import {esc,nf} from './util.js';
import {ic} from './iconos.js';
export {ic};
const at=o=>Object.entries(o).filter(([,v])=>v!=null&&v!==false).map(([k,v])=>v===true?` ${k}`:` ${k}="${esc(v)}"`).join('');
// btn('Guardar',{t:'pri',i:'check',act:'x',id:'y'}). t: pri (una por vista), fan, pel, p, g
// El título de un desplegable: la flecha gira al abrirlo
export const pliega=(t,x='')=>`<summary ${x}>${ic('chevron-right',16)}<span>${t}</span></summary>`;
export const btn=(txt,{t='',i,act,id,tip,tecla,tipo='button',ocul,x={}}={})=>`<button class="btn ${t}" type="${tipo}"${at({'data-act':act,'data-id':id,'data-tip':tip,'data-tecla':tecla,...(ocul?{'aria-label':txt}:{}),...x})}>${i?ic(i,16):''}${txt?`<span${ocul?' class="txt-a"':''}>${esc(txt)}</span>`:''}</button>`;
export const icb=(i,nombre,{act,id,t='',tecla,tip,x={}}={})=>`<button class="icb ${t}" type="button" aria-label="${esc(nombre)}"${at({'data-act':act,'data-id':id,'data-tip':tip??nombre,'data-tecla':tecla,...x})}>${ic(i,t.includes('p')?16:18)}</button>`;
export const seg=(act,ops,v,nombre)=>`<div class="seg" role="group" aria-label="${esc(nombre)}">${ops.map(([k,n,tecla])=>`<button type="button" aria-pressed="${String(k)===String(v)}"${at({'data-act':act,'data-id':k,'data-tecla':tecla,'data-tip':tecla?n:null})}>${esc(n)}</button>`).join('')}</div>`;
export const casilla=(on,act,id,nombre,x={})=>`<button class="cas" type="button" role="checkbox" aria-checked="${!!on}" aria-label="${esc(nombre)}"${at({'data-act':act,'data-id':id,...x})}>${ic('check',13)}</button>`;
export const interruptor=(on,act,id,nombre)=>`<button class="int" type="button" role="switch" aria-checked="${!!on}" aria-label="${esc(nombre)}"${at({'data-act':act,'data-id':id})}></button>`;
export const contador=(act,paso,menos,mas)=>`<span class="cont">${icb('minus',menos,{act,id:-paso})}${icb('plus',mas,{act,id:paso})}</span>`;
export const escala=(act,v,pal,nombre)=>`<span class="esc" role="group" aria-label="${esc(nombre)}">${pal.map((p,i)=>`<button type="button" aria-pressed="${v===i+1}" aria-label="${esc(nombre+': '+p)}" data-tip="${esc(p)}" data-act="${act}" data-id="${i+1}">${i+1}</button>`).join('')}</span>`;
export const campo=(nombre,html)=>`<label class="campo">${esc(nombre)}${html}</label>`;
export const barra=(p,nombre='')=>`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.max(0,Math.min(100,p)))}"${at({'aria-label':nombre||null})}><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
export const anillo=(p,html,{tip,r=36,w=6}={})=>`<div class="ani"${at({'data-tip':tip,tabindex:tip?0:null,role:'img','aria-label':tip||nf(p)+' %'})}><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--sup3)" stroke-width="${w}"/>${p>0?`<circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--azul)" stroke-width="${w}" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.min(100,p)} 100"/>`:''}</svg><span>${html}</span></div>`;
export const etiqueta=(txt,i)=>`<span class="et">${i?ic(i,14):''}${esc(txt)}</span>`;
export const vacio=(txt,boton='')=>`<div class="vacio"><p>${esc(txt)}</p>${boton}</div>`;
export const tar=(titulo,cuerpo,{der='',c='',x={}}={})=>`<section class="tar ${c}"${at(x)}><div class="h"><h2>${titulo}</h2>${der}</div>${cuerpo}</section>`;
export const cab=(titulo,acciones='',an='')=>`<header class="cab"><h1><span class="tx">${titulo}</span>${an?`<span class="an">${an}</span>`:''}</h1>${acciones}</header>`;   // an: lo primero que se esconde si no cabe
export const ops=(l,v)=>l.map(([k,n])=>`<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(n)}</option>`).join('');
