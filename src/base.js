import {BUILDINGS,DEPARTMENTS} from './data.js';
// Isometric base: the ground, the lots and the buildings are separate pictures placed in one SVG.
// A building picture depends only on the saved level, never on a running upgrade.
// Lots and building sites use local ground units: x runs down-right, y runs down-left, z runs up.
export const MAP={width:960,height:1100};
const LOT=.96;
// A real industrial campus: irregular groups of work sites, not a regular grid.
// x,y locate the centre of a plot on the photographed ground; size is its visual tier.
export const LOTS={
 mine:{x:250,y:245,district:'industry',label:'Miniera'},
 furnace:{x:445,y:170,district:'industry',label:'Altoforno'},
 power:{x:180,y:420,district:'industry',label:'Centrale'},
 assembly:{x:225,y:590,district:'industry',label:'Assemblaggio'},
 recycling:{x:190,y:735,district:'industry',label:'Riciclo'},
 structural:{x:625,y:210,district:'research',label:'Strutturale'},
 energyLab:{x:790,y:330,district:'research',label:'Lab. energia'},
 dataCenter:{x:750,y:490,district:'research',label:'Centro dati'},
 robotics:{x:800,y:660,district:'research',label:'Lab. robotico'},
 command:{x:475,y:480,size:2,district:'command',label:'Comando'},
 warehouse:{x:600,y:705,district:'logistics',label:'Magazzino'},
 logistics:{x:375,y:765,district:'logistics',label:'Logistica'},
 hangar:{x:460,y:930,district:'logistics',label:'Hangar'},
 maintenance:{x:655,y:870,district:'logistics',label:'Manutenzione'}
};
export const DISTRICTS={industry:'#c18c51',research:'#72a9b0',logistics:'#abb198',command:'#e3ae6e'};
// Fit the entire map inside the available viewport; zoom is always relative to this overview.
export function mapZoomLimits(width,height){
 const fit=Math.min(width/MAP.width,height/MAP.height);
 return {fit,maxFactor:3.5};
}
// The 30 HUB levels share six architectural stages. Levels 1–5 may have minor initial-stage variants.
export const HUB_STAGES=[
 {start:1,end:5,name:"Officina sperimentale"},
 {start:6,end:10,name:"Centro industriale"},
 {start:11,end:15,name:"Quartier generale tecnologico"},
 {start:16,end:20,name:"Complesso di ricerca avanzato"},
 {start:21,end:29,name:"Megastruttura futuristica"},
 {start:30,end:30,name:"Cittadella Prometheus"}
];
// Stages I-IV of ordinary buildings; command stages use the thresholds above.
export function stageOf(id,level,departments={}){
 if(!level)return 0;
 if(id==='command')return level>=30?6:level>=21?5:level>=16?4:level>=11?3:level>=6?2:1;
 if(id==='mine'){
  const levels=Object.keys(DEPARTMENTS).map(d=>departments[d]||0);
  if(levels.every(n=>n>=10))return 4;
  const mean=levels.reduce((a,b)=>a+b,0)/levels.length;
  return mean>=6?3:mean>=4?2:1;
 }
 return level>=10?4:level>=6?3:level>=4?2:1;
}
const n=v=>Math.round(v*10)/10;
// Ground axes follow the roughly 26-degree paved plaza and perimeter walls.
const WIDE=1,FLAT=.48;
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
const round=(cx,cy,z,r)=>{const [x,y]=P(cx,cy,z);return {x,y,rx:r*1.414,ry:r*.679};};
const ellipse=(cx,cy,z,r,fill,extra='')=>{const e=round(cx,cy,z,r);return '<ellipse cx="'+n(e.x)+'" cy="'+n(e.y)+'" rx="'+n(e.rx)+'" ry="'+n(e.ry)+'" fill="'+fill+'"'+extra+'/>';};
// Regular prism, optionally tapered: only the faces turned to the viewer are drawn.
const prism=(cx,cy,z,r,h,sides,color,top=r,open=false)=>{const at=(i,q)=>{const a=(i+.5)/sides*2*Math.PI;return [cx+Math.cos(a)*q,cy+Math.sin(a)*q];};let out='';
 for(let i=0;i<sides;i++){const a=(i+1)/sides*2*Math.PI,nx=Math.cos(a),ny=Math.sin(a);if(nx+ny<=.01)continue;out+=poly([[...at(i,r),z],[...at(i+1,r),z],[...at(i+1,top),z+h],[...at(i,top),z+h]],shade(color,.8+.26*ny-.2*nx),edge(color,1.4));}
 return open?out:out+poly(Array.from({length:sides},(_,i)=>[...at(i,top),z+h]),shade(color,1.24),edge(color,1.6));};
