import {BUILDINGS,DEPARTMENTS,RESEARCH,RECIPES,PROTOTYPE,ORDINARY,COMPONENTS,SLOTS,MATERIALS,REWARDS,VERSION,GDD_VERSION,MAX_HUB,MISSIONS,MISSION_HUB,EXPEDITION,ENEMIES,ENEMY_ZONES,COMBAT,MAP_SIZE,BARE_RECOVERY} from './data.js';
import * as A from './armour.js';
import * as M from './missions.js';
import * as E from './engine.js';
import * as B from './base.js';
import * as T from './tree.js';
const $=id=>document.getElementById(id);
const SAVE='prometheus-save-v1';
const fmt=(n,d=0)=>Number(n||0).toLocaleString('it-IT',{maximumFractionDigits:d});
const kg=g=>fmt(g/1000,3)+' kg';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const duration=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return s>=3600?Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m':s>=60?Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s':s+'s';};
const badge=(text,cls='')=>'<span class="badge '+cls+'">'+esc(text)+'</span>';
const stock=id=>state.stock[id]||0;
const navItems=[['hub','HUB','command-5'],['research','Ricerca','dataCenter-1'],['production','Produzione','furnace-1'],['hangar','Hangar','hangar-1'],['warehouse','Magazzino','warehouse-1'],['missions','Missioni','logistics-3'],['pilot','Pilota','robotics-1']];
// Material pictures by Daniele, one per ID of MATERIALS.
const MATERIAL_ART={
 ironOre:'./assets/materials/ironOre.webp',
 copperOre:'./assets/materials/copperOre.webp',
 tinOre:'./assets/materials/tinOre.webp',
 coal:'./assets/materials/coal.webp',
 silicaOre:'./assets/materials/silicaOre.webp',
 petroleum:'./assets/materials/petroleum.webp',
 lithiumOre:'./assets/materials/lithiumOre.webp',
 aluminumOre:'./assets/materials/aluminumOre.webp',
 nickelOre:'./assets/materials/nickelOre.webp',
 manganeseOre:'./assets/materials/manganeseOre.webp',
 cobaltOre:'./assets/materials/cobaltOre.webp',
 iron:'./assets/materials/iron.webp',
 copper:'./assets/materials/copper.webp',
 tin:'./assets/materials/tin.webp',
 carbon:'./assets/materials/carbon.webp',
 silica:'./assets/materials/silica.webp',
 lithium:'./assets/materials/lithium.webp',
 aluminum:'./assets/materials/aluminum.webp',
 nickel:'./assets/materials/nickel.webp',
 manganese:'./assets/materials/manganese.webp',
 cobalt:'./assets/materials/cobalt.webp',
 steel:'./assets/materials/steel.webp',
 bronze:'./assets/materials/bronze.webp',
 dural:'./assets/materials/dural.webp',
 nickelSteel:'./assets/materials/nickelSteel.webp',
};
// Department pictures by Daniele, one per ID of DEPARTMENTS.
const DEPARTMENT_ART={
 metal:'./assets/departments/metal.webp',
 deep:'./assets/departments/deep.webp',
 mineral:'./assets/departments/mineral.webp',
 energetic:'./assets/departments/energetic.webp',
 exotic:'./assets/departments/exotic.webp',
 strategic:'./assets/departments/strategic.webp',
};
const materialIcon=(id,cls='')=>'<img class="material-icon'+(cls?' '+cls:'')+'" src="'+MATERIAL_ART[id]+'" alt="" width="256" height="256">';
let storage=null;
try{storage=localStorage;}catch{/* Storage blocked by the browser. */}
const slot=E.loadSave(storage,SAVE);
let state=slot.state;
let saved=false;
const unreadable=slot.protect&&!!storage;
const previousNow=state.now;
E.advance(state,Date.now());
let page='hub',prodTab='mine',drafts={},openDepartments=new Set(['metal']),researchFilter='all',warehouseFilter='all';
let picked=new Set(),missionTab='manual';
let treeBranch='',researchId='',treeView=null;
let lotId='',sheet='',mapView=null,dragged=false;
let armourId=null,partsTab='ordinary',preview=null;
let lastSignature='',lastOperationsSignature='',toastTimer,opsOpen=false,deferredInstall=null,pendingImport=null;
const mobileLayout=matchMedia('(max-width: 830px)');
const standalone=()=>!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
function save(){try{E.writeSave(storage,SAVE,state,slot);saved=true;$('save-status').textContent='Salvataggio locale';}catch{saved=false;$('save-status').textContent='Salvataggio non disponibile';}}
function toast(message,error=false){const t=$('toast');t.textContent=message;t.className='show'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.className='';},3600);}
const result=r=>{toast(r.message,!r.ok);save();render(true);};
// Mission actions report in the event list: only refusals need a message.
function play(r){
 if(!r.ok)toast(r.message,true);
 save();render(true);if(state.mission?.status!=='active')window.scrollTo({top:0,behavior:'instant'});
}
function iconButton(action,label,cls='primary',attrs=''){return '<button class="'+cls+'" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';}
const actionAttrs=(kind,id)=>'data-kind="'+esc(kind)+'" data-id="'+esc(id)+'"';
function costLine(spec){
 if(!spec?.cost)return '';
 const c=spec.cost,items=[];
 if(c.credits)items.push(fmt(c.credits)+' cr');
 if(c.data)items.push(fmt(c.data)+' dati');
 for(const [id,n] of Object.entries(c.materials||{}))if(n)items.push([kg(n)+' '+MATERIALS[id].name,id]);
 if(spec.duration)items.push(duration(spec.duration));
 return '<div class="price">'+items.map(x=>Array.isArray(x)?'<span>'+materialIcon(x[1],'inline')+esc(x[0])+'</span>':'<span>'+esc(x)+'</span>').join('')+'</div>';
}
const lockedButton=reason=>'<button class="small" disabled title="'+esc(reason)+'">Bloccato</button>';
function buttonFor(kind,id,spec,label){
 if(E.isPending(state,kind,id))return badge('In coda / attivo','good');
 if(spec.locked)return lockedButton(spec.locked);
 const affordable=E.canAfford(state,spec);
 return iconButton('enqueue',affordable?label:'Accoda','small '+(affordable?'primary':''),actionAttrs(kind,id));
}
function meter(percent,cls=''){return '<div class="progress '+cls+'" role="progressbar" aria-valuenow="'+Math.round(Math.max(0,Math.min(100,percent)))+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+Math.max(0,Math.min(100,percent))+'%"></i></div>';}
function sectionHead(title,extra=''){return '<div class="section-title"><h2>'+esc(title)+'</h2>'+extra+'</div>';}
function head(title,subtitle=''){return '<header class="page-head"><div><h1>'+esc(title)+'</h1>'+(subtitle?'<p>'+esc(subtitle)+'</p>':'')+'</div></header>';}
function renderNav(){
 $('nav').innerHTML=navItems.map(([id,label,icon])=>'<button data-action="nav" data-page="'+id+'" class="'+(page===id?'active':'')+'" '+(page===id?'aria-current="page"':'')+' '+(id==='pilot'?'disabled title="Previsto nelle prossime fasi"':'')+'><img class="nav-icon" src="'+B.SPRITES[icon][0]+'" alt="">'+label+'</button>').join('')+'<div class="nav-bottom"><span class="tiny muted">Build '+VERSION+' · GDD '+GDD_VERSION+'</span>'+iconButton('open-settings','Impostazioni','small')+'</div>';
}
function renderResources(){
 const p=E.power(state,true),actual=E.power(state),planned=Math.abs(p.used-actual.used)>1e-8;
 const items=[['Crediti',fmt(state.credits),'','credit'],['Dati',fmt(state.data),'','data'],['Acciaio',fmt(stock('steel')/1000,3),'kg','steel'],['Rame',fmt(stock('copper')/1000,3),'kg','copper']];
 $('resources').innerHTML=items.map(([a,b,c,kind])=>'<div class="resource resource-'+kind+'"><div class="label">'+a+'</div><div class="value">'+b+(c?'<span class="unit">'+c+'</span>':'')+'</div></div>').join('')+
 '<div class="resource energy"><div class="energy-info"><div class="label">Potenza'+(planned?' prev.':'')+'<span class="label-unit"> kW</span></div><div class="value '+(p.used/p.capacity>.9?'warn':'')+'">'+fmt(p.used,2)+' / '+fmt(p.capacity)+'<span class="unit">kW</span></div></div>'+meter(p.capacity?p.used/p.capacity*100:0,p.used/p.capacity>.9?'amber':'')+'</div>';
}
let lastAlert='';
function renderStorageAlert(){
 const a=E.storageAlert(state);let html='';
 if(a){
  const left=Math.floor(a.hoursLeft),eta=left<1?'meno di un’ora':left===1?'circa un’ora':'circa '+left+' ore';
  html='<div><strong>'+(a.full?'Magazzino pieno: estrazione sospesa':'Magazzino quasi pieno')+'</strong><p>'+
  (a.full?'La miniera riparte quando si libera spazio.':'Al ritmo attuale l’estrazione si ferma tra '+eta+'.')+
  ' Occupano più spazio: '+a.top.map(x=>materialIcon(x.id,'inline')+esc(MATERIALS[x.id].name)+' '+fmt(x.amount/1000)+' kg').join(', ')+'. Vendi o usa le scorte.</p></div>'+
  iconButton('market-link','Vai al mercato','small primary',a.sell?'data-item="'+a.sell+'"':'');
 }
 if(html===lastAlert)return;
 lastAlert=html;const el=$('storage-alert');
 el.className='storage-alert'+(a?.full?' full':'');el.innerHTML=html;el.hidden=!a;
}
function openMarket(item){
 warehouseFilter='all';navigate('warehouse');
 if(item){$('market-material').value=item;marketQuote();}
 $('market').scrollIntoView({block:'center'});
}
function currentGoal(){
 const r=id=>state.researched[id],b=id=>state.buildings[id];
 const action=(kind,id,text,desc)=>({kind,id,text,desc});
 if(!r('INF-001'))return action('research','INF-001','Industrializzazione di base','Prima ricerca per potenziare l’HUB.');
 if(!r('INF-030'))return action('research','INF-030','Infrastrutture metallurgiche','Sblocca le strutture necessarie alla miniera.');
 if(b('command')<2)return action('build','command','Raggiungi HUB2','Potenzia il Centro di comando.');
 if(!b('furnace'))return action('build','furnace','Costruisci l’Altoforno','La raffinazione diventa disponibile dopo Metallurgia di base.');
 if(!b('mine'))return action('build','mine','Costruisci il Complesso minerario','Avvia la produzione autonoma di materie prime.');
 if(!r('MET-001'))return action('research','MET-001','Metallurgia di base','Sblocca l’estrazione e il premio di avvio.');
 if(!r('MET-011'))return action('research','MET-011','Ricerca l’acciaio al carbonio','Trasforma ferro raffinato e carbonio in acciaio.');
 if(!r('INF-002'))return action('research','INF-002','Espansione strutturale','Ricerca necessaria per HUB3.');
 if(b('command')<3)return action('build','command','Raggiungi HUB3','Produci l’acciaio e il rame mancanti nell’Altoforno.');
 if(!r('INF-031'))return action('research','INF-031','Infrastrutture strutturali','Sblocca l’Officina strutturale.');
 if(!b('structural'))return action('build','structural','Costruisci l’Officina strutturale','Necessaria per la prossima tecnologia.');
 if(!r('STR-001'))return action('research','STR-001','Telaio convenzionale','Tecnologia strutturale necessaria per HUB4.');
 if(!r('INF-003'))return action('research','INF-003','Autonomia energetica','Ricerca necessaria per HUB4.');
 if(!r('INF-033'))return action('research','INF-033','Infrastrutture energetiche','Sblocca il Laboratorio energetico.');
 if(b('command')<4)return action('build','command','Raggiungi HUB4','Potenzia il Centro di comando.');
 if(b('power')<2)return action('build','power','Potenzia la Centrale energetica','La Centrale 2 porta la capacità a 200 kW.');
 if(!b('energyLab'))return action('build','energyLab','Costruisci il Laboratorio energetico','Necessario per la ricerca energetica I.');
 if(!r('ENE-001'))return action('research','ENE-001','Generatore elettrochimico','Completa il requisito di HUB5.');
 if(!r('INF-004'))return action('research','INF-004','Meccanizzazione','Ultima ricerca del percorso iniziale.');
 if(b('command')<5)return action('build','command','Raggiungi HUB5','Completa lo sviluppo della prima fase.');
 if(!state.armours.length)return {text:'Completa il Prototipo 01',desc:'Fabbrica e assembla gli 11 componenti nell’Hangar.',link:'hangar'};
 if(!r('ENE-051'))return action('research','ENE-051','Circuiti in rame','Primo sistema interno dell’armatura ordinaria. Se mancano crediti o dati, le missioni li forniscono.');
 if(!r('ENE-031'))return action('research','ENE-031','Accumulo agli ioni di litio','Sblocca la batteria dell’armatura ordinaria.');
 if(!r('INF-035'))return action('research','INF-035','Infrastrutture robotiche','Sblocca il Laboratorio robotico.');
 if(!b('robotics'))return action('build','robotics','Costruisci il Laboratorio robotico','Necessario per gli attuatori ordinari.');
 if(!r('MEC-001'))return action('research','MEC-001','Attuatori elettromeccanici','Ultimo componente dell’armatura ordinaria.');
 if(!state.armours.some(x=>Object.values(x.parts).every(uid=>COMPONENTS[A.itemOf(state,uid).model].unlock)))return {text:'Completa l’armatura ordinaria',desc:'Fabbrica gli 11 componenti ordinari e assemblali nell’Hangar.',link:'hangar'};
 return {text:'Prima fase disponibile completata',desc:'HUB5 e armatura ordinaria operativi. Affronta le missioni di difficoltà II.',link:'missions'};
}
function goalAction(g){
 if(g.link)return iconButton('nav',{hangar:'Apri Hangar',missions:'Apri missioni'}[g.link],'primary','data-page="'+g.link+'"');
 const spec=g.kind==='build'?E.describeBuild(state,g.id):E.describeResearch(state,g.id);
 if(E.isPending(state,g.kind,g.id))return '';
 if(spec.locked)return '<p class="tiny warn">'+esc(spec.locked)+'</p>';
 if(!E.canAfford(state,spec)&&g.kind==='build'&&state.buildings.furnace)return '<div class="form-actions">'+iconButton('production-link','Apri Altoforno','primary','data-tab="refine"')+iconButton('enqueue','Accoda','small',actionAttrs(g.kind,g.id))+'</div>';
 return iconButton('enqueue',g.kind==='build'?'Costruisci / potenzia':'Avvia ricerca','primary',actionAttrs(g.kind,g.id));
}
function goalDetails(g){
 if(g.link)return '';
 const spec=g.kind==='build'?E.describeBuild(state,g.id):E.describeResearch(state,g.id);
 const job=state.jobs.find(j=>j.kind===g.kind&&j.id===g.id);
 if(job){
  if(job.status==='running')return '<div class="goal-job" data-goal-job="'+job.uid+'"><div class="goal-job-row"><span>In corso</span><strong data-goal-time>'+duration(job.endsAt-state.now)+'</strong></div><div data-goal-meter>'+meter((state.now-job.startedAt)/(job.endsAt-job.startedAt)*100)+'</div></div>';
  return '<p class="tiny warn" data-goal-wait="'+job.uid+'">In coda · '+esc(E.jobBlock(state,job))+'</p>';
 }
 return spec.locked?'':costLine(spec);
}
const buildingJob=id=>state.jobs.find(j=>j.kind==='build'&&j.id===id);
function buildingStatus(id){
 const level=state.buildings[id]||0,job=buildingJob(id),spec=E.previewBuild(state,id);
 return job?job.status==='running'?(level?'In potenziamento':'In costruzione'):'In coda':level?'Operativa':spec.locked?'Da sbloccare':'Disponibile';
}
function buildingCard(id,b){
 const level=state.buildings[id]||0,job=buildingJob(id),spec=E.previewBuild(state,id),stage=B.stageOf(id,level,state.departments);
 const status=buildingStatus(id),cls=job?'in-work':level?'online':spec.locked?'offline':'ready';
 return '<button type="button" class="structure-row '+cls+'" data-action="lot" data-id="'+id+'">'+
 '<div class="structure-thumb">'+B.picture(id,stage||1,!level,level)+'</div><div class="structure-copy"><strong>'+esc(b.name)+'</strong><span class="structure-status"><i></i>'+esc(status)+'</span><small>'+esc(job?job.status==='running'?'Livello '+job.spec.level+' in corso':E.jobBlock(state,job):spec.locked||'Prossimo livello '+spec.level)+'</small></div><div class="structure-tail"><b>'+ (level?'Liv. '+level:'—')+'</b><span aria-hidden="true">›</span></div></button>';
}
const buildingValue=(value,unit='')=>fmt(value,3)+(unit?' '+unit:'');
function buildingMetrics(id,level,preview){
 const current=E.buildingMetrics(state,id,level),next=preview.cost?E.buildingMetrics(state,id,preview.level):[];
 return '<section class="building-metrics"><h3>Prestazioni</h3><div class="metric-table"><div class="metric-header"><span>Funzione</span><span>'+ (level?'Liv. '+level:'Attuale')+'</span>'+(next.length?'<span>Liv. '+preview.level+'</span>':'')+'</div>'+
 current.map((r,i)=>{
  const n=next[i],changed=n&&n.value!==r.value;
  return '<div class="metric-row'+(next.length?'':' no-next')+'"><span>'+esc(r.label)+'</span><strong>'+esc(!level?'—':buildingValue(r.value,r.unit))+'</strong>'+(n?'<strong class="'+(changed?'metric-change':'')+'">'+esc(buildingValue(n.value,n.unit))+'</strong>':'')+'</div>';
 }).join('')+'</div></section>';
}
const ownedBuildCost=key=>key==='credits'?state.credits:key==='data'?state.data:stock(key);
const buildCostValue=(key,n)=>key==='credits'?fmt(n)+' cr':key==='data'?fmt(n)+' dati':kg(n);
function buildingCosts(spec,paid=false){
 if(!spec.cost)return '';
 const c=spec.cost,rows=[['credits',c.credits],['data',c.data],...Object.entries(c.materials||{})].filter(([,n])=>n>0);
 return '<section class="building-costs"><div class="building-section-head"><h3>'+ (paid?'Costo già pagato':'Costo richiesto')+ '</h3></div><div class="cost-grid">'+rows.map(([key,n])=>{
  const own=ownedBuildCost(key),name=key==='credits'?'Crediti':key==='data'?'Dati scientifici':MATERIALS[key].name;
  return '<div class="build-cost '+(paid?'paid':own<n?'missing':'sufficient')+'"><span>'+(MATERIALS[key]?materialIcon(key,'inline'):'')+esc(name)+'</span><strong>'+esc(buildCostValue(key,n))+'</strong>'+(!paid?'<small data-build-owned="'+key+'" data-required="'+n+'">'+'Scorta: '+esc(buildCostValue(key,own))+'</small>':'')+'</div>';
 }).join('')+'</div></section>';
}
function buildingRequirements(spec){
 return spec.requirements.length?'<section class="building-requirements"><h3>Requisiti</h3>'+spec.requirements.map(r=>'<div class="requirement '+(r.met?'met':'unmet')+'"><span aria-hidden="true">'+(r.met?'✓':'○')+'</span>'+esc(r.label)+'<small>'+(r.met?'Completato':'Da completare')+'</small></div>').join('')+'</section>':'';
}
function buildingDetail(id){
 const b=BUILDINGS[id],level=state.buildings[id]||0,preview=E.previewBuild(state,id),job=buildingJob(id),running=job?.status==='running',stage=B.stageOf(id,level,state.departments);
 const link=level&&LOT_LINKS[id],status=buildingStatus(id),target=job?.spec.level||preview.level;
 const cap=id==='mine'?'Potenziamento per reparti':id==='command'?'Limite attuale: HUB '+MAX_HUB:'Limite attuale: livello '+b.levels.length;
 const hero='<div class="facility-hero '+(!level?'unbuilt':'')+'"><div class="facility-art">'+B.picture(id,stage||1,!level,level)+'</div><div class="facility-context"><span class="facility-status '+(job?'working':level?'online':preview.locked?'offline':'ready')+'"><i></i>'+esc(status)+'</span><div class="facility-level">'+(level?'Livello '+level:'Non costruito')+'</div><span class="facility-cap">'+esc(cap)+'</span><p>'+esc(b.desc)+'</p>'+(link?iconButton(link[0],link[1],'facility-link',link[2]):'')+'</div></div>';
 const work=job?'<section class="facility-work '+(running?'running':'queued')+'"><div class="building-section-head"><h3>'+esc(status)+' · Livello '+target+'</h3><strong>'+ (running?'':duration(preview.duration||job.spec.duration))+'</strong></div>'+
 (running?'<div class="structure-job" data-structure-job="'+job.uid+'"><div class="goal-job-row"><span>Tempo rimanente</span><strong data-goal-time>'+duration(job.endsAt-state.now)+'</strong></div><div data-goal-meter>'+meter((state.now-job.startedAt)/(job.endsAt-job.startedAt)*100)+'</div></div>':'<p class="tiny warn" data-goal-wait="'+job.uid+'">In coda · '+esc(E.jobBlock(state,job))+'</p>')+'</section>':
 preview.cost?'<div class="facility-next"><span>'+ (level?'Prossimo potenziamento':'Costruzione')+'</span><strong>Livello '+target+'</strong><span class="facility-time">◷ '+duration(preview.duration)+'</span></div>':'<div class="facility-limit">'+(id==='mine'?'Il complesso cresce potenziando i singoli reparti.':'Livelli successivi non ancora implementati in questa build.')+'</div>';
 let footer='';
 if(running)footer='<div class="facility-footnote">'+(level?'Il livello attuale resta operativo fino al completamento.':'La struttura diverrà operativa al completamento.')+'</div>';
 else if(job)footer=iconButton('cancel','Rimuovi dalla coda','facility-cancel','data-uid="'+job.uid+'"');
 else if(preview.cost){
  const reason=E.buildReadiness(state,id),label=level?'Potenzia':'Costruisci',ready=reason==='Pronto';
  footer='<div class="facility-footnote" data-build-readiness="'+id+'">'+esc(preview.locked?preview.locked:ready?'Pronto per '+(level?'il potenziamento':'la costruzione'):reason)+'</div>'+
  (preview.locked?'<button type="button" disabled class="facility-action">Requisiti mancanti</button>':iconButton('enqueue',ready?label+' · Liv. '+target:'Accoda '+(level?'potenziamento':'costruzione'),'facility-action '+(ready?'primary':''),actionAttrs('build',id)+' data-build-action="'+id+'"'));
 }
 const evolution=id==='command'?hubEvolution(level):'';
 return {content:hero+work+buildingCosts(running?job.spec:preview,running)+buildingMetrics(id,level,preview)+buildingRequirements(preview)+evolution,footer};
}
// Where each building is used, reachable from its card on the map.
const LOT_LINKS={mine:['production-link','Apri Miniera','data-tab="mine"'],furnace:['production-link','Apri Raffinazione','data-tab="refine"'],warehouse:['nav','Apri Magazzino','data-page="warehouse"'],hangar:['nav','Apri Hangar','data-page="hangar"'],assembly:['nav','Apri Hangar','data-page="hangar"'],maintenance:['nav','Apri Hangar','data-page="hangar"'],logistics:['expeditions-link','Apri spedizioni',''],recycling:['nav','Ricicla componenti','data-page="hangar"'],dataCenter:['nav','Apri Ricerca','data-page="research"'],structural:['nav','Apri Ricerca','data-page="research"'],energyLab:['nav','Apri Ricerca','data-page="research"'],robotics:['nav','Apri Ricerca','data-page="research"']};
function baseLots(){
 return Object.fromEntries(Object.entries(BUILDINGS).map(([id,b])=>{
  const level=state.buildings[id]||0,job=state.jobs.find(j=>j.kind==='build'&&j.id===id),running=job?.status==='running';
  const kind=running?(level?'upgrade':'work'):level?'built':job?'queued':E.describeBuild(state,id).locked?'locked':'ready';
  const status={upgrade:'In potenziamento',work:'In costruzione',built:job?'In coda':'Operativa',queued:'In coda',locked:'Da sbloccare',ready:'Disponibile'}[kind];
  return [id,{level,stage:B.stageOf(id,level,state.departments),state:kind,status,name:esc(b.name),...(running?{time:duration(job.endsAt-state.now),uid:job.uid,done:(state.now-job.startedAt)/(job.endsAt-job.startedAt)}:{})}];
 }));
}
const sheetHead=(title,extra='')=>'<div class="sheet-head"><h2>'+esc(title)+'</h2>'+extra+'<button class="header-button" type="button" data-action="close-sheet" aria-label="Chiudi">×</button></div>';
// Preview of architectural tiers; future pictures are deliberately not construction buttons.
function hubEvolution(level){
 const active=B.stageOf('command',level);
 return '<section class="hub-evolution" aria-label="Evoluzione del Centro di comando"><h3>Evoluzione del Centro di comando</h3><p class="tiny muted">Anteprima grafica · livelli oltre HUB '+MAX_HUB+' non ancora giocabili.</p><div class="hub-evolution-grid">'+
 B.HUB_STAGES.map((tier,i)=>{
  const stage=i+1,current=stage===active,range=tier.start===tier.end?'HUB '+tier.start:'HUB '+tier.start+'–'+tier.end;
  const status=current?'Stadio attuale':tier.start<=level?'Raggiunto':tier.start>MAX_HUB?'Sviluppo futuro':'Da sbloccare';
  return '<figure class="hub-evolution-tile'+(current?' current':'')+(stage===6?' final':'')+'"'+(current?' aria-current="true"':'')+' data-hub-stage="'+stage+'">'+B.picture('command',stage,false)+'<figcaption><strong>'+esc(range)+'</strong><span>'+esc(tier.name)+'</span><small>'+esc(status)+'</small></figcaption></figure>';
 }).join('')+'</div></section>';
}
// Cards open over the base: one building, the full list or the rewards.
function hubSheet(built){
 let html='';
 if(sheet==='lot'){
  const detail=buildingDetail(lotId);
  html=sheetHead(BUILDINGS[lotId].name)+'<div class="facility-scroll" data-building-id="'+lotId+'">'+detail.content+'</div>'+(detail.footer?'<div class="facility-footer">'+detail.footer+'</div>':'');
 }else if(sheet==='list'){
  const accessible=[],future=[];
  for(const [id,b] of Object.entries(BUILDINGS)){const card=buildingCard(id,b);if(state.buildings[id]||!E.describeBuild(state,id).locked)accessible.push(card);else future.push(card);}
  html=sheetHead('Strutture','<span class="meta">'+built+' operative</span>')+'<div class="structure-list">'+accessible.join('')+'</div>'+(future.length?'<details id="future-structures"><summary>Strutture da sbloccare ('+future.length+')</summary><div class="structure-list">'+future.join('')+'</div></details>':'');
 }else{
  const parts=Object.keys(PROTOTYPE).filter(id=>E.ownsModel(state,id)).length,wins=Object.values(state.missionsDone).reduce((a,b)=>a+b,0);
  html=sheetHead('Dotazione e premi')+'<div class="reward-row"><span>'+(state.armours.length?'Armature: '+state.armours.length:'Prototipo 01 · '+parts+'/11 componenti')+'</span>'+iconButton('nav','Hangar','small','data-page="hangar"')+'</div>'+
  '<div class="reward-row"><span>'+(state.mission?.status==='active'?'Missione in corso':'Missioni completate: '+wins)+'</span>'+iconButton('nav','Missioni','small','data-page="missions"')+'</div>'+
  Object.entries(REWARDS).map(([id,r])=>'<div class="reward-row"><span>'+esc(r.name)+'</span>'+badge(state.rewards[id]?'Ricevuto':'+'+fmt(r.credits)+' cr · +'+r.data+' dati',state.rewards[id]?'good':'')+'</div>').join('');
 }
 return '<section id="hub-sheet" class="hub-sheet structures-panel'+(sheet==='lot'?' facility-sheet':'')+(sheet==='list'?' structure-list-sheet':'')+'" role="dialog" aria-label="'+(sheet==='lot'?'Struttura selezionata':sheet==='list'?'Strutture':'Dotazione e premi')+'">'+html+'</section>';
}
// Work in progress, always visible over the base.
function hudJobs(){
 const rows=[...state.jobs.filter(j=>j.status==='running').map(j=>['job',j.uid,E.jobName(j,state),j.endsAt]),...state.expeditions.map(x=>['trip',x.uid,'Spedizione '+MISSIONS[x.id].category.toLowerCase(),x.endsAt])].sort((a,b)=>a[3]-b[3]);
 if(!rows.length)return '';
 return '<div class="hud-jobs">'+rows.slice(0,3).map(([kind,uid,name,end])=>'<button type="button" data-action="'+(kind==='job'?'open-operations':'expeditions-link')+'"><span>'+esc(name)+'</span><strong data-hud="'+kind+'" data-uid="'+uid+'">'+duration(end-state.now)+'</strong></button>').join('')+(rows.length>3?'<button type="button" data-action="open-operations"><span>Altri lavori: '+(rows.length-3)+'</span></button>':'')+'</div>';
}
function renderHub(){
 const goal=currentGoal(),level=state.buildings.command,built=Object.values(state.buildings).filter(Boolean).length,jobs=hudJobs();
 return '<h1 class="sr-only">Centro di comando</h1><section class="base'+(sheet?' with-sheet':'')+'">'+
 '<div class="base-toolbar"><div class="hud-left"><button class="hub-plate" type="button" data-action="lot" data-id="command" aria-label="HUB '+level+', apri il Centro di comando"><span class="hub-level"><span>HUB</span>'+level+'</span><span class="level-track" aria-hidden="true">'+Array.from({length:MAX_HUB},(_,i)=>'<span class="'+(i<level?'done':'')+'"></span>').join('')+'</span></button></div>'+
 '<div class="hud-right">'+[['sheet','list','Elenco strutture','≣'],['sheet','rewards','Dotazione e premi','★'],['zoom','in','Ingrandisci mappa','+'],['zoom','out','Riduci mappa','−']].map(([action,id,label,icon])=>'<button class="header-button" type="button" data-action="'+action+'" data-id="'+id+'" aria-label="'+label+'">'+icon+'</button>').join('')+'</div></div>'+
 jobs+'<div id="base-scroll" class="base-scroll">'+B.baseMap(baseLots(),{selected:sheet==='lot'?lotId:'',target:goal.kind==='build'?goal.id:'',level})+'</div>'+
 (sheet?hubSheet(built):'<div class="goal-bar"><div class="goal"><div class="goal-copy"><span class="tiny">PROSSIMO OBIETTIVO</span><h3>'+esc(goal.text)+'</h3><p>'+esc(goal.desc)+'</p>'+goalDetails(goal)+'</div>'+goalAction(goal)+'</div></div>')+'</section>';
}
// Map camera: 1× means the complete playable area. The terrain-only margins
// expand to meet the viewport instead of exposing the dark interface background.
const mapBox=()=>document.querySelector('#base-scroll');
function readMap(){
 const el=mapBox(),svg=el?.firstElementChild,cam=mapView?.camera;
 if(!el||!cam||!svg?.clientWidth||!svg.clientHeight)return;
 Object.assign(mapView,{
  x:Math.max(0,Math.min(1,(el.scrollLeft+cam.viewWidth/2-cam.offsetX)/cam.mapWidth)),
  y:Math.max(0,Math.min(1,(el.scrollTop+cam.viewHeight/2-cam.offsetY)/cam.mapHeight))
 });
}
function applyMap(){
 const el=mapBox();if(!el?.clientWidth||!el.clientHeight||!el.firstElementChild)return;
 mapView||={factor:1,x:.5,y:.5};
 const cam=B.mapCamera(el.clientWidth,el.clientHeight,mapView.factor);
 Object.assign(mapView,{factor:cam.factor,zoom:cam.zoom,camera:cam});
 if(cam.factor===1)Object.assign(mapView,{x:.5,y:.5});
 const svg=el.firstElementChild;
 svg.style.width=cam.width+'px';svg.style.height=cam.height+'px';
 const bounds=cam.viewBox;
 svg.setAttribute('viewBox',bounds.join(' '));
 const fill=svg.querySelector('#base-terrain-fill');
 if(fill){
  for(const [key,value] of ['x','y','width','height'].map((key,i)=>[key,bounds[i]]))fill.setAttribute(key,String(value));
 }
 const backdrop=svg.querySelector('#base-terrain-backdrop'),t=B.TERRAIN;
 if(backdrop){
  const outside=bounds[0]<t.x||bounds[1]<t.y||bounds[0]+bounds[2]>t.x+t.width||bounds[1]+bounds[3]>t.y+t.height;
  backdrop.setAttribute('display',outside?'inline':'none');
  if(outside)for(const [key,value] of ['x','y','width','height'].map((key,i)=>[key,bounds[i]]))backdrop.setAttribute(key,String(value));
 }
 el.scrollLeft=Math.max(0,Math.min(cam.width-cam.viewWidth,mapView.x*cam.mapWidth+cam.offsetX-cam.viewWidth/2));
 el.scrollTop=Math.max(0,Math.min(cam.height-cam.viewHeight,mapView.y*cam.mapHeight+cam.offsetY-cam.viewHeight/2));
 const out=document.querySelector('[data-action="zoom"][data-id="out"]'),inside=document.querySelector('[data-action="zoom"][data-id="in"]');
 if(out)out.disabled=mapView.factor<=1.001;
 if(inside)inside.disabled=mapView.factor>=cam.maxFactor-.001;
}
function zoomMap(factor){readMap();if(!mapView)return;mapView.factor*=factor;applyMap();readMap();}
function selectLot(id){
 if(dragged||!BUILDINGS[id])return;
 const same=sheet==='lot'&&lotId===id;lotId=same?'':id;sheet=same?'':'lot';render(true);
 if(!sheet)return;
 // Bring the building into the part of the base left free by its card.
 const el=mapBox();if(!el?.clientWidth)return;
 if(!mapView||mapView.factor<=1)return;
 const {x,y}=B.lotPosition(id);
 el.scrollTo({left:x*mapView.zoom+mapView.camera.offsetX-el.clientWidth/2,top:(y+60)*mapView.zoom+mapView.camera.offsetY-el.clientHeight/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function closeSheet(){sheet='';lotId='';render(true);}
function refreshExpeditions(){
 for(const el of document.querySelectorAll('[data-expedition]')){const x=state.expeditions.find(x=>x.uid===Number(el.dataset.expedition));if(!x)continue;
  el.querySelector('[data-goal-time]').textContent=duration(x.endsAt-state.now);el.querySelector('.progress').firstElementChild.style.width=(state.now-x.startedAt)/(x.endsAt-x.startedAt)*100+'%';}
}
function refreshBuildingSheet(){
 if(sheet!=='lot')return;
 for(const el of document.querySelectorAll('[data-build-owned]')){
  const key=el.dataset.buildOwned,needed=Number(el.dataset.required),own=ownedBuildCost(key),card=el.parentElement;
  el.textContent='Scorta: '+buildCostValue(key,own);
  card.classList.toggle('missing',own<needed);card.classList.toggle('sufficient',own>=needed);
 }
 const btn=document.querySelector('[data-build-action]'),note=document.querySelector('[data-build-readiness]');
 if(btn&&note){
  const id=btn.dataset.buildAction,level=state.buildings[id]||0,reason=E.buildReadiness(state,id),ready=reason==='Pronto';
  note.textContent=ready?'Pronto per '+(level?'il potenziamento':'la costruzione'):reason;
  btn.textContent=ready?(level?'Potenzia':'Costruisci')+' · Liv. '+(level+1):'Accoda '+(level?'potenziamento':'costruzione');
  btn.classList.toggle('primary',ready);
 }
}
function refreshHubTimers(){
 for(const el of document.querySelectorAll('[data-hud]')){const x=(el.dataset.hud==='job'?state.jobs:state.expeditions).find(x=>x.uid===Number(el.dataset.uid));if(x)el.textContent=duration(x.endsAt-state.now);}
 for(const el of document.querySelectorAll('[data-map-bar]')){const j=state.jobs.find(j=>j.uid===Number(el.dataset.mapBar));if(j)el.setAttribute('width',String(Math.min(1,(state.now-j.startedAt)/(j.endsAt-j.startedAt))*80));}
 for(const el of document.querySelectorAll('[data-map-job]')){const job=state.jobs.find(j=>j.uid===Number(el.dataset.mapJob));if(job)el.textContent=duration(job.endsAt-state.now);}
 for(const el of document.querySelectorAll('[data-goal-wait]')){const job=state.jobs.find(j=>j.uid===Number(el.dataset.goalWait));if(job&&job.status==='queued')el.textContent='In coda · '+E.jobBlock(state,job);}
 for(const el of document.querySelectorAll('[data-goal-job],[data-structure-job]')){
  const job=state.jobs.find(j=>j.uid===Number(el.dataset.goalJob||el.dataset.structureJob));
  if(!job||job.status!=='running')continue;
  const time=el.querySelector('[data-goal-time]'),progress=el.querySelector('[data-goal-meter] .progress');
  if(time)time.textContent=duration(job.endsAt-state.now);
  if(progress){const pct=Math.max(0,Math.min(100,(state.now-job.startedAt)/(job.endsAt-job.startedAt)*100));progress.setAttribute('aria-valuenow',String(Math.round(pct)));progress.firstElementChild.style.width=pct+'%';}
 }
}
// Research: a tree of linked nodes with the card of the selected technology below it.
const inBranch=(id,branch)=>branch===T.ALL||RESEARCH[id].branch===branch;
const researchImage=id=>'<span class="research-image"><img class="thumb" src="'+T.THUMBNAILS[id]+'" alt="" draggable="false"></span>';
const statusIcon=kind=>'<img class="status-icon" src="'+T.STATUS[kind]+'" alt="">';
function researchState(id){
 if(state.researched[id])return {kind:'done',icon:'completed',label:'Completata'};
 const job=state.jobs.find(j=>j.kind==='research'&&j.id===id);
 if(job)return job.status==='running'?{kind:'running',icon:'active',label:duration(job.endsAt-state.now),job}:{kind:'queued',icon:'queued',label:'In coda',job};
 const missing=E.researchRequirements(state,id).filter(x=>!x.met);
 if(!missing.length)return {kind:'open',icon:'available',label:'Disponibile'};
 const first=missing[0];
 return {kind:'locked',icon:'locked',label:first.kind==='research'?missing.length===1?'1 prerequisito':missing.length+' prerequisiti':first.label};
}
// The technology to propose: the current goal, then the first one that can start.
function suggestedResearch(branch){
 const goal=currentGoal(),ids=Object.keys(RESEARCH).filter(id=>inBranch(id,branch));
 return goal.kind==='research'&&ids.includes(goal.id)?goal.id:ids.find(id=>!state.researched[id]&&!E.researchGate(state,id))||ids.find(id=>!state.researched[id])||ids[0];
}
function researchNode(n){
 const r=RESEARCH[n.id],s=researchState(n.id),active=n.id===researchId;
 const shown=researchFilter==='all'||(researchFilter==='done'?s.kind==='done':s.kind==='open');
 const place=' style="left:'+n.x+'px;top:'+n.y+'px;width:'+n.width+'px;height:'+n.height+'px"';
 const attrs=' type="button" data-action="research" data-id="'+n.id+'"'+place;
 if(n.link)return '<button class="tree-node tree-link is-'+s.kind+'"'+attrs+' aria-label="'+esc(r.name+', '+r.branch+', '+s.label+'. Apri il ramo')+'"><span class="node-body"><strong>'+esc(r.name)+'</strong><small>'+statusIcon(s.icon)+'<span>'+esc(r.branch)+'</span> ›</small></span></button>';
 return '<button class="tree-node is-'+s.kind+(active?' selected':'')+(shown?'':' dimmed')+'"'+attrs+' aria-pressed="'+active+'" aria-label="'+esc(r.name+', '+s.label)+'"><span class="node-body"><strong>'+esc(r.name)+'</strong>'+researchImage(n.id)+'<span class="node-state">'+statusIcon(s.icon)+'<span'+(s.kind==='running'?' data-research-time="'+s.job.uid+'"':'')+'>'+esc(s.label)+'</span></span></span></button>';
}
function treeMarkup(){
 const tree=T.treeLayout(treeBranch),near=e=>e.from===researchId||e.to===researchId;
 const edges=[...tree.edges].sort((a,b)=>near(a)-near(b)).map(e=>'<path class="tree-edge'+(state.researched[e.from]?' done':'')+(near(e)?' near':'')+'" data-from="'+e.from+'" data-to="'+e.to+'" d="'+T.edgePath(e.points)+'"/>').join('');
 return '<div class="tree-canvas"><div class="tree-plane" style="width:'+tree.width+'px;height:'+tree.height+'px"><svg class="tree-edges" width="'+tree.width+'" height="'+tree.height+'" aria-hidden="true">'+edges+'</svg>'+tree.nodes.map(researchNode).join('')+'</div></div>';
}
function researchPanel(){
 const id=researchId,r=RESEARCH[id],spec=E.describeResearch(state,id),s=researchState(id),needs=E.researchRequirements(state,id);
 const cost=(own,need,text,kind)=>'<span class="research-cost'+(!s.job&&s.kind!=='done'&&own<need?' missing':'')+'"><i class="cost-'+kind+'" aria-hidden="true"></i>'+text+'</span>';
 const action=s.kind==='done'?'<div class="research-note good">'+statusIcon('completed')+'Ricerca completata</div>':
  s.kind==='running'?'<div class="research-note"><div class="goal-job-row"><span>'+statusIcon('active')+'In corso</span><strong data-research-time="'+s.job.uid+'">'+s.label+'</strong></div><div data-research-meter="'+s.job.uid+'">'+meter((state.now-s.job.startedAt)/(s.job.endsAt-s.job.startedAt)*100)+'</div></div>':
  s.kind==='queued'?'<div class="research-note queued"><span>'+statusIcon('queued')+'In coda · '+esc(E.jobBlock(state,s.job))+'</span>'+iconButton('cancel','Rimuovi','small','data-uid="'+s.job.uid+'"')+'</div>':
  iconButton('enqueue',E.canAfford(state,spec)?'Avvia ricerca':'Accoda ricerca','research-start primary',actionAttrs('research',id));
 return '<div class="research-info"><div class="research-art">'+researchImage(id)+'</div><div class="research-copy"><h2>'+esc(r.name)+'</h2><p>'+esc(r.desc)+'</p>'+
  '<div class="research-costs">'+cost(state.credits,spec.cost.credits,fmt(spec.cost.credits)+' cr','credits')+cost(state.data,spec.cost.data,fmt(spec.cost.data)+' dati','data')+'<span class="research-cost">'+statusIcon('duration')+duration(spec.duration)+'</span></div></div></div>'+
  (s.kind==='locked'?'<div class="research-needs" role="group" aria-label="Requisiti"><span class="needs-title">'+statusIcon('locked')+'Richiede</span>'+needs.map(x=>{const text=(x.met?'✓ ':'')+x.label;return x.id?'<button type="button" class="need'+(x.met?' met':'')+'" data-action="research" data-id="'+x.id+'">'+esc(text)+' ›</button>':'<span class="need'+(x.met?' met':'')+'">'+esc(text)+'</span>';}).join('')+'</div>':action);
}
let lastPanel='';
function renderResearch(){
 if(!treeBranch){const goal=currentGoal();treeBranch=goal.kind==='research'?RESEARCH[goal.id].branch:T.BRANCHES[0];}
 if(!RESEARCH[researchId]||!inBranch(researchId,treeBranch))researchId=suggestedResearch(treeBranch);
 const ids=Object.keys(RESEARCH).filter(id=>inBranch(id,treeBranch)),name=b=>b===T.ALL?'Albero completo':b;
 lastPanel=researchPanel();
 return '<section class="research-screen"><header class="research-head"><h1>Ricerca e sviluppo</h1><p>'+E.runningCount(state,'research')+'/'+state.buildings.dataCenter*2+' ricerche attive</p></header>'+
 '<div class="branch-tabs-wrap"><div id="branch-tabs" class="branch-tabs" role="group" aria-label="Rami di ricerca">'+[...T.BRANCHES,T.ALL].map(b=>'<button type="button" data-action="branch" data-id="'+esc(b)+'" class="'+(b===treeBranch?'active':'')+'" aria-pressed="'+(b===treeBranch)+'">'+esc(name(b))+'</button>').join('')+'</div><span class="tabs-more" aria-hidden="true">›</span></div>'+
 '<div class="branch-bar"><h2>'+esc(name(treeBranch))+'</h2><span>'+ids.filter(id=>state.researched[id]).length+'/'+ids.length+'<span> completate</span></span><select id="research-filter" aria-label="Evidenzia per stato">'+[['all','Tutte'],['open','Disponibili'],['done','Completate']].map(([a,b])=>'<option value="'+a+'" '+(a===researchFilter?'selected':'')+'>'+b+'</option>').join('')+'</select></div>'+
 '<div class="tree-area"><img class="tree-background" src="'+T.BACKGROUND+'" alt=""><div id="tree-scroll" class="tree-scroll">'+treeMarkup()+'</div><div class="tree-tools">'+[['in','Ingrandisci albero','+'],['out','Riduci albero','−'],['fit','Tutto l’albero o vista ravvicinata','⤢']].map(([id,label,icon])=>'<button type="button" data-action="tree-zoom" data-id="'+id+'" aria-label="'+label+'">'+icon+'</button>').join('')+'</div></div>'+
 '<section id="research-panel" class="research-panel" aria-label="Ricerca selezionata">'+lastPanel+'</section></section>';
}
// Tree camera: x and y are the point of the tree at the centre of the screen.
const treeBox=()=>document.querySelector('#tree-scroll');
function readTree(){
 const el=treeBox(),cam=treeView?.camera;if(!el?.clientWidth||!cam)return;
 treeView.x=(el.scrollLeft+el.clientWidth/2-cam.offsetX)/cam.zoom;treeView.y=(el.scrollTop+el.clientHeight/2-cam.offsetY)/cam.zoom;
}
function applyTree(){
 const el=treeBox(),canvas=el?.firstElementChild,plane=canvas?.firstElementChild;if(!el?.clientWidth||!plane)return;
 const tree=T.treeLayout(treeBranch);
 if(!treeView){
  // First view: readable size, with the selected technology on screen and the roots at the top when possible.
  const n=tree.nodes.find(n=>n.id===researchId),z=T.openingZoom(tree,el.clientWidth);
  treeView={zoom:z,x:n.x+n.width/2,y:Math.min(n.y+n.height/2+Math.max(0,el.clientHeight/2/z-n.height/2-14/z),tree.height)};
 }
 const cam=T.treeCamera(tree,el.clientWidth,el.clientHeight,treeView.zoom);
 Object.assign(treeView,{zoom:cam.zoom,camera:cam});
 canvas.style.width=cam.width+'px';canvas.style.height=cam.height+'px';
 plane.style.transform='translate('+cam.offsetX+'px,'+cam.offsetY+'px) scale('+cam.zoom+')';
 el.scrollLeft=treeView.x*cam.zoom+cam.offsetX-el.clientWidth/2;el.scrollTop=treeView.y*cam.zoom+cam.offsetY-el.clientHeight/2;
 for(const [id,off] of [['in',cam.zoom>=T.TREE_ZOOM.max-.001],['out',cam.zoom<=cam.min+.001]]){const b=document.querySelector('[data-action="tree-zoom"][data-id="'+id+'"]');if(b)b.disabled=off;}
}
// The point of the tree under (fromX, fromY) moves under (toX, toY): it stays between the fingers.
function zoomTree(factor,from,to=from){
 readTree();const el=treeBox(),cam=treeView?.camera;if(!cam)return;
 const box=el.getBoundingClientRect(),c={x:box.left+el.clientWidth/2,y:box.top+el.clientHeight/2};from||=c;to||=c;
 const px=treeView.x+(from.x-c.x)/cam.zoom,py=treeView.y+(from.y-c.y)/cam.zoom;
 const next=T.treeCamera(T.treeLayout(treeBranch),el.clientWidth,el.clientHeight,cam.zoom*factor).zoom;
 Object.assign(treeView,{zoom:next,x:px-(to.x-c.x)/next,y:py-(to.y-c.y)/next});applyTree();
}
function showBranch(branch,id=''){treeBranch=branch;researchId=id;treeView=null;render(true);}
function selectResearch(id){
 if(dragged||!RESEARCH[id])return;
 if(!inBranch(id,treeBranch))return showBranch(RESEARCH[id].branch,id);
 researchId=id;render(true);
 // A card reached from the panel, or cut by the edge, comes into view.
 const el=treeBox(),cam=treeView?.camera;if(!el?.clientWidth||!cam)return;
 const n=T.treeLayout(treeBranch).nodes.find(n=>n.id===id),z=cam.zoom,gap=10,x=n.x*z+cam.offsetX,y=n.y*z+cam.offsetY;
 const into=(start,size,scroll,view)=>start-gap<scroll?start-gap:start+size+gap>scroll+view?start+size+gap-view:scroll;
 const left=into(x,n.width*z,el.scrollLeft,el.clientWidth),top=into(y,n.height*z,el.scrollTop,el.clientHeight);
 if(left!==el.scrollLeft||top!==el.scrollTop)el.scrollTo({left,top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function placeTabs(){
 const el=$('branch-tabs'),active=el?.querySelector?.('.active');if(!active)return;
 el.scrollLeft=active.offsetLeft-(el.clientWidth-active.offsetWidth)/2;markTabs();
}
function markTabs(){const el=$('branch-tabs');el?.parentElement?.classList.toggle('more',el.scrollLeft+el.clientWidth<el.scrollWidth-4);}
function refreshResearch(){
 for(const el of document.querySelectorAll('[data-research-time]')){const j=state.jobs.find(j=>j.uid===Number(el.dataset.researchTime));if(j)el.textContent=duration(j.endsAt-state.now);}
 for(const el of document.querySelectorAll('[data-research-meter]')){const j=state.jobs.find(j=>j.uid===Number(el.dataset.researchMeter)),bar=el.querySelector('i');if(j&&bar)bar.style.width=Math.min(100,(state.now-j.startedAt)/(j.endsAt-j.startedAt)*100)+'%';}
 // Credits and data change while the page is open: the card follows them.
 if(researchState(researchId).kind==='running')return;
 const html=researchPanel();if(html!==lastPanel){lastPanel=html;$('research-panel').innerHTML=html;}
}
// Production: the structure in use, then one card per recipe or department. Values always come from the engine.
// Numbers typed but not yet submitted survive a redraw, for example when a job ends meanwhile.
const draft=(id,value)=>esc(drafts[id]??value);
function stepper(id,name,value,{min,max,step,label}){
 const button=(dir,sign,text)=>'<button type="button" data-action="step" data-id="'+id+'" data-dir="'+dir+'" aria-label="'+text+': '+esc(label)+'">'+sign+'</button>';
 return '<div class="stepper">'+button(-1,'−','Diminuisci')+'<input id="'+id+'" name="'+name+'" type="number" inputmode="'+(step==='1'?'numeric':'decimal')+'" min="'+min+'"'+(max?' max="'+max+'"':'')+' step="'+step+'" aria-label="'+esc(label)+'" value="'+draft(id,value)+'" required>'+button(1,'+','Aumenta')+'</div>';
}
// Steps of 5 kg for a batch, 10 kg for a target and 5 points for an allocation; any other value can still be typed.
function stepField(id,dir){
 const input=$(id);if(!input)return;
 const batch=input.name==='qty',step=batch||input.max?5:10,now=Number(input.value)||0,next=dir>0?Math.floor(now/step)*step+step:Math.ceil(now/step)*step-step;
 input.value=String(Math.min(Number(input.max)||Infinity,Math.max(batch?1:0,next)));
 input.dispatchEvent(new Event('input',{bubbles:true}));
}
function produced(r,ids){if(r.ok)for(const id of ids)delete drafts[id];return result(r);}
function productionHero(id,art,lines){
 return '<section class="production-hero hero-'+id+'" aria-label="'+esc(BUILDINGS[id].name)+'"><div class="hero-art">'+art+'</div><div class="hero-info"><h2>'+esc(BUILDINGS[id].name)+' · Liv.\u00a0'+state.buildings[id]+'</h2>'+lines+'</div></section>';
}
const notBuilt=(id,title,text)=>'<section class="production-hero hero-missing"><div class="hero-art">'+B.picture(id,1,true)+'</div><div class="hero-info"><h2>'+title+'</h2><p>'+text+'</p>'+iconButton('nav','Vai all’HUB','primary','data-page="hub"')+'</div></section>';
// The mine: overall output, then one card per department that opens on tap. Three looks: working, nothing to extract yet, locked.
function departmentCard(id,d,rates,stopped){
 const lvl=state.departments[id],keys=d.resources.filter(x=>E.unlockedMaterial(state,x)),spec=E.describeDepartment(state,id),open=openDepartments.has(id);
 const kind=!lvl?'locked':keys.length?'active':'empty',output=keys.reduce((sum,k)=>sum+(rates[k]||0),0);
 const status={active:stopped?'Estrazione sospesa':(open?'Produce ':'')+fmt(output,2)+' kg/h',empty:'Nessuna risorsa sbloccata',locked:'Reparto non attivo'}[kind];
 const level=lvl?'<b>Liv. '+lvl+'</b>':'<b class="department-lock">'+LOCK+'Bloccato</b>';
 return '<article class="production-card department is-'+kind+(open?' is-expanded':'')+'" data-department="'+id+'"><h3><button type="button" class="department-head" data-action="department" data-id="'+id+'" aria-expanded="'+open+'"><img src="'+DEPARTMENT_ART[id]+'" alt="" width="512" height="512"><span class="department-name"><strong>'+esc(d.name)+'</strong><span class="department-status">'+status+'</span>'+(open&&lvl?'<span>Capacità '+fmt(E.departmentCapacity(state,id),2)+' kg/h</span>':'')+'</span>'+level+'<i class="chevron" aria-hidden="true"></i></button></h3>'+
 (open?'<div class="department-body">'+departmentBody(id,keys,rates,lvl,spec)+'</div>':'')+'</article>';
}
function departmentBody(id,keys,rates,lvl,spec){
 if(!lvl)return '<p class="card-note">Reparto non ancora attivabile.</p>';
 const note=reason=>'<small>'+esc(reason.replace(/\.$/,''))+'</small>';
 const upgrade=E.isPending(state,'department',id)?badge('In coda / attivo','good'):spec.locked?'<button type="button" disabled>Potenzia'+note(spec.locked)+'</button>':
 '<button type="button" data-action="enqueue" '+actionAttrs('department',id)+'>'+(E.canAfford(state,spec)?'Potenzia':'Accoda')+note('Liv. '+spec.level)+'</button>';
 const cost=spec.locked?'':'<div class="department-cost"><span>Potenziamento al livello '+spec.level+'</span>'+costLine(spec)+'</div>';
 if(!keys.length)return '<p class="card-note">Nessuna risorsa sbloccata in questa generazione.</p>'+cost+'<div class="department-foot"><span></span>'+upgrade+'</div>';
 return '<form data-form="allocation" data-id="'+id+'">'+keys.map(k=>'<div class="allocation-row">'+materialIcon(k)+'<label for="alloc-'+k+'">'+esc(MATERIALS[k].name)+'<span class="rate" data-rate="'+k+'">'+fmt(rates[k]||0,2)+' kg/h</span></label>'+stepper('alloc-'+k,k,state.allocation[id]?.[k]||0,{min:'0',max:'100',step:'1',label:'% '+MATERIALS[k].name})+'<span class="percent" aria-hidden="true">%</span></div>').join('')+
 cost+'<div class="department-foot"><span class="allocation-total" data-allocation-total></span><button class="primary" type="submit">Applica</button>'+upgrade+'</div></form>';
}
function renderMine(){
 if(!state.buildings.mine)return notBuilt('mine','Complesso minerario non costruito','Sblocca Infrastrutture metallurgiche e raggiungi HUB2.');
 const rates=E.miningRates(state),total=Object.values(rates).reduce((a,b)=>a+b,0),stopped=E.storageAlert(state)?.full,levels=Object.keys(DEPARTMENTS).map(id=>state.departments[id]);
 return '<section class="production-hero mine-overview" aria-label="'+esc(BUILDINGS.mine.name)+'"><div><h2>'+esc(BUILDINGS.mine.name)+' · Liv. '+state.buildings.mine+'</h2><p class="mine-state '+(stopped?'is-stopped':total?'is-running':'')+'"><i aria-hidden="true"></i>'+(stopped?'Sospesa: magazzino pieno':total?'Estrazione attiva':'Nessuna estrazione')+' · '+levels.filter(Boolean).length+'/'+levels.length+' reparti</p></div><strong id="mine-total">'+fmt(stopped?0:total,2)+' <span>kg/h</span></strong></section>'+
 '<div class="production-list department-list">'+Object.entries(DEPARTMENTS).map(([id,d])=>departmentCard(id,d,rates,stopped)).join('')+'</div>';
}
const recipeParts=r=>r.kind==='refine'?[[r.input,1]]:Object.entries(r.ingredients);
const batchOf=id=>Math.round(Number(drafts['qty-'+id]??10)*1000);
// In a composition the ingredients are all refined: the short name leaves room for the percentage.
const shortName=id=>MATERIALS[id].name.replace(/ raffinato$/,'');
const LOCK='<svg class="lock-icon" viewBox="0 0 20 24" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="2" y="10" width="16" height="12" rx="2" fill="currentColor"/></svg>';
// An alloy not yet available: picture, composition and the requirement that is really missing.
function lockedAlloy(id,r,locked){
 const need=state.researched[r.unlock]?locked.replace(/\.$/,''):'Richiede ricerca '+r.unlock;
 return '<article class="production-card alloy-locked" data-recipe="'+id+'">'+materialIcon(r.output)+'<div><h3>'+esc(MATERIALS[r.output].name)+(stock(r.output)?' <span>Scorta <strong data-output-stock></strong></span>':'')+'</h3><p class="alloy-mix">'+recipeParts(r).map(([m,share])=>'<span>'+materialIcon(m,'inline')+esc(shortName(m))+' <b>'+fmt(share*100,1)+'%</b></span>').join('')+'</p><p class="alloy-need">'+LOCK+esc(need)+'</p></div></article>';
}
function material(id,role,recipe,share){
 return '<figure class="recipe-material" data-'+role+'="'+id+'"><div>'+materialIcon(id)+'</div><figcaption>'+(share?'<span>'+esc(shortName(id))+' <b>'+fmt(share*100,1)+'%</b></span>':'<span>'+esc(MATERIALS[id].name)+'</span>')+'<strong data-amount></strong>'+(role==='input'?'<small data-have></small>':'')+'</figcaption></figure>';
}
function renderRecipes(kind){
 if(!state.buildings.furnace)return notBuilt('furnace','Altoforno non costruito','Disponibile da HUB2 con Infrastrutture metallurgiche.');
 const stage=B.stageOf('furnace',state.buildings.furnace),refine=kind==='refine';
 return productionHero('furnace',stage===1?'<img class="furnace-art" src="./assets/production/furnace.webp" alt="" width="532" height="283">':B.picture('furnace',stage),'<p id="furnace-slots"></p><p class="tiny" id="furnace-queue"></p>')+
 '<div class="production-list">'+Object.entries(RECIPES).filter(([,r])=>r.kind===kind).map(([id,r])=>{
 const locked=E.describeRecipe(state,id,10000).locked,target=state.autoTargets[id]||0,parts=recipeParts(r);
 if(locked&&!refine)return lockedAlloy(id,r,locked);
 return '<article class="production-card recipe-card'+(locked?' is-off':'')+'" data-recipe="'+id+'"><header><h3>'+esc(refine?r.name:MATERIALS[r.output].name)+'</h3><span>Scorta <strong data-output-stock></strong></span></header>'+
 '<div class="recipe-flow parts-'+parts.length+'">'+parts.map(([m,share])=>material(m,'input',id,refine?0:share)).join('<span class="flow-sign" aria-hidden="true">+</span>')+'<span class="flow-sign arrow" aria-label="produce">→</span>'+material(r.output,'output',id)+'</div>'+
 (refine?'<p class="recipe-yield"><span>Resa <strong>'+fmt(r.yieldRate*100,1)+'%</strong></span></p>':'<hr>')+
 (locked?'<p class="card-note locked-note">'+esc(locked)+'</p>':
 '<form class="recipe-row" data-form="process" data-id="'+id+'"><label for="qty-'+id+'">'+(refine?'Input (kg)':'Output (kg)')+'</label>'+stepper('qty-'+id,'qty',10,{min:'.001',step:'.001',label:r.name})+'<span class="recipe-quote" data-quote="'+id+'"></span><button class="primary" type="submit">Accoda</button></form>'+
 '<form class="recipe-row" data-form="target" data-id="'+id+'"><label for="target-'+id+'">Scorta obiettivo (kg)</label>'+stepper('target-'+id,'target',target/1000,{min:'0',step:'.001',label:'scorta obiettivo, '+MATERIALS[r.output].name})+(target?'<button type="submit">Aggiorna</button><button data-action="stop-auto" data-id="'+id+'" type="button">Disattiva</button>':'<span class="recipe-quote"></span><button type="submit">Attiva</button>')+'</form>')+'</article>';}).join('')+'</div>';
}
// Live figures of one recipe for the batch on screen: amounts, stock, cost and time.
function refreshRecipe(id){
 const card=document.querySelector('[data-recipe="'+id+'"]');if(!card)return;
 const spec=E.describeRecipe(state,id,batchOf(id)),valid=!!spec.cost,put=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text;};
 put(card.querySelector('[data-output-stock]'),kg(stock(RECIPES[id].output)));
 for(const el of card.querySelectorAll('[data-input]')){
  const m=el.dataset.input,need=valid?spec.cost.materials[m]:0;
  put(el.querySelector('[data-amount]'),valid?kg(need):'—');put(el.querySelector('[data-have]'),'Hai '+kg(stock(m)));
  el.classList.toggle('missing',stock(m)<need);
 }
 put(card.querySelector('[data-output] [data-amount]'),valid?kg(spec.output[RECIPES[id].output]):'—');
 const quote=card.querySelector('[data-quote]');
 put(quote,valid?fmt(spec.cost.credits)+'\u00a0cr · '+duration(spec.duration).replace(' ','\u00a0'):spec.locked);
 quote?.classList.toggle('missing',!valid||state.credits<spec.cost.credits);
}
function refreshAllocation(form){
 if(!form)return;
 const total=[...form.querySelectorAll('input')].reduce((sum,x)=>sum+Number(x.value),0),el=form.querySelector('[data-allocation-total]');
 el.textContent='Totale '+fmt(total,2)+'%'+(total===100?'':' · deve essere 100%');el.classList.toggle('missing',total!==100);
}
function refreshProduction(){
 for(const el of document.querySelectorAll('[data-recipe]'))refreshRecipe(el.dataset.recipe);
 for(const el of document.querySelectorAll('form[data-form="allocation"]'))refreshAllocation(el);
 const slots=$('furnace-slots');if(!slots)return;
 const queued=state.jobs.filter(j=>j.kind==='process'&&j.status==='queued').length;
 slots.textContent=E.runningCount(state,'process')+'/'+state.buildings.furnace*2+' slot attivi';
 $('furnace-queue').textContent=queued?queued+(queued===1?' lavorazione in coda':' lavorazioni in coda'):'';
}
function renderProduction(){
 return '<header class="production-head"><h1>Produzione</h1></header><div class="production-tabs">'+[['mine','Miniera'],['refine','Raffinazione'],['alloy','Leghe']].map(([id,label])=>'<button type="button" data-action="prod-tab" data-tab="'+id+'" class="'+(prodTab===id?'active':'')+'" aria-pressed="'+(prodTab===id)+'">'+label+'</button>').join('')+'</div>'+(prodTab==='mine'?renderMine():renderRecipes(prodTab));
}
const pct=i=>Math.ceil(i.hp/COMPONENTS[i.model].pi*100);
const rowClass=i=>{const p=i.hp/COMPONENTS[i.model].pi;return p>.75?'':'amber';};
function currentArmour(){return A.armourOf(state,armourId)||state.armours[0]||null;}
const spec=(value,label)=>'<div class="spec"><strong>'+value+'</strong>'+esc(label)+'</div>';
function armourSpecs(pieces){
 const s=A.armourStats(pieces);
 return spec(fmt(s.weight,1)+' kg','Peso')+spec(fmt(s.load,1)+' kg','Carico disponibile')+spec(fmt(s.hp)+' / '+fmt(s.pi),'Integrità strutturale')+spec(fmt(s.force),'Forza')+spec(fmt(s.energyFull,1),'Energia / turno')+spec(A.cellsPerAction(pieces,s),'Caselle / azione');
}
function repairControl(item){
 const id=String(item.uid);
 if(E.isPending(state,'repair',id))return badge('In riparazione','warning');
 if(item.hp>=COMPONENTS[item.model].pi)return '';
 const d=E.describeRepair(state,id);
 return d.locked?'<span class="tiny muted">'+esc(d.locked)+'</span>':iconButton('enqueue','Ripara · '+fmt(d.cost.credits)+' cr','small',actionAttrs('repair',id));
}
function slotRow(armour,slot,spares,busy){
 const item=A.itemOf(state,armour.parts[slot]),options=spares.filter(i=>COMPONENTS[i.model].slot===slot);
 return '<div class="slot-row"><div class="slot-head"><div><span class="tiny muted">'+esc(SLOTS[slot])+'</span><h3>'+esc(COMPONENTS[item.model].name)+'</h3></div><span class="tiny mono">'+fmt(item.hp)+' / '+COMPONENTS[item.model].pi+' PI</span></div>'+meter(pct(item),rowClass(item))+
 '<div class="form-actions">'+repairControl(item)+(options.length&&!busy?'<select data-slot-select aria-label="Sostituisci '+esc(SLOTS[slot])+'"><option value="">Sostituisci…</option>'+options.map(i=>'<option value="'+i.uid+'"'+(preview===i.uid?' selected':'')+'>'+esc(COMPONENTS[i.model].name)+' · '+pct(i)+'%</option>').join('')+'</select>':'')+'</div>'+
 (options.some(i=>i.uid===preview)?previewBox(armour,slot):'')+'</div>';
}
function previewBox(armour,slot){
 const pieces=A.piecesOf(state,armour),before=A.armourStats(pieces),after=A.armourStats({...pieces,[slot]:A.itemOf(state,preview)});
 const line=(label,a,b,unit='')=>a===b?'':'<span>'+label+' '+fmt(a,1)+' → <strong>'+fmt(b,1)+unit+'</strong></span>';
 const changes=line('Peso',before.weight,after.weight,' kg')+line('Carico',before.load,after.load,' kg')+line('Integrità',before.hp,after.hp)+line('Forza',before.force,after.force)+line('Energia',before.energyFull,after.energyFull);
 return '<div class="preview"><div class="price">'+(changes||'<span>Nessuna differenza nelle statistiche</span>')+'</div>'+(after.overweight?'<p class="tiny warn">Con questo pezzo l’armatura supera il peso consentito e non può partire in missione.</p>':'')+iconButton('install','Installa','small primary','data-id="'+preview+'"')+'</div>';
}
function renderSpares(spares){
 const share=E.recycleShare(state),busy=i=>E.isPending(state,'repair',String(i.uid)),free=spares.filter(i=>!i.fav&&!busy(i));
 picked=new Set([...picked].filter(uid=>free.some(i=>i.uid===uid)));
 const quote=picked.size?E.recycleQuote(state,[...picked]):null;
 return '<section class="panel" id="spares">'+sectionHead('Componenti in magazzino','<span class="meta">'+spares.length+'</span>')+
 (share?'<p class="tiny muted">Centro di riciclaggio '+state.buildings.recycling+': recupera il '+share+'% dei materiali, senza crediti. Seleziona i componenti con la casella; la stella li protegge.</p>':'')+
 spares.map(i=>{const name=esc(COMPONENTS[i.model].name),can=free.includes(i);return '<div class="inventory-row'+(picked.has(i.uid)?' picked':'')+'"><div class="spare-name">'+(share?'<button class="pick" type="button" data-action="pick" data-id="'+i.uid+'" role="checkbox" aria-checked="'+picked.has(i.uid)+'" aria-label="Seleziona '+name+'"'+(can?'':' disabled')+'><span aria-hidden="true">'+(picked.has(i.uid)?'✓':'')+'</span></button>':'')+'<button class="small star" type="button" data-action="favourite" data-id="'+i.uid+'" aria-pressed="'+!!i.fav+'" aria-label="Proteggi '+name+'">'+(i.fav?'★':'☆')+'</button><div>'+name+' <span class="tiny muted">'+pct(i)+'%'+(E.installable(state,i)?'':' · da ricercare')+'</span></div></div><div class="form-actions">'+repairControl(i)+(busy(i)||i.fav?'':iconButton('sell-item','Vendi · '+fmt(E.itemPrice(i))+' cr','small','data-id="'+i.uid+'"'))+'</div></div>';}).join('')+
 (share?'<div class="recycle-bar"><p class="tiny" role="status">'+(quote?(quote.locked?esc(quote.locked):'<strong>Recuperi:</strong> '+(Object.entries(quote.materials).map(([id,n])=>materialIcon(id,'inline')+kg(n)+' '+esc(MATERIALS[id].name.toLowerCase())).join(' · ')||'nessun materiale')):'Nessun componente selezionato.')+'</p><div class="form-actions">'+iconButton('pick-all',picked.size&&picked.size===free.length?'Deseleziona tutti':'Seleziona tutti','small',free.length?'':'disabled')+iconButton('recycle','Ricicla'+(picked.size?' '+picked.size:''),'small primary',quote&&!quote.locked?'':'disabled')+'</div></div>':'')+'</section>';
}
function renderHangar(){
 const armour=currentArmour(),spares=E.spareItems(state),away=armour?A.awayReason(state,armour):'',busy=!!away;
 let html=head('Hangar','Armature: '+state.armours.length+' / '+E.hangarLimit(state));
 if(armour){
  const pieces=A.piecesOf(state,armour),stats=A.armourStats(pieces),damaged=E.damagedItems(state,armour);
  if(state.armours.length>1)html+='<div class="filters"><select id="armour-select" aria-label="Armatura">'+state.armours.map(a=>'<option value="'+a.uid+'"'+(a===armour?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></div>';
  html+='<section class="panel">'+sectionHead(armour.name,busy?badge(away.includes('spedizione')?'In spedizione':'In missione','warning'):stats.overweight?badge('Troppo pesante','warning'):badge('Operativa','good'))+'<div class="armour-board"><div class="specs">'+armourSpecs(pieces)+'</div></div>'+
  (stats.overweight?'<p class="tiny warn">Il peso supera il limite di telaio o attuatori: ripara o sostituisci i pezzi prima di partire.</p>':'')+
  '<div class="form-actions">'+(damaged.length&&!busy?iconButton('repair-all','Ripara tutto ('+damaged.length+')','primary','data-id="'+armour.uid+'"'):'')+iconButton('nav','Missioni',damaged.length?'':'primary','data-page="missions"')+'</div>'+
  '<details id="armour-parts"><summary>Componenti installati (11)</summary><div class="slots">'+Object.keys(SLOTS).map(slot=>slotRow(armour,slot,spares,busy)).join('')+'</div>'+
  '<form class="form-actions rename" data-form="rename" data-id="'+armour.uid+'"><label class="tiny muted" for="armour-name">Nome</label><input id="armour-name" name="name" maxlength="30" required value="'+esc(armour.name)+'"><button class="small" type="submit">Rinomina</button></form></details></section>';
 }
 const set=E.spareSet(state),ready=Object.values(set).filter(Boolean).length,first=!armour;
 const tab=first?'prototype':partsTab,catalog=tab==='prototype'?PROTOTYPE:ORDINARY;
 html+='<section class="panel">'+sectionHead(first?'Prototipo 01':'Nuova armatura','<span class="meta">'+ready+' / 11 pezzi pronti</span>')+meter(ready/11*100)+
 '<p class="tiny muted" style="margin:10px 0">'+(first?'500 crediti · 59 kg acciaio · 7 kg rame · 2 kg litio · 55 s di fabbricazione':'Si usano i migliori componenti liberi in magazzino. Rudimentali e ordinari si possono combinare.')+'</p>'+
 '<div class="form-actions">'+(first?iconButton('prototype','Accoda tutti i componenti','primary'):'')+iconButton('assemble','Assembla',first?'':'primary',ready===11?'':'disabled')+'</div></section>';
 html+='<section class="panel">'+sectionHead('Fabbricazione','<span class="meta">'+E.runningCount(state,'part')+' / '+state.buildings.assembly+' slot</span>')+
 (first?'':'<div class="tabs two">'+[['ordinary','Ordinari I'],['prototype','Rudimentali']].map(([id,label])=>iconButton('parts-tab',label,'small '+(tab===id?'active':''),'data-tab="'+id+'"')).join('')+'</div>')+
 (tab==='ordinary'?'<div class="form-actions" style="margin-bottom:10px">'+iconButton('ordinary','Accoda i pezzi mancanti','small primary')+'</div>':'')+
 '<div class="parts-grid">'+Object.entries(catalog).map(([id,p])=>{const d=E.describePart(state,id),own=state.items.filter(i=>i.model===id).length;return '<article class="part-card '+(own?'ready':'')+'"><h3>'+esc(p.name)+'</h3><p class="muted">'+kg(p.weight)+' · '+p.pi+' PI</p>'+(own?badge('Posseduti: '+own,'good'):'')+(d.locked?(own?'':'<p class="tiny warn">'+esc(d.locked)+'</p>'):costLine(d)+buttonFor('part',id,d,'Fabbrica'))+'</article>';}).join('')+'</div></section>';
 if(spares.length)html+=renderSpares(spares);
 return html;
}
const ROMAN=['','I','II'];
function rewardLine(id,def,d,stats){
 const i=d-1,items=[fmt(def.credits[i])+' cr'];if(def.data[i])items.push(fmt(def.data[i])+' dati');
 // What this armour can really bring back: no recovery tools yet, limited collection and load.
 items.push('bottino fino a '+fmt(Math.min(def.loot[i]*(id==='recovery'?BARE_RECOVERY:1),stats.load,id==='extraction'?stats.gather:Infinity),1)+' kg');
 return '<div class="price">'+items.map(x=>'<span>'+x+'</span>').join('')+'</div>';
}
const missionTabs=()=>'<div class="tabs two">'+[['manual','Manuali'],['auto','Spedizioni']].map(([id,label])=>iconButton('mission-tab',label+(id==='auto'&&state.expeditions.length?' ('+state.expeditions.length+')':''),'small '+(missionTab===id?'active':''),'data-tab="'+id+'"')).join('')+'</div>';
const NEEDS={gather:['Capacità di raccolta',n=>fmt(n,1)+' kg'],recovery:['Efficienza di recupero',n=>fmt(n*100)+'%'],damage:['Danno',n=>fmt(n,1)],hp:['Integrità',n=>fmt(n)]};
const cargoText=cargo=>Object.entries(cargo).filter(([,n])=>n>0).map(([id,n])=>materialIcon(id,'inline')+kg(n)+' '+esc(MATERIALS[id].name.toLowerCase())).join(' · ');
function expeditionTier(id,d,armour){
 const locked=M.expeditionGate(state,id,d,armour.uid),f=M.expeditionFit(state,id,d,armour.uid);
 if(!f)return '<div class="mission-tier"><p class="tiny warn">'+esc(locked)+'</p></div>';
 const chance=M.expeditionChance(f.fit),q=M.expeditionReward(id,d,f);
 return '<div class="mission-tier"><div class="card-top"><strong>Difficoltà '+ROMAN[d]+'</strong>'+badge(chance?'Successo '+Math.floor(chance*100+1e-9)+'%':'Non idonea',chance>=1?'good':chance?'warning':'')+'</div>'+
 '<div class="price"><span>'+EXPEDITION.minutes[d-1]+' min</span><span>'+fmt(q.credits)+' cr</span>'+(q.data?'<span>'+fmt(q.data)+' dati</span>':'')+'<span>'+kg(q.loot)+' '+(id==='extraction'?'di minerale':'di materiali')+'</span></div>'+
 '<p class="tiny muted">'+f.checks.map(c=>esc(NEEDS[c.key][0])+' '+NEEDS[c.key][1](c.have)+' su '+NEEDS[c.key][1](c.need)).join(' · ')+(chance?' · usura '+M.expeditionWear(f.fit,true)*100+'%'+(chance<1?', '+EXPEDITION.wear.failed*100+'% se fallisce':''):'')+'</p>'+
 (locked?'<p class="tiny warn">'+esc(locked)+'</p>':iconButton('start-expedition','Invia','small primary','data-id="'+id+'" data-difficulty="'+d+'"'))+'</div>';
}
function renderExpeditions(armour){
 const slots=M.expeditionSlots(state);
 if(!slots)return '<section class="panel"><h2>Serve il Centro logistico</h2><p class="muted tiny" style="margin:8px 0 12px">Si costruisce da HUB4 dopo la ricerca Infrastrutture logistiche. Le spedizioni procedono da sole, anche a gioco chiuso.</p>'+iconButton('nav','Vai all’HUB','primary','data-page="hub"')+'</section>';
 return '<section class="panel" id="expeditions">'+sectionHead('In viaggio','<span class="meta">'+state.expeditions.length+' / '+slots+' slot</span>')+
 (state.expeditions.map(x=>'<article class="job" data-expedition="'+x.uid+'"><div class="job-name">'+esc(MISSIONS[x.id].category)+' '+ROMAN[x.difficulty]+' · '+esc(A.armourOf(state,x.armour).name)+'</div><div data-goal-meter>'+meter((state.now-x.startedAt)/(x.endsAt-x.startedAt)*100)+'</div><div class="job-meta"><span>Rientro tra</span><strong data-goal-time>'+duration(x.endsAt-state.now)+'</strong></div></article>').join('')||'<p class="empty">Nessuna spedizione in corso.</p>')+'</section>'+
 (state.reports.length?'<section class="panel">'+sectionHead('Ultimi rapporti')+state.reports.map(r=>'<div class="report-row"><div class="card-top"><strong>'+esc(MISSIONS[r.id].category)+' '+ROMAN[r.difficulty]+'</strong>'+badge(r.won?'Riuscita':'Fallita',r.won?'good':'warning')+'</div><p class="tiny muted">'+esc(r.armour)+' · +'+fmt(r.credits)+' cr'+(r.data?' · +'+fmt(r.data)+' dati':'')+(cargoText(r.cargo)?' · '+cargoText(r.cargo):'')+(r.component?' · '+esc(COMPONENTS[r.component].name):'')+' · integrità −'+r.wear*100+'%</p></div>').join('')+'</section>':'')+
 '<section class="panel">'+sectionHead('Spedizioni disponibili')+'<div class="cards">'+Object.entries(MISSIONS).map(([id,def])=>'<article class="build-card"><div class="card-top"><h3>'+esc(def.category)+'</h3></div>'+(EXPEDITION.need[id]?Object.keys(MISSION_HUB).map(Number):[1]).map(d=>expeditionTier(id,d,armour)).join('')+'</article>').join('')+'</div></section>';
}
function renderMissions(){
 if(state.mission&&(state.mission.status==='active'||missionTab==='manual'))return state.mission.status==='active'?renderBattle():renderReport();
 const armour=currentArmour();
 if(!armour)return head('Missioni','Attività manuali a turni.')+'<section class="panel"><h2>Serve un’armatura</h2><p class="muted tiny" style="margin:8px 0 12px">Fabbrica e assembla il Prototipo 01 nell’Hangar: basta la dotazione iniziale.</p>'+iconButton('nav','Vai all’Hangar','primary','data-page="hangar"')+'</section>';
 const pieces=A.piecesOf(state,armour),stats=A.armourStats(pieces),damaged=E.damagedItems(state,armour),away=A.awayReason(state,armour);
 return head('Missioni',missionTab==='auto'?'Spedizioni automatiche: rendono il 60% delle missioni manuali.':'Attività manuali a turni. Si possono ripetere senza attesa.')+missionTabs()+
 '<section class="panel">'+sectionHead('Armatura',badge('Integrità '+Math.ceil(stats.hp/stats.pi*100)+'%',damaged.length?'warning':'good'))+
 (state.armours.length>1?'<div class="filters"><select id="armour-select" aria-label="Armatura">'+state.armours.map(a=>'<option value="'+a.uid+'"'+(a===armour?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></div>':'<h3>'+esc(armour.name)+'</h3>')+
 '<div class="price" style="margin:9px 0"><span>Carico '+fmt(stats.load,1)+' kg</span><span>Energia '+fmt(stats.energyFull,1)+' / turno</span><span>'+A.cellsPerAction(pieces,stats)+' caselle / azione</span></div>'+
 (away?'<p class="tiny warn">'+esc(away)+'</p>':damaged.length?'<div class="form-actions">'+iconButton('repair-all','Ripara tutto ('+damaged.length+')','small primary','data-id="'+armour.uid+'"')+'</div>':'')+'</section>'+
 (missionTab==='auto'?renderExpeditions(armour):'<section class="panel">'+sectionHead('Missioni disponibili')+'<div class="cards">'+Object.entries(MISSIONS).map(([id,def])=>'<article class="build-card"><div class="card-top"><div><p>'+esc(def.category)+'</p><h3>'+esc(def.name)+'</h3></div></div><p>'+esc(def.goal)+'</p><p class="tiny">Facoltativo (+20%): '+esc(def.bonus)+'</p>'+
 Object.keys(MISSION_HUB).map(Number).map(d=>{const locked=M.missionGate(state,id,d,armour.uid),done=state.missionsDone[id+':'+d]||0;return '<div class="mission-tier"><div class="card-top"><strong>Difficoltà '+ROMAN[d]+'</strong>'+(done?badge('Completata × '+done,'good'):'')+'</div>'+rewardLine(id,def,d,stats)+(locked?'<p class="tiny warn">'+esc(locked)+'</p>':iconButton('start-mission','Parti','small primary','data-id="'+id+'" data-difficulty="'+d+'"'))+'</div>';}).join('')+'</article>').join('')+'</div></section>');
}
function cellLabel(m,cell,options){
 const at='Riga '+(Math.floor(cell/MAP_SIZE)+1)+', colonna '+(cell%MAP_SIZE+1),parts=[];
 if(cell===m.pos)parts.push('la tua armatura');
 const e=m.enemies.find(e=>e.cell===cell&&M.visible(m,e));if(e)parts.push(ENEMIES[e.family].name);
 if(m.walls.includes(cell))parts.push('ostacolo');
 if(cell===m.exit)parts.push('uscita');
 const o=m.objects.find(o=>o.cell===cell&&!o.done);if(o)parts.push(o.kind==='bonus'?'obiettivo secondario':'obiettivo');
 if(options.has(cell))parts.push(options.get(cell)+' PA');
 return at+(parts.length?': '+parts.join(', '):'');
}
function renderBoard(m){
 const options=M.moveOptions(state);let html='';
 for(let cell=0;cell<MAP_SIZE*MAP_SIZE;cell++){
  const i=m.enemies.findIndex(e=>e.cell===cell&&M.visible(m,e)),o=m.objects.find(o=>o.cell===cell&&!o.done),classes=['cell'];
  let mark='';
  if(m.walls.includes(cell))classes.push('wall');
  if(cell===m.exit){classes.push('exit');mark='⌂';}
  if(o){classes.push(o.kind);mark=o.kind==='bonus'?'★':'◆';}
  if(i>=0){classes.push('enemy');mark=ENEMIES[m.enemies[i].family].mark;}
  if(cell===m.pos){classes.push('me');mark='P';}
  if(options.has(cell))classes.push('go','go'+options.get(cell));
  const act=i>=0?'data-action="attack" data-id="'+i+'"':options.has(cell)?'data-action="move" data-cell="'+cell+'"':'tabindex="-1" disabled';
  html+='<button class="'+classes.join(' ')+'" '+act+' aria-label="'+esc(cellLabel(m,cell,options))+'">'+mark+'</button>';
 }
 return '<div class="board" role="group" aria-label="Mappa">'+html+'</div>';
}
function interactLabel(m){
 const o=M.objectHere(m);if(!o)return '';
 if(o.kind==='bonus')return {extraction:'Analizza la sonda',science:'Raccogli il campione',recovery:'Apri il contenitore'}[m.id];
 return m.id==='extraction'?'Raccogli '+MATERIALS[o.material].name:m.id==='science'?'Analizza l’anomalia':'Apri il contenitore';
}
const interactIcon=m=>{const o=M.objectHere(m);return m.id==='extraction'&&o?.kind!=='bonus'&&MATERIAL_ART[o?.material]?materialIcon(o.material,'inline'):'';};
function renderBattle(){
 const c=M.context(state),{m}=c,def=MISSIONS[m.id],p=M.progress(m),seen=m.enemies.map((e,i)=>[e,i]).filter(([e])=>M.visible(m,e)),alive=m.enemies.filter(M.enemyAlive).length,label=interactLabel(m);
 const shown=m.id==='extraction'?fmt(p.done/1000,1)+' / '+p.total/1000+' kg':p.done+' / '+p.total;
 const damaged=Object.entries(c.pieces).filter(([,i])=>i.hp<COMPONENTS[i.model].pi);
 return '<header class="page-head battle-head"><div><h1>'+esc(def.name)+' '+ROMAN[m.difficulty]+'</h1><p>'+esc(def.goal)+'</p></div>'+badge('Turno '+m.turn)+'</header>'+
 '<section class="panel battle"><div class="battle-stats"><div><span>Azioni</span><strong>'+m.ap+' / '+COMBAT.ap+'</strong></div><div><span>Energia</span><strong>'+fmt(c.energy,1)+'</strong></div><div><span>Calore</span><strong class="'+(c.heat>=.7?'warn':'')+'">'+fmt(c.heat*100)+'%</strong></div><div><span>Obiettivo</span><strong>'+shown+'</strong></div></div>'+
 renderBoard(m)+
 '<p class="tiny muted legend">P armatura · ⌂ uscita'+(m.objects.length?' · ◆ obiettivo · ★ facoltativo':'')+(alive?' · nemici: '+seen.length+' visibili su '+alive:'')+'</p>'+
 '<div class="battle-actions">'+(label?iconButton('interact',label,'primary',m.ap<1||c.energy<COMBAT.interactEnergy?'disabled':'').replace('>'+esc(label),'>'+interactIcon(m)+esc(label)):'')+(m.pos===m.exit&&(m.turn>1||m.ap<COMBAT.ap)?iconButton('leave-mission',m.id!=='combat'&&p.share>=1?'Concludi la missione':'Ritirati',m.id!=='combat'&&p.share>=1?'primary':''):'')+
 iconButton('defend',m.defending?'In difesa':'Difesa · 1 PA','',m.defending||m.ap<1?'disabled':'')+iconButton('end-turn','Fine turno',m.ap<1?'primary':'')+'</div>'+
 seen.map(([e,i])=>{const max=M.enemyMax(e.family,m.difficulty),locked=M.attackBlock(state,i);return '<div class="enemy-row"><div class="slot-head"><h3>'+ENEMIES[e.family].mark+' · '+esc(ENEMIES[e.family].name)+'</h3><span class="tiny muted">a '+M.distance(m.pos,e.cell)+(M.distance(m.pos,e.cell)===1?' casella':' caselle')+'</span></div><div class="zones">'+Object.entries(ENEMY_ZONES).map(([z,[name]])=>'<div><span class="tiny">'+name+' '+e.hp[z]+'</span>'+meter(e.hp[z]/max[z]*100,'amber')+'</div>').join('')+'</div>'+
 (locked?'<p class="tiny muted">'+esc(locked)+'</p>':'<div class="battle-actions">'+iconButton('attack','Attacca · '+fmt(M.hitChance(m,e,'')*100)+'%','primary','data-id="'+i+'"')+Object.entries(ENEMY_ZONES).filter(([z])=>e.hp[z]>0).map(([z,[name]])=>iconButton('attack',name+' · '+fmt(M.hitChance(m,e,z)*100)+'%','small','data-id="'+i+'" data-zone="'+z+'"')).join('')+'</div>')+'</div>';}).join('')+'</section>'+
 '<section class="panel">'+sectionHead('Eventi')+m.log.slice(0,6).map(x=>'<div class="log-entry">'+esc(x)+'</div>').join('')+'</section>'+
 '<section class="panel">'+sectionHead('Stato armatura','<span class="meta">'+fmt(c.stats.hp)+' / '+fmt(c.stats.pi)+' PI</span>')+(damaged.length?'<div class="slots">'+damaged.map(([slot,i])=>'<div class="slot-row"><div class="slot-head"><span>'+esc(SLOTS[slot])+'</span><span class="tiny mono">'+i.hp+' / '+COMPONENTS[i.model].pi+'</span></div>'+meter(pct(i),rowClass(i))+'</div>').join('')+'</div>':'<p class="tiny muted">Nessun danno.</p>')+
 '<div class="price" style="margin:12px 0"><span>Batteria '+fmt(m.charge,1)+' / '+fmt(c.stats.capacity,1)+'</span><span>Movimento '+fmt(c.moveCost,1)+' energia</span><span>Bottino '+kg(c.cargo)+'</span></div>'+
 '<p class="tiny muted" style="margin-bottom:12px">Facoltativo (+20%): '+esc(def.bonus)+'</p>'+iconButton('ask-abandon','Recupero d’emergenza','small danger')+'</section>';
}
function renderReport(){
 const m=state.mission,r=m.result,def=MISSIONS[m.id],title={won:'Missione completata',lost:'Missione persa',retreated:'Ritirata'}[m.status],damaged=E.damagedItems(state,A.armourOf(state,m.armour));
 const loot=Object.entries(m.cargo).filter(([,n])=>n>0);
 return head(title,def.name+' '+ROMAN[m.difficulty]+' · '+m.turn+(m.turn===1?' turno':' turni'))+'<section class="panel">'+(r.reason?'<p class="warn" style="margin-bottom:10px">'+esc(r.reason)+'.</p>':'')+
 '<div class="reward-row"><span>Crediti</span><strong>+'+fmt(r.credits)+'</strong></div><div class="reward-row"><span>Dati scientifici</span><strong>+'+fmt(r.data)+'</strong></div>'+
 loot.map(([id,n])=>'<div class="reward-row"><span>'+materialIcon(id)+esc(MATERIALS[id].name)+'</span><strong>+'+kg(n)+'</strong></div>').join('')+
 (r.component?'<div class="reward-row"><span>Componente recuperato</span><strong>'+esc(COMPONENTS[r.component].name)+'</strong></div>':'')+
 '<div class="reward-row"><span>Obiettivo facoltativo</span>'+badge(r.side?'Completato · +20%':'Non completato',r.side?'good':'')+'</div>'+
 (m.status==='lost'?'<p class="tiny muted" style="margin-top:10px">L’armatura è rientrata con il recupero d’emergenza. Il bottino è perso, i componenti si possono riparare.</p>':'')+
 '<div class="form-actions" style="margin-top:14px">'+iconButton('close-mission','Continua','primary')+(damaged.length?iconButton('close-repair','Ripara tutto ('+damaged.length+')','','data-id="'+m.armour+'"'):'')+'</div></section>';
}
function renderWarehouse(){
 const limit=E.storageLimit(state),used=E.storageUsed(state),reserved=E.reservedOutput(state);
 const items=Object.entries(MATERIALS).filter(([id,m])=>(warehouseFilter==='all'||m.type===warehouseFilter)&&stock(id)>0);
 const tradeItems=Object.entries(MATERIALS).filter(([id,m])=>stock(id)>0||['steel','copper','lithium'].includes(id)||(m.price&&E.unlockedMaterial(state,id)));
 return head('Magazzino','Scorte, capacità e mercato.')+
 '<section class="panel">'+sectionHead('Deposito','<span class="meta" id="warehouse-capacity">'+kg(used)+' / '+kg(limit)+'</span>')+'<div id="storage-meter">'+meter((used+reserved)/limit*100)+'</div><p class="tiny muted" id="storage-detail" style="margin:10px 0">'+kg(reserved)+' riservati alle lavorazioni · '+kg(E.freeStorage(state))+' liberi</p>'+
 '<div class="filters"><select id="warehouse-filter" aria-label="Categoria materiale">'+['all','Grezzo','Raffinato','Lega'].map(x=>'<option value="'+x+'" '+(x===warehouseFilter?'selected':'')+'>'+(x==='all'?'Tutti i materiali':x)+'</option>').join('')+'</select></div>'+
 '<div id="inventory-list">'+items.map(([id,m])=>'<div class="inventory-row material-row">'+materialIcon(id)+'<div>'+esc(m.name)+' <span class="tiny muted">'+esc(m.type)+'</span></div><strong data-stock="'+id+'">'+kg(stock(id))+'</strong></div>').join('')+(items.length?'':'<p class="empty">Nessuna risorsa in questa categoria.</p>')+'</div>'+
 (E.storedParts(state)?'<p class="tiny muted" style="margin-top:10px">Componenti non installati: '+kg(E.storedParts(state))+'</p>':'')+
 (Object.keys(state.deliveries).length?'<p class="tiny warn">Materiali in consegna in attesa di spazio: '+kg(Object.values(state.deliveries).reduce((a,b)=>a+b,0))+'</p>':'')+'</section>'+
 '<section class="panel" id="market">'+sectionHead('Mercato')+'<form class="market-form" data-form="trade"><label class="tiny muted" for="market-material">Materiale</label><div class="market-pick"><span id="market-icon"></span><select name="item" id="market-material">'+tradeItems.map(([id,m])=>'<option value="'+id+'">'+esc(m.name)+'</option>').join('')+'</select></div><div class="form-actions"><label for="market-quantity" class="tiny muted">Quantità (kg)</label><input id="market-quantity" name="qty" type="number" value="1" min=".001" step=".001" required></div><p class="tiny muted" id="market-quote"></p><div class="form-actions"><button type="submit" class="primary" value="buy">Acquista</button><button type="submit" value="sell">Vendi</button></div></form></section>';
}
const jobIcon=j=>j.kind==='process'?materialIcon(RECIPES[j.id].input||RECIPES[j.id].output,'inline'):'';
function renderOperations(){
 const running=state.jobs.filter(j=>j.status==='running'),queued=state.jobs.filter(j=>j.status==='queued');
 $('operations').innerHTML=(mobileLayout.matches?'<div class="drawer-grip" aria-hidden="true"></div><div class="operations-head"><h2 id="operations-title">Operazioni</h2><button class="operations-close small" type="button" data-action="close-operations">Chiudi</button></div>':'')+'<section class="panel">'+sectionHead('Lavori','<span class="meta">'+running.length+' attive</span>')+
 (!state.jobs.length?'<p class="empty">Nessun lavoro in corso.</p>':'')+
 (running.length?'<div class="queue-section"><h3>In corso</h3>'+running.map(j=>'<article class="job" data-job-uid="'+j.uid+'"><div class="job-name">'+jobIcon(j)+esc(E.jobName(j,state))+'</div><div data-job-progress>'+meter((state.now-j.startedAt)/(j.endsAt-j.startedAt)*100)+'</div><div class="job-meta"><span>'+esc(j.kind==='research'?'Ricerca':j.kind==='part'?'Componente':j.kind==='repair'?'Riparazione':j.kind==='process'?'Produzione':'Cantiere')+'</span><strong data-job-time>'+duration(j.endsAt-state.now)+'</strong></div></article>').join('')+'</div>':'')+
 (queued.length?'<div class="queue-section"><h3>In coda ('+queued.length+')</h3>'+queued.map(j=>'<article class="job" data-job-uid="'+j.uid+'"><div class="job-name">'+jobIcon(j)+esc(E.jobName(j,state))+'</div><div class="wait" data-job-wait>'+esc(E.jobBlock(state,j))+'</div><div class="job-footer"><span class="tiny muted">'+duration(j.spec.duration)+'</span>'+iconButton('cancel','Rimuovi','small','data-uid="'+j.uid+'"')+'</div></article>').join('')+'</div>':'')+'</section>'+
 '<section class="panel">'+sectionHead('Registro attività')+state.log.slice(0,6).map(x=>'<div class="log-entry"><span class="log-time">+'+duration(x.at-state.startedAt)+'</span>'+esc(x.message)+'</div>').join('')+'</section>';
}
function renderActivity(){
 const count=state.jobs.length,active=state.jobs.filter(j=>j.status==='running');
 $('activity-count').textContent=String(count);
 const button=$('activity-button');
 button.setAttribute('aria-label','Apri operazioni, '+count+' lavori, '+active.length+' in corso');
 button.setAttribute('aria-expanded',String(opsOpen));
}
function setBehindOperations(inert){
 for(const el of [document.querySelector('.topbar'),$('nav'),$('resources'),$('storage-alert'),$('view')])if(el)el.inert=inert;
}
function openOperations(){
 if(!mobileLayout.matches)return;
 opsOpen=true;$('operations').classList.add('open');$('operations-backdrop').hidden=false;
 document.body.classList.add('operations-open');$('operations').setAttribute('role','dialog');
 $('operations').setAttribute('aria-modal','true');$('operations').setAttribute('aria-labelledby','operations-title');
 setBehindOperations(true);refreshOperations();renderActivity();
 $('operations').querySelector('[data-action="close-operations"]')?.focus({preventScroll:true});
}
function closeOperations(){
 if(!opsOpen)return;
 opsOpen=false;$('operations').classList.remove('open');$('operations-backdrop').hidden=true;
 document.body.classList.remove('operations-open');$('operations').removeAttribute('role');
 $('operations').removeAttribute('aria-modal');$('operations').removeAttribute('aria-labelledby');
 setBehindOperations(false);renderActivity();
 if(mobileLayout.matches)$('activity-button').focus({preventScroll:true});
}
function refreshOperations(){
 const sig=JSON.stringify([mobileLayout.matches,state.jobs.map(j=>[j.uid,j.status]),state.log]);
 if(sig!==lastOperationsSignature){
  const focused=document.activeElement,within=focused?.closest('#operations');
  const action=within?focused.dataset?.action:null,uid=within?focused.dataset?.uid:null;
  renderOperations();lastOperationsSignature=sig;
  if(within&&opsOpen){
   const next=Array.from($('operations').querySelectorAll('button[data-action]')).find(el=>el.dataset.action===action&&el.dataset.uid===uid)
       ||$('operations').querySelector('[data-action="close-operations"]');
   next?.focus({preventScroll:true});
  }
 }
 for(const j of state.jobs){
  const card=$('operations').querySelector('[data-job-uid="'+j.uid+'"]');if(!card)continue;
  const time=card.querySelector('[data-job-time]'),progress=card.querySelector('[data-job-progress] .progress'),wait=card.querySelector('[data-job-wait]');
  if(time)time.textContent=duration(j.endsAt-state.now);
  if(progress){const pct=Math.max(0,Math.min(100,(state.now-j.startedAt)/(j.endsAt-j.startedAt)*100));progress.setAttribute('aria-valuenow',String(Math.round(pct)));progress.firstElementChild.style.width=pct+'%';}
  if(wait)wait.textContent=E.jobBlock(state,j);
 }
}
mobileLayout.addEventListener('change',()=>{if(!mobileLayout.matches)closeOperations();render(true);});
function showSettings(){
 const info=$('install-info'),button=$('install-button');
 if(standalone())info.textContent='PROMETHEUS è già aperto come app. Il salvataggio resta su questo dispositivo.';
 else if(!window.isSecureContext||!/^https?:$/.test(location.protocol))info.textContent='Per installare l’app e usarla offline apri la versione web servita su HTTPS. Puoi esportare la partita in ogni momento.';
 else if(deferredInstall)info.textContent='Installa l’app per aprirla dalla schermata iniziale. Il salvataggio resta su questo dispositivo.';
 else info.textContent='Su iPhone, apri la pagina in Safari e usa Condividi → Aggiungi alla schermata Home. Il salvataggio resta su questo dispositivo.';
 button.hidden=!deferredInstall||standalone();
 $('settings-version').textContent='Versione '+VERSION;
 $('export-copy-button').hidden=!latestCopy();
 const d=$('settings-dialog');if(!d.open)d.showModal();
}
function latestCopy(){try{return E.savedCopies(storage,SAVE)[0]||null;}catch{return null;}}
function exportSave(){
 save();download(E.serialize(state),'prometheus-');toast('Backup creato.');
}
function exportCopy(){
 const name=latestCopy();if(!name)return;
 download(storage.getItem(name),'prometheus-copia-');toast('Copia esportata.');
}
function download(text,prefix){
 const blob=new Blob([text],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=prefix+new Date().toISOString().slice(0,10)+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function readImport(file){
 if(!file)return;
 if(file.size>2*1024*1024){toast('Il file supera il limite di 2 MB.',true);return;}
 try{
  const loaded=E.restore(await file.text());
  if(!loaded)throw Error('Salvataggio non valido.');
  pendingImport=loaded;$('settings-dialog').close();$('import-dialog').showModal();
 }catch{toast('Salvataggio non valido o incompatibile.',true);}
 finally{$('import-save').value='';}
}
function importSave(){
 if(!pendingImport)return;
 try{E.advance(pendingImport,Date.now());}
 catch{pendingImport=null;$('import-dialog').close();toast('Impossibile ripristinare il salvataggio.',true);return;}
 state=pendingImport;pendingImport=null;$('import-dialog').close();page='hub';lotId='';sheet='';mapView=null;treeBranch='';researchId='';treeView=null;picked.clear();drafts={};location.hash='hub';lastSignature='';
 save();render(true);toast('Salvataggio ripristinato.');
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstall=event;if($('settings-dialog').open)showSettings();});
window.addEventListener('appinstalled',()=>{deferredInstall=null;if($('settings-dialog').open)showSettings();toast('PROMETHEUS aggiunto alle app.');});
async function installApp(){
 if(!deferredInstall)return;
 const prompt=deferredInstall;deferredInstall=null;
 try{await prompt.prompt();await prompt.userChoice;}catch{toast('Usa il menu del browser per installare l’app.');}
 if($('settings-dialog').open)showSettings();
}
function setupOffline(){
 if(!window.isSecureContext||!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol)||!document.querySelector('link[rel="manifest"]'))return;
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  reg.addEventListener('updatefound',()=>{const worker=reg.installing;
    worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)toast('Aggiornamento disponibile al prossimo avvio.');});
  });
 }).catch(()=>{/* The online game remains usable without the offline cache. */});
}
document.addEventListener('keydown',event=>{
 const lot=event.target?.closest?.('g[data-action="lot"]');
 if(lot&&(event.key==='Enter'||event.key===' ')){event.preventDefault();selectLot(lot.dataset.id);return;}
 if(!opsOpen){if(event.key==='Escape'&&sheet&&page==='hub'&&!document.querySelector('dialog[open]'))closeSheet();return;}
 if(event.key==='Escape'){event.preventDefault();closeOperations();return;}
 if(event.key==='Tab'){
  const elements=Array.from($('operations').querySelectorAll('button:not(:disabled),[href],input,select,[tabindex="0"]'));
  if(!elements.length)return;
  const first=elements[0],last=elements.at(-1),active=document.activeElement;
  if(event.shiftKey&&active===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&active===last){event.preventDefault();first.focus();}
 }
});
function signature(){
 return JSON.stringify([state.buildings,state.departments,state.researched,state.items,state.armours,state.mission&&[state.mission.rev,state.mission.status],state.expeditions.map(x=>x.uid),state.reports.length&&state.reports[0].at,state.missionsDone,state.rewards,state.jobs.map(j=>[j.uid,j.status]),state.autoTargets,Object.keys(state.stock).filter(k=>state.stock[k]>0),state.deliveries,!!E.storageAlert(state)?.full]);
}
function marketQuote(){
 const item=$('market-material'),qty=$('market-quantity'),el=$('market-quote');if(!item||!qty||!el)return;
 const q=Math.round(Number(qty.value)*1000),buy=E.marketQuote(state,item.value,q,true),sell=E.marketQuote(state,item.value,q,false);
 const icon=$('market-icon');if(icon&&icon.dataset.id!==item.value){icon.dataset.id=item.value;icon.innerHTML=materialIcon(item.value);}
 el.textContent='Acquisto: '+(buy.locked?'non disponibile':fmt(buy.total)+' cr')+'  ·  Vendita: '+(sell.locked?'non disponibile':fmt(sell.total)+' cr')+'  ·  Scorta: '+kg(stock(item.value));
}
function render(force=false){
 document.body?.classList?.toggle('on-hub',page==='hub');
 document.body?.classList?.toggle('on-research',page==='research');
 document.body?.classList?.toggle('on-production',page==='production');
 document.body?.classList?.toggle('in-mission',page==='missions'&&state.mission?.status==='active');
 renderResources();renderStorageAlert();renderActivity();refreshOperations();
 const sig=signature(),editing=document.activeElement?.matches('#view input, #view select');
 if(force||sig!==lastSignature&&!editing){
  readMap();readTree();
  const facility=document.querySelector('.facility-scroll'),facilityTop=facility?.dataset.buildingId===lotId?facility.scrollTop:0;
  const futureOpen=!!$('future-structures')?.open,partsOpen=!!$('armour-parts')?.open,focus=document.activeElement?.closest?.('#view [data-action]')?.dataset;
  renderNav();
  $('view').innerHTML=({hub:renderHub,research:renderResearch,production:renderProduction,hangar:renderHangar,missions:renderMissions,warehouse:renderWarehouse}[page]||renderHub)();
  if(futureOpen&&$('future-structures'))$('future-structures').open=true;
  applyMap();
  if(page==='research'){applyTree();placeTabs();}
  const newFacility=document.querySelector('.facility-scroll');if(newFacility)newFacility.scrollTop=facilityTop;
  if(partsOpen&&$('armour-parts'))$('armour-parts').open=true;
  // Keyboard players keep their place on the map and on the action buttons.
  if(focus?.action)Array.from($('view').querySelectorAll?.('[data-action="'+focus.action+'"]')||[]).find(b=>b.dataset.id===focus.id&&b.dataset.zone===focus.zone&&b.dataset.cell===focus.cell)?.focus({preventScroll:true});
  lastSignature=sig;
 }
 if(page==='hub'){refreshHubTimers();refreshBuildingSheet();}
 if(page==='research')refreshResearch();
 if(page==='production')refreshProduction();
 if(page==='missions')refreshExpeditions();
 if(page==='warehouse'){
  const c=$('warehouse-capacity'),d=$('storage-detail');
  if(c)c.textContent=kg(E.storageUsed(state))+' / '+kg(E.storageLimit(state));
  const m=$('storage-meter');if(m)m.innerHTML=meter((E.storageUsed(state)+E.reservedOutput(state))/E.storageLimit(state)*100);
  if(d)d.textContent=kg(E.reservedOutput(state))+' riservati alle lavorazioni · '+kg(E.freeStorage(state))+' liberi';
  for(const el of document.querySelectorAll('[data-stock]'))el.textContent=kg(stock(el.dataset.stock));
  marketQuote();
 }
}
function navigate(id){
 if(!['hub','research','production','hangar','missions','warehouse'].includes(id))return;
 page=id;location.hash=id;render(true);window.scrollTo({top:0,behavior:'instant'});
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-action],g[data-action]');if(!button||button.disabled){if(sheet&&!dragged&&page==='hub'&&event.target.closest('#base-scroll'))closeSheet();return;}
 const a=button.dataset;
 E.advance(state,Date.now());
 if(a.action==='nav')return navigate(a.page);
 if(a.action==='lot')return selectLot(a.id);
 if(a.action==='sheet'){sheet=sheet===a.id?'':a.id;lotId='';render(true);return;}
 if(a.action==='close-sheet')return closeSheet();
 if(a.action==='zoom')return zoomMap(a.id==='in'?1.3:1/1.3);
 if(a.action==='research')return selectResearch(a.id);
 if(a.action==='branch')return showBranch(a.id);
 if(a.action==='tree-zoom'){if(a.id!=='fit')return zoomTree(a.id==='in'?1.3:1/1.3);if(treeView?.camera&&treeView.zoom<=treeView.camera.min+.001){treeView=null;return applyTree();}return zoomTree(1e-6);}
 if(a.action==='market-link')return openMarket(a.item);
 if(a.action==='prod-tab'){prodTab=a.tab;render(true);return;}
 if(a.action==='production-link'){prodTab=a.tab;navigate('production');return;}
 if(a.action==='department'){openDepartments.has(a.id)?openDepartments.delete(a.id):openDepartments.add(a.id);render(true);return;}
 if(a.action==='step')return stepField(a.id,Number(a.dir));
 if(a.action==='enqueue')return result(E.enqueue(state,a.kind,a.id));
 if(a.action==='prototype')return result(E.queuePrototype(state));
 if(a.action==='assemble'){const r=E.assembleArmour(state);if(r.ok)armourId=state.armours.at(-1).uid;return result(r);}
 if(a.action==='ordinary')return result(E.queueOrdinary(state));
 if(a.action==='parts-tab'){partsTab=a.tab;render(true);return;}
 if(a.action==='install'){const r=E.installItem(state,currentArmour()?.uid,Number(a.id));preview=null;return result(r);}
 if(a.action==='repair-all')return result(E.repairAll(state,Number(a.id)));
 if(a.action==='favourite')return result(E.toggleFavourite(state,Number(a.id)));
 if(a.action==='pick'){const uid=Number(a.id);picked.has(uid)?picked.delete(uid):picked.add(uid);render(true);return;}
 if(a.action==='pick-all'){const free=E.spareItems(state).filter(i=>!i.fav&&!E.isPending(state,'repair',String(i.uid)));picked=new Set(picked.size===free.length?[]:free.map(i=>i.uid));render(true);return;}
 if(a.action==='recycle'){const r=E.recycle(state,[...picked]);if(r.ok)picked.clear();return result(r);}
 if(a.action==='sell-item')return result(E.sellItem(state,Number(a.id)));
 if(a.action==='mission-tab'){missionTab=a.tab;render(true);return;}
 if(a.action==='expeditions-link'){missionTab='auto';return navigate('missions');}
 if(a.action==='start-expedition')return result(M.startExpedition(state,a.id,Number(a.difficulty),currentArmour()?.uid));
 if(a.action==='start-mission'){const r=M.startMission(state,a.id,Number(a.difficulty),currentArmour()?.uid);play(r);if(r.ok)window.scrollTo({top:0,behavior:'instant'});return;}
 if(a.action==='move')return play(M.move(state,Number(a.cell)));
 if(a.action==='attack')return play(M.attack(state,Number(a.id),a.zone||''));
 if(a.action==='interact')return play(M.interact(state));
 if(a.action==='defend')return play(M.defend(state));
 if(a.action==='end-turn')return play(M.endTurn(state));
 if(a.action==='leave-mission')return play(M.leave(state));
 if(a.action==='ask-abandon')return $('abandon-dialog').showModal();
 if(a.action==='close-abandon')return $('abandon-dialog').close();
 if(a.action==='abandon'){$('abandon-dialog').close();return play(M.abandon(state));}
 if(a.action==='close-mission'||a.action==='close-repair'){const r=M.closeMission(state);if(a.action==='close-repair')return result(E.repairAll(state,Number(a.id)));if(r.ok){save();render(true);}return;}
 if(a.action==='cancel')return result(E.cancelJob(state,Number(a.uid)));
 if(a.action==='stop-auto'){delete drafts['target-'+a.id];return result(E.setAutoTarget(state,a.id,0));}
 if(a.action==='open-operations')return openOperations();
 if(a.action==='close-operations')return closeOperations();
 if(a.action==='open-settings')return showSettings();
 if(a.action==='close-settings')return $('settings-dialog').close();
 if(a.action==='export-save')return exportSave();
 if(a.action==='export-copy')return exportCopy();
 if(a.action==='install-app')return installApp();
 if(a.action==='cancel-import'){pendingImport=null;return $('import-dialog').close();}
 if(a.action==='confirm-import')return importSave();
 if(a.action==='ask-reset'){if($('settings-dialog').open)$('settings-dialog').close();return $('reset-dialog').showModal();}
 if(a.action==='close-reset')return $('reset-dialog').close();
 if(a.action==='reset'){$('reset-dialog').close();state=E.createGame();page='hub';lotId='';sheet='';mapView=null;treeBranch='';researchId='';treeView=null;picked.clear();drafts={};location.hash='hub';lastSignature='';save();render(true);toast('Nuova partita avviata.');}
});
document.addEventListener('submit',event=>{
 const f=event.target.closest('form[data-form]');if(!f)return;event.preventDefault();E.advance(state,Date.now());
 const values=Object.fromEntries(new FormData(f)),a=f.dataset,qty=Math.round(Number(values.qty)*1000);
 if(a.form==='allocation')return produced(E.setAllocation(state,a.id,Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Number(v)]))),Object.keys(values).map(k=>'alloc-'+k));
 if(a.form==='process')return produced(E.enqueue(state,'process',a.id,qty),['qty-'+a.id]);
 if(a.form==='target')return produced(E.setAutoTarget(state,a.id,Math.round(Number(values.target)*1000)),['target-'+a.id]);
 if(a.form==='rename')return result(E.renameArmour(state,Number(a.id),values.name));
 if(a.form==='trade')return result(E.trade(state,values.item,qty,event.submitter?.value!=='sell'));
});
document.addEventListener('change',event=>{
 const el=event.target;
 if(el.id==='research-filter'){researchFilter=el.value;render(true);}
 if(el.id==='warehouse-filter'){warehouseFilter=el.value;render(true);}
 if(el.id==='armour-select'){armourId=Number(el.value);preview=null;render(true);}
 if(el.matches?.('[data-slot-select]')){preview=Number(el.value)||null;render(true);}
 if(el.id==='market-material')marketQuote();
 if(el.id==='import-save')readImport(el.files?.[0]);
});
document.addEventListener('input',event=>{
 const el=event.target;
 if(el.id==='market-quantity')marketQuote();
 const f=el.closest('form[data-form="process"]');
 if(f&&el.name==='qty'){
  drafts[el.id]=el.value;refreshRecipe(f.dataset.id);
 }
 else if(el.closest('form[data-form="target"],form[data-form="allocation"]')){drafts[el.id]=el.value;refreshAllocation(el.closest('form[data-form="allocation"]'));}
});
// Two fingers zoom the map or the research tree, one finger scrolls them natively; a mouse can drag them.
let pinch=0,pinchAt=null,drag=null;
const PANES='#base-scroll,#tree-scroll';
const spread=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),between=t=>({x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
document.addEventListener('touchstart',event=>{const on=event.touches.length===2&&event.target.closest?.(PANES);pinch=on?spread(event.touches):0;pinchAt=on?between(event.touches):null;},{passive:true});
document.addEventListener('touchmove',event=>{
 if(!pinch||event.touches.length!==2)return;event.preventDefault();const now=spread(event.touches);
 if(page==='research'){const at=between(event.touches);zoomTree(now/pinch,pinchAt,at);pinch=now;pinchAt=at;}
 else if(Math.abs(now/pinch-1)>.02){zoomMap(now/pinch);pinch=now;}
},{passive:false});
document.addEventListener('touchend',()=>{pinch=0;},{passive:true});
document.addEventListener('scroll',event=>{if(event.target?.id==='branch-tabs')markTabs();},{capture:true,passive:true});
document.addEventListener('pointerdown',event=>{dragged=false;const el=event.pointerType==='mouse'&&event.button===0&&event.target.closest?.(PANES);drag=el?{el,x:event.clientX,y:event.clientY,left:el.scrollLeft,top:el.scrollTop}:null;});
document.addEventListener('pointermove',event=>{if(!drag)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.hypot(dx,dy)>5)dragged=true;if(dragged){drag.el.scrollLeft=drag.left-dx;drag.el.scrollTop=drag.top-dy;}});
document.addEventListener('pointerup',()=>{drag=null;});
window.addEventListener('resize',()=>{if(page==='hub'){readMap();applyMap();}if(page==='research'){applyTree();markTabs();}});
window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(id!==page&&navItems.some(([p])=>p===id&&id!=='pilot')){page=id;render(true);}});
window.addEventListener('pagehide',()=>{E.advance(state,Date.now());save();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){E.advance(state,Date.now());render(true);save();}else{E.advance(state,Date.now());save();}});
const initialPage=location.hash.slice(1);if(['hub','research','production','hangar','missions','warehouse'].includes(initialPage))page=initialPage;
render(true);save();setupOffline();
if(unreadable)toast(slot.protect?'Salvataggio precedente non leggibile: non è stato toccato, ma la nuova partita non viene salvata.':'Salvataggio precedente non leggibile: ne è stata conservata una copia, esportabile dalle Impostazioni.',true);
else if(state.now-previousNow>60000)toast('Progressione offline aggiornata: '+duration(state.now-previousNow)+'.');
setInterval(()=>{try{E.advance(state,Date.now());render();save();}catch(e){console.error(e);toast('Errore di simulazione. Ricarica il salvataggio.',true);}},1000);
