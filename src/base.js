import {BUILDINGS,DEPARTMENTS} from './data.js';
// Isometric base: terrain, lots and buildings are separate drawings, all generated here as SVG.
// A building picture depends only on the saved level, never on a running upgrade.
// Every drawing uses local ground units: x runs down-right, y runs down-left, z runs up.
export const MAP={width:860,height:900};
const CELL=138.6,LOT=1.2,TOP={x:430,y:192};
// col and row are positions on screen; the command centre covers four cells.
export const LOTS={
 mine:{col:-2,row:0,label:'Miniera'},furnace:{col:2,row:0,label:'Altoforno'},recycling:{col:2,row:6,label:'Riciclaggio'},
 warehouse:{col:-1,row:1,label:'Magazzino'},structural:{col:1,row:1,label:'Strutturale'},
 power:{col:-2,row:2,label:'Centrale'},assembly:{col:2,row:2,label:'Assemblaggio'},
 command:{col:0,row:2,size:2,label:'Comando'},
 energyLab:{col:-2,row:4,label:'Lab. energetico'},hangar:{col:2,row:4,label:'Hangar'},
 dataCenter:{col:-1,row:5,label:'Centro dati'},robotics:{col:1,row:5,label:'Lab. robotico'},
 logistics:{col:-2,row:6,label:'Logistica'},maintenance:{col:0,row:6,label:'Manutenzione'}
};
// Stages I-IV of the ordinary buildings; the command centre has one model per level.
export function stageOf(id,level,departments={}){
 if(!level)return 0;
 if(id==='command')return level;
 if(id==='mine'){
  const levels=Object.keys(DEPARTMENTS).map(d=>departments[d]||0);
  if(levels.every(n=>n>=10))return 4;
  const mean=levels.reduce((a,b)=>a+b,0)/levels.length;
  return mean>=6?3:mean>=4?2:1;
 }
 return level>=10?4:level>=6?3:level>=4?2:1;
}
const n=v=>Math.round(v*10)/10;
// 2:1 projection, the same as the ground picture.
const WIDE=.894,FLAT=.447;
const P=(x,y,z=0)=>[(x-y)*WIDE,(x+y)*FLAT-z];
const pts=list=>list.map(p=>P(...p).map(n).join(',')).join(' ');
const C={dark:'#28323a',slab:'#465058',graphite:'#45535e',iron:'#66737c',steel:'#8796a0',titanium:'#b3c0c8',copper:'#b06d3c',rust:'#8a5a3e',ore:'#6d5a4c',glass:'#3f8ea0',warm:'#ffc772',hot:'#ff8a3c',cyan:'#7fe3dc',hole:'#141b21'};
function shade(color,f){
 const v=parseInt((C[color]||color).slice(1),16);
 return '#'+[16,8,0].map(s=>Math.max(0,Math.min(255,Math.round((v>>s&255)*f))).toString(16).padStart(2,'0')).join('');
}
const poly=(list,fill,extra='')=>'<polygon points="'+pts(list)+'" fill="'+fill+'"'+extra+'/>';
const edge=(color,f=1.45)=>' stroke="'+shade(color,f)+'" stroke-width=".5" stroke-linejoin="round"';
// Light comes from the upper left.
const faceL=(x,y,z,w,h,color,f=1)=>poly([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],shade(color,f));
const faceR=(x,y,z,d,h,color,f=.68)=>poly([[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]],shade(color,f));
const box=(x,y,z,w,d,h,color)=>
 poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],shade(color,1),edge(color))+
 poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],shade(color,.66),edge(color,1))+
 poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],shade(color,1.24),edge(color,1.6));
// Repeated openings on a wall: windows, vents, lights.
const winL=(x,y,z,w,h,count,color,fill=.7,f=1)=>Array.from({length:count},(_,i)=>faceL(x+w/count*(i+(1-fill)/2),y,z,w/count*fill,h,color,f)).join('');
const winR=(x,y,z,d,h,count,color,fill=.7,f=.85)=>Array.from({length:count},(_,i)=>faceR(x,y+d/count*(i+(1-fill)/2),z,d/count*fill,h,color,f)).join('');
const gable=(x,y,z,w,d,h,color)=>{const m=y+d/2;return poly([[x,y,z],[x+w,y,z],[x+w,m,z+h],[x,m,z+h]],shade(color,1.3),edge(color,1.5))+
 poly([[x+w,y,z],[x+w,y+d,z],[x+w,m,z+h]],shade(color,.66))+poly([[x,y+d,z],[x+w,y+d,z],[x+w,m,z+h],[x,m,z+h]],shade(color,1.08),edge(color,1.5));};
