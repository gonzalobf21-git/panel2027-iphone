// Alimentos, energía y peso. Sin pantalla.
import {add,diff,today,flat,uid,num,ent} from './util.js';
import {S,day,st} from './datos.js';
// De España; «Picoteo» solo recoge lo que antes estaba en Snacks
export const MEALS=['Desayuno','Almuerzo','Comida','Merienda','Cena','Picoteo'];
export const mealNow=()=>{const h=new Date().getHours();return h<11?0:h<13?1:h<17?2:h<20?3:4};
export const FOODS=`Huevo|143|12.6|0.7|9.5|unidad|50|huevos duro cocido hervido revuelto
Huevo frito|196|13.6|0.8|15|unidad|46|
Clara de huevo|52|10.9|0.7|0.2|unidad|33|claras
Tortilla de patatas|150|5|12|9|porción|150|papas española
Leche entera|61|3.2|4.8|3.3|vaso|200|vaca
Leche semidesnatada|46|3.3|4.8|1.6|vaso|200|semidescremada
Leche desnatada|35|3.4|5|0.1|vaso|200|descremada
Leche de avena|46|1|6.7|1.5|vaso|200|bebida vegetal
Leche de soja|41|3.3|2.5|1.8|vaso|200|bebida vegetal soya
Leche de almendras sin azúcar|15|0.5|0.3|1.2|vaso|200|bebida vegetal
Yogur natural|61|3.5|4.7|3.3|yogur|125|yogurt entero
Yogur griego natural|97|9|4|5|yogur|125|yogurt
Yogur desnatado|43|4.3|5.9|0.2|yogur|125|yogurt descremado
Yogur con fruta|90|3.3|14|2.3|yogur|125|yogurt sabor frutilla fresa vainilla
Queso fresco|175|15|4|11|porción|50|burgos blanco
Queso mozzarella|280|22|2.5|20|porción|30|muzzarella
Queso cheddar|403|23|3|33|loncha|25|
Queso gouda|356|25|2.2|27|loncha|25|edam barra tybo
Queso parmesano|392|36|3.2|26|cucharada|10|rallado reggianito
Queso de untar|342|6|4|34|cucharada|15|crema untable philadelphia
Queso cottage|98|11|3.4|4.3|porción|100|requesón
Ricota|174|11|3|13|porción|60|ricotta
Mantequilla|717|0.9|0.1|81|cucharada|10|manteca
Aceite de oliva|884|0|0|100|cucharada|10|
Aceite de girasol|884|0|0|100|cucharada|10|
Mayonesa|680|1|1|75|cucharada|14|
Mayonesa light|270|0.7|8|26|cucharada|14|
Ketchup|101|1|24|0.1|cucharada|15|
Mostaza|66|4|5|3|cucharada|15|
Salsa de tomate|45|1.5|7|1.2|porción|80|frita
Salsa de soja|60|8|6|0.1|cucharada|15|soya
Hummus|237|7.8|15|16|cucharada|20|
Guacamole|150|2|8|13|cucharada|25|
Nata|337|2|3|35|cucharada|15|crema de leche
Pan blanco|265|9|49|3.2|rebanada|30|molde lactal tostada tostadas
Pan integral|250|12|42|3.5|rebanada|30|tostada tostadas molde
Pan francés|270|9|55|1.5|porción|60|baguette barra flauta
Pan de hamburguesa|275|9|48|4.5|unidad|60|
Tortilla de trigo|310|8|51|8|unidad|40|wrap fajita
Tortilla de maíz|218|5.7|45|2.9|unidad|26|
Galletas de agua|430|10|72|11|unidad|8|crackers saladas
Galletas dulces|470|6.5|69|18|unidad|10|galletitas maría
Tortitas de arroz|385|8|82|2.8|unidad|9|galletas
Cruasán|406|8.2|46|21|unidad|50|croissant medialuna
Factura|400|7|50|19|unidad|55|bollo donut
Magdalena|380|6|52|16|unidad|45|muffin
Bizcocho|370|5.5|53|15|porción|60|budín torta casera
Avena|380|13.5|64|7|porción|40|copos hojuelas
Granola|450|10|62|17|porción|40|
Copos de maíz|370|7.5|83|0.9|porción|30|cereales corn flakes
Muesli|365|10|65|6|porción|45|
Arroz blanco cocido|130|2.7|28|0.3|taza|160|
Arroz integral cocido|120|2.7|25|1|taza|160|
Arroz crudo|360|7|79|0.7|porción|70|seco
Pasta cocida|155|5.8|31|0.9|plato|220|fideos espaguetis macarrones tallarines
Pasta cruda|360|13|73|1.5|porción|80|fideos espaguetis seca
Pasta integral cocida|145|6|28|1.1|plato|220|fideos
Ñoquis|150|3.5|32|0.8|plato|220|gnocchi
Ravioles|190|8|28|5|plato|220|raviolis capelletis
Quinoa cocida|120|4.4|21|1.9|taza|170|quinua
Cuscús cocido|112|3.8|23|0.2|taza|160|couscous
Polenta cocida|70|1.6|15|0.4|plato|220|
Patata cocida|86|1.8|20|0.1|unidad|150|papa hervida
Patata asada|93|2.5|21|0.1|unidad|150|papa horno
Patatas fritas|312|3.4|41|15|porción|120|papas
Patatas fritas de bolsa|536|6.5|52|34|bolsa|40|papas chips snack
Puré de patatas|105|2|16|4|porción|200|papa
Boniato|88|1.8|20|0.1|unidad|150|batata camote
Mandioca cocida|140|1.2|33|0.3|porción|150|yuca
Lentejas cocidas|116|9|20|0.4|plato|200|
Garbanzos cocidos|164|8.9|27|2.6|taza|160|
Alubias cocidas|127|8.7|23|0.5|taza|170|judías habichuelas porotos frijoles
Guisantes|81|5.4|14|0.4|porción|80|arvejas
Soja texturizada|330|50|30|1.2|porción|30|soya
Tofu|120|13|2|7|porción|100|
Pechuga de pollo a la plancha|165|31|0|3.6|porción|150|pollo asada cocida grillada
Pechuga de pollo cruda|115|23|0|2.2|porción|150|
Muslo de pollo|209|26|0|11|unidad|100|pata contramuslo asado
Pollo al horno con piel|239|27|0|14|porción|150|asado
Pollo empanado|245|19|14|12|unidad|130|milanesa escalope
Filete empanado|265|20|14|14|unidad|130|milanesa ternera carne escalope vaca
Nuggets de pollo|290|15|17|18|unidad|18|
Carne magra de vaca|187|29|0|7.5|filete|150|ternera res filete lomo bistec
Entrecot|250|27|0|15|filete|200|bife chorizo churrasco asado ternera
Churrasco de ternera|320|23|0|25|porción|180|asado tira costilla parrilla
Carne picada|250|26|0|16|porción|125|molida vaca
Hamburguesa de carne|255|24|1|17|unidad|100|medallón
Cerdo magro|195|29|0|8|porción|150|lomo carré
Chorizo|400|21|2|34|unidad|80|
Salchicha|300|12|3|27|unidad|45|pancho frankfurt
Beicon|480|14|1|46|loncha|15|panceta bacon tocino
Jamón cocido|115|19|1.5|3.8|loncha|20|york
Jamón serrano|240|31|0.3|13|loncha|15|crudo ibérico
Salame|400|22|1.5|34|loncha|8|salchichón
Pavo|110|22|1.5|1.5|loncha|20|pechuga fiambre
Atún en agua|116|26|0|1|lata|60|natural
Atún en aceite|198|29|0|8|lata|60|
Salmón|206|22|0|13|filete|130|
Merluza|90|18|0|2|filete|150|pescado blanco
Pescado empanado|230|13|17|12|porción|120|frito
Sardinas en lata|208|25|0|11.5|lata|85|
Camarones|99|24|0.2|0.3|porción|100|gambas langostinos
Calamares a la romana|215|14|14|11.5|porción|120|rabas
Lechuga|15|1.4|2.9|0.2|porción|80|
Tomate|18|0.9|3.9|0.2|unidad|120|
Ensalada mixta sin aliño|20|1.1|3.8|0.2|plato|200|verde
Zanahoria|41|0.9|9.6|0.2|unidad|70|
Cebolla|40|1.1|9.3|0.1|unidad|110|
Brócoli cocido|35|2.4|7|0.4|porción|150|
Coliflor cocida|25|1.8|4.1|0.5|porción|150|
Espinaca|23|2.9|3.6|0.4|porción|100|
Calabaza cocida|34|0.9|8|0.1|porción|150|zapallo
Calabacín|17|1.2|3.1|0.3|porción|150|zucchini zapallito
Berenjena|28|0.8|6.5|0.2|porción|150|
Pimiento|28|1|6|0.3|unidad|120|morrón ají
Pepino|15|0.7|3.6|0.1|porción|100|
Champiñones|22|3.1|3.3|0.3|porción|100|hongos setas
Maíz|96|3.4|21|1.5|porción|100|choclo elote
Judías verdes|33|1.8|7|0.2|porción|150|chauchas ejotes
Plátano|89|1.1|23|0.3|unidad|118|banana
Manzana|52|0.3|14|0.2|unidad|180|
Naranja|47|0.9|12|0.1|unidad|150|
Mandarina|53|0.8|13|0.3|unidad|85|
Pera|57|0.4|15|0.1|unidad|170|
Melocotón|39|0.9|9.5|0.3|unidad|150|durazno
Uvas|69|0.7|18|0.2|porción|120|
Fresas|32|0.7|7.7|0.3|porción|150|frutillas
Arándanos|57|0.7|14.5|0.3|porción|100|
Sandía|30|0.6|7.6|0.2|porción|250|
Melón|34|0.8|8.2|0.2|porción|200|
Piña|50|0.5|13|0.1|porción|150|ananá
Kiwi|61|1.1|15|0.5|unidad|75|
Mango|60|0.8|15|0.4|unidad|200|
Aguacate|160|2|8.5|14.7|unidad|150|palta
Aceitunas|145|1|4|15|puñado|30|olivas
Almendras|579|21|22|50|puñado|25|
Nueces|654|15|14|65|puñado|25|nuez
Cacahuetes|585|25|19|49|puñado|25|maní
Crema de cacahuete|588|25|20|50|cucharada|16|mantequilla maní
Mezcla de frutos secos|600|18|21|52|puñado|25|
Semillas de chía|486|17|42|31|cucharada|12|
Pizza de queso|266|11|33|10|porción|110|muzzarella margarita
Empanadilla de carne|270|10|27|13|unidad|90|empanada
Empanadilla de jamón y queso|290|11|28|15|unidad|85|empanada
Hamburguesa completa|255|13|22|13|unidad|220|cheeseburger queso
Pancho completo|255|9|24|14|unidad|130|hot dog perrito caliente
Sándwich de jamón y queso|250|13|27|10|unidad|130|mixto tostado bocadillo
Sándwich de miga|270|10|28|13|unidad|60|triple
Lasaña|140|8|12|6.7|porción|300|carne
Paella|155|8|19|5|plato|300|
Sushi|145|5.5|27|1.5|pieza|28|roll maki
Taco de carne|220|11|20|11|unidad|100|
Burrito|205|9|24|8|unidad|250|
Tarta de verdura|210|7|18|12|porción|150|quiche acelga
Croquetas|230|8|21|13|unidad|30|
Guiso de lentejas|115|7|14|3.5|plato|300|estofado
Sopa de verduras|35|1.2|6|0.7|plato|300|
Gazpacho|45|0.8|4|2.8|vaso|200|
Chocolate con leche|535|7.6|59|30|barrita|25|
Chocolate negro|580|8|43|42|barrita|20|amargo 70
Alfajor|420|5.5|63|16|unidad|50|
Helado|207|3.5|24|11|bocha|60|bola
Dulce de leche|315|7|55|7.4|cucharada|20|
Mermelada|250|0.4|62|0.1|cucharada|15|
Miel|304|0.3|82|0|cucharada|15|
Azúcar|400|0|100|0|cucharadita|5|
Flan|145|4.5|23|4|unidad|110|
Arroz con leche|135|3.3|23|3.2|porción|150|
Barrita de cereal|410|6|69|12|unidad|25|
Barrita de proteína|370|33|36|11|unidad|50|
Proteína en polvo|390|78|8|5|medida|30|whey suero scoop
Café solo|2|0.1|0.3|0|taza|200|negro americano
Café con leche|38|2|3.2|1.9|taza|220|latte cortado
Té|1|0|0.3|0|taza|200|infusión mate verde
Zumo de naranja|45|0.7|10|0.2|vaso|200|jugo exprimido
Refresco de cola|42|0|10.6|0|lata|330|gaseosa coca
Refresco sin azúcar|1|0|0.1|0|lata|330|gaseosa zero light coca cola
Bebida isotónica|25|0|6|0|botella|500|gatorade deportiva
Cerveza|43|0.5|3.6|0|lata|330|
Vino tinto|85|0.1|2.6|0|copa|150|
Vino blanco|82|0.1|2.6|0|copa|150|
Fernet con cola|85|0|8|0|vaso|300|
Agua|0|0|0|0|vaso|200|`.split('\n').map((l,i)=>{const[n,k,p,c,f,u,g,x]=l.split('|');return{id:'b'+i,n,k:+k,p:+p,c:+c,f:+f,u,g:+g,x}});
/* Tendencia: media exponencial, para que un día suelto no la mueva */
export function weights(){let t=null,l=null;return Object.keys(S.days).filter(d=>S.days[d].kg).sort().map(d=>{const kg=S.days[d].kg;t=t==null?kg:t+(kg-t)*(1-Math.pow(.88,diff(l,d)));l=d;return{d,kg,t}})}
export const kgAt=(d,w=weights())=>(w.filter(x=>x.d<=d).pop()||w[0])?.t??null;
export function slope(from,to,w=weights()){ // kg por día, recta por mínimos cuadrados
  const p=w.filter(x=>x.d>=from&&x.d<=to).map(x=>[diff(from,x.d),x.kg]);if(p.length<4||p[p.length-1][0]-p[0][0]<7)return null;
  const n=p.length,mx=p.reduce((a,q)=>a+q[0],0)/n,my=p.reduce((a,q)=>a+q[1],0)/n;
  return{v:p.reduce((a,q)=>a+(q[0]-mx)*(q[1]-my),0)/p.reduce((a,q)=>a+(q[0]-mx)**2,0),span:p[n-1][0]-p[0][0]}}
