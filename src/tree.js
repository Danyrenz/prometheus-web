import {RESEARCH} from './data.js';
// Research trees: where each technology sits and how the real prerequisites are drawn.
// Names, costs, times and prerequisites stay in data.js: here there is only the drawing.
export const CARD={width:152,height:114,link:54};
const UNIT={x:172,y:156},PAD=30;
export const ALL='all';
export const BRANCHES=[...new Set(Object.values(RESEARCH).map(r=>r.branch))].sort((a,b)=>['Infrastrutture','Metallurgia','Energetica'].includes(b)-['Infrastrutture','Metallurgia','Energetica'].includes(a));
// [column, row] of every node. A technology of another branch appears as a link to its own tree.
const PLACES={
 'Infrastrutture':{'INF-001':[0,0],'INF-030':[1.15,0],'INF-055':[2.6,0],'MET-001':[3.65,0],'STR-001':[4.7,0],'ENE-001':[5.75,0],
  'INF-031':[.55,1],'INF-032':[1.6,1],'INF-056':[2.65,1],'INF-002':[3.65,1],'INF-003':[4.7,1],'INF-004':[5.75,1],
  'INF-033':[-.45,2],'INF-034':[.55,2],'INF-048':[1.55,2],'INF-036':[2.6,2],'INF-035':[-.45,3]},
 'Metallurgia':{'MET-001':[1,0],'MET-011':[.4,1],'MET-012':[1.6,1],'ENE-001':[2.65,1],'MET-002':[1,2],'MET-014':[.4,3],'MET-013':[1.6,3]},
 'Energetica':{'MET-011':[1,0],'MET-001':[3.05,0],'ENE-001':[1,1],'ENE-051':[3.05,1],'ENE-002':[0,2],'ENE-003':[1,2],'ENE-031':[2,2]},
 'Ingegneria strutturale':{'MET-011':[0,0],'STR-001':[0,1]},
 'Meccatronica':{'STR-001':[0,0],'ENE-001':[1,0],'MEC-001':[.5,1]},
 'Ingegneria industriale':{'MET-001':[.5,0],'IND-001':[0,1],'IND-101':[1,1]},
 [ALL]:{'INF-001':[0,0],'INF-055':[1,0],'INF-030':[3.4,0],'MET-001':[9.5,0],
  'INF-056':[1,1],'INF-031':[2.9,1],'INF-032':[4.6,1],'INF-002':[5.8,1],'IND-001':[6.8,1],'IND-101':[7.8,1],'MET-011':[9.5,1],'MET-012':[12.6,1],'ENE-051':[13.6,1],
  'INF-048':[2,2],'INF-033':[3,2],'INF-034':[4,2],'INF-036':[5,2],'STR-001':[8.5,2],'ENE-001':[10.5,2],
  'INF-035':[3,3],'INF-003':[7.5,3],'MEC-001':[9.5,3],'INF-004':[10.5,3],'ENE-002':[11.5,3],'ENE-003':[12.5,3],'ENE-031':[13.5,3],'MET-002':[14.5,3],
  'MET-014':[14,4],'MET-013':[15,4]}
};
// Picture of each technology: one from Daniele's concept, or the building it concerns (a key of SPRITES).
export const ART={
 'INF-001':'./assets/research/industry.webp','INF-030':'./assets/research/metallurgy.webp','INF-031':'./assets/research/structures.webp','INF-032':'./assets/research/maintenance.webp',
 'INF-002':'command-3','INF-003':'command-4','INF-004':'command-5','INF-033':'energyLab-1','INF-034':'logistics-1','INF-035':'robotics-1','INF-036':'recycling-1','INF-048':'assembly-2','INF-055':'power-1','INF-056':'power-2',
 'MET-001':'furnace-1','MET-011':'furnace-2','MET-012':'furnace-3','MET-002':'furnace-4','MET-013':'warehouse-2','MET-014':'warehouse-3','STR-001':'structural-1',
 'ENE-001':'energyLab-2','ENE-002':'energyLab-3','ENE-003':'power-3','ENE-031':'power-4','ENE-051':'assembly-1','MEC-001':'robotics-2','IND-001':'mine-1','IND-101':'mine-2'
};
const layouts=new Map();
export function treeLayout(branch){
 if(!layouts.has(branch))layouts.set(branch,buildLayout(branch));
 return layouts.get(branch);
}
function buildLayout(branch){
 const places=Object.entries(PLACES[branch]),left=Math.min(...places.map(([,p])=>p[0])),right=Math.max(...places.map(([,p])=>p[0])),rows=Math.max(...places.map(([,p])=>p[1]))+1;
 const nodes=places.map(([id,[col,row]])=>{
  const link=branch!==ALL&&RESEARCH[id].branch!==branch,height=link?CARD.link:CARD.height;
  // Links are shorter: they sit at the bottom of their row, next to the line.
  return {id,link,row,x:PAD+(col-left)*UNIT.x,y:PAD+row*UNIT.y+CARD.height-height,width:CARD.width,height};
 });
 // A tree whose first row holds only links starts higher.
 const lift=nodes.some(n=>n.row===0&&!n.link)?0:CARD.height-CARD.link;
 for(const n of nodes)n.y-=lift;
 const at=Object.fromEntries(nodes.map(n=>[n.id,n])),middle=n=>n.x+n.width/2;
 const links=[];
 for(const child of nodes)if(!child.link)for(const id of RESEARCH[child.id].prereqs){
  const parent=at[id],between=nodes.filter(n=>n.row>parent.row&&n.row<child.row);
  // A line that skips a row passes between the cards, never behind one.
  const free=x=>between.every(n=>Math.abs(x-middle(n))>=CARD.width/2+8);
  const lane=child.row-parent.row>1?[middle(child),middle(parent),...Array.from({length:60},(_,i)=>middle(child)+(i%2?1:-1)*(i+2)*10)].find(free):middle(child);
  links.push({from:id,to:child.id,parent,child,lane});
 }
 // Horizontal stretches of different parents in the same gap run on separate heights.
 const spans=new Map();
 const span=(gap,parent,a,b)=>{const key=gap+':'+parent,s=spans.get(key)||{gap,parent,a:Infinity,b:-Infinity};s.a=Math.min(s.a,a,b);s.b=Math.max(s.b,a,b);spans.set(key,s);};
 for(const l of links){span(l.parent.row,l.from,middle(l.parent),l.lane);if(l.child.row-l.parent.row>1)span(l.child.row-1,l.from,l.lane,middle(l.child));}
 const taken=[];
 for(const s of [...spans.values()].filter(s=>s.b-s.a>1).sort((p,q)=>p.a-q.a)){s.level=0;while(taken.some(t=>t.gap===s.gap&&t.level===s.level&&t.a<s.b+12&&s.a<t.b+12))s.level++;taken.push(s);}
 const height=(gap,parent)=>PAD+gap*UNIT.y+CARD.height-lift+15+(spans.get(gap+':'+parent).level||0)*10;
 const edges=links.map(({from,to,parent,child,lane})=>{
  const points=[[middle(parent),parent.y+parent.height]],go=(x,y)=>{const [px,py]=points.at(-1);if(Math.abs(px-x)>.5||Math.abs(py-y)>.5)points.push([x,y]);};
  const first=height(parent.row,from);go(middle(parent),first);go(lane,first);
  if(child.row-parent.row>1){const last=height(child.row-1,from);go(lane,last);go(middle(child),last);}
  go(middle(child),child.y);
  return {from,to,points};
 });
 return {branch,nodes,edges,width:2*PAD+(right-left)*UNIT.x+CARD.width,height:2*PAD+(rows-1)*UNIT.y+CARD.height-lift};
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
// Opening zoom: two rows of cards where there is room, always readable.
export const openingZoom=viewHeight=>Math.max(.85,Math.min(TREE_ZOOM.start,viewHeight/310));
// The whole tree always fits at the lowest zoom; a tree smaller than the screen is centred.
export function treeCamera(tree,viewWidth,viewHeight,zoom){
 const min=Math.min(.85,viewWidth/tree.width,viewHeight/tree.height);
 zoom=Math.max(min,Math.min(TREE_ZOOM.max,zoom));
 const width=Math.max(viewWidth,tree.width*zoom),height=Math.max(viewHeight,tree.height*zoom);
 return {zoom,min,width,height,offsetX:(width-tree.width*zoom)/2,offsetY:(height-tree.height*zoom)/2};
}
// Faint technical drawings behind the cards, at the sides of the tree.
export function blueprint(tree){
 const disc=(x,y)=>'<g transform="translate('+x+' '+y+')"><circle r="58"/><circle r="44" stroke-dasharray="5 4"/><circle r="12"/><path d="M-72 0H72M0-72V72"/></g>';
 const press=(x,y)=>'<g transform="translate('+x+' '+y+')"><path d="M-60 60H60M-48 60V-30H48V60M-20-30V-62H20V-30M-30 60V12H30V60M0 12V-20M-60 72H60M-60 68V76M60 68V76"/><circle cy="-46" r="8"/></g>';
 return '<g class="tree-blueprint">'+disc(tree.width-26,tree.height*.56)+press(56,tree.height*.62)+'</g>';
}
