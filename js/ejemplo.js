// Datos de ejemplo para quien estrena la app. Todo lo suyo empieza por «ej-» y se quita de un clic; nada sale de este PC.
import {add,dow,monday} from './util.js';
import {base} from './datos.js';
import {eat} from './nutricion.js';
const r=(i,k)=>Math.abs(Math.sin(i*7.3+k*3.1)),PLATOS=[['200 g de yogur y 40 g de avena',0],['150 g de pollo y 200 g de arroz',2],['1 plátano',3],['2 huevos y 150 g de patata',4]];
export const DIAS=45;
export function ejemplo(hoy,nombre=''){
  const D=n=>add(hoy,n),b=base(),Y=Math.max(2027,+hoy.slice(0,4)),ym=hoy.slice(0,7),ant=add(ym+'-01',-1).slice(0,7),days={},p=PLATOS.map(([t,m])=>eat(t,m).ok),ahora=Date.now();
  const lineas=['Paseo largo y cena tranquila','He acabado antes de lo previsto','Día flojo, pero salí a caminar','Llamada con la familia','Empiezo un libro nuevo'];
  for(let i=-DIAS;i<=0;i++){const corre=r(i,1)>.3,sueno=Math.round((6+r(i,5)*2.4)*2)/2,animo=Math.min(5,Math.max(1,Math.round(1.6+(corre?1.1:0)+(sueno>=7?.8:0)+r(i,8)*1.8)));
    days[D(i)]={h:{'ej-h1':corre?1:0,'ej-h2':r(i,2)>.35?1:0,'ej-h3':r(i,7)>.45?1:0},water:i?Math.round(3+r(i,4)*5):3,sleep:sueno,move:corre?30+Math.round(r(i,6)*3)*10:0,read:Math.round(r(i,9)*20),mood:animo,energy:Math.min(5,Math.max(1,animo+(r(i,3)>.6?-1:0))),line:i&&i%3===0?lineas[-i/3%lineas.length]:'',...(i%3?{}:{kg:Math.round((74.2+i*-.02+r(i,3)*.6)*10)/10}),...(i>-21?{food:p.slice(0,i?4:1).flat().map((x,j)=>({...x,id:`ej-f${-i}-${j}`}))}:{})}}
  days[D(0)].top=[{t:'Preparar la reunión',d:true},{t:'Repasar Estadística',d:false},{t:'Llamar a casa',d:false}];
  const nota=(i,t,text,x={})=>({id:'ej-n'+i,t,text,at:ahora-i*864e5,cr:ahora-i*864e5,tags:[],c:'',f:0,del:0,...x}),paso=(i,text,done=false)=>({id:'ej-s'+i,text,done}),rama=(i,name,kids=[],x={})=>({id:'ej-r'+i,name,kids,...x});
  const mes=h=>new Date(+hoy.slice(0,4),+hoy.slice(5,7)-1,+hoy.slice(8)+h),en=(n,h,m=0)=>{const d=mes(n);d.setHours(h,m,0,0);return+d},lun=-((dow(hoy)+6)%7);
  const ev=(title,n,h1,m1,h2,m2,x={})=>({title,start:en(n,h1,m1),end:en(n,h2,m2),...x}),dia=(title,n,k=1,x={})=>({title,allDay:true,start:en(n,0),end:en(n+k,0),...x}),sem=d=>({rrule:'FREQ=WEEKLY;BYDAY='+d});
  const panel={...b,name:nombre,ejemplo:hoy,years:{[Y]:{word:'Constancia'}},book:'Un libro de ejemplo',habits:['Moverme 30 minutos','Leer antes de dormir','Planificar mañana'].map((name,i)=>({id:'ej-h'+(i+1),name})),days,
    areas:b.areas.map((a,i)=>({...a,scores:{[ant]:4+i%4,[ym]:[7,6,6,5,7,8,5,6][i]??6}})),
    todos:[['ej-t1','Comprar pilas'],['ej-t2','Renovar el carné de la biblioteca'],['ej-t3','Reservar el tren a Lisboa']].map(([id,text])=>({id,text,done:false,at:null})),
    aims:[{id:'ej-a1',y:Y,text:'Correr 10 km sin parar',p:0,de:3,a:10,un:'km',v:6,ini:D(-40),fin:D(80),si:'llueve',ent:'hago 20 minutos en casa',steps:[paso(1,'Tres salidas por semana',true),paso(2,'Correr 8 km')]},{id:'ej-a2',y:Y,text:'Leer 24 libros',p:0,de:0,a:24,un:'libros',v:3,ini:D(-30),fin:Y+'-12-31',steps:[]},{id:'ej-a3',y:Y,text:'Viajar a Lisboa',p:0,steps:[paso(3,'Elegir las fechas',true),paso(4,'Reservar el tren'),paso(5,'Buscar alojamiento')]}],
    notes:[nota(0,'Esto es una nota','Escribe con **negrita**, *cursiva* o listas:\n- [x] Pruébalo aquí\n- [ ] Pon una etiqueta\n\n> Se guarda sola mientras escribes.',{f:1}),nota(2,'Ideas para el viaje','- Tranvía 28\n- Comer junto al río\n- Un día en Sintra',{tags:['viajes']}),nota(5,'Apuntes de Estadística','## Probabilidad\nLa suma de todas las probabilidades es `1`.',{tags:['estudio'],c:'ej-c1'})],
    dates:[{id:'ej-d1',name:'Viaje a Lisboa',date:D(30)}],streaks:[{id:'ej-k1',name:'sin refrescos',start:D(-12),best:20}],
    body:{...b.body,sex:'m',age:29,height:168,act:1.55,goal:'keep',target:73},
    map:{id:'root',name:'Mi año',kids:[rama(1,'Salud',[rama(11,'Correr',[],{l:[{k:'aim',id:'ej-a1'}]}),rama(12,'Dormir mejor')]),rama(2,'Viajes',[rama(21,'Lisboa',[rama(211,'Reservar el tren',[],{l:[{k:'todo',id:'ej-t3'}]})]),rama(22,'Escapada de otoño')]),rama(3,'Estudios',[rama(31,'Inglés'),rama(32,'Estadística')]),rama(4,'Casa')]},
    est:{...b.est,cursos:{'ej-c1':{n:'Estadística',color:1,mano:1,meta:6,temas:[['Probabilidad',3],['Variables aleatorias',2],['Distribuciones',1],['Contrastes',0]].map(([t,e],i)=>({id:'ej-m'+i,t,e,...(e>1?{r:D(-3)}:{})})),notas:[{id:'ej-q1',n:'Trabajo',w:40,v:7.5},{id:'ej-q2',n:'Examen',w:60,v:null}]},'ej-c2':{n:'Inglés',color:3,mano:1}},reg:[[-6,17,50,1],[-5,18,45,2],[-3,17,90,1],[-1,16,50,1]].map(([d,h,min,c],i)=>({id:'ej-g'+i,c:'ej-c'+c,ini:en(d,h),min}))}};
  const eventos=[ev('Reunión de equipo',lun-14,10,0,11,0,sem('MO')),ev('Gimnasio',lun-14,19,0,20,0,{...sem('MO,WE,FR'),location:'Gimnasio del barrio'}),ev('Clase de inglés',lun-13,18,0,19,30,{...sem('TU,TH'),location:'Escuela de idiomas'}),ev('Comida con la familia',lun+6,14,0,16,30),ev('Dentista',2,16,0,16,45,{location:'Calle Mayor, 12'}),ev('Cine con amigos',lun+5,20,0,22,15),dia('Cumpleaños de Clara',6),ev('Examen: Estadística',12,9,0,12,0,{location:'Aula 3'}),ev('Examen: Inglés',24,9,0,11,0),dia('Viaje a Lisboa',30,4)];
  return{panel,eventos}}
// Lo que alguien haya añadido de su puño y letra mientras miraba el ejemplo
export function propio(S){const no=x=>!String(x.id).startsWith('ej-'),l={};for(const k of['todos','notes','aims','habits','dates','streaks','foods','meals'])l[k]=(S[k]||[]).filter(no);l.map=S.map.kids.filter(no);
  // También los días de después de empezar a mirar, y las asignaturas suyas con sus horas
  const suya=c=>!String(c).startsWith('ej-'),dias=Object.fromEntries(Object.entries(S.days).filter(([d])=>d>S.ejemplo)),cursos=Object.fromEntries(Object.entries(S.est.cursos).filter(([c])=>suya(c))),reg=S.est.reg.filter(r=>suya(r.c)&&no(r)),ses=Object.fromEntries(Object.entries(S.est.ses||{}).filter(([,s])=>suya(s.c)));
  return{l,dias,est:{...S.est,cursos,reg,ses},n:Object.values(l).reduce((a,x)=>a+x.length,0)+Object.keys(dias).length+Object.keys(cursos).length}}
