import {BUILDINGS,BUILD_OVERRIDES,DEPARTMENTS,HUB_UPGRADES,MATERIALS,MAX_HUB,INITIAL,RESEARCH,RESEARCH_COST,RECIPES,PROTOTYPE,ORDINARY,COMPONENTS,SLOTS,HANGAR_SLOTS,MISSIONS,MISSION_HUB,REWARDS,STORAGE_CAPACITY,MARKET_STARTER} from './data.js';
import * as A from './armour.js';
import * as M from './missions.js';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const amount=(s,id)=>s.stock[id]||0;
const researchDone=(s,id)=>!!s.researched[id];
const active=j=>j.status==='running';
const pending=j=>j.status==='queued'||active(j);
const roundUp=x=>Math.ceil(x-1e-8);
const roundDown=x=>Math.floor(x+1e-8);
const costs=(credits,materials={},data=0)=>({credits,data,materials});
const materialCosts=(steel,copper)=>({steel:Math.round(steel*1000),copper:Math.round(copper*1000)});
const effectiveHub=hub=>Math.ceil(hub/3);
const timeFactor=(level,gen)=>.75**Math.max(0,level-gen);
const constructionFactor=s=>researchDone(s,'INF-048')?.9:1;
const fail=message=>({ok:false,message});
const ok=(message,extra={})=>({ok:true,message,...extra});
const hub=s=>s.buildings.command;
const jobKey=j=>j.kind+':'+j.id;
const NAME_LIMIT=30;
const FIRST_ARMOUR='Prototipo 01';
const log=(s,message)=>{s.log.unshift({at:s.now,message});s.log=s.log.slice(0,32);};
export function createGame(now=Date.now()){
 return {schema:2,now,startedAt:now,credits:INITIAL.credits,data:INITIAL.data,stock:{...INITIAL.stock},
 buildings:Object.fromEntries(Object.entries(BUILDINGS).map(([id,b])=>[id,b.initial])),
 departments:Object.fromEntries(Object.keys(DEPARTMENTS).map(id=>[id,0])),
 allocation:{metal:{ironOre:75,copperOre:25},mineral:{coal:100},energetic:{lithiumOre:100},deep:{},exotic:{},strategic:{}},
 mineCarry:{},researched:{},items:[],nextItem:1,armours:[],nextArmour:1,mission:null,expeditions:[],nextExpedition:1,reports:[],missionsDone:{},seed:Math.floor(now)>>>0,rewards:{},deliveries:{},autoTargets:{},
 jobs:[],nextJob:1,log:[{at:now,message:'Nuova partita: Centro di comando operativo.'}]};
}
export function serialize(s){return JSON.stringify(s);}
// Structures present in every 0.1.1 save. Do not extend this list: a structure added later
// is filled in by migrate(), while one of these missing means the save is damaged.
const ORIGINAL_BUILDINGS=['command','power','hangar','warehouse','assembly','dataCenter','furnace','mine','structural','maintenance','energyLab','logistics','robotics','recycling'];
function migrate(s){
 // Up to 0.4.0 there were no expeditions.
 if(!Object.hasOwn(s,'expeditions'))s={...s,expeditions:[],nextExpedition:1,reports:[]};
 const added=Object.keys(BUILDINGS).filter(id=>!ORIGINAL_BUILDINGS.includes(id)&&!Object.hasOwn(s.buildings,id));
 return added.length?{...s,buildings:{...s.buildings,...Object.fromEntries(added.map(id=>[id,BUILDINGS[id].initial]))}}:s;
}
// Schema 1 (up to 0.1.4) had one flag per rudimentary component and one for the assembled prototype.
function fromSchema1(s){
 const flags=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([id,n])=>Object.hasOwn(PROTOTYPE,id)&&n===true);
 if(!flags(s.parts)||typeof s.assembled!=='boolean'||s.assembled&&Object.keys(PROTOTYPE).some(id=>!s.parts[id]))return null;
 const {parts,assembled,...rest}=s,items=Object.keys(PROTOTYPE).filter(id=>parts[id]).map((model,i)=>({uid:i+1,model,hp:PROTOTYPE[model].pi}));
 const armours=assembled?[{uid:1,name:FIRST_ARMOUR,parts:Object.fromEntries(items.map(i=>[COMPONENTS[i.model].slot,i.uid]))}]:[];
 return {...rest,schema:2,items,nextItem:items.length+1,armours,nextArmour:armours.length+1,mission:null,missionsDone:{},seed:Math.floor(s.now)>>>0};
}
export function restore(raw){
 try{
  let s=typeof raw==='string'?JSON.parse(raw):raw;
  const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const positive=n=>nat(n)&&n>0;
  const time=n=>Number.isFinite(n)&&n>=0;
  const known=(o,catalog,check)=>record(o)&&Object.entries(o).every(([id,n])=>Object.hasOwn(catalog,id)&&check(n,id));
  const completeMap=(o,catalog,check)=>known(o,catalog,check)&&Object.keys(catalog).every(id=>Object.hasOwn(o,id));
  const quantities=o=>known(o,MATERIALS,nat);
  const flags=(o,catalog)=>known(o,catalog,n=>n===true);
  if(!record(s)||![1,2].includes(s.schema)||!time(s.now)||!time(s.startedAt)||s.startedAt>s.now||!nat(s.credits)||!nat(s.data))return null;
  if(!record(s.buildings))return null;
  s=migrate(s);
  if(s.schema===1)s=fromSchema1(s);
  if(!s)return null;
  if(!completeMap(s.buildings,BUILDINGS,(n,id)=>nat(n)&&n>=BUILDINGS[id].initial&&n<=BUILDINGS[id].levels.length)||hub(s)>MAX_HUB)return null;
  if(!completeMap(s.departments,DEPARTMENTS,n=>nat(n)&&n<=2))return null;
  if(!completeMap(s.allocation,DEPARTMENTS,(alloc,id)=>record(alloc)&&Object.entries(alloc).every(([material,n])=>DEPARTMENTS[id].resources.includes(material)&&nat(n)&&n<=100)&&(Object.keys(alloc).length===0||sum(Object.values(alloc))===100)))return null;
  if(!quantities(s.stock)||!quantities(s.deliveries)||!known(s.mineCarry,MATERIALS,n=>time(n)&&n<=1)||!flags(s.researched,RESEARCH)||!flags(s.rewards,REWARDS))return null;
  if(!validArmours(s)||!nat(s.seed)||s.seed>=2**32)return null;
  if(!record(s.missionsDone)||!Object.entries(s.missionsDone).every(([key,n])=>{const [id,d]=key.split(':');return Object.hasOwn(MISSIONS,id)&&Object.hasOwn(MISSION_HUB,d)&&positive(n);})||!M.validMission(s)||!M.validExpeditions(s))return null;
  if(!known(s.autoTargets,RECIPES,positive)||!positive(s.nextJob)||!Array.isArray(s.log)||!s.log.every(x=>record(x)&&time(x.at)&&typeof x.message==='string')||!Array.isArray(s.jobs))return null;
  const catalogs={build:BUILDINGS,department:DEPARTMENTS,research:RESEARCH,process:RECIPES,part:COMPONENTS,repair:Object.fromEntries(s.items.map(i=>[i.uid,i]))};
  const uids=new Set();
  for(const j of s.jobs){
   if(!record(j)||!Object.hasOwn(catalogs,j.kind)||!Object.hasOwn(catalogs[j.kind],j.id)||!['queued','running'].includes(j.status)||!positive(j.uid)||j.uid>=s.nextJob||uids.has(j.uid)||!time(j.createdAt)||typeof j.auto!=='boolean')return null;
   uids.add(j.uid);
   const p=j.spec;
   if(!record(p)||!positive(p.duration)||!nat(p.outputWeight)||!record(p.cost)||!nat(p.cost.credits)||!nat(p.cost.data)||!quantities(p.cost.materials))return null;
   if(j.kind==='build'&&(!positive(p.level)||p.level>BUILDINGS[j.id].levels.length))return null;
   if(j.kind==='department'&&p.level!==2)return null;
   if(j.kind==='process'&&(!positive(j.quantity)||p.quantity!==j.quantity||!quantities(p.output)||!positive(p.output[RECIPES[j.id].output])||sum(Object.values(p.output))!==p.outputWeight))return null;
   if(active(j)&&(!time(j.startedAt)||!time(j.endsAt)||j.startedAt>s.now||j.endsAt<=s.now||j.endsAt!==j.startedAt+p.duration))return null;
  }
  return s;
 }catch{return null;}
}
function validArmours(s){
 const uid=(n,next)=>Number.isSafeInteger(n)&&n>0&&n<next,unique=xs=>new Set(xs).size===xs.length,list=xs=>Array.isArray(xs)&&xs.every(x=>x!==null&&typeof x==='object')&&unique(xs.map(x=>x.uid));
 if(!list(s.items)||!list(s.armours)||!Number.isSafeInteger(s.nextItem)||!Number.isSafeInteger(s.nextArmour))return false;
 if(!s.items.every(i=>uid(i.uid,s.nextItem)&&Object.hasOwn(COMPONENTS,i.model)&&Number.isSafeInteger(i.hp)&&i.hp>=0&&i.hp<=COMPONENTS[i.model].pi&&(i.fav===undefined||i.fav===true)))return false;
 const slots=Object.keys(SLOTS),used=[];
 for(const a of s.armours){
  if(!uid(a.uid,s.nextArmour)||typeof a.name!=='string'||!a.name||a.name.length>NAME_LIMIT||!a.parts||typeof a.parts!=='object'||Object.keys(a.parts).length!==slots.length)return false;
  for(const slot of slots){const item=A.itemOf(s,a.parts[slot]);if(!item||COMPONENTS[item.model].slot!==slot)return false;used.push(item.uid);}
 }
 return unique(used);
}
// Save slot. "protect" means the stored content was not loaded: it must be copied before being replaced.
const copyPrefix=key=>key+'-copy-';
export function loadSave(storage,key,now=Date.now()){
 let raw=null,protect=false;
 try{raw=storage.getItem(key);}catch{protect=true;}
 const state=raw===null?null:restore(raw);
 if(raw!==null&&!state)protect=true;
 return {state:state||createGame(now),protect};
}
export function savedCopies(storage,key){
 const prefix=copyPrefix(key),names=[];
 for(let i=0;i<storage.length;i++){const name=storage.key(i);if(name.startsWith(prefix))names.push(name);}
 return names.sort((a,b)=>Number(b.slice(prefix.length))-Number(a.slice(prefix.length)));
}
function keepCopy(storage,key,raw,now){
 if(savedCopies(storage,key).some(name=>storage.getItem(name)===raw))return;
 let stamp=now;while(storage.getItem(copyPrefix(key)+stamp)!==null)stamp++;
 storage.setItem(copyPrefix(key)+stamp,raw);
 if(storage.getItem(copyPrefix(key)+stamp)!==raw)throw Error('Copia del salvataggio non riuscita.');
}
// Throws, leaving the stored save untouched, if a required copy cannot be made.
export function writeSave(storage,key,state,slot,now=Date.now()){
 if(slot.protect){const raw=storage.getItem(key);if(raw!==null)keepCopy(storage,key,raw,now);}
 storage.setItem(key,serialize(state));
 slot.protect=false;
}
export const storageLimit=s=>STORAGE_CAPACITY[s.buildings.warehouse]||0;
export const spareItems=s=>{const used=new Set(s.armours.flatMap(a=>Object.values(a.parts)));return s.items.filter(i=>!used.has(i.uid));};
export const storedParts=s=>sum(spareItems(s).map(i=>COMPONENTS[i.model].weight));
export const ownsModel=(s,model)=>s.items.some(i=>i.model===model);
export const storageUsed=s=>sum(Object.values(s.stock))+storedParts(s);
export const reservedOutput=s=>sum(s.jobs.filter(active).map(j=>j.spec.outputWeight||0));
export const freeStorage=s=>Math.max(0,storageLimit(s)-storageUsed(s)-reservedOutput(s));