const saw=(x,y,z,w,d,h,count,color)=>Array.from({length:count},(_,i)=>{const a=x+w/count*i,b=a+w/count;return poly([[a,y,z],[b,y,z+h],[b,y+d,z+h],[a,y+d,z]],shade(color,1.24),edge(color,1.6))+
 poly([[a,y+d,z],[b,y+d,z],[b,y+d,z+h]],shade(color,1))+poly([[b,y,z],[b,y+d,z],[b,y+d,z+h],[b,y,z+h]],shade('glass',.95),edge('glass',1.5));}).join('');
const barrel=(x,y,z,w,d,h,color)=>{let out='';const at=i=>{const a=Math.PI*i/10;return [y+d/2-Math.cos(a)*d/2,z+Math.sin(a)*h];};
 for(let i=0;i<10;i++){const [y1,z1]=at(i),[y2,z2]=at(i+1);out+=poly([[x,y1,z1],[x+w,y1,z1],[x+w,y2,z2],[x,y2,z2]],shade(color,1.32-Math.abs(i-4)*.075),edge(color,1.35-Math.abs(i-4)*.07));}
 return out+poly(Array.from({length:11},(_,i)=>[x+w,...at(i)]),shade(color,.6),edge(color,1.2));};
const round=(cx,cy,z,r)=>{const [x,y]=P(cx,cy,z);return {x,y,rx:r*1.265,ry:r*.632};};
const ellipse=(cx,cy,z,r,fill,extra='')=>{const e=round(cx,cy,z,r);return '<ellipse cx="'+n(e.x)+'" cy="'+n(e.y)+'" rx="'+n(e.rx)+'" ry="'+n(e.ry)+'" fill="'+fill+'"'+extra+'/>';};
const cyl=(cx,cy,z,r,h,color,top=r)=>{const a=round(cx,cy,z,r),b=round(cx,cy,z+h,top);
 return '<path d="M'+n(a.x-a.rx)+' '+n(a.y)+'A'+n(a.rx)+' '+n(a.ry)+' 0 0 0 '+n(a.x+a.rx)+' '+n(a.y)+'L'+n(b.x+b.rx)+' '+n(b.y)+'A'+n(b.rx)+' '+n(b.ry)+' 0 0 1 '+n(b.x-b.rx)+' '+n(b.y)+'Z" fill="url(#m-'+color+')"/>'+ellipse(cx,cy,z+h,top,shade(color,1.25),edge(color,1.6));};
const dome=(cx,cy,z,r,color,k=1)=>{const e=round(cx,cy,z,r);return '<path d="M'+n(e.x-e.rx)+' '+n(e.y)+'A'+n(e.rx)+' '+n(e.ry)+' 0 0 0 '+n(e.x+e.rx)+' '+n(e.y)+'A'+n(e.rx)+' '+n(e.rx*k)+' 0 0 0 '+n(e.x-e.rx)+' '+n(e.y)+'Z" fill="url(#m-'+color+')"'+edge(color,1.5)+'/>';};
// Regular prism, optionally tapered: only the faces turned to the viewer are drawn.
const prism=(cx,cy,z,r,h,sides,color,top=r,open=false)=>{const at=(i,q)=>{const a=(i+.5)/sides*2*Math.PI;return [cx+Math.cos(a)*q,cy+Math.sin(a)*q];};let out='';
 for(let i=0;i<sides;i++){const a=(i+1)/sides*2*Math.PI,nx=Math.cos(a),ny=Math.sin(a);if(nx+ny<=.01)continue;out+=poly([[...at(i,r),z],[...at(i+1,r),z],[...at(i+1,top),z+h],[...at(i,top),z+h]],shade(color,.8+.26*ny-.2*nx),edge(color,1.4));}
 return open?out:out+poly(Array.from({length:sides},(_,i)=>[...at(i,top),z+h]),shade(color,1.24),edge(color,1.6));};