export function energy(d=st.sel){
  const b=S.body,kg=kgAt(d),ok=b.sex&&b.age&&b.height&&kg;let bmr=null,tdee=null;
  if(ok){bmr=b.formula==='hb'?(b.sex==='h'?66+13.75*kg+5*b.height-6.75*b.age:655+9.56*kg+1.85*b.height-4.68*b.age):10*kg+6.25*b.height-5*b.age+(b.sex==='h'?5:-161);tdee=bmr*b.act}
  const out=b.real||tdee,goal=b.manual||(out?out*(b.goal==='lose'?1-b.level/100:b.goal==='gain'?1+b.level/100:1):null);
  return{kg,bmr,tdee,out,goal:goal?Math.round(goal):null}}
export const foodOf=d=>day(d).food||[];
export const total=(l,k='k')=>l.reduce((a,x)=>a+x[k],0);
export const kcalDay=d=>S.days[d]?.food?.length?total(S.days[d].food):null;
export function measured(){ // gasto real: lo que se comió menos lo que cambió el peso
  const t=add(today(),-1),from=add(t,-27),est=energy(today()).tdee,ks=[];
  for(let d=from;d<=t;d=add(d,1)){const k=kcalDay(d);if(k&&k>(est||1500)*.4)ks.push(k)}
  const s=slope(from,t);if(ks.length<10||!s||s.span<13)return{days:ks.length};
  return{days:ks.length,v:Math.round(ks.reduce((a,b)=>a+b,0)/ks.length-s.v*7700)}}

