import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,endTurn,investigateSite,fightEncounter,retreatEncounter} from '../src/game.mjs';
import {encounterAt} from '../src/combat.mjs';
import {availableSite,createSites,SITE_REWARDS} from '../src/sites.mjs';
import {isPlayableMap} from '../src/map.mjs';
import {levelForExperience} from '../src/rules.mjs';
import {encodeSave,decodeSave} from '../src/save.mjs';
import {settlementProduction} from '../src/settlement.mjs';

const key=(x,y)=>x+','+y;
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const round=s=>{assert.deepEqual(decodeSave(encodeSave(s)),s);return s;};
const revealAll=s=>s.map.flatMap((row,y)=>row.map((_,x)=>key(x,y)));
function fixture(kind){
 const s=newGame(42),[coordinate]=Object.entries(s.sites).find(([,type])=>type===kind),[x,y]=coordinate.split(',').map(Number);
 const [dx,dy]=directions.find(([dx,dy])=>s.map[y-dy]?.[x-dx]&&s.map[y-dy][x-dx]!=='water');
 const fromX=x-dx,fromY=y-dy,from=key(fromX,fromY),previous=encounterAt(s.seed,fromX,fromY,s.map.length);
 const start={...s,hero:{...s.hero,x:fromX,y:fromY,experience:previous?.experience??0,level:levelForExperience(previous?.experience??0)},
  settlement:{...s.settlement,buildings:{farm:1,lumberMill:1,barracks:2},troops:6},
  seen:revealAll(s),resolvedEncounters:previous?[from]:[]};
 return {start:round(start),dx,dy,coordinate};
}
test('new sites are deterministic, distinct, reachable and outside the initial reveal',()=>{
 for(let seed=0;seed<256;seed++){
  const s=newGame(seed),sites=s.sites;
  assert.deepEqual(sites,createSites(s.map,seed));
  if(isPlayableMap(s.map))for(const kind of Object.keys(SITE_REWARDS))assert.ok(Object.values(sites).includes(kind),'seed '+seed+' '+kind);
  const c=s.hero.x,queue=[[c,c]],reach=new Set([key(c,c)]);
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of directions){
   const x=queue[i][0]+dx,y=queue[i][1]+dy,k=key(x,y);
   if(s.map[y]?.[x]&&s.map[y][x]!=='water'&&!reach.has(k)){reach.add(k);queue.push([x,y]);}
  }
  for(const [k,kind] of Object.entries(sites)){
   const [x,y]=k.split(',').map(Number);
   assert.ok(reach.has(k));assert.ok(!s.seen.includes(k));
   assert.equal(!!encounterAt(seed,x,y,s.map.length),kind==='cave');
  }
  for(const kind of Object.keys(SITE_REWARDS))assert.ok(Object.values(sites).filter(k=>k===kind).length<=3);
 }
});
test('each site consumes one action, rewards once, persists, and caves require combat',()=>{
 for(const kind of Object.keys(SITE_REWARDS)){
  const {start,dx,dy,coordinate}=fixture(kind);
  let s=round(moveHero(start,dx,dy));
  assert.equal(availableSite(s),kind);
  if(kind==='cave'){
   assert.ok(s.pendingEncounter);assert.equal(investigateSite(s),s);
   const retreat=round(retreatEncounter(s));assert.equal(retreat.hero.moves,0);assert.equal(investigateSite(retreat),retreat);
   s=round(moveHero(endTurn(retreat),dx,dy));assert.ok(s.pendingEncounter);
   s=round(fightEncounter(s));assert.equal(s.status,'playing');
  }else assert.equal(s.pendingEncounter,null);
  const salvaged=round(investigateSite(s,'salvage'));
  assert.equal(salvaged.resources.wood,s.resources.wood+10);
  assert.equal(salvaged.resources.gold,s.resources.gold);
  assert.equal(salvaged.hero.experience,s.hero.experience);
  assert.equal(salvaged.hero.moves,s.hero.moves-1);
  assert.equal(investigateSite(salvaged),salvaged);
  assert.equal(investigateSite(s,'invalid'),s);
  const forged=JSON.parse(encodeSave(salvaged));forged.state.resolvedSites=[];
  assert.throws(()=>decodeSave(JSON.stringify(forged)));
  const reward=SITE_REWARDS[kind],next=round(investigateSite(s));
  assert.notEqual(next,s);
  assert.equal(next.hero.moves,s.hero.moves-1);assert.equal(next.hero.experience,s.hero.experience+reward.experience);
  assert.equal(next.hero.level,levelForExperience(next.hero.experience));
  assert.equal(next.resources.gold,s.resources.gold+reward.gold);assert.equal(next.resources.wood,s.resources.wood+reward.wood);
  assert.deepEqual(next.resolvedSites,[coordinate]);assert.deepEqual(s.resolvedSites,[]);
  assert.equal(investigateSite(next,'salvage'),next);assert.equal(availableSite(next),null);assert.equal(investigateSite(next),next);
  assert.equal(investigateSite({...s,hero:{...s.hero,moves:0}}).hero.moves,0);
  assert.equal(investigateSite({...s,status:'defeat'}).status,'defeat');
 }
});
test('save rejects forged site lists, guards, experience and generated site changes',()=>{
 const {start,dx,dy,coordinate}=fixture('ruin'),s=round(moveHero(start,dx,dy)),done=round(investigateSite(s));
 const base=JSON.parse(encodeSave(done));
 for(const mutate of [a=>a.state.resolvedSites.push(coordinate),a=>a.state.resolvedSites.push('10,10'),a=>a.state.resolvedSites=[],a=>a.state.hero.experience++,a=>a.state.sites={},a=>delete a.state.resolvedSites,a=>a.version=8]){
  const a=structuredClone(base);mutate(a);assert.throws(()=>decodeSave(JSON.stringify(a)),mutate.toString());
 }
 const fog=newGame(42),hidden=Object.keys(fog.sites)[0];
 const a=JSON.parse(encodeSave(fog));a.state.resolvedSites=[hidden];assert.throws(()=>decodeSave(JSON.stringify(a)));
 const {start:cave,dx:cx,dy:cy,coordinate:ck}=fixture('cave');
 const guarded=JSON.parse(encodeSave(moveHero(cave,cx,cy)));guarded.state.resolvedSites=[ck];
 assert.throws(()=>decodeSave(JSON.stringify(guarded)));
 assert.throws(()=>encodeSave({...s,sites:{...s.sites,[coordinate]:'mine'}}));
});
test('new-world production depends on every building level',()=>{
 {
  const s=newGame(42);
  for(const type of ['farm','lumberMill','barracks']){
   const settlement={...s.settlement,buildings:{...s.settlement.buildings,[type]:2}};
   assert.equal(settlementProduction(settlement).gold,3);
   const next=round(endTurn({...s,settlement}));
   assert.equal(next.resources.gold,s.resources.gold+(3));
  }

 }
});
