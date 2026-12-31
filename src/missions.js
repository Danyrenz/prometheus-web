// Manual missions: map generation, turns, combat and rewards. All randomness comes from the saved seed.
import {COMPONENTS,STRUCTURAL,MATERIALS,ARMOUR_INDEX,COMBAT,HIT_ZONES,ZONE_SYSTEMS,ENEMY_ZONES,ENEMIES,ENEMY_SCALE,ENCOUNTERS,MISSIONS,MISSION_HUB,EXPEDITION,MAP_SIZE,DEPOSIT,GATHER_STEP,SIDE_BONUS,RETREAT_SHARE,BARE_RECOVERY,ORE_ODDS,LOOT_MIX,FOUND_PARTS,FOUND_CHANCE} from './data.js';
import * as A from './armour.js';
const CELLS=MAP_SIZE*MAP_SIZE,EPS=1e-9;
const fail=message=>({ok:false,message});
const ok=message=>({ok:true,message});
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export const distance=(a,b)=>Math.abs(a%MAP_SIZE-b%MAP_SIZE)+Math.abs(Math.floor(a/MAP_SIZE)-Math.floor(b/MAP_SIZE));
const neighbours=c=>{const x=c%MAP_SIZE,out=[];if(x)out.push(c-1);if(x<MAP_SIZE-1)out.push(c+1);if(c>=MAP_SIZE)out.push(c-MAP_SIZE);if(c<CELLS-MAP_SIZE)out.push(c+MAP_SIZE);return out;};
// mulberry32: one 32-bit integer of state, stored in the save so that reloading does not change the outcome.
function random(s){
 s.seed=(s.seed+0x6D2B79F5)>>>0;let t=s.seed;
 t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);
 return ((t^t>>>14)>>>0)/4294967296;
}
const pick=(s,xs)=>xs[Math.floor(random(s)*xs.length)];
function weighted(s,pairs){let r=random(s);for(const [value,p] of pairs){r-=p;if(r<0)return value;}return pairs.at(-1)[0];}
function reach(from,blocked){
 const dist=Array(CELLS).fill(-1),prev=Array(CELLS).fill(-1),queue=[from];dist[from]=0;
 for(const c of queue)for(const n of neighbours(c))if(dist[n]<0&&!blocked.has(n)){dist[n]=dist[c]+1;prev[n]=c;queue.push(n);}
 return {dist,prev};
}
export const enemyAlive=e=>e.hp.body>0&&(e.hp.weapon>0||e.hp.motion>0);
export function enemyMax(family,difficulty){
 const total=Math.round(ENEMIES[family].hp*ENEMY_SCALE[difficulty]),weapon=Math.round(total*ENEMY_ZONES.weapon[1]),motion=Math.round(total*ENEMY_ZONES.motion[1]);
 return {body:total-weapon-motion,weapon,motion};
}
export const visible=(m,e)=>enemyAlive(e)&&distance(m.pos,e.cell)<=COMBAT.sight;
export const cargoWeight=m=>sum(Object.values(m.cargo));
export function context(s){
 const m=s.mission,pieces=A.piecesOf(s,A.armourOf(s,m.armour)),stats=A.armourStats(pieces),cargo=cargoWeight(m);
 const heat=m.heat/COMBAT.heatCapacity,hot=heat>=.9?COMBAT.overheat:1;
 const gross=Math.min(stats.generation+Math.min(m.charge,stats.discharge),stats.transfer)*(m.jammed?COMBAT.emp:1)*hot;
 return {m,pieces,stats,cargo,hot,heat,energy:Math.max(0,gross*(1-stats.loss)-m.spent),maxEnergy:gross*(1-stats.loss),
 cells:A.cellsPerAction(pieces,stats,cargo),moveCost:A.moveEnergy(stats,cargo),room:Math.max(0,Math.round(stats.load*1000)-cargo)};
}
export function missionGate(s,id,difficulty,armourUid){
 return s.mission?'C’è già una missione in corso.':deployGate(s,id,difficulty,armourUid);
}
// Limits shared by manual missions and automatic expeditions.
function deployGate(s,id,difficulty,armourUid){
 const def=MISSIONS[id];if(!def||!MISSION_HUB[difficulty])return 'Missione sconosciuta.';
 if(s.buildings.command<MISSION_HUB[difficulty])return 'Richiede HUB'+MISSION_HUB[difficulty]+'.';
 const armour=A.armourOf(s,armourUid);if(!armour)return 'Serve un’armatura assemblata.';
 const away=A.awayReason(s,armour);if(away)return away;
 const pieces=A.piecesOf(s,armour),stats=A.armourStats(pieces),out=A.disabledBy(pieces,id==='combat');
 if(Object.values(armour.parts).some(uid=>s.jobs.some(j=>j.kind==='repair'&&j.id===String(uid))))return 'Armatura in riparazione.';
 if(out)return out+': serve una riparazione.';
 if(stats.overweight)return 'Troppo peso per telaio o attuatori: '+stats.weight.toLocaleString('it-IT')+' kg su '+Math.min(stats.frameLimit,stats.motorLimit).toLocaleString('it-IT',{maximumFractionDigits:1})+' kg.';
 if(!stats.generation&&!stats.capacity)return 'Reattore e batteria fuori uso: serve una riparazione.';
 if(id==='extraction'&&Math.min(stats.load,stats.gather)*1000<def.need)return 'Servono 10 kg di carico disponibile.';
 return '';
}
function layout(s,id,difficulty){
 const objects=[],enemies=[],edge=[];
 for(let c=0;c<CELLS;c++)if(neighbours(c).length<4)edge.push(c);
 for(let attempt=0;;attempt++){
  objects.length=0;enemies.length=0;
  const start=pick(s,edge),walls=new Set(),near=new Set([start,...neighbours(start)]);
  // Very unlikely layouts are retried; the last attempts use an open field.
  if(attempt<60)while(walls.size<12){const c=Math.floor(random(s)*CELLS);if(!near.has(c))walls.add(c);}
  const {dist}=reach(start,walls),free=[...dist.keys()].filter(c=>dist[c]>0);
  if(free.length+walls.size+1<CELLS)continue;
  const used=new Set();
  const take=test=>{const xs=free.filter(c=>!used.has(c)&&test(c));if(!xs.length)return -1;const c=pick(s,xs);used.add(c);return c;};
  const place=(kind,min,max,extra={})=>{const cell=take(c=>dist[c]>=min&&dist[c]<=max);if(cell<0)return false;objects.push({kind,cell,done:false,...extra});return true;};
  let valid=true;
  if(id==='extraction'){for(let i=0;i<MISSIONS[id].loot[difficulty-1]*1000/DEPOSIT;i++)valid=place('main',5,8,{material:weighted(s,ORE_ODDS),left:DEPOSIT})&&valid;}
  if(id==='science')for(let i=0;i<3;i++)valid=place('main',4,8)&&valid;
  if(id==='recovery')for(let i=0;i<2;i++)valid=place('main',5,8)&&valid;
  if(id==='extraction'||id==='science')valid=place('bonus',9,9)&&valid;
  if(id==='recovery')valid=place('bonus',5,8)&&valid;
  const families=id==='combat'?weighted(s,ENCOUNTERS[difficulty]):MISSIONS[id].enemies[difficulty-1];
  for(const family of families){
   // A lone scout guards the depot; elsewhere it stays away from the main objectives and can be avoided.
   const mains=objects.filter(o=>o.kind==='main');
   const cell=id==='combat'?take(c=>dist[c]>=7&&dist[c]<=9):id==='recovery'?take(c=>distance(c,start)>COMBAT.wake&&[2,3].includes(distance(c,mains[0].cell))):take(c=>distance(c,start)>COMBAT.wake&&mains.every(o=>distance(c,o.cell)>COMBAT.wake));
   if(cell<0)valid=false;else enemies.push({family,cell,hp:enemyMax(family,difficulty),active:id==='combat'});
  }
  if(valid)return {start,walls:[...walls].sort((a,b)=>a-b),objects,enemies};
 }
}
const note=(m,text)=>{m.log.unshift(text);m.log=m.log.slice(0,24);};
export function startMission(s,id,difficulty,armourUid){
 const locked=missionGate(s,id,difficulty,armourUid);if(locked)return fail(locked);
 const stats=A.armourStats(A.piecesOf(s,A.armourOf(s,armourUid))),map=layout(s,id,difficulty);
 s.mission={id,difficulty,armour:armourUid,status:'active',turn:1,ap:COMBAT.ap,spent:0,charge:stats.capacity,heat:0,turnHeat:0,critical:false,jammed:false,emp:false,defending:false,
 pos:map.start,exit:map.start,walls:map.walls,objects:map.objects,enemies:map.enemies,cargo:{},rev:0,log:['Missione iniziata.'],result:null};
 return ok('Missione avviata.');
}
const running=s=>s.mission?.status==='active';
const NO_MISSION='Nessuna missione in corso.';
function spend(m,ap,energy,heat=0){m.ap-=ap;m.spent+=energy;m.turnHeat+=heat;m.rev++;}
function wake(m){for(const e of m.enemies)if(!e.active&&enemyAlive(e)&&distance(m.pos,e.cell)<=COMBAT.wake){e.active=true;note(m,ENEMIES[e.family].name+' ti ha individuato.');}}
const blockedCells=(m,except=null)=>new Set([...m.walls,...m.enemies.filter(e=>e!==except&&enemyAlive(e)).map(e=>e.cell)]);
// Cells reachable this turn, with the number of actions each one needs.
export function moveOptions(s){
 const out=new Map();if(!running(s))return out;
 const c=context(s),{m}=c;if(!c.cells)return out;
 const max=Math.min(m.ap,Math.floor(c.energy/c.moveCost+EPS)),{dist}=reach(m.pos,blockedCells(m));
 for(let cell=0;cell<CELLS;cell++)if(dist[cell]>0){const n=Math.ceil(dist[cell]/c.cells);if(n<=max)out.set(cell,n);}
 return out;
}
export function move(s,cell){
 if(!running(s))return fail(NO_MISSION);
 const n=moveOptions(s).get(cell);if(!n)return fail('Casella non raggiungibile in questo turno.');
 const c=context(s);spend(c.m,n,n*c.moveCost);c.m.pos=cell;
 note(c.m,'Movimento: '+n+(n===1?' azione.':' azioni.'));wake(c.m);return ok('Movimento eseguito.');
}
export const objectHere=m=>m.objects.find(o=>o.cell===m.pos&&!o.done);
function store(m,mix,weight){
 const ids=Object.keys(mix);let left=weight;
 ids.forEach((id,i)=>{const q=i===ids.length-1?left:Math.min(left,Math.round(weight*mix[id]));left-=q;if(q>0)m.cargo[id]=(m.cargo[id]||0)+q;});
}
const lootLimit=(id,difficulty)=>MISSIONS[id].loot[difficulty-1]*1000;
const kg=g=>(g/1000).toLocaleString('it-IT',{maximumFractionDigits:2})+' kg';
export function interact(s){
 if(!running(s))return fail(NO_MISSION);
 const c=context(s),{m}=c,o=objectHere(m);
 if(!o)return fail('Nulla con cui interagire qui.');
 if(m.ap<1)return fail('Punti azione esauriti.');
 if(c.energy+EPS<COMBAT.interactEnergy)return fail('Energia insufficiente.');
 if(m.id==='extraction'&&o.kind==='main'){
  const q=Math.min(GATHER_STEP,o.left,c.room,Math.max(0,c.stats.gather*1000-c.cargo));
  if(q<=0)return fail('Capacità di raccolta esaurita.');
  spend(m,1,COMBAT.interactEnergy);o.left-=q;o.done=o.left<=0;m.cargo[o.material]=(m.cargo[o.material]||0)+q;
  note(m,'Raccolti '+kg(q)+' di '+MATERIALS[o.material].name+'.');return ok('Minerale raccolto.');
 }
 spend(m,1,COMBAT.interactEnergy);o.done=true;
 if(o.kind==='bonus'){note(m,'Obiettivo secondario completato.');return ok('Obiettivo secondario completato.');}
 const q=Math.min(c.room,Math.round(lootLimit(m.id,m.difficulty)*(m.id==='recovery'?BARE_RECOVERY:1)/MISSIONS[m.id].need));
 store(m,LOOT_MIX[m.id],q);
 note(m,(m.id==='science'?'Anomalia analizzata':'Contenitore aperto')+': '+kg(q)+' recuperati.');return ok('Obiettivo completato.');
}
export function defend(s){
 if(!running(s))return fail(NO_MISSION);
 const m=s.mission;if(m.defending)return fail('Sei già in posizione difensiva.');
 if(m.ap<1)return fail('Punti azione esauriti.');
 spend(m,1,0);m.defending=true;note(m,'Posizione difensiva fino al prossimo turno.');return ok('Posizione difensiva.');
}
// The target is covered when an obstacle touches it on a side facing the attacker. Adjacent attacks ignore cover.
function covered(m,from,to){
 if(distance(from,to)<=1)return false;
 return neighbours(to).some(c=>m.walls.includes(c)&&distance(from,c)<distance(from,to));
}
const clampHit=p=>Math.max(COMBAT.minHit,Math.min(COMBAT.maxHit,p));
const reduce=(damage,protection,penetration)=>protection>0?damage*(1-protection/(protection+200+penetration)):damage;
export const hitChance=(m,e,zone)=>clampHit(COMBAT.punch.precision-ENEMIES[e.family].evasion-(zone?COMBAT.aimed:0)-(covered(m,m.pos,e.cell)?COMBAT.cover:0));
export function attackBlock(s,index){
 if(!running(s))return NO_MISSION;
 const c=context(s),{m}=c,e=m.enemies[index];
 if(!e||!visible(m,e))return 'Bersaglio non visibile.';
 if(distance(m.pos,e.cell)>1)return 'Devi essere in una casella accanto al bersaglio.';
 if(c.pieces.armL.hp<=0&&c.pieces.armR.hp<=0)return 'Entrambe le braccia sono fuori uso.';
 if(m.ap<1)return 'Punti azione esauriti.';
 return c.energy+EPS<COMBAT.punch.energy?'Energia insufficiente.':'';
}
export function attack(s,index,zone=''){
 const locked=attackBlock(s,index);if(locked)return fail(locked);
 if(zone&&!Object.hasOwn(ENEMY_ZONES,zone))return fail('Zona sconosciuta.');
 const c=context(s),{m}=c,e=m.enemies[index],def=ENEMIES[e.family],chance=hitChance(m,e,zone);
 spend(m,1,COMBAT.punch.energy,COMBAT.punch.heat);e.active=true;
 if(random(s)>=chance){note(m,'Colpo mancato su '+def.name+'.');return ok('Colpo mancato.');}
 const critical=random(s)<COMBAT.critChance;
 let target=zone||weighted(s,Object.entries(ENEMY_ZONES).map(([id,[,p]])=>[id,p]));
 if(e.hp[target]<=0)target='body';
 const max=enemyMax(e.family,m.difficulty)[target],state=e.hp[target]/max,factor=state>.75?1:state>.5?.85:state>.25?.65:.4;
 const damage=Math.max(1,Math.round(reduce(c.stats.force*COMBAT.punch.share*c.hot*(critical?COMBAT.critFactor:1),def.protection*factor,0)));
 e.hp[target]=Math.max(0,e.hp[target]-damage);
 note(m,(critical?'Colpo critico':'Colpito')+': '+def.name+', '+ENEMY_ZONES[target][0].toLowerCase()+' −'+damage+(enemyAlive(e)?'.':'. Neutralizzato.'));
 if(m.id==='combat'&&!m.enemies.some(enemyAlive))finish(s,'won');
 return ok('Colpo a segno.');
}
function hurt(m,item,damage){item.hp=Math.max(0,item.hp-damage);return COMPONENTS[item.model].name+' −'+damage+(item.hp?'':' (fuori uso)');}
function strike(s,c,e){
 const {m,pieces}=c,def=ENEMIES[e.family];
 const chance=clampHit(def.precision-(m.defending?COMBAT.defence:0)-(covered(m,e.cell,m.pos)?COMBAT.cover:0));
 if(random(s)>=chance){note(m,def.name+' ti manca.');return;}
 const critical=random(s)<COMBAT.critChance,scale=ENEMY_SCALE[m.difficulty];
 const systems=slot=>(ZONE_SYSTEMS[slot]||[]).filter(x=>pieces[x].hp>0);
 let slot=weighted(s,HIT_ZONES);
 if(pieces[slot].hp<=0&&!systems(slot).length)slot='frame';
 const zone=pieces[slot],damage=Math.max(1,Math.round(reduce(def.damage*scale*(critical?COMBAT.critFactor:1),ARMOUR_INDEX*A.efficiency(zone),def.penetration*scale)));
 const inside=systems(slot),pct=zone.hp/COMPONENTS[zone.model].pi,parts=[];
 const deep=!inside.length||pct>.5?0:pct>0?Math.round(damage*.2):damage;
 if(damage>deep)parts.push(hurt(m,zone,damage-deep));
 if(deep)parts.push(hurt(m,pieces[pick(s,inside)],deep));
 note(m,def.name+(critical?', colpo critico: ':': ')+parts.join(', ')+'.');
 if(e.family==='emp'){m.emp=true;note(m,'Interferenza: −25% di energia nel prossimo turno.');}
}
function enemyTurn(s,e){
 const {m}=context(s),def=ENEMIES[e.family];let ap=COMBAT.ap,attacks=0;
 while(ap>0&&e.hp.weapon>0&&m.status==='active'){
  if(distance(e.cell,m.pos)<=def.range){
   if(attacks>=def.attacks)return;
   strike(s,context(s),e);attacks++;ap--;
   const out=A.disabledBy(context(s).pieces,m.id==='combat');if(out)finish(s,'lost',out);
   continue;
  }
  if(e.hp.motion<=0)return;
  const {dist,prev}=reach(e.cell,new Set([...blockedCells(m,e),m.pos]));
  let goal=-1;
  for(let c=0;c<CELLS;c++)if(dist[c]>0&&distance(c,m.pos)<=def.range&&(goal<0||dist[c]<dist[goal]))goal=c;
  if(goal<0)return;
  while(dist[goal]>def.cells)goal=prev[goal];
  e.cell=goal;ap--;
 }
}
export function endTurn(s){
 if(!running(s))return fail(NO_MISSION);
 const {m,pieces,stats}=context(s);
 const gross=m.spent/(1-stats.loss),fromReactor=Math.min(gross,stats.generation);
 m.charge=Math.max(0,Math.min(stats.capacity,m.charge-(gross-fromReactor)));
 const recharge=Math.max(0,Math.min(stats.generation-fromReactor,stats.discharge,stats.capacity-m.charge,stats.transfer-gross));
 m.charge+=recharge;
 m.heat=Math.max(0,m.heat+COMBAT.reactorHeat*(fromReactor+recharge)+gross*stats.loss+m.turnHeat-COMBAT.dissipation);
 const critical=m.heat>=COMBAT.heatCapacity;
 if(critical&&m.critical&&pieces.reactor.hp>0)note(m,'Emergenza termica: '+hurt(m,pieces.reactor,Math.round(COMPONENTS[pieces.reactor.model].pi*.05))+'.');
 m.critical=critical;
 wake(m);
 for(const e of m.enemies.filter(e=>e.active&&enemyAlive(e)).sort((a,b)=>ENEMIES[b.family].cells-ENEMIES[a.family].cells))if(m.status==='active')enemyTurn(s,e);
 m.rev++;
 if(m.status!=='active')return ok('Missione conclusa.');
 m.turn++;m.ap=COMBAT.ap;m.spent=0;m.turnHeat=0;m.defending=false;m.jammed=m.emp;m.emp=false;
 return ok('Turno '+m.turn+'.');
}
export function progress(m){
 const need=MISSIONS[m.id].need;
 const done=m.id==='combat'?m.enemies.filter(e=>!enemyAlive(e)).length:m.id==='extraction'?cargoWeight(m):m.objects.filter(o=>o.kind==='main'&&o.done).length;
 const total=m.id==='combat'?m.enemies.length:need;
 return {done,total,share:Math.min(1,done/total)};
}
export function leave(s){
 if(!running(s))return fail(NO_MISSION);
 const m=s.mission;if(m.pos!==m.exit)return fail('Devi raggiungere l’uscita.');
 const won=m.id!=='combat'&&progress(m).share>=1;
 finish(s,won?'won':'retreated');return ok(won?'Missione completata.':'Ritirata completata.');
}
export function abandon(s){
 if(!running(s))return fail(NO_MISSION);
 finish(s,'lost','Recupero d’emergenza richiesto');return ok('Armatura recuperata.');
}
// Suitability is the lowest ratio between what the armour offers and what the expedition needs.
export function expeditionFit(s,id,difficulty,armourUid){
 const armour=A.armourOf(s,armourUid),need=EXPEDITION.need[id];if(!armour||!need)return null;
 const stats=A.armourStats(A.piecesOf(s,armour));
 const have={gather:Math.min(stats.gather,stats.load),recovery:BARE_RECOVERY,damage:stats.force*COMBAT.punch.share,hp:stats.hp};
 const checks=Object.entries(need).map(([key,values])=>({key,have:have[key],need:values[difficulty-1],ratio:have[key]/values[difficulty-1]}));
 return {checks,fit:Math.min(...checks.map(c=>c.ratio)),load:stats.load,gather:have.gather};
}
export const expeditionChance=fit=>fit+EPS<EXPEDITION.minFit?0:fit+EPS>=1?1:fit;
export const expeditionWear=(fit,won)=>EXPEDITION.wear[!won?'failed':fit+EPS>=1.5?'great':fit+EPS>=1?'good':'risky'];
export function expeditionReward(id,difficulty,f){
 const def=MISSIONS[id],i=difficulty-1,credits=Math.floor(def.credits[i]*EXPEDITION.share+EPS),data=Math.floor(def.data[i]*EXPEDITION.share+EPS);
 const available=id==='extraction'?Math.min(def.loot[i],f.gather):def.loot[i]*(id==='recovery'?BARE_RECOVERY:1);
 return {credits,data,loot:Math.floor(Math.min(available,f.load)*1000*EXPEDITION.share+EPS),
 failCredits:Math.floor(def.credits[i]*EXPEDITION.share*EXPEDITION.failShare+EPS),failData:Math.floor(def.data[i]*EXPEDITION.share*EXPEDITION.failShare+EPS)};
}
export const expeditionSlots=s=>s.buildings.logistics;
export function expeditionGate(s,id,difficulty,armourUid){
 if(!s.buildings.logistics)return 'Richiede il Centro logistico.';
 if(MISSIONS[id]&&!EXPEDITION.need[id])return 'Richiede sensori e strumenti di analisi, non ancora disponibili.';
 const locked=deployGate(s,id,difficulty,armourUid);if(locked)return locked;
 const f=expeditionFit(s,id,difficulty,armourUid);
 if(!expeditionChance(f.fit))return 'Idoneità '+Math.floor(f.fit*100+EPS)+'%: serve almeno il 60%.';
 return s.expeditions.length>=expeditionSlots(s)?'Slot di spedizione occupati.':'';
}
export function startExpedition(s,id,difficulty,armourUid){
 const locked=expeditionGate(s,id,difficulty,armourUid);if(locked)return fail(locked);
 s.expeditions.push({uid:s.nextExpedition++,id,difficulty,armour:armourUid,startedAt:s.now,endsAt:s.now+EXPEDITION.minutes[difficulty-1]*60000});
 return ok('Spedizione partita.');
}
export function completeExpedition(s,x){
 const armour=A.armourOf(s,x.armour),f=expeditionFit(s,x.id,x.difficulty,x.armour),r=expeditionReward(x.id,x.difficulty,f);
 const won=random(s)<expeditionChance(f.fit),wear=expeditionWear(f.fit,won),haul={difficulty:x.difficulty,cargo:{}};let component=null;
 if(won){
  if(r.loot)store(haul,x.id==='extraction'?{[weighted(s,ORE_ODDS)]:1}:LOOT_MIX[x.id],r.loot);
  if(x.id==='recovery'&&r.loot)component=foundPart(s,haul);
 }
 for(const item of Object.values(A.piecesOf(s,armour)))item.hp=Math.max(0,item.hp-Math.max(1,Math.round(COMPONENTS[item.model].pi*wear)));
 const credits=won?r.credits:r.failCredits,data=won?r.data:r.failData;
 s.credits+=credits;s.data+=data;
 for(const [material,n] of Object.entries(haul.cargo))if(n>0)s.deliveries[material]=(s.deliveries[material]||0)+n;
 s.expeditions=s.expeditions.filter(e=>e!==x);
 s.reports.unshift({at:x.endsAt,id:x.id,difficulty:x.difficulty,armour:armour.name,won,wear,credits,data,cargo:haul.cargo,component});s.reports=s.reports.slice(0,REPORTS);
 s.log.unshift({at:s.now,message:'Spedizione '+MISSIONS[x.id].category.toLowerCase()+' '+(x.difficulty===1?'I':'II')+': '+(won?'riuscita':'fallita')+' · +'+credits+' crediti'+(data?', +'+data+' dati':'')+'.'});s.log=s.log.slice(0,32);
}
const REPORTS=6;
export function validExpeditions(s){
 const nat=n=>Number.isSafeInteger(n)&&n>=0,record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o),unique=xs=>new Set(xs).size===xs.length;
 const known=x=>record(x)&&Object.hasOwn(MISSIONS,x.id)&&Number.isInteger(x.difficulty)&&Object.hasOwn(MISSION_HUB,x.difficulty);
 if(!Array.isArray(s.expeditions)||!Array.isArray(s.reports)||s.reports.length>REPORTS||!nat(s.nextExpedition)||s.nextExpedition<1||s.expeditions.length>expeditionSlots(s))return false;
 if(!s.expeditions.every(x=>known(x)&&Object.hasOwn(EXPEDITION.need,x.id)&&nat(x.uid)&&x.uid>0&&x.uid<s.nextExpedition&&A.armourOf(s,x.armour)&&!(s.mission?.status==='active'&&s.mission.armour===x.armour)&&Number.isFinite(x.startedAt)&&x.startedAt>=0&&x.startedAt<=s.now&&x.endsAt>s.now&&x.endsAt===x.startedAt+EXPEDITION.minutes[x.difficulty-1]*60000))return false;
 if(!unique(s.expeditions.map(x=>x.uid))||!unique(s.expeditions.map(x=>x.armour)))return false;
 return s.reports.every(r=>known(r)&&Number.isFinite(r.at)&&typeof r.armour==='string'&&typeof r.won==='boolean'&&Object.values(EXPEDITION.wear).includes(r.wear)&&nat(r.credits)&&nat(r.data)&&record(r.cargo)&&Object.entries(r.cargo).every(([m,n])=>Object.hasOwn(MATERIALS,m)&&nat(n))&&(r.component===null||Object.hasOwn(COMPONENTS,r.component)));
}
function foundPart(s,m){
 if(random(s)>=FOUND_CHANCE[m.difficulty-1])return null;
 const model=pick(s,pick(s,FOUND_PARTS)),def=COMPONENTS[model],total=cargoWeight(m);
 if(def.weight>total)return null;
 // Its weight is part of the loot, not an addition.
 const mix=Object.fromEntries(Object.entries(m.cargo).map(([id,n])=>[id,n/total]));m.cargo={};store(m,mix,total-def.weight);
 const item={uid:s.nextItem++,model,hp:Math.max(1,Math.round(def.pi*(.2+.6*random(s))))};
 s.items.push(item);return model;
}
function finish(s,status,reason=''){
 const m=s.mission,def=MISSIONS[m.id],i=m.difficulty-1,won=status==='won';
 let credits=0,data=0,side=false,component=null;
 if(won){
  side=m.id==='combat'?STRUCTURAL.every(slot=>context(s).pieces[slot].hp>0):m.objects.some(o=>o.kind==='bonus'&&o.done);
  const factor=1+(side?SIDE_BONUS:0);credits=Math.round(def.credits[i]*factor);data=Math.round(def.data[i]*factor);
  if(m.id==='combat')store(m,LOOT_MIX.combat,Math.min(context(s).room,lootLimit(m.id,m.difficulty)));
  if(m.id==='recovery')component=foundPart(s,m);
  const key=m.id+':'+m.difficulty;s.missionsDone[key]=(s.missionsDone[key]||0)+1;
 }else if(status==='retreated'){
  const share=RETREAT_SHARE*progress(m).share;credits=Math.floor(def.credits[i]*share+EPS);data=Math.floor(def.data[i]*share+EPS);
 }else m.cargo={};
 s.credits+=credits;s.data+=data;
 for(const [id,n] of Object.entries(m.cargo))if(n>0)s.deliveries[id]=(s.deliveries[id]||0)+n;
 m.status=status;m.rev++;m.result={credits,data,side,component,reason};
 s.log.unshift({at:s.now,message:def.name+' '+(m.difficulty===1?'I':'II')+': '+(won?'missione completata':status==='lost'?'missione persa':'ritirata')+(credits||data?' · +'+credits+' crediti'+(data?', +'+data+' dati':''):'')+'.'});s.log=s.log.slice(0,32);
}
export function closeMission(s){
 if(!s.mission||running(s))return fail('La missione è ancora in corso.');
 s.mission=null;return ok('Rapporto chiuso.');
}
export function validMission(s){
 const m=s.mission;if(m===null)return true;
 const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o),nat=n=>Number.isSafeInteger(n)&&n>=0,num=n=>Number.isFinite(n)&&n>=0,cell=n=>nat(n)&&n<CELLS;
 const bools=(...xs)=>xs.every(x=>typeof x==='boolean');
 if(!record(m)||!Object.hasOwn(MISSIONS,m.id)||!Object.hasOwn(MISSION_HUB,m.difficulty)||!Number.isInteger(m.difficulty)||!['active','won','lost','retreated'].includes(m.status))return false;
 if(!A.armourOf(s,m.armour)||!nat(m.turn)||!nat(m.ap)||m.ap>COMBAT.ap||![m.spent,m.charge,m.heat,m.turnHeat].every(num)||!nat(m.rev)||!bools(m.critical,m.jammed,m.emp,m.defending)||!cell(m.pos)||!cell(m.exit))return false;
 if(!Array.isArray(m.walls)||!m.walls.every(cell)||m.walls.includes(m.pos)||m.walls.includes(m.exit)||!Array.isArray(m.log)||!m.log.every(x=>typeof x==='string'))return false;
 if(!record(m.cargo)||!Object.entries(m.cargo).every(([id,n])=>Object.hasOwn(MATERIALS,id)&&nat(n)))return false;
 if(!Array.isArray(m.objects)||!m.objects.every(o=>record(o)&&['main','bonus'].includes(o.kind)&&cell(o.cell)&&bools(o.done)&&(m.id!=='extraction'||o.kind==='bonus'||Object.hasOwn(MATERIALS,o.material)&&nat(o.left)&&o.left<=DEPOSIT)))return false;
 if(!Array.isArray(m.enemies)||m.id==='combat'&&!m.enemies.length||!m.enemies.every(e=>record(e)&&Object.hasOwn(ENEMIES,e.family)&&cell(e.cell)&&bools(e.active)&&record(e.hp)&&Object.entries(enemyMax(e.family,m.difficulty)).every(([z,max])=>nat(e.hp[z])&&e.hp[z]<=max)))return false;
 if(m.status==='active')return m.result===null;
 const r=m.result;return record(r)&&nat(r.credits)&&nat(r.data)&&bools(r.side)&&(r.component===null||Object.hasOwn(COMPONENTS,r.component))&&typeof r.reason==='string';
}