const line=(list,color,width=1.5,f=1)=>'<polyline points="'+pts(list)+'" fill="none" stroke="'+shade(color,f)+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
const lamp=(x,y,z,r=5,kind='warm')=>{const [a,b]=P(x,y,z);return '<circle cx="'+n(a)+'" cy="'+n(b)+'" r="'+r+'" fill="url(#g-'+kind+')"/>';};
// One picture per building and stage, drawn by Daniele: transparent, with its natural size.
export const SPRITES={
 'power-1':['./assets/buildings/power-1.webp',288,263],
 'power-2':['./assets/buildings/power-2.webp',302,298],
 'power-3':['./assets/buildings/power-3.webp',305,300],
 'power-4':['./assets/buildings/power-4.webp',306,291],
 'hangar-1':['./assets/buildings/hangar-1.webp',308,247],
 'hangar-2':['./assets/buildings/hangar-2.webp',312,273],
 'hangar-3':['./assets/buildings/hangar-3.webp',313,280],
 'hangar-4':['./assets/buildings/hangar-4.webp',311,260],
 'warehouse-1':['./assets/buildings/warehouse-1.webp',310,262],
 'warehouse-2':['./assets/buildings/warehouse-2.webp',312,283],
 'warehouse-3':['./assets/buildings/warehouse-3.webp',314,290],
 'warehouse-4':['./assets/buildings/warehouse-4.webp',307,261],
 'assembly-1':['./assets/buildings/assembly-1.webp',309,275],
 'assembly-2':['./assets/buildings/assembly-2.webp',310,298],
 'assembly-3':['./assets/buildings/assembly-3.webp',311,294],
 'assembly-4':['./assets/buildings/assembly-4.webp',308,273],
 'dataCenter-1':['./assets/buildings/dataCenter-1.webp',309,296],
 'dataCenter-2':['./assets/buildings/dataCenter-2.webp',311,300],
 'dataCenter-3':['./assets/buildings/dataCenter-3.webp',313,298],
 'dataCenter-4':['./assets/buildings/dataCenter-4.webp',307,301],
 'mine-1':['./assets/buildings/mine-1.webp',307,278],
 'mine-2':['./assets/buildings/mine-2.webp',311,291],
 'mine-3':['./assets/buildings/mine-3.webp',311,300],
 'mine-4':['./assets/buildings/mine-4.webp',308,292],
 'furnace-1':['./assets/buildings/furnace-1.webp',264,275],
 'furnace-2':['./assets/buildings/furnace-2.webp',282,289],
 'furnace-3':['./assets/buildings/furnace-3.webp',302,294],
 'furnace-4':['./assets/buildings/furnace-4.webp',305,301],
 'structural-1':['./assets/buildings/structural-1.webp',297,259],
 'structural-2':['./assets/buildings/structural-2.webp',306,280],
 'structural-3':['./assets/buildings/structural-3.webp',307,286],
 'structural-4':['./assets/buildings/structural-4.webp',301,295],
 'maintenance-1':['./assets/buildings/maintenance-1.webp',298,264],
 'maintenance-2':['./assets/buildings/maintenance-2.webp',306,280],
 'maintenance-3':['./assets/buildings/maintenance-3.webp',306,292],
 'maintenance-4':['./assets/buildings/maintenance-4.webp',304,288],
 'energyLab-1':['./assets/buildings/energyLab-1.webp',281,283],
 'energyLab-2':['./assets/buildings/energyLab-2.webp',286,267],
 'energyLab-3':['./assets/buildings/energyLab-3.webp',292,288],
 'energyLab-4':['./assets/buildings/energyLab-4.webp',302,293],
 'logistics-1':['./assets/buildings/logistics-1.webp',293,256],
 'logistics-2':['./assets/buildings/logistics-2.webp',307,274],
 'logistics-3':['./assets/buildings/logistics-3.webp',306,287],
 'logistics-4':['./assets/buildings/logistics-4.webp',306,299],
 'robotics-1':['./assets/buildings/robotics-1.webp',291,254],
 'robotics-2':['./assets/buildings/robotics-2.webp',295,281],
 'robotics-3':['./assets/buildings/robotics-3.webp',299,270],
 'robotics-4':['./assets/buildings/robotics-4.webp',303,293],
 'recycling-1':['./assets/buildings/recycling-1.webp',226,221],
 'recycling-2':['./assets/buildings/recycling-2.webp',231,233],
 'recycling-3':['./assets/buildings/recycling-3.webp',237,236],
 'recycling-4':['./assets/buildings/recycling-4.webp',305,299],
 'command-1':['./assets/buildings/command-1.webp',720,715],
 'command-2':['./assets/buildings/command-2.webp',720,718],
 'command-3':['./assets/buildings/command-3.webp',720,750],
 'command-4':['./assets/buildings/command-4.webp',720,773],
 'command-5':['./assets/buildings/command-5.webp',720,693],
 'command-6':['./assets/buildings/command-6.webp',720,680],
 'command-11':['./assets/buildings/command-11.webp',720,695],
 'command-16':['./assets/buildings/command-16.webp',720,705],
 'command-21':['./assets/buildings/command-21.webp',720,765],
 'command-30':['./assets/buildings/command-30.webp',720,725]
};
const DEFS='<defs>'+['iron','steel','titanium','copper','rust','ore','graphite','glass','warm'].map(c=>'<linearGradient id="m-'+c+'"><stop stop-color="'+shade(c,.95)+'"/><stop offset=".3" stop-color="'+shade(c,1.35)+'"/><stop offset="1" stop-color="'+shade(c,.5)+'"/></linearGradient>').join('')+
 [['warm','#ffd08a'],['hot','#ff9a55'],['cyan','#8ff5ee']].map(([id,c])=>'<radialGradient id="g-'+id+'"><stop stop-color="'+c+'" stop-opacity=".95"/><stop offset=".25" stop-color="'+c+'" stop-opacity=".45"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>').join('')+
 '<radialGradient id="m-shadow"><stop offset=".55" stop-color="#0b0d0e" stop-opacity=".5"/><stop offset="1" stop-color="#0b0d0e" stop-opacity="0"/></radialGradient></defs>';