/* Buscar y entender alimentos */
export const stem=w=>w.length>4&&/[^aeiou]es$/.test(w)?w.slice(0,-2):w.length>3?w.replace(/s$/,''):w;
export const words=s=>flat(s).split(/[^a-z0-9]+/).filter(w=>w&&!/^(de|del|la|el|los|las|al|a|en|con|un|una)$/.test(w)).map(stem);
export const allFoods=()=>[...S.foods,...FOODS];
export function recents(){const m=new Map();for(const d of Object.keys(S.days).sort().reverse().slice(0,45))for(const x of foodOf(d))if(x.g){const o=m.get(x.n);if(o)o.t++;else m.set(x.n,{n:x.n,k:x.k/x.g*100,p:x.p/x.g*100,c:x.c/x.g*100,f:x.f/x.g*100,u:x.u||'',g:x.ug||x.g,last:x.g,t:1})}return[...m.values()].sort((a,b)=>b.t-a.t)}
export const BAJA=1500,kc=(n,antes=': ')=>S.body.sin?'':antes+ent(n)+' kcal';   // con las calorías ocultas no se dicen en ningún sitio
// A un clic en cada comida: primero las favoritas que se toman ahí, después lo que más se repite y, si sobra sitio, las demás favoritas
export function rapidas(m,d=st.sel){const c=new Map(),ya=new Set(foodOf(d).filter(x=>x.m===m).map(x=>x.n));for(let i=1;i<=60;i++)for(const x of foodOf(add(d,-i)))if(x.m===m&&x.g){const o=c.get(x.n);if(o)o.t++;else c.set(x.n,{n:x.n,k:x.k/x.g*100,p:x.p/x.g*100,c:x.c/x.g*100,f:x.f/x.g*100,u:x.u||'',g:x.ug||x.g,last:x.g,t:1})}
  const f=S.favs.map(n=>c.get(n)||recents().find(x=>x.n===n)).filter(Boolean),l=[...f.filter(x=>c.has(x.n)),...[...c.values()].filter(x=>x.t>1).sort((a,b)=>b.t-a.t),...f];return[...new Map(l.map(x=>[x.n,x])).values()].filter(x=>!ya.has(x.n)).slice(0,4)}