export function storageAlert(s){
 const rate=sum(Object.values(miningRates(s))),limit=storageLimit(s),free=freeStorage(s);
 if(!rate||free>limit*.1)return null;
 const top=Object.entries(s.stock).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
 return {full:free<=0,hoursLeft:free/1000/rate,top:top.slice(0,3).map(([id,n])=>({id,amount:n})),
 sell:top.find(([id])=>MATERIALS[id].type==='Grezzo')?.[0]||null};
}

export function power(s, projected=false){
 const levels={...s.buildings}, dep={...s.departments};
 if(projected)for(const j of s.jobs.filter(active)){
  if(j.kind==='build'&&j.id!=='power'){levels[j.id]=j.spec.level;if(j.id==='mine')for(const id of Object.keys(dep))if(id!=='strategic')dep[id]=1;}
  if(j.kind==='department')dep[j.id]=j.spec.level;
 }
 return powerFor(s,levels,dep);
}
function powerFor(s,levels,departments){
 const efficiency=researchDone(s,'INF-055')?.95:1;
 let nominal=0;
 for(const [id,b] of Object.entries(BUILDINGS)){
  if(id==='command')nominal+=b.power*effectiveHub(levels.command);
  else if(id==='mine')nominal+=sum(Object.values(departments))*5;
  else nominal+=b.power*levels[id];
 }
 return {used:nominal*efficiency,capacity:levels.power*100*(researchDone(s,'INF-056')?1.1:1)};
}
function projectedPowerAfter(s,j){
 const levels={...s.buildings},dep={...s.departments};
 for(const x of [...s.jobs.filter(active),j]){
  if(x.kind==='build'&&x.id!=='power'){
   levels[x.id]=x.spec.level;
   if(x.id==='mine')for(const id of Object.keys(dep))if(id!=='strategic')dep[id]=1;
  }
  if(x.kind==='department')dep[x.id]=x.spec.level;
 }
 return powerFor(s,levels,dep);
}
export function unlockedMaterial(s,id){const m=MATERIALS[id];return !!m?.unlock&&researchDone(s,m.unlock);}
export function departmentCapacity(s,id){
 const d=DEPARTMENTS[id],level=s.departments[id]||0;if(!d||!level)return 0;
 let rate=d.curve?d.curve[level-1]:d.base*(1+.5*(level-1));
 if(id==='metal'&&researchDone(s,'IND-001'))rate*=1.1;
 if(id==='energetic'&&researchDone(s,'IND-101'))rate*=1.15;
 return rate;
}
export function miningRates(s){
 const rates={};
 for(const [id,d] of Object.entries(DEPARTMENTS)){
  const cap=departmentCapacity(s,id);
  const a=s.allocation[id]||{};
  for(const item of d.resources)if(unlockedMaterial(s,item)&&cap>0&&a[item]>0)rates[item]=(rates[item]||0)+cap*a[item]/100;
 }
 return rates;
}
export function setAllocation(s,id,alloc){
 const d=DEPARTMENTS[id];if(!d||!s.departments[id])return fail('Reparto non disponibile.');
 const keys=d.resources.filter(x=>unlockedMaterial(s,x));
 if(!keys.length)return fail('Nessuna risorsa sbloccata.');
 if(Object.keys(alloc).some(k=>!keys.includes(k)))return fail('Risorsa non sbloccata.');
 if(keys.some(k=>!Number.isInteger(alloc[k]||0)||(alloc[k]||0)<0||(alloc[k]||0)>100)||sum(Object.values(alloc))!==100)return fail('La somma delle percentuali deve essere 100%.');
 s.allocation[id]=Object.fromEntries(keys.map(k=>[k,alloc[k]||0]));
 settle(s);return ok('Allocazione salvata.');
}
function collectMining(s,ms){
 if(ms<=0||freeStorage(s)<=0)return;
 const rates=miningRates(s),wants={};
 for(const [id,rate] of Object.entries(rates)){
  const x=(s.mineCarry[id]||0)+rate*1000*ms/3600000;
  wants[id]=roundDown(x);s.mineCarry[id]=Math.max(0,x-wants[id]);
 }
 const total=sum(Object.values(wants)),space=freeStorage(s);
 if(!total)return;
 // If the shared storage is filled, divide the remaining space proportionally.
 const ids=Object.keys(wants);let accepted=0;
 for(let i=0;i<ids.length;i++){
  const id=ids[i],n=total<=space?wants[id]:Math.min(wants[id],roundDown(wants[id]*space/total));
  if(n>0){s.stock[id]=amount(s,id)+n;accepted+=n;}
 }
 if(total>space){
  let remaining=space-accepted;
  for(const id of ids){if(remaining<=0)break;if(wants[id]>0){s.stock[id]=amount(s,id)+1;remaining--;}}
 }
}