// A strip around a prism: lights and glazing have no roof of their own.
const band=(cx,cy,z,r,h,sides,color,top=r)=>prism(cx,cy,z,r,h,sides,color,top,true);
const line=(list,color,width=1.5,f=1)=>'<polyline points="'+pts(list)+'" fill="none" stroke="'+shade(color,f)+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
const pipe=(list,color='copper',width=3)=>line(list,color,width,.75)+line(list.map(([x,y,z=0])=>[x,y,z+width*.2]),color,width*.35,1.4);
const lamp=(x,y,z,r=5,kind='warm')=>{const [a,b]=P(x,y,z);return '<circle cx="'+n(a)+'" cy="'+n(b)+'" r="'+r+'" fill="url(#g-'+kind+')"/>';};
const crate=(x,y,z,s,color)=>box(x,y,z,s,s,s*.8,color);
const container=(x,y,z,color)=>box(x,y,z,24,11,10,color)+winL(x+1,y+11,z+1.5,22,7,7,color,.4,.72);
const mast=(x,y,z,h)=>line([[x,y,z],[x,y,z+h]],'titanium',1.4)+line([[x-4,y,z+h*.6],[x+4,y,z+h*.6]],'titanium',1)+lamp(x,y,z+h,4,'hot');
const dish=(x,y,z,r=8)=>{const [a,b]=P(x,y,z+r);return line([[x,y,z],[x,y,z+r]],'steel',2)+'<ellipse cx="'+n(a)+'" cy="'+n(b)+'" rx="'+r+'" ry="'+n(r*.62)+'" transform="rotate(-32 '+n(a)+' '+n(b)+')" fill="'+shade('titanium',1)+'"'+edge('steel',.8)+'/><circle cx="'+n(a+r*.25)+'" cy="'+n(b-r*.4)+'" r="1.6" fill="'+C.copper+'"/>';};
const vents=(x,y,z,count,step=13)=>Array.from({length:count},(_,i)=>box(x+i*step,y,z,9,9,5,'steel')+ellipse(x+i*step+4.5,y+4.5,z+5,3.2,C.hole)).join('');
const slab=(w=100)=>box(0,0,0,w,w,3,'slab')+line([[2,w-2,3],[w-2,w-2,3],[w-2,2,3]],'copper',.8,.9);
const COMMAND=[
 // HUB1: a workshop with an office on the roof.
 ()=>slab(200)+box(40,42,3,100,96,34,'iron')+gable(38,40,37,104,100,20,'graphite')+winL(48,138,14,60,13,5,'warm')+faceL(114,138,3,20,24,'hole')+faceL(116,138,3,16,3,'warm')+winR(140,54,14,70,12,4,'warm')+
  cyl(52,60,45,6,38,'rust')+box(98,62,50,34,34,24,'steel')+winL(101,96,58,28,10,3,'warm')+winR(132,65,58,28,10,3,'warm')+mast(104,68,74,34)+box(150,110,3,28,44,16,'graphite')+winR(178,114,8,36,7,3,'warm')+crate(60,158,3,14,'rust')+crate(78,160,3,11,'copper')+lamp(125,150,8,18),
 // HUB2: two wings and a copper-roofed control room.
 ()=>slab(200)+box(24,30,3,70,130,36,'iron')+gable(22,28,39,74,134,18,'graphite')+winL(32,160,14,54,14,4,'warm')+box(94,46,3,82,72,46,'graphite')+winL(100,118,16,70,9,6,'warm')+winL(100,118,32,70,9,6,'warm')+winR(176,52,16,60,9,5,'warm')+winR(176,52,32,60,9,5,'warm')+
  box(104,56,49,52,46,24,'steel')+box(101,53,73,58,52,5,'copper')+winL(107,102,56,46,13,5,'glass')+winR(156,59,56,40,13,4,'glass')+dish(112,66,78,10)+mast(146,64,78,34)+cyl(118,150,3,12,24,'steel')+cyl(146,150,3,12,24,'steel')+pipe([[118,150,27],[118,150,34],[146,150,34],[146,150,27]])+lamp(134,122,8,20),
 // HUB3: stepped block with a glazed tower.
 ()=>slab(200)+box(20,20,3,160,64,30,'graphite')+vents(30,30,33,3,17)+box(20,84,3,66,94,42,'iron')+winL(26,178,12,54,10,5,'warm')+winL(26,178,28,54,10,5,'warm')+winR(86,92,28,80,10,6,'warm')+box(17,81,45,72,100,4,'copper')+dish(36,150,49,11)+
  winR(180,26,12,52,12,5,'warm')+box(100,62,33,66,66,2,'steel')+box(96,60,3,68,68,82,'steel')+[16,32,48,64].map(z=>winL(101,128,z,58,10,6,'glass',.8)+winR(164,65,z,58,10,6,'glass',.8,.95)).join('')+box(92,56,85,76,76,6,'copper')+box(108,72,91,42,42,14,'graphite')+winL(111,114,95,36,6,5,'warm')+winR(150,75,95,36,6,5,'warm')+mast(120,82,105,36)+mast(142,82,105,22)+box(112,146,3,40,30,12,'graphite')+winL(115,176,6,34,5,5,'warm')+lamp(132,134,8,22),
 // HUB4: octagonal tower on a ring of low technical blocks.
 ()=>slab(200)+prism(100,100,3,96,20,8,'graphite')+band(100,100,18,96.6,4,8,'copper')+prism(100,100,23,88,4,8,'slab')+box(30,86,27,30,40,20,'iron')+winL(33,126,33,24,9,3,'warm')+box(88,26,27,44,30,20,'iron')+winR(132,29,33,24,9,3,'warm')+prism(100,100,27,56,30,8,'steel')+band(100,100,35,57,5,8,'warm')+band(100,100,48,57,5,8,'warm')+
  prism(100,100,57,47,40,8,'titanium',38)+band(100,100,66,45.8,6,8,'glass',44.5)+band(100,100,80,42.6,6,8,'glass',41.2)+prism(100,100,97,50,9,8,'graphite',44)+band(100,100,98,50.4,3,8,'copper')+prism(100,100,106,32,12,8,'graphite')+band(100,100,109,33,4,8,'warm')+dish(88,112,118,10)+mast(108,92,118,34)+
  cyl(166,122,23,11,22,'steel')+dome(166,122,45,11,'copper')+cyl(122,166,23,11,22,'steel')+dome(122,166,45,11,'copper')+pipe([[166,122,40],[150,118,40]])+pipe([[122,166,40],[118,150,40]])+lamp(150,150,10,24),
 // HUB5: twin blades around a glazed core, copper crown and reactor ring.
 ()=>slab(200)+prism(100,100,3,99,14,8,'graphite')+band(100,100,12,99.6,3,8,'copper')+prism(100,100,17,92,3,8,'slab')+[[40,40],[160,40],[40,160]].map(([x,y])=>prism(x,y,17,20,40,6,'steel',15)+band(x,y,30,18.2,5,6,'warm',17.6)+prism(x,y,57,17,4,6,'copper',12)).join('')+
  prism(100,100,20,70,22,8,'steel',62)+band(100,100,28,68.5,7,8,'glass',66)+band(100,100,39,63.4,3,8,'copper')+
  poly([[52,100,45],[72,70,45],[78,78,150],[70,92,136]],shade('titanium',.9),edge('titanium'))+prism(100,100,45,36,78,8,'glass',30)+[58,72,86,100].map(z=>band(100,100,z,36.6-(z-45)*.077,3,8,'warm')).join('')+prism(100,100,123,40,7,8,'copper',34)+prism(100,100,130,22,14,8,'titanium',14)+dome(100,100,144,11,'warm',.9)+
  poly([[128,72,45],[146,96,45],[128,104,128],[118,88,148]],shade('titanium',.72),edge('titanium',1.1))+poly([[72,128,45],[96,146,45],[104,128,128],[88,118,148]],shade('titanium',1.12),edge('titanium',1.4))+
  ellipse(100,100,152,34,'none',' stroke="'+C.copper+'" stroke-width="3.4"')+ellipse(100,100,153,34,'none',' stroke="'+C.warm+'" stroke-width=".9"')+line([[100,100,144],[100,100,182]],'titanium',1.6)+lamp(100,100,182,6,'hot')+lamp(100,100,150,30)+
  prism(150,150,17,22,18,6,'graphite',18)+band(150,150,23,21.4,5,6,'warm',20.4)+prism(150,150,35,20,3,6,'copper')+lamp(156,156,20,22)
];
const ART={
 mine:()=>slab()+cyl(24,28,3,22,26,'ore',3)+cyl(46,18,3,14,16,'ore',2)+box(52,8,3,40,26,18,'iron')+gable(50,6,21,44,30,9,'rust')+winR(92,12,8,18,7,3,'warm')+ellipse(48,62,3.2,16,C.hole)+ellipse(48,62,3.4,16,'none',' stroke="'+C.copper+'" stroke-width="1.4"')+
  line([[34,48,3],[46,60,66]],'steel',2.6)+line([[62,48,3],[50,60,66]],'steel',2.6,.8)+line([[34,76,3],[46,64,66]],'steel',2.6,1.1)+line([[62,76,3],[50,64,66]],'steel',2.6,.8)+[20,38].map(z=>{const q=z/66*12;return line([[34+q,48+q,z],[62-q,48+q,z],[62-q,76-q,z],[34+q,76-q,z],[34+q,48+q,z]],'steel',1.3);}).join('')+
  box(41,55,64,14,14,4,'graphite')+'<g fill="none" stroke="'+C.copper+'" stroke-width="2"><circle cx="'+n(P(48,62)[0])+'" cy="'+n(P(48,62,76)[1])+'" r="8"/><circle cx="'+n(P(48,62)[0])+'" cy="'+n(P(48,62,76)[1])+'" r="1.5"/></g>'+line([[48,62,68],[48,62,4]],'titanium',.7)+pipe([[62,70,12],[90,84,6]],'graphite',6)+box(80,78,3,16,13,8,'copper')+lamp(60,60,12,12),
 furnace:()=>slab()+cyl(20,20,3,9,44,'iron')+dome(20,20,47,9,'steel')+cyl(43,16,3,9,44,'iron')+dome(43,16,47,9,'steel')+cyl(66,12,3,9,44,'iron')+dome(66,12,47,9,'steel')+pipe([[20,20,54],[20,20,62],[66,12,62],[66,12,54]])+box(6,40,3,26,52,16,'graphite')+winL(9,92,7,20,7,3,'hot')+
  cyl(58,54,3,22,16,'rust')+cyl(58,54,19,20,16,'iron',22)+cyl(58,54,35,22,34,'iron',11)+cyl(58,54,69,8,14,'copper')+ellipse(58,54,83.2,6,C.hot)+lamp(58,54,86,15,'hot')+line([[96,60,3],[62,56,78]],'steel',4)+line([[96,60,4],[62,56,79]],'graphite',1.4)+[0,1,2,3].map(i=>line([[96-i*9,60-i,3+i*20],[96-i*9,60-i,3]],'steel',1)).join('')+
  faceL(50,76,5,16,9,'hot',1.15)+poly([[52,78,3.2],[64,78,3.2],[74,97,3.2],[66,97,3.2]],C.hot)+lamp(62,84,6,20,'hot')+crate(84,76,3,12,'rust'),
 recycling:()=>slab()+box(8,8,3,60,34,24,'graphite')+gable(6,6,27,64,38,10,'iron')+winL(12,42,10,50,8,5,'warm')+cyl(84,24,3,10,30,'steel')+dome(84,24,33,10,'steel')+box(38,52,3,26,26,14,'iron')+cyl(51,65,17,6,18,'copper',20)+ellipse(51,65,35.3,17,C.hole)+line([[92,92,5],[58,70,40]],'graphite',7)+line([[92,92,7],[58,70,42]],'copper',1.4)+
  crate(8,58,3,13,'rust')+crate(22,60,3,11,'steel')+crate(12,76,3,14,'copper')+crate(9,60,13.4,10,'steel')+cyl(34,90,3,8,8,'ore',2)+cyl(76,58,3,8,9,'ore',2)+lamp(60,46,14,12),
 warehouse:()=>slab()+box(8,12,3,84,60,28,'iron')+gable(5,9,31,90,66,16,'graphite')+[20,44,68].map(x=>line([[x,75,31.5],[x,42,47.5]],'copper',1.1)).join('')+[12,39,66].map(x=>faceL(x,72,3,20,19,'hole')+faceL(x+1.5,72,3,17,15,'steel',.8)+faceL(x,72,23,20,3,'warm')).join('')+winR(92,20,16,44,7,4,'warm')+
  crate(14,80,3,13,'copper')+crate(30,82,3,11,'rust')+crate(16,81,13.4,10,'steel')+crate(62,82,3,12,'steel')+crate(76,80,3,13,'copper')+lamp(50,80,12,16),
 structural:()=>slab()+box(6,6,3,88,40,26,'graphite')+saw(6,6,29,88,40,11,3,'iron')+winL(12,46,10,76,10,6,'warm')+winR(94,12,10,28,10,3,'warm')+[58,66,74].map((y,i)=>box(20,y,3,58,5,4,i===1?'copper':'steel')).join('')+box(26,60,7,46,5,4,'steel')+box(26,68,7,46,5,4,'rust')+
  line([[12,54,3],[12,54,40]],'copper',3)+line([[12,90,3],[12,90,40]],'copper',3)+line([[12,54,40],[12,90,40]],'copper',3)+line([[88,54,3],[88,54,40]],'copper',3,.8)+line([[88,90,3],[88,90,40]],'copper',3,.9)+line([[88,54,40],[88,90,40]],'copper',3,.8)+box(10,68,40,80,6,5,'copper')+box(46,65,45,12,12,5,'graphite')+line([[52,72,40],[52,72,13]],'titanium',1)+lamp(52,50,14,14),
 power:()=>slab()+cyl(18,16,3,9,66,'rust',6)+cyl(18,16,60,7,5,'titanium',7)+cyl(44,12,3,9,66,'rust',6)+cyl(44,12,60,7,5,'titanium',7)+cyl(80,22,3,15,24,'steel',11)+cyl(80,22,27,11,14,'steel',14)+ellipse(80,22,41.3,11,C.hole)+box(6,34,3,58,52,30,'iron')+gable(4,32,33,62,56,14,'graphite')+winL(11,86,10,48,15,5,'warm')+winR(64,40,12,38,12,4,'warm')+pipe([[30,40,42],[30,20,42]],'copper',4)+
  box(72,48,3,18,14,12,'graphite')+box(72,68,3,18,14,12,'graphite')+[[76,54],[84,54],[76,74],[84,74]].map(([x,y])=>cyl(x,y,15,2.2,8,'copper')+lamp(x,y,24,3.5,'cyan')).join('')+line([[76,54,23],[84,74,23]],'titanium',.6)+lamp(66,70,12,13),
 assembly:()=>slab()+box(6,8,3,72,68,24,'iron')+saw(6,8,27,72,68,13,4,'steel')+winL(12,76,9,34,10,4,'warm')+faceL(52,76,3,20,18,'hole')+faceL(54,76,3,16,4,'warm')+winR(78,14,9,56,10,6,'warm')+box(56,76,3,12,22,5,'graphite')+line([[62,76,8.2],[62,97,8.2]],'copper',1)+crate(58,80,8,8,'titanium')+crate(58,90,8,7,'copper')+
  box(84,20,3,10,48,10,'graphite')+[26,42,58].map(y=>cyl(89,y,13,3.5,7,'copper')).join('')+pipe([[89,26,20],[89,26,30],[78,26,30]])+crate(20,84,3,11,'steel')+crate(34,85,3,9,'rust')+lamp(62,82,12,14),
 energyLab:()=>slab()+box(8,8,3,48,76,22,'steel')+box(6,6,25,52,80,4,'graphite')+winL(12,84,9,40,11,4,'glass')+winR(56,16,9,60,11,6,'warm')+vents(14,20,29,3,13)+vents(14,40,29,3,13)+cyl(78,30,3,15,5,'graphite')+cyl(78,30,8,5,36,'copper')+[14,20,26,32,38].map(z=>ellipse(78,30,z,7,'none',' stroke="'+shade('copper',1.35)+'" stroke-width="1.6"')).join('')+ellipse(78,30,46,13,shade('titanium',.95),edge('titanium',1.2))+ellipse(78,30,48,8,C.graphite)+lamp(78,30,50,17,'cyan')+
  cyl(74,68,3,8,20,'titanium')+dome(74,68,23,8,'titanium')+cyl(88,80,3,7,16,'titanium')+dome(88,80,19,7,'titanium')+pipe([[78,34,10],[74,60,10]],'copper',2.6)+lamp(60,56,12,12),
 hangar:()=>slab()+barrel(6,8,3,76,76,46,'steel')+[26,50].map(x=>line(Array.from({length:9},(_,i)=>{const a=Math.PI*(i+1)/10;return [x,46-Math.cos(a)*38,3.4+Math.sin(a)*46];}),'copper',1.5)).join('')+faceR(82,22,3,48,30,'hole',1)+faceR(82,24,3,44,24,'warm',.55)+faceR(82,24,3,8,27,'graphite',.8)+faceR(82,60,3,8,27,'graphite',.8)+faceR(82,41,5,10,18,'dark',.8)+faceR(82,43,22,6,5,'copper',1)+faceR(82,33,35,26,2.4,'warm',1)+
  poly([[83,30,3.2],[98,26,3.2],[98,66,3.2],[83,62,3.2]],'#ffc772',' opacity=".3"')+line([[84,20,3.3],[97,20,3.3]],'copper',1.4)+line([[84,72,3.3],[97,72,3.3]],'copper',1.4)+crate(84,82,3,10,'copper')+lamp(90,46,8,18),
 dataCenter:()=>slab()+box(8,8,3,52,78,30,'graphite')+winL(12,86,8,44,3,8,'cyan',.6)+winL(12,86,15,44,3,8,'cyan',.6)+winL(12,86,22,44,3,8,'cyan',.6)+vents(14,16,33,3,14)+vents(14,36,33,3,14)+vents(14,56,33,3,14)+box(60,20,3,30,50,18,'iron')+winL(64,70,8,22,8,3,'warm')+winR(90,25,8,40,8,5,'warm')+box(58,18,21,34,54,3,'copper')+dish(76,36,24,9)+mast(66,60,24,26)+
  box(66,80,3,12,12,12,'steel')+box(82,80,3,12,12,12,'steel')+ellipse(72,86,15.2,4,C.hole)+ellipse(88,86,15.2,4,C.hole)+pipe([[66,86,8],[60,86,8]],'copper',2.6)+lamp(72,74,10,12),
 robotics:()=>slab()+box(6,6,3,62,56,30,'steel')+winL(10,62,8,54,18,6,'glass',.86)+winR(68,11,8,46,18,5,'glass',.86,.95)+box(4,4,33,66,60,4,'copper')+box(16,16,37,34,26,10,'graphite')+winL(19,42,40,28,4,5,'warm')+cyl(82,20,3,8,22,'iron')+dome(82,20,25,8,'iron')+
  cyl(52,82,3,11,5,'graphite')+cyl(52,82,8,6,8,'copper')+line([[52,82,16],[40,82,38]],'steel',6)+line([[40,82,38],[66,84,46]],'titanium',4.6)+line([[66,84,46],[72,84,32]],'steel',3.6)+[[52,82,16],[40,82,38],[66,84,46]].map(p=>{const [a,b]=P(...p);return '<circle cx="'+n(a)+'" cy="'+n(b)+'" r="3.6" fill="'+C.copper+'"'+edge('copper',1.4)+'/>';}).join('')+line([[72,84,32],[69,84,26]],'titanium',1.6)+line([[72,84,32],[75,84,26]],'titanium',1.6)+box(66,76,3,16,16,8,'graphite')+crate(70,80,11,9,'titanium')+lamp(73,84,24,9,'cyan')+lamp(40,68,10,12),
 logistics:()=>slab()+box(6,8,3,58,34,20,'iron')+box(4,6,23,62,38,4,'graphite')+winL(10,42,8,50,9,5,'warm')+box(72,10,3,18,18,44,'steel')+prism(81,19,47,17,11,8,'glass',19)+prism(81,19,58,20,3,8,'copper')+mast(81,19,61,20)+winR(90,13,20,12,18,2,'warm',.5)+container(8,54,3,'copper')+container(8,68,3,'steel')+container(10,56,13,'graphite')+
  box(48,66,5,26,13,3,'dark')+box(50,67,8,17,11,11,'titanium')+box(68,67,6,8,11,10,'copper')+faceR(76,68.5,10,8,5,'glass',1)+line([[40,88,3.3],[94,88,3.3]],'copper',1)+line([[40,58,3.3],[94,58,3.3]],'copper',1)+lamp(80,72,7,12)+lamp(40,46,14,10),
 maintenance:()=>slab()+box(8,8,3,80,52,28,'iron')+box(6,6,31,84,56,4,'graphite')+[14,50].map(x=>faceL(x,60,3,30,22,'hole')+faceL(x+2,60,3,26,17,'warm',.8)+faceL(x+10,60,3,10,13,'dark')+faceL(x,60,26.5,30,2,'copper')).join('')+winR(88,14,12,40,9,4,'warm')+pipe([[20,20,42],[70,20,42],[70,48,42]],'steel',6)+box(16,34,35,20,14,8,'steel')+
  poly([[14,62,3.3],[44,62,3.3],[44,84,3.3],[14,84,3.3]],'#ffc772',' opacity=".2"')+poly([[50,62,3.3],[80,62,3.3],[80,84,3.3],[50,84,3.3]],'#ffc772',' opacity=".2"')+line([[47,62,3.4],[47,92,3.4]],'copper',1.4)+cyl(90,74,3,5,11,'copper')+cyl(90,87,3,5,11,'rust')+box(18,84,3,18,8,7,'copper')+crate(60,84,3,8,'steel')+lamp(30,72,8,14)+lamp(64,72,8,14)
};
const DEFS='<defs>'+['iron','steel','titanium','copper','rust','ore','graphite','glass','warm'].map(c=>'<linearGradient id="m-'+c+'"><stop stop-color="'+shade(c,.95)+'"/><stop offset=".3" stop-color="'+shade(c,1.35)+'"/><stop offset="1" stop-color="'+shade(c,.5)+'"/></linearGradient>').join('')+
 [['warm','#ffd08a'],['hot','#ff9a55'],['cyan','#8ff5ee']].map(([id,c])=>'<radialGradient id="g-'+id+'"><stop stop-color="'+c+'" stop-opacity=".95"/><stop offset=".25" stop-color="'+c+'" stop-opacity=".45"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>').join('')+
 '</defs>';
