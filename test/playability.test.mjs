import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,gatherFood,endTurn,fightEncounter,retreatEncounter,buildStructure,recruitTroop,chooseHeroUpgrade,heroUpgradePoints} from '../src/game.mjs';

import {objectiveForProfile} from '../src/rules.mjs';
import {encounterAt} from '../src/combat.mjs';
import {encodeSave,decodeSave} from '../src/save.mjs';
const directions=[[1,0],[0,1],[-1,0],[0,-1]];
function route(state,target){
 const {x,y}=state.hero;
 const queue=[{x,y,path:[]}],visited=new Set([x+','+y]),seen=new Set(state.seen);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  if(p.path.length && (target?target.has(p.x+','+p.y):!seen.has(p.x+','+p.y)))return p.path;
  for(const [dx,dy] of directions){
   const nx=p.x+dx,ny=p.y+dy,k=nx+','+ny;
   if(visited.has(k)||state.map[ny]?.[nx]===undefined||state.map[ny][nx]==='water')continue;
   const encounter=encounterAt(state.seed,nx,ny,state.map.length);
   if(encounter&&!state.resolvedEncounters.includes(k)&&encounter.strength>2*(state.hero.level+state.settlement.troops)+state.hero.upgrades.command)continue;
   visited.add(k);queue.push({x:nx,y:ny,path:[...p.path,[dx,dy]]});
  }
 }
 return [];
}
for(const profile of [null,'clustered','balanced'])for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295])test('scenario '+seed+' rival='+rival+' profile='+profile+' can be won through legal actions',t=>{
 let state=newGame(seed,rival,21,profile);
 const objective=objectiveForProfile(21,profile);
 for(let turn=0;turn<60&&state.status==='playing';turn++){
  if(state.settlement.buildings.farm===0)state=buildStructure(state,'farm');
  if(state.settlement.buildings.barracks===0)state=buildStructure(state,'barracks');
  if(profile){
   if(state.settlement.buildings.farm<2)state=buildStructure(state,'farm');
   if(state.settlement.buildings.lumberMill===0)state=buildStructure(state,'lumberMill');
   if(state.resources.food>=8&&state.settlement.troops<2)state=recruitTroop(state);
   if(heroUpgradePoints(state)>0)state=chooseHeroUpgrade(state,state.hero.upgrades.scout<2?'scout':'command');
  }else if(state.resources.food>=8&&(!rival||state.settlement.troops<1))state=recruitTroop(state);
  while(state.hero.moves>0){
   if(state.resources.food<=6){
    const next=gatherFood(state);
    if(next!==state){state=next;continue;}
   }
   const visibleClaims=new Set((state.rival??[]).filter(k=>state.seen.includes(k)));
   const counter=visibleClaims.size?route(state,visibleClaims):[];
   if(state.seen.length>=objective.explored&&!counter.length&&(profile!=='balanced'||(state.hero.upgrades.command+state.hero.upgrades.scout>=objective.upgrades&&state.resources.gold>=objective.gold)))break;
   const path=counter.length?counter:route(state);
   if(!path.length)break;
   const next=moveHero(state,...path[0]);
   assert.notEqual(next,state);state=next;
   if(state.pendingEncounter)state=fightEncounter(state);
  }
  state=endTurn(state);
 }
 assert.equal(state.status,'victory',JSON.stringify({turn:state.turn,resources:state.resources,seen:state.seen.length,hero:state.hero,settlement:state.settlement,rival:state.rival?.length}));
 if(profile==='balanced')t.diagnostic('Victory on turn '+(state.turn-1));
 assert.deepEqual(decodeSave(encodeSave(state)),state);
});
test('neglecting food leads to defeat without modifying state',()=>{
 let state=newGame();
 for(let i=0;i<60&&state.status==='playing';i++)state=endTurn(state);
 assert.equal(state.status,'defeat');
 assert.equal(state.resources.food,0);
});

test('a no-building strategy cannot win fresh Classic or Rival worlds',()=>{
 for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  let s=newGame(seed,rival);
  for(let turn=0;turn<60&&s.status==='playing';turn++){
   if(heroUpgradePoints(s)>0)s=chooseHeroUpgrade(s,'scout');
   while(s.hero.moves>0){
    if(s.resources.food<=7){const n=gatherFood(s);if(n!==s){s=n;continue;}}
    const path=route(s);
    if(!path.length)break;
    s=moveHero(s,...path[0]);
    if(s.pendingEncounter)s=fightEncounter(s);
   }
   s=endTurn(s);
  }
  assert.equal(s.status,'defeat');
  assert.deepEqual(s.settlement.buildings,{farm:0,lumberMill:0,barracks:0});
  assert.equal(s.settlement.troops,0);
  assert.deepEqual(decodeSave(encodeSave(s)),s);
 }
});