function constructionGate(s,id,level){
 const b=BUILDINGS[id];if(!b)return 'Struttura sconosciuta.';
 if(id==='command'){
  const u=HUB_UPGRADES[level];if(!u)return 'Fine della progressione in questa build.';
  if(!researchDone(s,u.research))return 'Richiede '+RESEARCH[u.research].name+'.';
 }else{
  const need=b.levels[level-1];if(!need)return 'Livello non implementato in questa build.';
  if(hub(s)<need)return 'Richiede HUB'+need+'.';
  if(b.unlock&&!researchDone(s,b.unlock))return 'Richiede '+RESEARCH[b.unlock].name+'.';
 }
 return '';
}
// A preview exposes real planned costs even while a prerequisite is missing.
 // The existing describeBuild contract still refuses gated construction.
export function previewBuild(s,id){
 const b=BUILDINGS[id];if(!b)return {locked:'Struttura sconosciuta.',requirements:[]};
 const level=(s.buildings[id]||0)+1,locked=constructionGate(s,id,level);
 const need=b.levels[level-1],u=id==='command'?HUB_UPGRADES[level]:null;
 if(!need||id==='command'&&!u)return {level,locked,requirements:[]};
 const requirements=id==='command'?[{label:RESEARCH[u.research].name,met:researchDone(s,u.research)}]:[
  {label:'HUB '+need,met:hub(s)>=need},...(b.unlock?[{label:RESEARCH[b.unlock].name,met:researchDone(s,b.unlock)}]:[])];
 const [credits,steel,copper]=id==='command'?[u.credits,u.steel/1000,u.copper/1000]:BUILD_OVERRIDES[id+':'+level]||b.base.map(x=>x*(level===1?1:1.5));
 return {level,locked,requirements,cost:costs(roundUp(credits),materialCosts(steel,copper)),duration:Math.round((u?u.seconds:level===1?30:60)*1000*constructionFactor(s)),outputWeight:0};
}
export function describeBuild(s,id){
 const {requirements,...spec}=previewBuild(s,id);
 if(spec.locked)return {...(spec.level?{level:spec.level}:{}),locked:spec.locked};
 const {locked,...ready}=spec;return ready;
}
// A read-only view of the same queue gate used when a real job starts.
export function buildReadiness(s,id){
 return blockInfo(s,{kind:'build',id}).reason;
}
// Real building performance at a completed level, without mutating the save.
export function buildingMetrics(s,id,level=s.buildings[id]||0){
 if(!BUILDINGS[id])return [];
 const q={...s,buildings:{...s.buildings,[id]:level},departments:{...s.departments}};
 if(id==='mine'&&level&&!s.buildings.mine)for(const d of Object.keys(q.departments))if(d!=='strategic')q.departments[d]=1;
 if(id==='mine'&&!level)for(const d of Object.keys(q.departments))q.departments[d]=0;
 const row=(label,value,unit='')=>({label,value,unit});
 const ms=(label,time)=>row(label,time/1000,'s');
 const rows=[];
 if(id==='command')rows.push(row('Livello tecnologico',effectiveHub(level)),ms('Ricerca infrastrutturale gen. I',describeResearch(q,'INF-001').duration));
 if(id==='power')rows.push(row('Potenza generata',power(q).capacity,'kW'));
 if(id==='warehouse')rows.push(row('Capacità deposito',storageLimit(q)/1000,'kg'));
 if(id==='hangar')rows.push(row('Posti armatura',hangarLimit(q)));
 if(id==='dataCenter')rows.push(row('Ricerche simultanee',slots(q,'research')));
 if(id==='assembly')rows.push(row('Slot di fabbricazione',slots(q,'part')),ms('Telaio rudimentale',level?describePart(q,'frame').duration:0));
 if(id==='furnace')rows.push(row('Slot di lavorazione',slots(q,'process')),ms('Raffinazione ferro · 10 kg',level?describeRecipe(q,'iron',10000).duration:0));
 if(id==='mine'){
  rows.push(row('Reparti attivi',Object.values(q.departments).filter(Boolean).length),row('Estrazione configurata',sum(Object.values(miningRates(q))),'kg/h'));
 }
 if(id==='maintenance')rows.push(row('Slot di riparazione dedicati',level*2));
 if(id==='logistics')rows.push(row('Spedizioni simultanee',M.expeditionSlots(q)));
 if(id==='recycling')rows.push(row('Materiali recuperati',recycleShare(q),'%'));
 const research={structural:'STR-001',energyLab:'ENE-001',robotics:'MEC-001'}[id];
 if(research)rows.push(row('Livello laboratorio',level),ms('Ricerca gen. I',level?describeResearch(q,research).duration:0));
 if(id!=='power'){
  const without={...q.buildings,[id]:0},dep=id==='mine'?Object.fromEntries(Object.keys(q.departments).map(d=>[d,0])):q.departments;
  rows.push(row('Consumo elettrico',Math.round((power(q).used-powerFor(q,without,dep).used)*100)/100,'kW'));
 }
 return rows;
}
export function describeDepartment(s,id){
 const level=(s.departments[id]||0)+1;
 if(!s.departments[id])return {level,locked:'Reparto non attivo.'};
 if(level!==2||hub(s)<5)return {level,locked:level===2?'Richiede HUB5.':'Livello non implementato.'};
 const factor=id==='energetic'||id==='strategic'?.5:1;
 return {level,cost:costs(roundUp(150*factor),materialCosts(4.5*factor,2.25*factor)),duration:Math.round(60000*constructionFactor(s)),outputWeight:0};
}
export function researchGate(s,id){
 const r=RESEARCH[id];if(!r)return 'Ricerca sconosciuta.';
 if(researchDone(s,id))return 'Ricerca completata.';
 if(hub(s)<r.hub)return 'Richiede HUB'+r.hub+'.';
 if(id==='INF-055'&&!s.buildings.power)return 'Richiede Centrale energetica 1.';
 const level=r.department?s.departments[r.department]:r.building==='command'?effectiveHub(hub(s)):s.buildings[r.building];
 if(level<r.gen)return 'Richiede '+BUILDINGS[r.building].name+' '+r.gen+'.';
 const needed=r.prereqs.filter(x=>!researchDone(s,x));
 return needed.length?'Richiede '+needed.map(x=>RESEARCH[x]?.name||x).join(', ')+'.':'';
}
// The same conditions as researchGate, one by one, for the research card. Read-only.
export function researchRequirements(s,id){
 const r=RESEARCH[id];if(!r)return [];
 const rows=[{kind:'hub',label:'HUB '+r.hub,met:hub(s)>=r.hub}];
 if(id==='INF-055')rows.push({kind:'building',label:BUILDINGS.power.name+' 1',met:!!s.buildings.power});
 const level=r.department?s.departments[r.department]:r.building==='command'?effectiveHub(hub(s)):s.buildings[r.building];
 if(r.building!=='command'||level<r.gen)rows.push({kind:'building',label:BUILDINGS[r.building].name+' '+r.gen,met:level>=r.gen});
 return [...rows,...r.prereqs.map(x=>({kind:'research',id:x,label:RESEARCH[x].name,met:researchDone(s,x)}))];
}
export function describeResearch(s,id){
 const r=RESEARCH[id];if(!r)return {locked:'Ricerca sconosciuta.'};
 const t=RESEARCH_COST[r.gen],level=r.department?s.departments[r.department]:r.building==='command'?effectiveHub(hub(s)):s.buildings[r.building];
 return {locked:researchGate(s,id),cost:costs(t.credits,{},t.data),duration:Math.round(t.seconds*1000*timeFactor(level,r.gen)),outputWeight:0};
}
export function describeRecipe(s,id,quantity){
 const r=RECIPES[id];if(!r)return {locked:'Ricetta sconosciuta.'};
 const locked=!researchDone(s,r.unlock)?'Richiede '+RESEARCH[r.unlock].name+'.':s.buildings.furnace<r.gen?'Richiede Altoforno '+r.gen+'.':'';
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>storageLimit(s))return {locked:'Quantità non valida.'};
 const materials=r.kind==='refine'?{[r.input]:quantity}:Object.fromEntries(Object.entries(r.ingredients).map(([k,v])=>[k,roundUp(quantity*v)]));
 const out=r.kind==='refine'?roundDown(quantity*r.yieldRate):quantity;
 if(out<1)return {locked:'Quantità troppo piccola.'};
 return {locked,cost:costs(roundUp(quantity/1000*r.creditsPerKg),materials),
 duration:Math.max(1,Math.round(quantity/1000*r.secondsPerKg*1000*timeFactor(s.buildings.furnace,r.gen))),
 output:{[r.output]:out},outputWeight:out,quantity};
}
export function describePart(s,id){
 const p=COMPONENTS[id];if(!p)return {locked:'Componente sconosciuto.'};
 // One set of rudimentary pieces; ordinary ones can be built again for further armours.
 const locked=p.unlock?(researchDone(s,p.unlock)?'':'Richiede '+RESEARCH[p.unlock].name+'.'):ownsModel(s,id)?'Componente già prodotto.':'';
 return {locked,cost:costs(p.credits,p.materials),duration:Math.round(p.seconds*1000*timeFactor(s.buildings.assembly,1)),outputWeight:p.weight};
}
export function describeRepair(s,id){
 const item=A.itemOf(s,Number(id));if(!item)return {locked:'Componente sconosciuto.'};
 const p=COMPONENTS[item.model],missing=1-item.hp/p.pi,level=s.buildings.maintenance;
 if(missing<=0)return {locked:'Integrità già piena.'};
 const holder=A.holderOf(s,item.uid);
 const away=holder&&A.awayReason(s,holder);if(away)return {locked:away};
 if(!level&&p.unlock)return {locked:'Richiede l’Officina di manutenzione.'};
 const d=Math.max(0,level-1),cost=missing*(1-.05*d);
 const materials=Object.fromEntries(Object.entries(p.materials).map(([m,n])=>[m,Math.round(n*.2*cost)]).filter(([,n])=>n>0));
 return {cost:costs(roundUp(p.repairCredits*.3*cost),materials),duration:Math.max(1,roundUp(p.seconds*.4*missing*.75**d))*1000,outputWeight:0};
}
function pendingKey(s,kind,id){return s.jobs.some(j=>j.kind===kind&&j.id===id&&pending(j));}
function specFor(s,kind,id,quantity){
 if(kind==='build')return describeBuild(s,id);
 if(kind==='department')return describeDepartment(s,id);
 if(kind==='research')return describeResearch(s,id);
 if(kind==='process')return describeRecipe(s,id,quantity);
 if(kind==='part')return describePart(s,id);
 if(kind==='repair')return describeRepair(s,id);
 return {locked:'Azione non riconosciuta.'};
}
export function jobName(j,s){
 if(j.kind==='repair'){const item=s&&A.itemOf(s,Number(j.id));return 'Ripara '+(item?COMPONENTS[item.model].name:'componente');}
 if(j.kind==='research')return RESEARCH[j.id].name;
 if(j.kind==='build')return BUILDINGS[j.id].name+' '+j.spec.level;
 if(j.kind==='department')return 'Reparto '+DEPARTMENTS[j.id].name+' '+j.spec.level;
 if(j.kind==='part')return COMPONENTS[j.id].name;
 return RECIPES[j.id].name+' · '+(j.spec.quantity/1000).toLocaleString('it-IT')+' kg';
}
export function enqueue(s,kind,id,quantity=null,auto=false){
 if(kind!=='process'&&pendingKey(s,kind,id))return fail('Lavoro già in corso o in coda.');
 const spec=specFor(s,kind,id,quantity);
 if(spec.locked)return fail(spec.locked);
 const j={uid:s.nextJob++,kind,id,quantity,auto,spec,status:'queued',createdAt:s.now};
 s.jobs.push(j);settle(s);
 return ok(active(j)?'Lavoro avviato.':'Lavoro in coda.',{uid:j.uid});
}
export function queuePrototype(s){
 let count=0;
 for(const id of Object.keys(PROTOTYPE))if(!ownsModel(s,id)&&!pendingKey(s,'part',id)){
  const result=enqueue(s,'part',id);if(result.ok)count++;
 }
 return count?ok(count+' componenti aggiunti alla coda.'):fail('Tutti i componenti sono già prodotti o in coda.');
}
export function queueOrdinary(s){
 let count=0;
 for(const [id,p] of Object.entries(ORDINARY))if(researchDone(s,p.unlock)&&!ownsModel(s,id)&&!pendingKey(s,'part',id)&&enqueue(s,'part',id).ok)count++;
 return count?ok(count+' componenti aggiunti alla coda.'):fail('Nessun componente ordinario mancante tra quelli sbloccati.');
}
export const damagedItems=(s,armour)=>Object.values(A.piecesOf(s,armour)).filter(i=>i.hp<COMPONENTS[i.model].pi);
export function repairAll(s,uid){
 const armour=A.armourOf(s,uid);if(!armour)return fail('Armatura sconosciuta.');
 let count=0,reason='';
 for(const item of damagedItems(s,armour)){
  if(pendingKey(s,'repair',String(item.uid)))continue;
  const r=enqueue(s,'repair',String(item.uid));if(r.ok)count++;else reason=r.message;
 }
 return count?ok(count+(count===1?' riparazione aggiunta':' riparazioni aggiunte')+' alla coda.'):fail(reason||'Nessuna riparazione necessaria.');
}
export function cancelJob(s,uid){
 const j=s.jobs.find(x=>x.uid===uid);
 if(!j||active(j))return fail('Si possono annullare solo lavori non avviati.');
 s.jobs=s.jobs.filter(x=>x.uid!==uid);settle(s);return ok('Lavoro rimosso dalla coda.');
}
function slots(s,kind){
 if(kind==='research')return s.buildings.dataCenter*2;
 if(kind==='process')return s.buildings.furnace*2;
 if(kind==='part')return s.buildings.assembly;
 if(kind==='repair')return s.buildings.maintenance*2||s.buildings.assembly;
 return Infinity;
}
// Without the workshop, repairs share the assembly line slots.
const sharesLine=(s,kind)=>!s.buildings.maintenance&&(kind==='part'||kind==='repair');
export function runningCount(s,kind){return s.jobs.filter(j=>active(j)&&(j.kind===kind||sharesLine(s,kind)&&sharesLine(s,j.kind))).length;}
function costMissing(s,c){
 if(s.credits<c.credits)return 'Crediti insufficienti.';
 if(s.data<c.data)return 'Dati scientifici insufficienti.';
 const missing=Object.entries(c.materials).filter(([id,n])=>amount(s,id)<n);
 return missing.length?'Mancano: '+missing.map(([id,n])=>MATERIALS[id].name+' '+((n-amount(s,id))/1000).toLocaleString('it-IT',{maximumFractionDigits:3})+' kg').join(', '):'';
}
function blockInfo(s,j){
 const fresh=specFor(s,j.kind,j.id,j.quantity);
 if(fresh.locked)return {code:'gate',reason:fresh.locked};
 // Research/build/production time and cost use the structure level when execution begins.
 const spec=fresh;
 if(runningCount(s,j.kind)>=slots(s,j.kind))return {code:'slots',reason:'Slot occupati.'};
 if(j.kind==='build'||j.kind==='department'){
  if(s.jobs.some(x=>x!==j&&active(x)&&jobKey(x)===jobKey(j)))return {code:'slots',reason:'Struttura già in lavorazione.'};
  const p=projectedPowerAfter(s,{...j,spec});
  if(p.used>p.capacity+1e-8)return {code:'power',reason:'Potenza elettrica insufficiente.'};
 }
 if(s.credits<spec.cost.credits||s.data<spec.cost.data)return {code:'money',reason:costMissing(s,spec.cost)};
 const missing=Object.entries(spec.cost.materials).filter(([id,n])=>amount(s,id)<n);
 if(missing.length)return {code:'material',reason:costMissing(s,spec.cost),missing,spec};
 // Space occupied by inputs is released at job start, and the output is reserved.
 const freed=sum(Object.values(spec.cost.materials));
 if(spec.outputWeight>freeStorage(s)+freed)return {code:'space',reason:'Magazzino: spazio insufficiente.'};
 return {code:'ready',reason:'Pronto',spec};
}
export function jobBlock(s,j){return active(j)?'In lavorazione':blockInfo(s,j).reason;}
function pay(s,c){
 s.credits-=c.credits;s.data-=c.data;
 for(const [id,n] of Object.entries(c.materials))s.stock[id]=amount(s,id)-n;
}
function grant(s,id){
 if(s.rewards[id])return;
 const reward=REWARDS[id];s.rewards[id]=true;s.credits+=reward.credits;s.data+=reward.data;
 for(const [key,n] of Object.entries(reward.stock))s.deliveries[key]=(s.deliveries[key]||0)+n;
 log(s,reward.name+' · premio +'+reward.credits+' crediti, +'+reward.data+' dati.');
}
function deliver(s){
 for(const [id,n] of Object.entries(s.deliveries)){
  const q=Math.min(n,freeStorage(s));
  if(q>0){s.stock[id]=amount(s,id)+q;s.deliveries[id]-=q;}
  if(s.deliveries[id]===0)delete s.deliveries[id];
 }
}
function checkMilestones(s){
 if(s.buildings.mine&&researchDone(s,'MET-001'))grant(s,'mine');
 if(hub(s)>=3)grant(s,'hub3');
 if(hub(s)>=4)grant(s,'hub4');
 deliver(s);
}
function complete(s,j){
 // Remove the reservation before placing output.
 s.jobs=s.jobs.filter(x=>x.uid!==j.uid);
 if(j.kind==='research')s.researched[j.id]=true;
 if(j.kind==='build'){
  s.buildings[j.id]=j.spec.level;
  if(j.id==='mine')for(const id of Object.keys(s.departments))if(id!=='strategic')s.departments[id]=1;
 }
 if(j.kind==='department')s.departments[j.id]=j.spec.level;
 if(j.kind==='part')s.items.push({uid:s.nextItem++,model:j.id,hp:COMPONENTS[j.id].pi});
 if(j.kind==='repair'){const item=A.itemOf(s,Number(j.id));if(item)item.hp=COMPONENTS[item.model].pi;}
 if(j.kind==='process'){
  for(const [id,n] of Object.entries(j.spec.output)){
   const placed=Math.min(n,freeStorage(s));
   s.stock[id]=amount(s,id)+placed;
   if(n>placed)s.deliveries[id]=(s.deliveries[id]||0)+n-placed;
  }
 }
 log(s,'Completato: '+jobName(j,s)+'.');
 checkMilestones(s);
}
function fillAutomatic(s){
 for(const [id,target] of Object.entries(s.autoTargets)){
  const r=RECIPES[id];if(!r||!target||s.jobs.some(j=>j.kind==='process'&&j.id===id&&pending(j)))continue;
  const missing=target-amount(s,r.output);if(missing<=0)continue;
  const out=Math.min(missing,10000),qty=r.kind==='refine'?roundUp(out/r.yieldRate):out;
  const spec=describeRecipe(s,id,qty);if(spec.locked)continue;
  s.jobs.push({uid:s.nextJob++,kind:'process',id,quantity:qty,auto:true,spec,status:'queued',createdAt:s.now});
 }
}
function settle(s){
 checkMilestones(s);
 fillAutomatic(s);
 for(const j of s.jobs.filter(j=>j.status==='queued')){
  const info=blockInfo(s,j);
  if(info.code==='ready'){
   j.spec=info.spec;pay(s,j.spec.cost);j.status='running';j.startedAt=s.now;j.endsAt=s.now+j.spec.duration;
  }
 }
 deliver(s);
}
function earliestMiningWake(s){
 const rates=miningRates(s);let wake=Infinity;
 for(const j of s.jobs.filter(j=>j.status==='queued')){
  const info=blockInfo(s,j);
  if(info.code!=='material')continue;
  let delay=0,needed=0;
  for(const [id,n] of info.missing){
   const rate=rates[id]||0,delta=n-amount(s,id);
   needed+=delta;
   if(rate===0){delay=Infinity;break;}
   delay=Math.max(delay,Math.max(0,delta-(s.mineCarry[id]||0))*3600000/(rate*1000));
  }
  if(needed>freeStorage(s))continue;
  if(Number.isFinite(delay))wake=Math.min(wake,s.now+Math.max(1,Math.ceil(delay+1e-7)));
 }
 return wake;
}
export function advance(s,target=Date.now()){
 if(!Number.isFinite(target)||target<s.now)return s;
 settle(s);
 let count=0;
 while(s.now<target){
  const nextCompletion=Math.min(Infinity,...s.jobs.filter(active).map(j=>j.endsAt),...s.expeditions.map(x=>x.endsAt));
  const nextWake=earliestMiningWake(s);
  let next=Math.min(target,nextCompletion,nextWake);
  if(next<s.now)next=s.now;
  if(next===s.now&&nextCompletion>s.now)next=Math.min(target,s.now+1);
  collectMining(s,next-s.now);s.now=next;
  // Deterministic simultaneous completion order.
  for(const j of s.jobs.filter(x=>active(x)&&x.endsAt<=s.now).sort((a,b)=>a.endsAt-b.endsAt||a.uid-b.uid))complete(s,j);
  for(const x of s.expeditions.filter(x=>x.endsAt<=s.now))M.completeExpedition(s,x);
  settle(s);
  if(++count>100000)throw Error('Limite di eventi offline raggiunto; stato conservato.');
 }
 return s;
}
export function setAutoTarget(s,id,target){
 if(!RECIPES[id]||!researchDone(s,RECIPES[id].unlock))return fail('Ricetta non disponibile.');
 if(!Number.isSafeInteger(target)||target<0||target>storageLimit(s))return fail('Scorta obiettivo non valida.');
 if(target===0){delete s.autoTargets[id];s.jobs=s.jobs.filter(j=>!(j.status==='queued'&&j.auto&&j.id===id));}
 else s.autoTargets[id]=target;
 settle(s);return ok(target?'Scorta obiettivo attivata.':'Produzione automatica disattivata.');
}
const repairing=(s,uid)=>pendingKey(s,'repair',String(uid));
// Best available spare for every slot: ordinary before rudimentary, then the most intact.
export function spareSet(s){
 const spare=spareItems(s).filter(i=>!repairing(s,i.uid)&&installable(s,i));
 return Object.fromEntries(Object.keys(SLOTS).map(slot=>[slot,spare.filter(i=>COMPONENTS[i.model].slot===slot).sort((a,b)=>Number(!!COMPONENTS[b.model].unlock)-Number(!!COMPONENTS[a.model].unlock)||b.hp-a.hp)[0]||null]));
}
export const installable=(s,item)=>!COMPONENTS[item.model].unlock||researchDone(s,COMPONENTS[item.model].unlock);
export const hangarLimit=s=>s.buildings.hangar*HANGAR_SLOTS;
export function assembleArmour(s){
 if(s.armours.length>=hangarLimit(s))return fail('Hangar pieno.');
 const set=spareSet(s);
 if(Object.values(set).some(i=>!i))return fail('Occorrono tutti gli 11 componenti.');
 const uid=s.nextArmour++,parts=Object.fromEntries(Object.entries(set).map(([slot,i])=>[slot,i.uid]));
 const name=Object.values(set).every(i=>!COMPONENTS[i.model].unlock)?FIRST_ARMOUR:'Armatura '+String(uid).padStart(2,'0');
 s.armours.push({uid,name,parts});
 log(s,name+' assemblata nell’Hangar.');settle(s);return ok(name+' operativa.');
}
export function installItem(s,armourUid,itemUid){
 const armour=A.armourOf(s,armourUid),item=A.itemOf(s,itemUid);
 if(!armour||!item)return fail('Componente non disponibile.');
 const away=A.awayReason(s,armour);if(away)return fail(away);
 if(A.holderOf(s,itemUid))return fail('Componente già installato.');
 if(repairing(s,itemUid))return fail('Componente in riparazione.');
 if(!installable(s,item))return fail('Richiede '+RESEARCH[COMPONENTS[item.model].unlock].name+'.');
 const slot=COMPONENTS[item.model].slot,old=A.itemOf(s,armour.parts[slot]);
 if(COMPONENTS[old.model].weight-COMPONENTS[item.model].weight>freeStorage(s))return fail('Magazzino pieno.');
 armour.parts[slot]=itemUid;settle(s);return ok(COMPONENTS[item.model].name+' installato.');
}
export function renameArmour(s,uid,name){
 const armour=A.armourOf(s,uid),clean=String(name||'').trim().slice(0,NAME_LIMIT);
 if(!armour||!clean)return fail('Nome non valido.');
 armour.name=clean;return ok('Nome aggiornato.');
}
export function itemPrice(item){
 const p=COMPONENTS[item.model],materials=sum(Object.entries(p.materials).map(([id,n])=>theoreticalPrice(id)*n/1000));
 return roundDown(.6*(materials+p.repairCredits)*item.hp/p.pi);
}
export function sellItem(s,uid){
 const item=A.itemOf(s,uid);
 if(!item||A.holderOf(s,uid))return fail('Si possono vendere solo componenti non installati.');
 if(repairing(s,uid))return fail('Componente in riparazione.');
 if(item.fav)return fail('Componente preferito: togli prima la stella.');
 const price=itemPrice(item);if(price<=0)return fail('Il componente è fuori uso e non ha valore di vendita.');
 s.items=s.items.filter(i=>i!==item);s.credits+=price;settle(s);
 return ok('Vendita completata: '+price+' crediti.');
}
export const recycleShare=s=>s.buildings.recycling?25+5*s.buildings.recycling:0;
export function recycleQuote(s,uids){
 const share=recycleShare(s),ids=[...new Set(uids)],items=ids.map(uid=>A.itemOf(s,uid)),materials={};
 if(!share)return {locked:'Richiede il Centro di riciclaggio.',materials};
 if(!items.length)return {locked:'Seleziona almeno un componente.',materials};
 for(const [i,item] of items.entries()){
  if(!item||A.holderOf(s,ids[i]))return {locked:'Si possono riciclare solo componenti non installati.',materials:{}};
  if(repairing(s,ids[i]))return {locked:'Componente in riparazione.',materials:{}};
  if(item.fav)return {locked:'Un componente preferito non si può riciclare.',materials:{}};
  for(const [id,n] of Object.entries(COMPONENTS[item.model].materials)){const q=Math.floor(n*share/100);if(q)materials[id]=(materials[id]||0)+q;}
 }
 return {materials,items};
}
export function recycle(s,uids){
 const q=recycleQuote(s,uids);if(q.locked)return fail(q.locked);
 const gained=sum(Object.values(q.materials)),removed=sum(q.items.map(i=>COMPONENTS[i.model].weight));
 if(gained-removed>freeStorage(s))return fail('Magazzino pieno.');
 s.items=s.items.filter(i=>!q.items.includes(i));
 for(const [id,n] of Object.entries(q.materials))s.stock[id]=amount(s,id)+n;
 settle(s);
 return ok((q.items.length===1?'1 componente riciclato':q.items.length+' componenti riciclati')+': '+(gained/1000).toLocaleString('it-IT',{maximumFractionDigits:2})+' kg recuperati.');
}
export function toggleFavourite(s,uid){
 const item=A.itemOf(s,uid);if(!item)return fail('Componente non trovato.');
 if(item.fav){delete item.fav;return ok('Componente non più protetto.');}
 item.fav=true;return ok('Componente protetto da vendita e riciclaggio.');
}
export function theoreticalPrice(id,seen=new Set()){
 const m=MATERIALS[id];if(!m||seen.has(id))return null;
 if(m.price)return m.price;
 const r=Object.values(RECIPES).find(x=>x.output===id);if(!r)return null;
 const next=new Set([...seen,id]);
 if(r.kind==='refine')return (theoreticalPrice(r.input,next)+r.creditsPerKg)/r.yieldRate;
 let cost=r.creditsPerKg;
 for(const [ingredient,f] of Object.entries(r.ingredients)){const p=theoreticalPrice(ingredient,next);if(p===null)return null;cost+=p*f;}
 return cost;
}
export function marketQuote(s,id,qty,buy){
 if(!Number.isSafeInteger(qty)||qty<1)return {locked:'Quantità non valida.'};
 const m=MATERIALS[id],value=theoreticalPrice(id);
 if(!m||value===null)return {locked:'Materiale non commerciabile.'};
 if(buy&&!((m.price&&unlockedMaterial(s,id))||MARKET_STARTER.includes(id)))return {locked:'Materiale non acquistabile.'};
 const p=buy?(m.price?value:1.25*value):value*(m.price?.5:.7);
 return {unit:p,total:buy?roundUp(p*qty/1000):roundDown(p*qty/1000)};
}
export function trade(s,id,qty,buy){
 const q=marketQuote(s,id,qty,buy);if(q.locked)return fail(q.locked);
 if(buy){if(s.credits<q.total)return fail('Crediti insufficienti.');if(freeStorage(s)<qty)return fail('Magazzino pieno.');s.credits-=q.total;s.stock[id]=amount(s,id)+qty;}
 else{if(amount(s,id)<qty)return fail('Scorta insufficiente.');if(q.total<=0)return fail('Quantità troppo bassa per la vendita.');s.stock[id]-=qty;s.credits+=q.total;}
 settle(s);return ok((buy?'Acquisto':'Vendita')+' completato: '+q.total+' crediti.');
}
export function canAfford(s,spec){return !!spec?.cost&&!costMissing(s,spec.cost);}
export function isPending(s,kind,id){return pendingKey(s,kind,id);}
