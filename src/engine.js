import {BUILDINGS,BUILD_OVERRIDES,DEPARTMENTS,HUB_UPGRADES,MATERIALS,MAX_HUB,INITIAL,RESEARCH,RESEARCH_COST,RECIPES,PROTOTYPE,REWARDS,STORAGE_CAPACITY,MARKET_STARTER} from './data.js';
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
const log=(s,message)=>{s.log.unshift({at:s.now,message});s.log=s.log.slice(0,32);};
export function createGame(now=Date.now()){
 return {schema:1,now,startedAt:now,credits:INITIAL.credits,data:INITIAL.data,stock:{...INITIAL.stock},
 buildings:Object.fromEntries(Object.entries(BUILDINGS).map(([id,b])=>[id,b.initial])),
 departments:Object.fromEntries(Object.keys(DEPARTMENTS).map(id=>[id,0])),
 allocation:{metal:{ironOre:75,copperOre:25},mineral:{coal:100},energetic:{lithiumOre:100},deep:{},exotic:{},strategic:{}},
 mineCarry:{},researched:{},parts:{},assembled:false,rewards:{},deliveries:{},autoTargets:{},
 jobs:[],nextJob:1,log:[{at:now,message:'Nuova partita: Centro di comando operativo.'}]};
}
export function serialize(s){return JSON.stringify(s);}
export function restore(raw){
 try{
  const s=typeof raw==='string'?JSON.parse(raw):raw;
  const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const positive=n=>nat(n)&&n>0;
  const time=n=>Number.isFinite(n)&&n>=0;
  const known=(o,catalog,check)=>record(o)&&Object.entries(o).every(([id,n])=>Object.hasOwn(catalog,id)&&check(n,id));
  const completeMap=(o,catalog,check)=>known(o,catalog,check)&&Object.keys(catalog).every(id=>Object.hasOwn(o,id));
  const quantities=o=>known(o,MATERIALS,nat);
  const flags=(o,catalog)=>known(o,catalog,n=>n===true);
  if(!record(s)||s.schema!==1||!time(s.now)||!time(s.startedAt)||s.startedAt>s.now||!nat(s.credits)||!nat(s.data))return null;
  if(!completeMap(s.buildings,BUILDINGS,(n,id)=>nat(n)&&n>=BUILDINGS[id].initial&&n<=BUILDINGS[id].levels.length)||hub(s)>MAX_HUB)return null;
  if(!completeMap(s.departments,DEPARTMENTS,n=>nat(n)&&n<=2))return null;
  if(!completeMap(s.allocation,DEPARTMENTS,(alloc,id)=>record(alloc)&&Object.entries(alloc).every(([material,n])=>DEPARTMENTS[id].resources.includes(material)&&nat(n)&&n<=100)&&(Object.keys(alloc).length===0||sum(Object.values(alloc))===100)))return null;
  if(!quantities(s.stock)||!quantities(s.deliveries)||!known(s.mineCarry,MATERIALS,n=>time(n)&&n<=1)||!flags(s.researched,RESEARCH)||!flags(s.parts,PROTOTYPE)||!flags(s.rewards,REWARDS))return null;
  if(typeof s.assembled!=='boolean'||s.assembled&&Object.keys(PROTOTYPE).some(id=>!s.parts[id]))return null;
  if(!known(s.autoTargets,RECIPES,positive)||!positive(s.nextJob)||!Array.isArray(s.log)||!s.log.every(x=>record(x)&&time(x.at)&&typeof x.message==='string')||!Array.isArray(s.jobs))return null;
  const catalogs={build:BUILDINGS,department:DEPARTMENTS,research:RESEARCH,process:RECIPES,part:PROTOTYPE};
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
export const storageLimit=s=>STORAGE_CAPACITY[s.buildings.warehouse]||0;
export const storedParts=s=>s.assembled?0:sum(Object.keys(s.parts).filter(id=>s.parts[id]&&PROTOTYPE[id]).map(id=>PROTOTYPE[id].weight));
export const storageUsed=s=>sum(Object.values(s.stock))+storedParts(s);
export const reservedOutput=s=>sum(s.jobs.filter(active).map(j=>j.spec.outputWeight||0));
export const freeStorage=s=>Math.max(0,storageLimit(s)-storageUsed(s)-reservedOutput(s));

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
export function describeBuild(s,id){
 const b=BUILDINGS[id];if(!b)return {locked:'Struttura sconosciuta.'};
 const level=(s.buildings[id]||0)+1;
 const locked=constructionGate(s,id,level);
 if(locked)return {level,locked};
 if(id==='command'){
  const u=HUB_UPGRADES[level];
  return {level,cost:costs(u.credits,{steel:u.steel,copper:u.copper}),duration:Math.round(u.seconds*1000*constructionFactor(s)),outputWeight:0};
 }
 const override=BUILD_OVERRIDES[id+':'+level],factor=level===1?1:1.5;
 const [credits,steel,copper]=override||b.base.map(x=>x*factor);
 return {level,cost:costs(roundUp(credits),materialCosts(steel,copper)),duration:Math.round((level===1?30:60)*1000*constructionFactor(s)),outputWeight:0};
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
 const p=PROTOTYPE[id];if(!p)return {locked:'Componente sconosciuto.'};
 return {locked:s.assembled||s.parts[id]?'Componente già prodotto.':'',cost:costs(p.credits,p.materials),duration:Math.round(5000*timeFactor(s.buildings.assembly,1)),outputWeight:p.weight};
}
function pendingKey(s,kind,id){return s.jobs.some(j=>j.kind===kind&&j.id===id&&pending(j));}
function specFor(s,kind,id,quantity){
 if(kind==='build')return describeBuild(s,id);
 if(kind==='department')return describeDepartment(s,id);
 if(kind==='research')return describeResearch(s,id);
 if(kind==='process')return describeRecipe(s,id,quantity);
 if(kind==='part')return describePart(s,id);
 return {locked:'Azione non riconosciuta.'};
}
export function jobName(j){
 if(j.kind==='research')return RESEARCH[j.id].name;
 if(j.kind==='build')return BUILDINGS[j.id].name+' '+j.spec.level;
 if(j.kind==='department')return 'Reparto '+DEPARTMENTS[j.id].name+' '+j.spec.level;
 if(j.kind==='part')return PROTOTYPE[j.id].name;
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
 if(s.assembled)return fail('Prototipo già assemblato.');
 let count=0;
 for(const id of Object.keys(PROTOTYPE))if(!s.parts[id]&&!pendingKey(s,'part',id)){
  const result=enqueue(s,'part',id);if(result.ok)count++;
 }
 return count?ok(count+' componenti aggiunti alla coda.'):fail('Tutti i componenti sono già prodotti o in coda.');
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
 return Infinity;
}
export function runningCount(s,kind){return s.jobs.filter(j=>active(j)&&j.kind===kind).length;}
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
 if(j.kind==='part')s.parts[j.id]=true;
 if(j.kind==='process'){
  for(const [id,n] of Object.entries(j.spec.output)){
   const placed=Math.min(n,freeStorage(s));
   s.stock[id]=amount(s,id)+placed;
   if(n>placed)s.deliveries[id]=(s.deliveries[id]||0)+n-placed;
  }
 }
 log(s,'Completato: '+jobName(j)+'.');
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
  const nextCompletion=Math.min(Infinity,...s.jobs.filter(active).map(j=>j.endsAt));
  const nextWake=earliestMiningWake(s);
  let next=Math.min(target,nextCompletion,nextWake);
  if(next<s.now)next=s.now;
  if(next===s.now&&nextCompletion>s.now)next=Math.min(target,s.now+1);
  collectMining(s,next-s.now);s.now=next;
  // Deterministic simultaneous completion order.
  for(const j of s.jobs.filter(x=>active(x)&&x.endsAt<=s.now).sort((a,b)=>a.endsAt-b.endsAt||a.uid-b.uid))complete(s,j);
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
export function assemblePrototype(s){
 if(s.assembled)return fail('Prototipo già assemblato.');
 if(Object.keys(PROTOTYPE).some(id=>!s.parts[id]))return fail('Occorrono tutti gli 11 componenti.');
 s.assembled=true;log(s,'Prototipo 01 assemblato nell’Hangar.');settle(s);return ok('Prototipo 01 operativo.');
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
