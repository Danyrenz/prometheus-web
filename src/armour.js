// Armour configuration: pieces, effective statistics and deployment limits. Weights are in grams, limits in kg.
import {COMPONENTS,SLOTS,STRUCTURAL} from './data.js';
export const itemOf=(s,uid)=>s.items.find(i=>i.uid===uid);
export const armourOf=(s,uid)=>s.armours.find(a=>a.uid===uid);
export const holderOf=(s,uid)=>s.armours.find(a=>Object.values(a.parts).includes(uid));
export const piecesOf=(s,armour)=>Object.fromEntries(Object.keys(SLOTS).map(slot=>[slot,itemOf(s,armour.parts[slot])]));
export function efficiency(item){
 const p=item.hp/COMPONENTS[item.model].pi;
 return p>.75?1:p>.5?.85:p>.25?.65:p>0?.4:0;
}
export function armourStats(pieces){
 const of=slot=>COMPONENTS[pieces[slot].model],eff=slot=>efficiency(pieces[slot]);
 const weight=Object.values(pieces).reduce((n,i)=>n+COMPONENTS[i.model].weight,0)/1000;
 const force=of('actuators').force*eff('actuators'),frameLimit=of('frame').limit*eff('frame'),motorLimit=force*1.5,limit=Math.min(frameLimit,motorLimit);
 const generation=of('reactor').generation*eff('reactor'),capacity=of('battery').capacity*eff('battery'),discharge=of('battery').discharge*eff('battery');
 const transfer=of('distribution').transfer*eff('distribution'),loss=of('distribution').loss;
 const total=key=>STRUCTURAL.reduce((n,slot)=>n+(key==='hp'?pieces[slot].hp:of(slot).pi),0);
 return {weight,force,frameLimit,motorLimit,load:Math.max(0,Math.round((limit-weight)*1000)/1000),gather:of('actuators').gather,use:of('actuators').use,
 generation,capacity,discharge,transfer,loss,hp:total('hp'),pi:total('pi'),
 energyFull:Math.min(generation+Math.min(capacity,discharge),transfer)*(1-loss),energyEmpty:Math.min(generation,transfer)*(1-loss),overweight:weight>limit+1e-9};
}
export function cellsPerAction(pieces,stats,cargo=0){
 const legs=['legL','legR'].filter(slot=>pieces[slot].hp>0).length;
 if(!legs||!stats.force)return 0;
 const ratio=stats.motorLimit/(stats.weight+cargo/1000)+1e-9,cells=ratio>=3?4:ratio>=2?3:ratio>=1.1?2:1;
 return legs===2?cells:Math.ceil(cells/2);
}
export const moveEnergy=(stats,cargo=0)=>stats.use*(stats.weight+cargo/1000)/100;
export function disabledBy(pieces,combat){
 const out=slot=>pieces[slot].hp<=0;
 for(const slot of ['frame','distribution','actuators'])if(out(slot))return COMPONENTS[pieces[slot].model].name+' fuori uso';
 if(combat&&out('armL')&&out('armR'))return 'Entrambe le braccia fuori uso';
 if(!combat&&out('legL')&&out('legR'))return 'Entrambe le gambe fuori uso';
 return '';
}
// An armour on a mission or on an expedition cannot be used, repaired or changed.
export function awayReason(s,armour){
 if(s.expeditions.some(x=>x.armour===armour.uid))return 'Armatura in spedizione.';
 return s.mission?.status==='active'&&s.mission.armour===armour.uid?'Armatura in missione.':'';
}