// The base plate of every picture is as wide as its lot; the command centre is larger.
export function spriteId(id,stage,level=0){
 if(id!=='command')return id+'-'+stage;
 // The five variants already implemented at HUB1–5 are optional details of stage I.
 const spec=HUB_STAGES[Math.min(6,Math.max(1,stage))-1];
 return 'command-'+(stage===1&&level>=1&&level<=5?level:spec.start);
}
export function artOf(id,stage,level=0){
 const [href,w,h]=SPRITES[spriteId(id,stage,level)],big=id==='command',width=big?300:178,height=width*h/w*.90,bottom=big?155:96;
 // Transparent corners do not take the tap: the building body does.
 const body=[[0,.8],[.4,1],[1,.72],[.82,.38],[.6,.12],[.18,.36]].map(([a,b])=>n((a-.5)*width)+','+n(bottom-height*(1-b))).join(' ');
 return '<image preserveAspectRatio="none" href="'+href+'" x="'+n(-width/2)+'" y="'+n(bottom-height)+'" width="'+width+'" height="'+n(height)+'"/><polygon class="lot-body" points="'+body+'"/>';
}
// The same picture outside the map, for cards. A building not yet built is shown as a plan.
export function picture(id,stage,plan=false,level=0){
 const [src,w,h]=SPRITES[spriteId(id,stage,level)];
 return '<img class="lot-picture'+(plan?' plan':'')+'" src="'+src+'" width="'+w+'" height="'+h+'" alt="">';
}
// These are ground-plane footprints, independent of the height of the sprite.
export function lotPosition(id){
 const lot=LOTS[id],size=lot.size||1,w=size>1?160:100,half=w*FLAT*LOT;
 return {x:lot.x,y:lot.y-half,centerY:lot.y,w,size,rx:w*WIDE*LOT,ry:half,labelY:lot.y+half+21};
}
// Roads sit in the same flat projected plane as the lots. Paths are decorative, not gameplay nodes.
export const ROADS=[
 {id:'command-loop',path:'M 475 380 L 685 480 L 475 580 L 265 480 Z',major:true},
 {id:'industry-north',path:'M 475 380 L 280 286 L 120 363'},
 {id:'industry-south',path:'M 265 480 L 140 540 L 96 519'},
 {id:'research-north',path:'M 475 380 L 590 325 L 735 255'},
 {id:'research-east',path:'M 685 480 L 825 413 L 884 441'},
 {id:'logistics-avenue',path:'M 475 580 L 350 640 L 480 702 L 590 755 L 713 814',major:true},
 {id:'logistics-front',path:'M 590 755 L 480 808 L 362 865 L 438 901'},
 {id:'industry-front',path:'M 350 640 L 230 698 L 149 659'},
 {id:'research-south',path:'M 685 480 L 834 552 L 867 568'},
];
const roadPath=({id,path,major})=>{
 const width=major?29:22;
 return '<g data-road="'+id+'"><path d="'+path+'" fill="none" stroke="#2c3231" stroke-opacity=".27" stroke-width="'+(width+8)+'" stroke-linejoin="round" stroke-linecap="round"/>'+ 
 '<path d="'+path+'" fill="none" stroke="#b4aa91" stroke-opacity=".49" stroke-width="'+(width+3)+'" stroke-linejoin="round" stroke-linecap="round"/>'+ 
 '<path d="'+path+'" fill="none" stroke="#515451" stroke-opacity=".72" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>'+ 
 '<path d="'+path+'" fill="none" stroke="'+(major?'#d7bc83':'#c6c2ab')+'" stroke-opacity=".65" stroke-width="1.7" stroke-dasharray="12 10" stroke-linejoin="round"/></g>';
};
// Discreet services (pallets, barriers, cable boxes), sized to the same ground plane.
function service(x,y,type='crate'){
 let art='';
 if(type==='crate')art=box(0,0,0,15,12,10,'ore')+box(18,0,0,12,12,8,'graphite')+line([[0,15,1],[30,15,1]],'iron',2);
 if(type==='barrier')art=box(0,0,0,28,5,5,'graphite')+box(2,0,5,8,5,2,'warm')+box(18,0,5,8,5,2,'warm');
 if(type==='cable')art=box(0,0,0,11,15,7,'iron')+line([[5,15,1],[5,30,1],[27,30,1]],'copper',2)+lamp(5,6,8,4,'cyan');
 return '<g transform="translate('+x+' '+y+')" opacity=".88">'+art+'</g>';
}
// Paving and marked footprints provide one district aesthetic for all four architectural stages.
function foundation(id,w){
 const col=DISTRICTS[LOTS[id].district];
 const outer=poly([[-5,-5],[w+5,-5],[w+5,w+5],[-5,w+5]],'#302f2a',' fill-opacity=".5" stroke="#403c31" stroke-width="1.5"');
 const slab=poly([[0,0],[w,0],[w,w],[0,w]],'#9f9986',' fill-opacity=".31" stroke="#a9a28d" stroke-opacity=".85" stroke-width="1.3"');
 // Two contrasting curb panels at the front of each plot, rather than a floating black square.
 const curb=poly([[0,w-4],[w,w-4],[w,w],[0,w]],col,' fill-opacity=".65"')+poly([[w-4,0],[w,0],[w,w],[w-4,w]],col,' fill-opacity=".65"');
 let corners='';for(const [x,y] of [[5,5],[w-10,5],[5,w-10],[w-10,w-10]])corners+=poly([[x,y],[x+5,y],[x+5,y+5],[x,y+5]],'#ded4b2',' fill-opacity=".8"');
 return outer+slab+curb+corners;
}
function terrain(){
 const pad='<g transform="translate(760 174) scale(.77)">'+ellipse(50,50,0,40,'#333b3a',' fill-opacity=".73" stroke="#c2a676" stroke-width="2"')+ellipse(50,50,0,31,'none',' stroke="#d5d8ce" stroke-width="1.4" stroke-dasharray="7 5"')+line([[38,36],[38,64]],'titanium',3)+line([[62,36],[62,64]],'titanium',3)+line([[38,50],[62,50]],'titanium',3)+[[50,10],[90,50],[50,90],[10,50]].map(([x,y])=>lamp(x,y,1,7)).join('')+'</g>';
 return '<image href="./assets/hub-base.webp" width="'+MAP.width+'" height="'+MAP.height+'" preserveAspectRatio="none"/><g class="base-roads" pointer-events="none" aria-hidden="true">'+ROADS.map(roadPath).join('')+'</g>'+pad+
 '<g class="base-details" aria-hidden="true">'+[[114,394,'barrier'],[359,270,'crate'],[123,649,'crate'],[325,685,'barrier'],[852,420,'cable'],[713,396,'cable'],[558,647,'barrier'],[706,762,'crate'],[366,890,'barrier'],[578,932,'crate']].map(([x,y,kind])=>service(x,y,kind)).join('')+'</g>';
}
const shadow=big=>'<ellipse cx="0" cy="'+(big?120:66)+'" rx="'+(big?148:85)+'" ry="'+(big?48:32)+'" fill="url(#m-shadow)"/>';
const outline=(w,fill,stroke,dash,opacity=1)=>poly([[0,0],[w,0],[w,w],[0,w]],fill,' fill-opacity="'+opacity+'" stroke="'+stroke+'" stroke-width="1.6"'+(dash?' stroke-dasharray="6 5"':''));
const frame=(w,h)=>{let out='';for(const z of [h/2,h])out+=line([[4,w-4,z],[w-4,w-4,z],[w-4,4,z]],'copper',1.5);
 for(let i=0;i<=4;i++){const a=4+(w-8)*i/4;out+=line([[a,w-4,3],[a,w-4,h]],'copper',1.7)+line([[w-4,a,3],[w-4,a,h]],'copper',1.7,.8);}return out;};
