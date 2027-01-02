export const VERSION='0.10.0';
export const GDD_VERSION='0.209.0';
export const MAX_HUB=5;
export const grams=kg=>Math.round(kg*1000);
export const INITIAL={credits:3000,data:100,stock:{steel:100000,copper:30000,lithium:5000}};
export const MATERIALS={
 steel:{name:'Acciaio al carbonio',type:'Lega'}, copper:{name:'Rame raffinato',type:'Raffinato'}, lithium:{name:'Litio raffinato',type:'Raffinato'},
 ironOre:{name:'Ferro grezzo',type:'Grezzo',price:4,unlock:'MET-001'}, copperOre:{name:'Rame grezzo',type:'Grezzo',price:6,unlock:'MET-001'}, tinOre:{name:'Stagno grezzo',type:'Grezzo',price:8,unlock:'MET-001'},
 coal:{name:'Carbone',type:'Grezzo',price:2,unlock:'MET-001'}, silicaOre:{name:'Silice',type:'Grezzo',price:4,unlock:'MET-001'}, petroleum:{name:'Petrolio greggio',type:'Grezzo',price:6,unlock:'MET-001'}, lithiumOre:{name:'Litio grezzo',type:'Grezzo',price:12,unlock:'MET-001'},
 aluminumOre:{name:'Alluminio grezzo',type:'Grezzo',price:4,unlock:'MET-002'}, nickelOre:{name:'Nichel grezzo',type:'Grezzo',price:8,unlock:'MET-002'}, manganeseOre:{name:'Manganese grezzo',type:'Grezzo',price:6,unlock:'MET-002'}, cobaltOre:{name:'Cobalto grezzo',type:'Grezzo',price:10,unlock:'MET-002'},
 iron:{name:'Ferro raffinato',type:'Raffinato'}, tin:{name:'Stagno raffinato',type:'Raffinato'}, carbon:{name:'Carbonio',type:'Raffinato'}, silica:{name:'Silice purificata',type:'Raffinato'},
 aluminum:{name:'Alluminio raffinato',type:'Raffinato'}, nickel:{name:'Nichel raffinato',type:'Raffinato'}, manganese:{name:'Manganese raffinato',type:'Raffinato'}, cobalt:{name:'Cobalto raffinato',type:'Raffinato'},
 bronze:{name:'Bronzo',type:'Lega'}, dural:{name:'Duralluminio',type:'Lega'}, nickelSteel:{name:'Acciaio al nichel',type:'Lega'}
};
const b=(name,desc,hub,unlock,base,power,levels,initial=0)=>({name,desc,hub,unlock,base,power,levels,initial});
export const BUILDINGS={
 command:b('Centro di comando','Livello e infrastrutture dell’HUB.',1,null,[0,0,0],5,[1,2,3,4,5],1),
 power:b('Centrale energetica','Produzione elettrica infrastrutturale.',1,null,[600,30,10],0,[1,4],1),
 hangar:b('Hangar','Custodia e assemblaggio delle armature.',1,null,[300,15,5],5,[1,4],1),
 warehouse:b('Magazzino','Deposito condiviso di materiali e componenti.',1,null,[300,15,5],5,[1,4],1),
 assembly:b('Linea di assemblaggio','Fabbricazione dei componenti.',1,null,[500,20,10],10,[1,4],1),
 dataCenter:b('Centro dati','Due slot di ricerca per livello.',1,null,[500,15,12],10,[1,4],1),
 furnace:b('Altoforno','Raffinazione e produzione delle leghe.',2,'INF-030',[350,10,5],15,[2,5]),
 mine:b('Complesso minerario','Produzione di materie prime in tempo reale.',2,'INF-030',[350,10,5],0,[2]),
 structural:b('Officina strutturale','Ricerca di telai e strutture.',3,'INF-031',[450,15,5],10,[3]),
 maintenance:b('Officina di manutenzione','Due riparazioni simultanee per livello.',3,'INF-032',[400,15,5],10,[3]),
 energyLab:b('Laboratorio energetico','Ricerca di sistemi energetici.',4,'INF-033',[600,20,10],15,[4]),
 logistics:b('Centro logistico','Una spedizione automatica simultanea per livello.',4,'INF-034',[450,15,5],10,[4]),
 robotics:b('Laboratorio robotico','Ricerca degli attuatori.',5,'INF-035',[700,20,10],15,[5]),
 recycling:b('Centro di riciclaggio','Recupera i materiali dei componenti: 30% al livello 1, +5 punti per livello.',5,'INF-036',[450,15,5],10,[5])
};
export const HUB_UPGRADES={
 2:{research:'INF-001',credits:500,steel:15000,copper:5000,seconds:30},
 3:{research:'INF-002',credits:600,steel:12000,copper:5000,seconds:60},
 4:{research:'INF-003',credits:800,steel:18000,copper:7000,seconds:60},
 5:{research:'INF-004',credits:1200,steel:25000,copper:10000,seconds:60}
};
export const BUILD_OVERRIDES={'structural:1':[350,10,4],'energyLab:1':[450,15,6],'power:2':[450,15,6]};
export const DEPARTMENTS={
 metal:{name:'Metallifero',base:100,resources:['ironOre','copperOre','tinOre','aluminumOre','nickelOre','manganeseOre','cobaltOre'],curve:[100,110,120,130,135,140,160,180,200,220]},
 deep:{name:'Profondo',base:20,resources:[]},
 mineral:{name:'Mineralogico',base:30,resources:['coal','silicaOre']},
 energetic:{name:'Energetico',base:20,resources:['petroleum','lithiumOre']},
 exotic:{name:'Esotico',base:4,resources:[]},
 strategic:{name:'Strategico',base:15,resources:[]}
};
const r=(name,branch,gen,hub,building,prereqs=[],desc='',department=null)=>({name,branch,gen,hub,building,prereqs,desc,department});
export const RESEARCH={
 'INF-001':r('Industrializzazione di base','Infrastrutture',1,1,'command',[],'Sblocca HUB2.'),
 'INF-030':r('Infrastrutture metallurgiche','Infrastrutture',1,1,'command',[],'Sblocca Altoforno e Complesso minerario a HUB2.'),
 'INF-002':r('Espansione strutturale','Infrastrutture',1,2,'command',['MET-001'],'Sblocca HUB3.'),
 'INF-031':r('Infrastrutture strutturali','Infrastrutture',1,2,'command',['INF-030'],'Consente di costruire l’Officina strutturale.'),
 'INF-032':r('Infrastrutture manutentive','Infrastrutture',1,2,'command',['INF-030'],'Consente di costruire l’Officina di manutenzione.'),
 'INF-003':r('Autonomia energetica','Infrastrutture',1,3,'command',['STR-001'],'Sblocca HUB4.'),
 'INF-033':r('Infrastrutture energetiche','Infrastrutture',1,3,'command',['INF-031'],'Consente la costruzione del Laboratorio energetico.'),
 'INF-034':r('Infrastrutture logistiche','Infrastrutture',1,3,'command',['INF-031'],'Consente la costruzione del Centro logistico.'),
 'INF-004':r('Meccanizzazione','Infrastrutture',2,4,'command',['ENE-001'],'Sblocca HUB5.'),
 'INF-035':r('Infrastrutture robotiche','Infrastrutture',2,4,'command',['INF-033'],'Consente la costruzione del Laboratorio robotico.'),
 'INF-036':r('Recupero industriale','Infrastrutture',2,4,'command',['INF-032'],'Consente la costruzione del Centro di riciclaggio.'),
 'INF-048':r('Costruzione modulare','Infrastrutture',2,5,'command',['INF-031'],'−10% tempo delle costruzioni.'),
 'INF-055':r('Distribuzione elettrica di base','Infrastrutture',1,2,'command',[],'−5% consumo delle strutture.'),
 'INF-056':r('Generazione ottimizzata','Infrastrutture',2,4,'command',['INF-055'],'+10% capacità elettrica.'),
 'MET-001':r('Metallurgia di base','Metallurgia',1,2,'furnace',[],'Attiva le materie prime di base e la raffinazione I.'),
 'MET-011':r('Acciaio al carbonio','Metallurgia',1,2,'furnace',['MET-001'],'Sblocca la trasformazione dell’acciaio.'),
 'MET-012':r('Bronzo','Metallurgia',1,2,'furnace',['MET-001'],'Sblocca la trasformazione del bronzo.'),
 'MET-002':r('Raffinazione elettrolitica','Metallurgia',2,5,'furnace',['MET-001','MET-011','MET-012','ENE-001'],'Sblocca i minerali di generazione II.'),
 'MET-013':r('Duralluminio','Metallurgia',2,5,'furnace',['MET-002','MET-012'],'Sblocca il duralluminio.'),
 'MET-014':r('Acciaio al nichel','Metallurgia',2,5,'furnace',['MET-002','MET-011'],'Sblocca l’acciaio al nichel.'),
 'STR-001':r('Telaio convenzionale','Ingegneria strutturale',1,3,'structural',['MET-011'],'Sblocca i sette pezzi strutturali dell’armatura ordinaria.'),
 'ENE-001':r('Generatore elettrochimico','Energetica',1,4,'energyLab',['MET-011'],'Sblocca il Reattore elettrochimico dell’armatura ordinaria.'),
 'ENE-002':r('Conversione energetica','Energetica',1,4,'energyLab',['ENE-001'],'Ottimizzazione del reattore (statistiche armature future).'),
 'ENE-003':r('Regolazione della potenza','Energetica',1,4,'energyLab',['ENE-001'],'Ottimizzazione della generazione energetica.'),
 'ENE-031':r('Accumulo agli ioni di litio','Energetica',1,4,'energyLab',['ENE-001'],'Sblocca la Batteria al litio dell’armatura ordinaria.'),
 'ENE-051':r('Circuiti in rame','Energetica',1,4,'energyLab',['MET-001'],'Sblocca i Circuiti in rame dell’armatura ordinaria.'),
 'MEC-001':r('Attuatori elettromeccanici','Meccatronica',1,5,'robotics',['STR-001','ENE-001'],'Sblocca gli Attuatori elettromeccanici dell’armatura ordinaria.'),
 'IND-001':r('Escavazione meccanizzata','Ingegneria industriale',1,2,'mine',['MET-001'],'+10% produzione Metallifero.','metal'),
 'IND-101':r('Estrazione energetica di base','Ingegneria industriale',1,2,'mine',['MET-001'],'+15% produzione Energetico.','energetic')
};
export const RESEARCH_COST={1:{credits:100,data:10,seconds:30},2:{credits:250,data:20,seconds:60}};
const refine=(name,input,output,yieldRate,gen=1)=>({name,input,output,yieldRate,gen,kind:'refine',unlock:gen===1?'MET-001':'MET-002',secondsPerKg:gen===1?3:6,creditsPerKg:gen===1?.5:1});
const alloy=(name,output,ingredients,unlock,gen=1)=>({name,output,ingredients,unlock,gen,kind:'alloy',secondsPerKg:gen===1?6:9,creditsPerKg:gen===1?1:2});
export const RECIPES={
 iron:refine('Raffina ferro','ironOre','iron',.8),
 copper:refine('Raffina rame','copperOre','copper',.8),
 tin:refine('Raffina stagno','tinOre','tin',.8),
 carbon:refine('Raffina carbone','coal','carbon',.8),
 silica:refine('Purifica silice','silicaOre','silica',.8),
 lithium:refine('Raffina litio','lithiumOre','lithium',.5),
 aluminum:refine('Raffina alluminio','aluminumOre','aluminum',.7,2),
 nickel:refine('Raffina nichel','nickelOre','nickel',.7,2),
 manganese:refine('Raffina manganese','manganeseOre','manganese',.8,2),
 cobalt:refine('Raffina cobalto','cobaltOre','cobalt',.7,2),
 steel:alloy('Produci acciaio','steel',{iron:.95,carbon:.05},'MET-011'),
 bronze:alloy('Produci bronzo','bronze',{copper:.9,tin:.1},'MET-012'),
 dural:alloy('Produci duralluminio','dural',{aluminum:.9,copper:.1},'MET-013',2),
 nickelSteel:alloy('Produci acciaio al nichel','nickelSteel',{steel:.75,nickel:.2,manganese:.05},'MET-014',2)
};
// Armour components. Rudimentary pieces keep their original IDs: saved jobs refer to them.
export const STRUCTURAL=['frame','helmet','chest','armL','armR','legL','legR'];
export const SLOTS={frame:'Telaio',helmet:'Elmo',chest:'Pettorale',armL:'Braccio sinistro',armR:'Braccio destro',legL:'Gamba sinistra',legR:'Gamba destra',reactor:'Reattore',battery:'Batteria',actuators:'Attuatori',distribution:'Circuiti'};
const PROTOTYPE_CREDITS=500,PROTOTYPE_WEIGHT=68000;
const part=(slot,name,steel,copper,lithium,credits,pi,stats={})=>{const weight=grams(steel+copper+lithium);return {slot,name,materials:{steel:grams(steel),copper:grams(copper),lithium:grams(lithium)},credits,pi,weight,seconds:5,unlock:null,repairCredits:PROTOTYPE_CREDITS*weight/PROTOTYPE_WEIGHT,...stats};};
export const PROTOTYPE={
 frame:part('frame','Telaio rudimentale',12,0,0,50,140,{limit:80}),helmet:part('helmet','Elmo rudimentale',4,0,0,40,42),chest:part('chest','Pettorale rudimentale',10,0,0,60,112),
 armL:part('armL','Braccio sinistro rudimentale',5,0,0,40,56),armR:part('armR','Braccio destro rudimentale',5,0,0,40,56),legL:part('legL','Gamba sinistra rudimentale',7,0,0,50,77),legR:part('legR','Gamba destra rudimentale',7,0,0,50,77),
 reactor:part('reactor','Reattore rudimentale',3,2,0,55,70,{generation:6}),battery:part('battery','Batteria rudimentale',2,1,2,45,56,{capacity:30,discharge:10}),
 actuators:part('actuators','Attuatori rudimentali',3,2,0,40,70,{force:60,use:5,gather:10}),distribution:part('distribution','Distribuzione rudimentale',1,2,0,30,42,{transfer:15,loss:.2})
};
// Ordinary generation I. Structure: volume × 7.85 kg/L of carbon steel, 40 credits/L, 20 s/L. Internals: 15 credits/kg, 5 s/kg.
const shell=(slot,name,litres,pi,stats={})=>({slot,name,materials:{steel:grams(litres*7.85)},credits:Math.round(litres*40),pi,weight:grams(litres*7.85),seconds:Math.round(litres*20),unlock:'STR-001',repairCredits:litres*40,...stats});
const inner=(slot,name,kg,mix,pi,unlock,stats)=>({slot,name,materials:Object.fromEntries(Object.entries(mix).map(([id,q])=>[id,grams(kg*q)])),credits:kg*15,pi,weight:grams(kg),seconds:kg*5,unlock,repairCredits:kg*15,...stats});
export const ORDINARY={
 frame1:shell('frame','Telaio convenzionale',2,200,{limit:150}),helmet1:shell('helmet','Elmo ordinario',.6,60),chest1:shell('chest','Pettorale ordinario',1.6,160),
 armL1:shell('armL','Braccio sinistro ordinario',.8,80),armR1:shell('armR','Braccio destro ordinario',.8,80),legL1:shell('legL','Gamba sinistra ordinaria',1.1,110),legR1:shell('legR','Gamba destra ordinaria',1.1,110),
 reactor1:inner('reactor','Reattore elettrochimico',8,{steel:.6,copper:.3,lithium:.1},100,'ENE-001',{generation:10}),
 battery1:inner('battery','Batteria al litio',12,{steel:.3,copper:.2,lithium:.5},80,'ENE-031',{capacity:50,discharge:20}),
 actuators1:inner('actuators','Attuatori elettromeccanici',15,{steel:.6,copper:.4},100,'MEC-001',{force:100,use:5,gather:15}),
 distribution1:inner('distribution','Circuiti in rame',5,{copper:.9,silica:.1},60,'ENE-051',{transfer:30,loss:.15})
};
export const COMPONENTS={...PROTOTYPE,...ORDINARY};
export const HANGAR_SLOTS=5;
export const ARMOUR_INDEX=100; // Hardness and toughness of carbon steel.
export const COMBAT={ap:3,minHit:.05,maxHit:.95,critChance:.05,critFactor:1.5,cover:.2,aimed:.15,defence:.15,sight:6,wake:4,interactEnergy:2,
 punch:{share:.2,precision:.8,energy:2,heat:1},reactorHeat:.3,dissipation:5,heatCapacity:30,overheat:.8,emp:.75};