// The drawing of a stage; a stage without its own model uses the closest earlier one.
export function artOf(id,stage){
 if(id==='command')return COMMAND[Math.min(stage,COMMAND.length)-1]();
 return ART[id]();
}
const cellPos=(col,row)=>[TOP.x+col*CELL*WIDE,TOP.y+row*CELL*FLAT];
export function lotPosition(id){
 const lot=LOTS[id],size=lot.size||1,[x,y]=cellPos(lot.col,lot.row);
 return {x,y:y+(CELL-100*LOT)*FLAT*size,size,labelY:y+CELL*2*FLAT*size-12};
}
// The plaza is a picture of its own: no building is part of it.
function terrain(){
 const [px,py]=cellPos(0,0);
 // Landing pad: decoration on the only cell without a lot.
 const pad='<g transform="translate('+n(px)+' '+n(py+(CELL-100*LOT)*FLAT)+') scale('+LOT+')">'+ellipse(50,50,0,40,'#20262a',' fill-opacity=".45" stroke="'+C.copper+'" stroke-width="1.6"')+ellipse(50,50,0,31,'none',' stroke="#b3c0c8" stroke-width="1" stroke-dasharray="7 5"')+line([[38,36],[38,64]],'titanium',3)+line([[62,36],[62,64]],'titanium',3)+line([[38,50],[62,50]],'titanium',3)+[[50,10],[90,50],[50,90],[10,50]].map(([x,y])=>lamp(x,y,1,7)).join('')+'</g>';
 return '<image href="./assets/hub-base.webp" width="'+MAP.width+'" height="'+MAP.height+'" preserveAspectRatio="none"/>'+pad;
}
const shadow=w=>'<polygon points="'+pts([[-3,2],[w+2,-3],[w+9,w+9],[2,w+9]])+'" fill="#0b0d0e" fill-opacity=".38"/>';
const outline=(w,fill,stroke,dash,opacity=1)=>poly([[0,0],[w,0],[w,w],[0,w]],fill,' fill-opacity="'+opacity+'" stroke="'+stroke+'" stroke-width="1.6"'+(dash?' stroke-dasharray="6 5"':''));
const frame=(w,h)=>{let out='';for(const z of [h/2,h])out+=line([[4,w-4,z],[w-4,w-4,z],[w-4,4,z]],'copper',1.5);
 for(let i=0;i<=4;i++){const a=4+(w-8)*i/4;out+=line([[a,w-4,3],[a,w-4,h]],'copper',1.7)+line([[w-4,a,3],[w-4,a,h]],'copper',1.7,.8);}return out;};