const crane=(w,h)=>line([[w*.5,8,3],[w*.5,8,h]],'warm',3)+line([[w*.5-26,8,h],[w*.5+44,8,h]],'warm',2.6)+line([[w*.5-26,8,h],[w*.5,8,h+12],[w*.5+44,8,h]],'warm',1)+line([[w*.5+34,8,h],[w*.5+34,8,h-24]],'titanium',.9)+box(w*.5-28,4,h-7,9,8,7,'graphite');
const ICON={lock:'<path d="M-5 -1v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#c5d0d5" stroke-width="2.4"/><rect x="-8" y="-1" width="16" height="12" rx="2" fill="#c5d0d5"/>',plus:'<circle r="14" fill="#c47a41"/><path d="M-7 0H7M0 -7V7" stroke="#fff4e6" stroke-width="3.2" stroke-linecap="round"/>'};
// lots: {id:{level,stage,state,status,name,time,uid,done}} — state is built, work, upgrade, queued, ready or locked.
export function baseMap(lots,{selected='',target='',level=1}={}){
 const order=Object.keys(LOTS).sort((a,b)=>LOTS[a].y-LOTS[b].y);
 let foundations='',ground='',labels='';
 for(const id of order){
  const lot=lots[id],pos=lotPosition(id),w=pos.w,mid=P(w/2,w/2);let art='';
  foundations+='<g transform="translate('+n(pos.x)+' '+n(pos.y)+') scale('+LOT+')" data-district="'+LOTS[id].district+'" pointer-events="none">'+foundation(id,w)+'</g>';
  if(lot.stage)art=shadow(pos.size>1)+artOf(id,lot.stage,lot.level)+(lot.state==='upgrade'?(pos.size>1?'<g transform="translate(0 20) scale(.8)">':'<g>')+crane(w,96*pos.size)+frame(w,24*pos.size)+'</g>':'');
  else if(lot.state==='work')art=outline(w,'#3a3029','#c47a41')+box(18,18,0,64,64,8,'slab')+crane(w,66)+frame(w,30);
  else if(lot.state==='locked')art=outline(w,'#343c3c','#b8bdaf',true,.44)+'<g transform="translate(0 '+n(mid[1]-6)+') scale(1.1)">'+ICON.lock+'</g>';
  else art=outline(w,'#5a3a20','#e09a5c',true,.55)+(lot.state==='queued'?'':'<g transform="translate(0 '+n(mid[1]-3)+')">'+ICON.plus+'</g>');
  const attrs=' data-action="lot" data-id="'+id+'"';
  ground+='<g class="lot is-'+lot.state+(id===selected?' selected':'')+'"'+attrs+' role="button" tabindex="0" aria-pressed="'+(id===selected)+'" aria-label="'+lot.name+', '+(lot.level?'livello '+lot.level+', ':'')+lot.status.toLowerCase()+'" transform="translate('+n(pos.x)+' '+n(pos.y)+') scale('+LOT+')">'+art+
   '<polygon class="lot-ring" points="'+pts([[-4,-4],[w+4,-4],[w+4,w+4],[-4,w+4]])+'"/></g>';
  // Name plate with the level on a round badge; works show the time left and a bar.
  const text=LOTS[id].label,running=lot.time!==undefined,width=text.length*11.7+(running?91:24)+(lot.level?24:0),left=-width/2,shift=lot.level?24:0,labelX=Math.max(width/2+21,Math.min(MAP.width-width/2-12,pos.x));
  labels+='<g class="lot-label is-'+lot.state+(id===selected?' selected':'')+(id===target?' target':'')+'"'+attrs+' aria-hidden="true" transform="translate('+n(labelX)+' '+n(pos.labelY)+')"><rect class="plate" x="'+n(left)+'" y="-15" width="'+n(width)+'" height="30" rx="6"/>'+
   '<text x="'+n(shift/2)+'" y="5" text-anchor="middle">'+text+(running?'<tspan class="lot-time" data-map-job="'+lot.uid+'" dx="7">'+lot.time+'</tspan>':'')+'</text>'+
   (lot.level?'<circle cx="'+n(left+4)+'" r="18"/><text class="lot-level" x="'+n(left+4)+'" y="7" text-anchor="middle">'+lot.level+'</text>':'')+
   (running?'<rect class="bar" x="-40" y="17" width="80" height="6" rx="3"/><rect class="bar-done" x="-40" y="17" width="'+n(80*Math.min(1,lot.done||0))+'" height="6" rx="3" data-map-bar="'+lot.uid+'"/>':'')+'</g>';
 }
 return '<svg id="base-map" viewBox="0 0 '+MAP.width+' '+MAP.height+'" role="group" aria-label="Mappa della base, HUB '+level+'">'+DEFS+'<g aria-hidden="true">'+terrain()+foundations+'</g>'+ground+labels+'</svg>';
}