export const HIT_ZONES=[['chest',.3],['frame',.2],['armL',.12],['armR',.12],['legL',.1],['legR',.1],['helmet',.06]];
export const ZONE_SYSTEMS={chest:['reactor','battery'],frame:['actuators','distribution']};
export const ENEMY_ZONES={body:['Corpo',.6],weapon:['Arma',.2],motion:['Locomozione',.2]};
export const ENEMIES={
 scout:{name:'Drone ricognitore',mark:'R',hp:40,damage:10,penetration:10,precision:.7,range:3,cells:4,attacks:1,evasion:.1,protection:40},
 assault:{name:'Robot d’assalto',mark:'A',hp:100,damage:25,penetration:20,precision:.7,range:1,cells:2,attacks:2,evasion:0,protection:100},
 sentinel:{name:'Sentinella corazzata',mark:'S',hp:160,damage:20,penetration:30,precision:.65,range:5,cells:1,attacks:1,evasion:0,protection:150},
 emp:{name:'Drone EMP',mark:'E',hp:70,damage:15,penetration:10,precision:.7,range:4,cells:4,attacks:1,evasion:.1,protection:60}
};
export const ENEMY_SCALE={1:1,2:1.4};
export const ENCOUNTERS={1:[[['scout','scout'],.5],[['assault'],.3],[['assault','scout'],.2]],2:[[['scout','scout'],.2],[['assault','scout'],.35],[['sentinel'],.25],[['emp','scout'],.2]]};
export const MISSIONS={
 extraction:{name:'Vena superficiale',category:'Estrazione',goal:'Porta all’uscita almeno 10 kg di minerale.',bonus:'Analizza la sonda.',need:10000,credits:[250,450],data:[0,0],loot:[30,50],enemies:[[],['scout']]},
 science:{name:'Segnale anomalo',category:'Esplorazione scientifica',goal:'Analizza 3 anomalie e torna all’uscita.',bonus:'Raccogli il campione.',need:3,credits:[250,450],data:[75,150],loot:[6,10],enemies:[[],['scout']]},
 recovery:{name:'Deposito abbandonato',category:'Recupero tecnologico',goal:'Apri 2 contenitori e torna all’uscita.',bonus:'Apri il terzo contenitore.',need:2,credits:[375,675],data:[25,50],loot:[18,30],enemies:[['scout'],['scout']]},
 combat:{name:'Zona ostile',category:'Combattimento',goal:'Neutralizza tutti i nemici.',bonus:'Vinci senza pezzi strutturali a zero.',credits:[750,1350],data:[0,0],loot:[9,15]}
};
// Science has no approved thresholds yet: it stays closed.
export const EXPEDITION={minutes:[5,7],share:.6,failShare:.25,minFit:.6,wear:{great:.01,good:.02,risky:.05,failed:.15},
 need:{extraction:{gather:[10,16]},recovery:{recovery:[.4,.45]},combat:{damage:[30,42],hp:[250,350]}}};
