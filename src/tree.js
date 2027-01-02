import {RESEARCH} from './data.js';
// Research trees: where each technology sits and how the real prerequisites are drawn.
// Names, costs, times and prerequisites stay in data.js: here there is only the drawing.
export const CARD={width:140,height:126,link:52};
const COLUMN=152,PAD=14,LANE=9;
export const ALL='all';
export const BRANCHES=[...new Set(Object.values(RESEARCH).map(r=>r.branch))].sort((a,b)=>['Infrastrutture','Metallurgia','Energetica'].includes(b)-['Infrastrutture','Metallurgia','Energetica'].includes(a));
// [column, row] of every node. A technology of another branch appears as a link to its own tree.
const PLACES={
 'Infrastrutture':{'INF-001':[0,0],'INF-030':[1,0],'INF-055':[2,0],
  'INF-032':[0,1],'INF-031':[1,1],'INF-056':[2,1],'INF-036':[0,2],'INF-033':[1,2],'INF-034':[2,2],'INF-035':[1,3],'INF-048':[2,3],
  'MET-001':[0,4],'STR-001':[1,4],'ENE-001':[2,4],'INF-002':[0,5],'INF-003':[1,5],'INF-004':[2,5]},
 'Metallurgia':{'MET-001':[1,0],'MET-011':[0,1],'ENE-001':[1,1],'MET-012':[2,1],'MET-002':[1,2],'MET-014':[0,3],'MET-013':[2,3]},
 'Energetica':{'MET-011':[1,0],'MET-001':[2,0],'ENE-001':[1,1],'ENE-051':[2,1],'ENE-002':[0,2],'ENE-003':[1,2],'ENE-031':[2,2]},
 'Ingegneria strutturale':{'MET-011':[0,0],'STR-001':[0,1]},
 'Meccatronica':{'STR-001':[0,0],'ENE-001':[1,0],'MEC-001':[.5,1]},
 'Ingegneria industriale':{'MET-001':[.5,0],'IND-001':[0,1],'IND-101':[1,1]},
 [ALL]:{'INF-001':[0,0],'INF-055':[1,0],'INF-030':[3.4,0],'MET-001':[9.5,0],
  'INF-056':[1,1],'INF-031':[2.9,1],'INF-032':[4.6,1],'INF-002':[5.8,1],'IND-001':[6.8,1],'IND-101':[7.8,1],'MET-011':[9.5,1],'MET-012':[12.6,1],'ENE-051':[13.6,1],
  'INF-048':[2,2],'INF-033':[3,2],'INF-034':[4,2],'INF-036':[5,2],'STR-001':[8.5,2],'ENE-001':[10.5,2],
  'INF-035':[3,3],'INF-003':[7.5,3],'MEC-001':[9.5,3],'INF-004':[10.5,3],'ENE-002':[11.5,3],'ENE-003':[12.5,3],'ENE-031':[13.5,3],'MET-002':[14.5,3],
  'MET-014':[14,4],'MET-013':[15,4]}
};
// Graphic pack by Daniele: a miniature for each technology of the illustrated branches, the blueprint and the status icons.
export const THUMBNAILS={
 'INF-001':'./assets/research/thumbnails/INF-001.webp',
 'INF-002':'./assets/research/thumbnails/INF-002.webp',
 'INF-003':'./assets/research/thumbnails/INF-003.webp',
 'INF-004':'./assets/research/thumbnails/INF-004.webp',
 'INF-030':'./assets/research/thumbnails/INF-030.webp',
 'INF-031':'./assets/research/thumbnails/INF-031.webp',
 'INF-032':'./assets/research/thumbnails/INF-032.webp',
 'INF-033':'./assets/research/thumbnails/INF-033.webp',
 'INF-034':'./assets/research/thumbnails/INF-034.webp',
 'INF-035':'./assets/research/thumbnails/INF-035.webp',
 'INF-036':'./assets/research/thumbnails/INF-036.webp',
 'INF-048':'./assets/research/thumbnails/INF-048.webp',
 'INF-055':'./assets/research/thumbnails/INF-055.webp',
 'INF-056':'./assets/research/thumbnails/INF-056.webp',
 'MET-001':'./assets/research/thumbnails/MET-001.webp',
 'MET-002':'./assets/research/thumbnails/MET-002.webp',
 'MET-011':'./assets/research/thumbnails/MET-011.webp',
 'MET-012':'./assets/research/thumbnails/MET-012.webp',
 'MET-013':'./assets/research/thumbnails/MET-013.webp',
 'MET-014':'./assets/research/thumbnails/MET-014.webp',
 'STR-001':'./assets/research/thumbnails/STR-001.webp',
 'ENE-001':'./assets/research/thumbnails/ENE-001.webp',
 'ENE-002':'./assets/research/thumbnails/ENE-002.webp',
 'ENE-003':'./assets/research/thumbnails/ENE-003.webp',
 'ENE-031':'./assets/research/thumbnails/ENE-031.webp',
 'ENE-051':'./assets/research/thumbnails/ENE-051.webp'
};
export const BACKGROUND='./assets/research/background.webp';
export const STATUS={
 available:'./assets/research/status/available.webp',
 active:'./assets/research/status/active.webp',
 queued:'./assets/research/status/queued.webp',
 completed:'./assets/research/status/completed.webp',
 locked:'./assets/research/status/locked.webp',
 duration:'./assets/research/status/duration.webp'
};
// The other branches are not illustrated yet: they keep the building they concern (a key of SPRITES).
export const BUILDING_ART={
 'MEC-001':'robotics-2','IND-001':'mine-1','IND-101':'mine-2'
};
const layouts=new Map();
export function treeLayout(branch){
 if(!layouts.has(branch))layouts.set(branch,buildLayout(branch));
 return layouts.get(branch);
}
function buildLayout(branch){
 const places=Object.entries(PLACES[branch]),left=Math.min(...places.map(([,p])=>p[0])),right=Math.max(...places.map(([,p])=>p[0])),rows=Math.max(...places.map(([,p])=>p[1]))+1;
 const nodes=places.map(([id,[col,row]])=>{
  const link=branch!==ALL&&RESEARCH[id].branch!==branch;
  return {id,link,row,x:PAD+(col-left)*COLUMN,width:CARD.width,height:link?CARD.link:CARD.height};
 });
 const at=Object.fromEntries(nodes.map(n=>[n.id,n])),middle=n=>n.x+n.width/2;
 const links=[];
 for(const child of nodes)if(!child.link)for(const id of RESEARCH[child.id].prereqs){
  const parent=at[id],between=nodes.filter(n=>n.row>parent.row&&n.row<child.row);
  // A line that skips a row passes between the cards, never behind one.
  const free=x=>between.every(n=>Math.abs(x-middle(n))>=CARD.width/2+5);
  const lane=child.row-parent.row>1?[middle(child),middle(parent),...Array.from({length:80},(_,i)=>middle(child)+(i%2?1:-1)*(i+1)*COLUMN/4)].find(free):null;
  links.push({from:id,to:child.id,parent,child,lane,free});
 }
 // Each prerequisite enters the card at its own point, in the order the lines arrive.
 for(const child of nodes){
  const arriving=links.filter(l=>l.child===child).sort((a,b)=>(a.lane??middle(a.parent))-(b.lane??middle(b.parent))||a.parent.row-b.parent.row);
  arriving.forEach((l,i)=>{l.port=middle(child)+(i-(arriving.length-1)/2)*14;if(l.lane===middle(child)&&l.free(l.port))l.lane=l.port;});
 }
 // In the gap below each row every parent has its own horizontal stretch.
 const gaps=Array.from({length:rows-1},()=>new Map());
 const cross=(gap,id,enter,exit)=>{const s=gaps[gap].get(id)||{enter,exits:[]};s.exits.push(exit);gaps[gap].set(id,s);};
 for(const l of links){
  if(l.lane===null)cross(l.parent.row,l.from,middle(l.parent),l.port);
  else{cross(l.parent.row,l.from,middle(l.parent),l.lane);cross(l.child.row-1,l.from+'>'+l.to,l.lane,l.port);}
 }
 const depth=gaps.map(gap=>arrange([...gap.values()]));
 const top=[PAD];
 const rowHeight=row=>Math.max(...nodes.filter(n=>n.row===row).map(n=>n.height));
 for(let row=1;row<rows;row++)top[row]=top[row-1]+rowHeight(row-1)+26+Math.max(1,depth[row-1])*LANE;
 // Links are shorter: they sit at the bottom of their row, next to the line.
 for(const n of nodes)n.y=top[n.row]+rowHeight(n.row)-n.height;
 const level=(gap,id)=>top[gap]+rowHeight(gap)+14+gaps[gap].get(id).level*LANE;
 const edges=links.map(({from,to,parent,child,lane,port})=>{
  const points=[[middle(parent),parent.y+parent.height]],go=(x,y)=>{const [px,py]=points.at(-1);if(px!==x||py!==y)points.push([x,y]);};
  const first=level(parent.row,from);go(middle(parent),first);go(lane??port,first);
  if(lane!==null){const last=level(child.row-1,from+'>'+to);go(lane,last);go(port,last);}
  go(port,child.y);
  return {from,to,points};
 });
 return {branch,nodes,edges,width:2*PAD+(right-left)*COLUMN+CARD.width,height:top[rows-1]+rowHeight(rows-1)+PAD};
}
// Heights of the stretches of one gap: no two lines on the same segment, then the fewest crossings.
function arrange(spans){
 for(const s of spans){s.a=Math.min(s.enter,...s.exits);s.b=Math.max(s.enter,...s.exits);s.level=0;}
 const moving=spans.filter(s=>s.b>s.a),fixed=spans.filter(s=>s.b===s.a);
 let best=null;
 const inside=(x,s)=>x>s.a&&x<s.b;
 const cost=()=>{
  let total=0;
  for(const p of moving){
   total+=p.level*.1;
   for(const q of moving)if(p!==q&&p.level>=q.level){
    if(q.exits.some(x=>Math.abs(x-p.enter)<6))total+=p.level>q.level?1000:0;
    if(p.level>q.level)total+=inside(p.enter,q)+q.exits.filter(x=>inside(x,p)).length;
   }
  }
  return total;
 };
 const assign=order=>{
  const done=[];
  for(const s of order){s.level=0;while(done.some(t=>t.level===s.level&&t.a<s.b+12&&s.a<t.b+12))s.level++;done.push(s);}
  const c=cost();if(!best||c<best.c)best={c,levels:moving.map(s=>s.level)};
 };
 const permute=(rest,order)=>{if(!rest.length)return assign(order);rest.forEach((s,i)=>permute([...rest.slice(0,i),...rest.slice(i+1)],[...order,s]));};
 permute(moving,[]);
 moving.forEach((s,i)=>{s.level=best.levels[i];});
 return Math.max(0,...[...moving,...fixed].map(s=>s.level+1));
}
// Polyline with rounded corners.
export function edgePath(points,radius=9){
 let d='M'+points[0].join(' ');
 for(let i=1;i<points.length-1;i++){
  const [a,b,c]=[points[i-1],points[i],points[i+1]],cut=(p)=>{const l=Math.hypot(p[0]-b[0],p[1]-b[1]),r=Math.min(radius,l/2)/l;return (b[0]+(p[0]-b[0])*r)+' '+(b[1]+(p[1]-b[1])*r);};
  d+='L'+cut(a)+'Q'+b.join(' ')+' '+cut(c);
 }
 return d+'L'+points.at(-1).join(' ');
}
export const TREE_ZOOM={start:1,max:1.8};
// Opening zoom: the whole width of a branch on a phone, as long as it stays readable.
export const openingZoom=(tree,viewWidth)=>Math.max(.84,Math.min(TREE_ZOOM.start,viewWidth/tree.width));
// The whole tree always fits at the lowest zoom; a tree smaller than the screen is centred.
export function treeCamera(tree,viewWidth,viewHeight,zoom){
 const min=Math.min(.84,viewWidth/tree.width,viewHeight/tree.height);
 zoom=Math.max(min,Math.min(TREE_ZOOM.max,zoom));
 const width=Math.max(viewWidth,tree.width*zoom),height=Math.max(viewHeight,tree.height*zoom);
 return {zoom,min,width,height,offsetX:(width-tree.width*zoom)/2,offsetY:(height-tree.height*zoom)/2};
}
