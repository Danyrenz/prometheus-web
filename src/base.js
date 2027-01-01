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
// Keep the entire playable map at its original aspect ratio. The SVG canvas
// expands into the remaining viewport, showing only continuation of the terrain.
export function mapCamera(viewWidth,viewHeight,factor=1){
 const {fit,maxFactor}=mapZoomLimits(viewWidth,viewHeight);
 factor=Math.max(1,Math.min(maxFactor,factor));
 const zoom=fit*factor,mapWidth=MAP.width*zoom,mapHeight=MAP.height*zoom;
 const width=Math.max(viewWidth,mapWidth),height=Math.max(viewHeight,mapHeight);
 const offsetX=(width-mapWidth)/2,offsetY=(height-mapHeight)/2;
 const viewBox=[-offsetX/zoom,-offsetY/zoom,width/zoom,height/zoom];
 return {factor,zoom,maxFactor,mapWidth,mapHeight,width,height,offsetX,offsetY,viewBox,viewWidth,viewHeight};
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
// Normalized lower alpha contour of each approved, unmodified sprite, measured offline.
// First value is the lowest opaque row; the next 17 are samples from x=.035 to .965.
// This keeps shadows attached to the real base rather than a generic floating ellipse.
export const CONTACT_EDGES={
 'assembly-1':[989,750,797,844,889,938,985,987,967,945,925,905,882,862,842,820,800,778],
 'assembly-2':[993,776,820,860,906,946,990,990,973,951,933,913,893,873,857,836,819,799],
 'assembly-3':[997,779,821,867,908,950,993,993,973,954,935,915,895,881,861,840,820,799],
 'assembly-4':[996,788,833,870,910,947,989,989,971,952,934,917,901,883,864,846,824,810],
 'command-1':[992,797,832,868,903,940,973,992,978,958,937,936,922,901,881,863,825,804],
 'command-11':[988,813,845,877,908,940,971,988,977,960,950,957,940,921,904,886,843,820],
 'command-16':[989,838,865,892,919,948,974,989,977,959,965,949,935,919,906,879,858,835],
 'command-2':[992,813,848,885,921,957,990,987,968,971,951,930,911,887,866,845,823,802],
 'command-21':[990,835,860,886,910,936,959,984,990,974,970,956,942,929,918,886,859,831],
 'command-3':[992,808,844,877,913,947,983,992,975,956,936,929,911,891,873,844,825,805],
 'command-30':[994,836,859,884,908,931,956,979,994,978,958,945,932,919,890,863,838,812],
 'command-4':[992,817,851,885,918,952,986,992,978,961,947,939,922,906,890,865,848,826],
 'command-5':[991,799,835,870,905,939,974,991,977,958,945,951,935,916,898,880,828,810],
 'command-6':[988,801,832,862,891,922,951,981,988,972,950,928,926,907,887,865,828,806],
 'dataCenter-1':[997,774,818,860,909,951,993,990,971,953,934,916,895,877,855,834,818,798],
 'dataCenter-2':[993,783,824,871,914,960,993,983,968,948,930,913,893,877,850,833,814,797],
 'dataCenter-3':[993,779,819,867,908,953,990,987,967,950,930,913,896,876,859,834,819,799],
 'dataCenter-4':[993,802,834,875,912,947,981,991,973,972,953,937,920,894,877,859,839,821],
 'energyLab-1':[993,815,851,883,915,946,981,993,978,961,943,940,922,907,887,869,837,816],
 'energyLab-2':[993,793,835,871,906,944,980,993,974,963,946,925,906,880,861,845,822,798],
 'energyLab-3':[993,811,849,884,918,953,988,991,972,955,955,941,924,906,885,851,830,809],
 'energyLab-4':[993,804,837,881,916,952,990,990,973,956,947,928,915,898,881,858,840,821],
 'furnace-1':[996,793,828,868,898,937,966,993,989,971,956,942,931,916,897,875,857,833],
 'furnace-2':[993,798,836,875,913,948,985,993,979,962,945,934,920,903,878,860,837,820],
 'furnace-3':[993,784,824,862,901,940,974,993,980,963,946,939,925,905,886,861,837,818],
 'furnace-4':[993,811,842,878,911,942,975,990,973,950,970,948,934,917,914,880,864,849],
 'hangar-1':[992,721,765,814,860,909,962,992,984,960,932,903,879,854,830,806,779,754],
 'hangar-2':[993,770,810,853,903,943,985,993,971,949,927,905,879,855,835,813,791,766],
 'hangar-3':[993,768,812,854,898,944,987,989,972,950,932,911,886,865,845,825,804,782],
 'hangar-4':[996,735,778,823,870,912,955,994,979,954,933,912,893,873,850,819,798,777],
 'logistics-1':[988,799,844,889,934,979,988,971,947,924,902,879,855,832,809,787,766,740],
 'logistics-2':[993,785,830,874,918,964,993,985,967,945,927,909,891,869,847,828,807,786],
 'logistics-3':[993,793,833,876,920,963,993,986,969,972,967,948,929,909,889,868,847,824],
 'logistics-4':[993,808,846,881,916,954,988,988,973,954,940,923,906,890,873,858,839,823],
 'maintenance-1':[992,769,816,871,922,972,992,979,962,943,924,905,886,864,843,824,807,786],
 'maintenance-2':[996,788,836,884,929,976,996,980,961,940,923,904,886,861,840,821,800,782],
 'maintenance-3':[993,796,837,889,932,973,993,979,962,949,932,914,899,881,860,842,825,808],
 'maintenance-4':[993,800,835,878,911,948,990,991,972,956,938,920,904,885,868,852,830,812],
 'mine-1':[993,797,840,887,930,976,993,978,959,939,935,979,983,968,946,924,906,885],
 'mine-2':[993,794,832,877,918,963,993,983,964,945,945,979,966,948,928,911,890,869],
 'mine-3':[993,788,828,871,911,951,977,967,947,940,977,993,977,957,940,918,900,880],
 'mine-4':[993,823,858,897,930,967,993,980,960,942,960,993,983,962,947,928,911,894],
 'power-1':[992,771,812,854,899,942,985,992,977,954,935,914,892,871,844,821,800,779],
 'power-2':[993,777,813,849,893,930,968,993,985,964,943,924,903,883,861,837,819,797],
 'power-3':[993,775,815,851,894,932,970,993,985,967,947,927,907,887,870,844,827,805],
 'power-4':[993,771,811,851,893,932,967,993,978,959,940,924,907,887,866,842,823,804],
 'recycling-1':[991,748,787,828,864,914,955,986,986,969,955,937,919,900,882,864,846,829],
 'recycling-2':[991,773,807,851,888,931,970,991,979,961,944,927,910,888,871,854,837,824],
 'recycling-3':[992,767,809,847,881,928,975,992,979,962,945,928,915,890,873,856,839,826],
 'recycling-4':[993,801,841,877,916,952,988,993,973,958,941,923,910,890,876,860,843,821],
 'robotics-1':[992,774,821,865,915,959,992,984,965,945,925,906,888,866,846,827,809,787],
 'robotics-2':[993,795,838,881,923,964,993,982,964,947,929,913,897,877,858,843,826,808],
 'robotics-3':[993,785,828,872,919,964,993,981,963,944,930,911,893,874,852,837,817,796],
 'robotics-4':[993,802,845,874,913,950,985,990,973,956,936,922,901,884,867,850,829,812],
 'structural-1':[992,770,820,869,917,965,992,981,959,940,919,900,876,855,836,815,793,772],
 'structural-2':[993,775,821,870,919,964,993,977,957,939,920,900,882,861,840,821,800,782],
 'structural-3':[997,773,822,867,914,962,997,986,967,948,928,906,888,868,848,827,804,781],
 'structural-4':[997,803,842,878,915,951,987,993,976,958,942,925,909,893,875,858,841,824],
 'warehouse-1':[992,734,782,828,874,924,966,992,981,954,932,908,886,859,836,813,790,767],
 'warehouse-2':[993,778,816,859,905,947,986,993,979,958,937,919,899,876,855,837,816,796],
 'warehouse-3':[993,766,810,850,900,939,983,990,977,956,939,921,900,879,859,838,818,800],
 'warehouse-4':[992,739,784,824,870,909,954,992,981,954,939,916,897,874,852,826,807,785],
};
const terrainExtension='<image id="base-terrain-raster" href="./assets/hub-base.webp" width="'+MAP.width+'" height="'+MAP.height+'" preserveAspectRatio="none"/>'+
 '<pattern id="base-terrain-extension" patternUnits="userSpaceOnUse" width="'+(MAP.width*2)+'" height="'+(MAP.height*2)+'">'+
 '<use href="#base-terrain-raster" xlink:href="#base-terrain-raster"/>'+
 '<use href="#base-terrain-raster" xlink:href="#base-terrain-raster" transform="translate('+(MAP.width*2)+' 0) scale(-1 1)"/>'+
 '<use href="#base-terrain-raster" xlink:href="#base-terrain-raster" transform="translate(0 '+(MAP.height*2)+') scale(1 -1)"/>'+
 '<use href="#base-terrain-raster" xlink:href="#base-terrain-raster" transform="translate('+(MAP.width*2)+' '+(MAP.height*2)+') scale(-1 -1)"/></pattern>'+
 // The fence has opposite slopes above and below the courtyard. Correct the
 // reflected strips along those slopes so the receding sides continue naturally.
 [['left-upper',-.96,0],['left-lower',.96,0],['right-upper',.96,-.96*MAP.width],['right-lower',-.96,.96*MAP.width]].map(([id,k,y])=>'<pattern id="terrain-'+id+'" href="#base-terrain-extension" xlink:href="#base-terrain-extension" patternTransform="matrix(1 '+k+' 0 1 0 '+y+')"/>').join('')+
 '<linearGradient id="terrain-side-blend" x1="0" y1="0" x2="0" y2="1"><stop offset=".37" stop-color="black"/><stop offset=".63" stop-color="white"/></linearGradient>'+
 '<mask id="terrain-lower-mask" maskUnits="userSpaceOnUse" x="-260" y="0" width="1480" height="'+MAP.height+'"><rect x="-260" y="0" width="1480" height="'+MAP.height+'" fill="url(#terrain-side-blend)"/></mask>';
const terrainSides=()=>{
 const side=(id)=>'<rect data-terrain-side="'+id+'" x="0" y="0" width="0" height="'+MAP.height+'" fill="url(#terrain-'+id+'-upper)"/>'+
 '<rect data-terrain-side="'+id+'" x="0" y="0" width="0" height="'+MAP.height+'" fill="url(#terrain-'+id+'-lower)" mask="url(#terrain-lower-mask)"/>';
 return '<g id="base-terrain-sides" display="none" aria-hidden="true" pointer-events="none">'+side('left')+side('right')+'</g>';
};
const DEFS='<defs>'+terrainExtension+['iron','steel','titanium','copper','rust','ore','graphite','glass','warm'].map(c=>'<linearGradient id="m-'+c+'"><stop stop-color="'+shade(c,.95)+'"/><stop offset=".3" stop-color="'+shade(c,1.35)+'"/><stop offset="1" stop-color="'+shade(c,.5)+'"/></linearGradient>').join('')+
 [['warm','#ffd08a'],['hot','#ff9a55'],['cyan','#8ff5ee']].map(([id,c])=>'<radialGradient id="g-'+id+'"><stop stop-color="'+c+'" stop-opacity=".95"/><stop offset=".25" stop-color="'+c+'" stop-opacity=".45"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>').join('')+
 '<filter id="contact-soft" x="-35%" y="-120%" width="180%" height="340%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="3.8"/></filter><filter id="contact-tight" x="-20%" y="-65%" width="150%" height="230%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.25"/></filter></defs>';
// The base plate of every picture is as wide as its lot; the command centre is larger.
export function spriteId(id,stage,level=0){
 if(id!=='command')return id+'-'+stage;
 // The five variants already implemented at HUB1–5 are optional details of stage I.
 const spec=HUB_STAGES[Math.min(6,Math.max(1,stage))-1];
 return 'command-'+(stage===1&&level>=1&&level<=5?level:spec.start);
}
// The two lower front edges are measured with a linear fit, excluding the apex.
const edgeFit=points=>{
 let sx=0,sy=0,sxx=0,sxy=0;const len=points.length;
 for(const [x,y] of points){sx+=x;sy+=y;sxx+=x*x;sxy+=x*y;}
 const slope=(len*sxy-sx*sy)/(len*sxx-sx*sx);
 return {slope,intercept:(sy-slope*sx)/len};
};
// The artwork is a 2D perspective image. A vertical affine correction makes both
// ground axes parallel to the paved lots while preserving vertical wall edges.
export function spriteGeometry(id,stage,level=0){
 const key=spriteId(id,stage,level),[href,w,h]=SPRITES[key],big=id==='command',nominal=big?300:178,span=big?160:100;
 const [, ...profile]=CONTACT_EDGES[key],axis=FLAT/WIDE,foot=2*span*FLAT-(big?4:3);
 const nominalHeight=nominal*h/w*.90;
 const samples=profile.map((v,i)=>[nominal*(.035+.93*i/16-.5),nominalHeight*v/1000]);
 const nominalLeft=edgeFit(samples.slice(0,5)),nominalRight=edgeFit(samples.slice(-6));
 const stretch=2*axis/(nominalLeft.slope-nominalRight.slope),skew=axis-stretch*nominalLeft.slope;
 // Rare tall variants need a small uniform compensation to keep their roofs
 // clear of the neighbouring buildings while retaining the two corrected slopes.
 const compensation=Math.min(1,(big?1.13:1.15)/stretch),width=nominal*compensation,height=nominalHeight*compensation;
 const raw=samples.map(([x,y])=>[x*compensation,y*compensation]);
 const left=edgeFit(raw.slice(0,5)),right=edgeFit(raw.slice(-6));
 // Keep the front corner close to the plot's middle, limited by the available width.
 const corner=(right.intercept-left.intercept)/(left.slope-right.slope);
 const clearance=span*WIDE-width/2-2,dx=Math.max(-clearance,Math.min(clearance,-corner));
 const unseated=raw.map(([x,y])=>[x+dx,stretch*y+skew*x]);
 // Centre a rectangular/asymmetric footprint in the square plot: find the
 // vertical interval in which the measured front silhouette meets the pad.
 const lower=Math.max(...unseated.map(([x,y])=>axis*Math.abs(x)-y));
 const upper=Math.min(...unseated.map(([x,y])=>foot-axis*Math.abs(x)-y));
 const dy=lower<=upper?upper:(lower+upper)/2;
 const front=unseated.map(([x,y])=>[x,y+dy]);
 const matrix=[1,skew,0,stretch,dx,dy];
 const point=(x,y)=>[x+dx,stretch*y+skew*x+dy];
 return {key,href,width,height,x:-width/2,y:0,foot,front,matrix,point,
  axes:[stretch*left.slope+skew,stretch*right.slope+skew]};
}
const xy=points=>points.map(([x,y])=>n(x)+','+n(y)).join(' ');
export function contactOf(id,stage,level=0){
 const {width,front}=spriteGeometry(id,stage,level);
 // A shallow strip of ambient occlusion follows the lower edge and extends inward beneath the sprite.
 const depth=width*.10,strip=xy([...front,...front.slice().reverse().map(([x,y])=>[x,y-depth])]);
 const seam=xy(front);
 return '<g class="building-contact" data-contact="'+id+'" pointer-events="none" aria-hidden="true">'+
 '<polygon points="'+strip+'" transform="translate('+n(width*.035)+' '+n(width*.032)+')" fill="#22231e" opacity=".57" filter="url(#contact-soft)"/>'+
 '<polygon points="'+strip+'" transform="translate(0 '+n(width*.012)+')" fill="#241f17" opacity=".83" filter="url(#contact-tight)"/>'+
 '<polyline points="'+seam+'" transform="translate(0 '+n(width*.007)+')" fill="none" stroke="#29251d" stroke-width="'+n(width*.018)+'" stroke-opacity=".71" stroke-linecap="round" stroke-linejoin="round"/>'+
 '</g>';
}
export function artOf(id,stage,level=0){
 const {href,width,height,x,y,matrix,point}=spriteGeometry(id,stage,level);
 // Map the tap polygon through the same perspective transformation as the artwork.
 const body=xy([[0,.8],[.4,1],[1,.72],[.82,.38],[.6,.12],[.18,.36]].map(([a,b])=>point(x+a*width,y+height*b)));
 const transform='matrix('+matrix.map(v=>Math.round(v*100000)/100000).join(' ')+')';
 return '<image preserveAspectRatio="none" href="'+href+'" x="'+n(x)+'" y="'+n(y)+'" width="'+n(width)+'" height="'+n(height)+'" transform="'+transform+'"/><polygon class="lot-body" points="'+body+'"/>';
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
function foundation(id,w,built=false){
 const col=DISTRICTS[LOTS[id].district];
 const outer=poly([[-5,-5],[w+5,-5],[w+5,w+5],[-5,w+5]],'#302f2a',' fill-opacity="'+(built?.22:.5)+'" stroke="#403c31" stroke-opacity="'+(built?.45:1)+'" stroke-width="1.5"');
 const slab=poly([[0,0],[w,0],[w,w],[0,w]],'#9f9986',' fill-opacity="'+(built?.16:.31)+'" stroke="'+(built?'#514c40':'#a9a28d')+'" stroke-opacity="'+(built?.51:.85)+'" stroke-width="1.3"');
 // Two contrasting curb panels at the front of each plot, rather than a floating black square.
 const curb=poly([[0,w-4],[w,w-4],[w,w],[0,w]],col,' fill-opacity="'+(built?.28:.65)+'"')+poly([[w-4,0],[w,0],[w,w],[w-4,w]],col,' fill-opacity="'+(built?.28:.65)+'"');
 let corners='';for(const [x,y] of [[5,5],[w-10,5],[5,w-10],[w-10,w-10]])corners+=poly([[x,y],[x+5,y],[x+5,y+5],[x,y+5]],'#ded4b2',' fill-opacity="'+(built?.34:.8)+'"');
 return outer+slab+curb+corners;
}
function terrain(){
 const pad='<g transform="translate(760 174) scale(.77)">'+ellipse(50,50,0,40,'#333b3a',' fill-opacity=".73" stroke="#c2a676" stroke-width="2"')+ellipse(50,50,0,31,'none',' stroke="#d5d8ce" stroke-width="1.4" stroke-dasharray="7 5"')+line([[38,36],[38,64]],'titanium',3)+line([[62,36],[62,64]],'titanium',3)+line([[38,50],[62,50]],'titanium',3)+[[50,10],[90,50],[50,90],[10,50]].map(([x,y])=>lamp(x,y,1,7)).join('')+'</g>';
 return '<rect id="base-terrain-fill" x="0" y="0" width="'+MAP.width+'" height="'+MAP.height+'" fill="url(#base-terrain-extension)" pointer-events="none"/>'+terrainSides()+'<image href="./assets/hub-base.webp" width="'+MAP.width+'" height="'+MAP.height+'" preserveAspectRatio="none"/><g class="base-roads" pointer-events="none" aria-hidden="true">'+ROADS.map(roadPath).join('')+'</g>'+pad+
 '<g class="base-details" aria-hidden="true">'+[[114,394,'barrier'],[359,270,'crate'],[123,649,'crate'],[325,685,'barrier'],[852,420,'cable'],[713,396,'cable'],[558,647,'barrier'],[706,762,'crate'],[366,890,'barrier'],[578,932,'crate']].map(([x,y,kind])=>service(x,y,kind)).join('')+'</g>';
}
const outline=(w,fill,stroke,dash,opacity=1)=>poly([[0,0],[w,0],[w,w],[0,w]],fill,' fill-opacity="'+opacity+'" stroke="'+stroke+'" stroke-width="1.6"'+(dash?' stroke-dasharray="6 5"':''));
const frame=(w,h)=>{let out='';for(const z of [h/2,h])out+=line([[4,w-4,z],[w-4,w-4,z],[w-4,4,z]],'copper',1.5);
 for(let i=0;i<=4;i++){const a=4+(w-8)*i/4;out+=line([[a,w-4,3],[a,w-4,h]],'copper',1.7)+line([[w-4,a,3],[w-4,a,h]],'copper',1.7,.8);}return out;};
const crane=(w,h)=>line([[w*.5,8,3],[w*.5,8,h]],'warm',3)+line([[w*.5-26,8,h],[w*.5+44,8,h]],'warm',2.6)+line([[w*.5-26,8,h],[w*.5,8,h+12],[w*.5+44,8,h]],'warm',1)+line([[w*.5+34,8,h],[w*.5+34,8,h-24]],'titanium',.9)+box(w*.5-28,4,h-7,9,8,7,'graphite');
const ICON={lock:'<path d="M-5 -1v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#c5d0d5" stroke-width="2.4"/><rect x="-8" y="-1" width="16" height="12" rx="2" fill="#c5d0d5"/>',plus:'<circle r="14" fill="#c47a41"/><path d="M-7 0H7M0 -7V7" stroke="#fff4e6" stroke-width="3.2" stroke-linecap="round"/>'};
// lots: {id:{level,stage,state,status,name,time,uid,done}} — state is built, work, upgrade, queued, ready or locked.
export function baseMap(lots,{selected='',target='',level=1}={}){
 const order=Object.keys(LOTS).sort((a,b)=>LOTS[a].y-LOTS[b].y);
 let foundations='',contacts='',ground='',labels='';
 for(const id of order){
  const lot=lots[id],pos=lotPosition(id),w=pos.w,mid=P(w/2,w/2);let art='';
  foundations+='<g transform="translate('+n(pos.x)+' '+n(pos.y)+') scale('+LOT+')" data-district="'+LOTS[id].district+'" pointer-events="none">'+foundation(id,w,!!lot.stage)+'</g>';
  if(lot.stage)contacts+='<g transform="translate('+n(pos.x)+' '+n(pos.y)+') scale('+LOT+')">'+contactOf(id,lot.stage,lot.level)+'</g>';
  if(lot.stage)art=artOf(id,lot.stage,lot.level)+(lot.state==='upgrade'?(pos.size>1?'<g transform="translate(0 20) scale(.8)">':'<g>')+crane(w,96*pos.size)+frame(w,24*pos.size)+'</g>':'');
  else if(lot.state==='work')art=outline(w,'#3a3029','#c47a41')+box(18,18,0,64,64,8,'slab')+crane(w,66)+frame(w,30);
  else if(lot.state==='locked')art=outline(w,'#343c3c','#b8bdaf',true,.44)+'<g transform="translate(0 '+n(mid[1]-6)+') scale(1.1)">'+ICON.lock+'</g>';
  else art=outline(w,'#5a3a20','#e09a5c',true,.55)+(lot.state==='queued'?'':'<g transform="translate(0 '+n(mid[1]-3)+')">'+ICON.plus+'</g>');
  const attrs=' data-action="lot" data-id="'+id+'"';
  ground+='<g class="lot is-'+lot.state+(id===selected?' selected':'')+'"'+attrs+' role="button" tabindex="0" aria-pressed="'+(id===selected)+'" aria-label="'+lot.name+', '+(lot.level?'livello '+lot.level+', ':'')+lot.status.toLowerCase()+'" transform="translate('+n(pos.x)+' '+n(pos.y)+') scale('+LOT+')">'+art+
   '<polygon class="lot-ring" points="'+pts([[-4,-4],[w+4,-4],[w+4,w+4],[-4,w+4]])+'"/></g>';
  // Name plate with the level on a round badge; works show the time left and a bar.
  const text=LOTS[id].label,running=lot.time!==undefined,width=text.length*11.7+(running?91:24)+(lot.level?24:0),left=-width/2,shift=lot.level?24:0,labelX=Math.max(width/2+21,Math.min(MAP.width-width/2-12,pos.x+(id==='structural'&&level>=16?22:0)));
  labels+='<g class="lot-label is-'+lot.state+(id===selected?' selected':'')+(id===target?' target':'')+'"'+attrs+' aria-hidden="true" transform="translate('+n(labelX)+' '+n(pos.labelY)+')"><rect class="plate" x="'+n(left)+'" y="-15" width="'+n(width)+'" height="30" rx="6"/>'+
   '<text x="'+n(shift/2)+'" y="5" text-anchor="middle">'+text+(running?'<tspan class="lot-time" data-map-job="'+lot.uid+'" dx="7">'+lot.time+'</tspan>':'')+'</text>'+
   (lot.level?'<circle cx="'+n(left+4)+'" r="18"/><text class="lot-level" x="'+n(left+4)+'" y="7" text-anchor="middle">'+lot.level+'</text>':'')+
   (running?'<rect class="bar" x="-40" y="17" width="80" height="6" rx="3"/><rect class="bar-done" x="-40" y="17" width="'+n(80*Math.min(1,lot.done||0))+'" height="6" rx="3" data-map-bar="'+lot.uid+'"/>':'')+'</g>';
 }
 return '<svg id="base-map" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 '+MAP.width+' '+MAP.height+'" role="group" aria-label="Mappa della base, HUB '+level+'">'+DEFS+'<g aria-hidden="true">'+terrain()+foundations+contacts+'</g>'+ground+labels+'</svg>';
}