export const MISSION_HUB={1:1,2:4};
export const MAP_SIZE=10;
export const DEPOSIT=10000,GATHER_STEP=5000;
export const SIDE_BONUS=.2,RETREAT_SHARE=.5,BARE_RECOVERY=.4;
export const ORE_ODDS=[['ironOre',.35],['copperOre',.25],['coal',.15],['silicaOre',.1],['lithiumOre',.1],['tinOre',.05]];
export const LOOT_MIX={science:{silicaOre:.5,lithiumOre:.3,copperOre:.2},recovery:{steel:.5,copper:.3,bronze:.2},combat:{steel:.7,copper:.3}};
export const FOUND_PARTS=[['helmet1'],['armL1','armR1'],['distribution1']];
export const FOUND_CHANCE=[.3,.35];
export const REWARDS={
 mine:{name:'Prima produzione mineraria',credits:700,data:15,stock:{}},
 hub3:{name:'HUB3 raggiunto',credits:1900,data:20,stock:{ironOre:25000,copperOre:10000}},
 hub4:{name:'HUB4 raggiunto',credits:1900,data:15,stock:{ironOre:30000,copperOre:10000}}
};
export const STORAGE_CAPACITY=[0,4000000,6000000,9000000,12000000,16000000,20000000,25000000,35000000,45000000,60000000];
export const MARKET_STARTER=['steel','copper','lithium'];