const crane=(w,h)=>line([[w*.5,8,3],[w*.5,8,h]],'warm',3)+line([[w*.5-26,8,h],[w*.5+44,8,h]],'warm',2.6)+line([[w*.5-26,8,h],[w*.5,8,h+12],[w*.5+44,8,h]],'warm',1)+line([[w*.5+34,8,h],[w*.5+34,8,h-24]],'titanium',.9)+box(w*.5-28,4,h-7,9,8,7,'graphite');
const ICON={lock:'<path d="M-5 -1v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#c5d0d5" stroke-width="2.4"/><rect x="-8" y="-1" width="16" height="12" rx="2" fill="#c5d0d5"/>',plus:'<circle r="14" fill="#c47a41"/><path d="M-7 0H7M0 -7V7" stroke="#fff4e6" stroke-width="3.2" stroke-linecap="round"/>'};
// lots: {id:{level,stage,state,status,name,time}} — state is built, work, upgrade, queued, ready or locked.
export function baseMap(lots,{selected='',target='',level=1}={}){
 const order=Object.keys(LOTS).sort((a,b)=>LOTS[a].row+(LOTS[a].size?1:0)-LOTS[b].row-(LOTS[b].size?1:0));
 let ground='',labels='';
 for(const id of order){
  const lot=lots[id],pos=lotPosition(id),w=100*pos.size,mid=P(w/2,w/2);let art='';
  if(lot.stage)art=shadow(w)+artOf(id,lot.stage)+(lot.state==='upgrade'?crane(w,70*pos.size)+frame(w,26*pos.size):'');
  else if(lot.state==='work')art=outline(w,'#3a3029','#c47a41')+box(18,18,0,64,64,8,'slab')+crane(w,66)+frame(w,30);
  else if(lot.state==='locked')art=outline(w,'#1f282e','#aab6bc',true,.5)+'<g transform="translate(0 '+n(mid[1]-6)+') scale(1.1)">'+ICON.lock+'</g>';
  else art=outline(w,'#5a3a20','#e09a5c',true,.55)+(lot.state==='queued'?'':'<g transform="translate(0 '+n(mid[1]-3)+')">'+ICON.plus+'</g>');
  const attrs=' data-action="lot" data-id="'+id+'"';
  ground+='<g class="lot is-'+lot.state+(id===selected?' selected':'')+'"'+attrs+' role="button" tabindex="0" aria-pressed="'+(id===selected)+'" aria-label="'+lot.name+', '+(lot.level?'livello '+lot.level+', ':'')+lot.status.toLowerCase()+'" transform="translate('+n(pos.x)+' '+n(pos.y)+') scale('+LOT+')">'+art+
   '<polygon class="lot-ring" points="'+pts([[-4,-4],[w+4,-4],[w+4,w+4],[-4,w+4]])+'"/></g>';
  const text=LOTS[id].label,right=lot.time!==undefined?'<tspan class="lot-time" data-map-job="'+lot.uid+'" dx="7">'+lot.time+'</tspan>':lot.level?'<tspan class="lot-level" dx="7">'+lot.level+'</tspan>':'';
  const chars=text.length+(lot.time!==undefined?7:lot.level?3:0),width=chars*10.4+18;
  labels+='<g class="lot-label is-'+lot.state+(id===selected?' selected':'')+(id===target?' target':'')+'"'+attrs+' aria-hidden="true" transform="translate('+n(pos.x)+' '+n(pos.labelY)+')"><rect x="'+n(-width/2)+'" y="-15" width="'+n(width)+'" height="29" rx="6"/><text y="6" text-anchor="middle">'+text+right+'</text></g>';
 }
 return '<svg id="base-map" viewBox="0 0 '+MAP.width+' '+MAP.height+'" role="group" aria-label="Mappa della base, HUB '+level+'">'+DEFS+'<g aria-hidden="true">'+terrain()+'</g>'+ground+labels+'</svg>';
}