export const RAW=/crud|empanad/; // sin aclararlo, se entiende cocido
export function search(q){const w=words(q);if(!w.length)return[];
  return allFoods().map(f=>{const n=words(f.n),x=words(f.x||'');let s=0;
    for(const t of w){const i=n.findIndex(v=>v.startsWith(t));if(i>=0)s+=(n[i]===t?10:6)-Math.min(i,3);else if(x.includes(t))s+=7;else if(x.some(v=>v.startsWith(t)))s+=3;else return null}
    return{f,s:s-n.filter(v=>!v.startsWith("cocid")).length*.5+(f.id[0]==='b'?0:5)-(RAW.test(flat(f.n))&&!RAW.test(q)?5:0)}}).filter(Boolean).sort((a,b)=>b.s-a.s).map(r=>r.f)}
export const NW={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,medio:.5,media:.5};
export const MEASURE={taza:220,vaso:200,cucharada:12,cucharadita:5,plato:250,rebanada:30,loncha:20,feta:20,lata:330,copa:150,puñado:25};
export const PIECE={Nueces:5,Almendras:1.2,Cacahuetes:1,Aceitunas:4};
export const entry=(f,g,m)=>({id:uid(),m,n:f.n,g,k:f.k*g/100,p:f.p*g/100,c:f.c*g/100,f:f.f*g/100,u:f.u||'',ug:f.g||0});
export function eat(text,meal){ // "2 huevos y 200 g de arroz"
  const ok=[],bad=[];
  const one=s=>{
    const t=s.trim().replace(/^(\D+?)\s+(\d+(?:[.,]\d+)?\s*(?:kg|grs?|gramos|g|ml|cc))$/i,'$2 de $1');if(!t)return;const m=/^(?:(\d+)\/(\d+)|(\d+(?:[.,]\d+)?)|(un|una|uno|dos|tres|cuatro|cinco|seis|medio|media)\b)?\s*(?:(kg|kilos?|gramos?|grs?|g|ml|cc|litros?|l)\b)?\s*(?:(rebanad|cucharadit|cucharad|cda|taza|vaso|plato|loncha|feta|lata|copa|punado|porcion|unidad)[a-z]*\.?\s)?\s*(?:de\s+)?(.+)$/.exec(flat(t));
    const f=m&&search(m[7])[0];
    if(!f){const j=/^(.+?)\s+y\s+(.+)$/i.exec(t)||/^(.+?)\s+con\s+(.+)$/i.exec(t);if(j){one(j[1]);one(j[2])}else bad.push(t);return}
    const q=m[1]?m[1]/m[2]:m[3]?num(m[3]):m[4]?NW[m[4]]:1,u=m[5],w=m[6];let g;
    if(u)g=q*(/^k|^l/.test(u)?1000:1);
    else if(w){const n=Object.keys(MEASURE).find(k=>flat(k).startsWith(w==='cda'?'cucharad':w)&&(w==='cucharadit')===(k==='cucharadita'));g=q*(n&&flat(f.u||'')!==flat(n)?MEASURE[n]:f.g||100)}
    else if((m[3]||m[4]&&q>=1)&&PIECE[f.n])g=q*PIECE[f.n];
    else g=q>=20?q:q*(f.g||100);
    if(g>0&&g<=5000)ok.push(entry(f,Math.round(g*10)/10,meal));else bad.push(t)};
  text.split(/\n|;|\+|,(?!\d)/).forEach(one);return{ok,bad}}
