import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,gatherFood,endTurn,fightEncounter,retreatEncounter,buildStructure,recruitTroop,chooseHeroUpgrade,heroUpgradePoints,investigateSite} from '../src/game.mjs';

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
for(const profile of [null,'clustered','balanced','living'])for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295])test('scenario '+seed+' rival='+rival+' profile='+profile+' can be won through legal actions',t=>{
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
   if(profile==='living'){const next=investigateSite(state);if(next!==state){state=next;continue;}}
   if(state.resources.food<=6){
    const next=gatherFood(state);
    if(next!==state){state=next;continue;}
   }
   const visibleClaims=new Set((state.rival??[]).filter(k=>state.seen.includes(k)));
   const counter=visibleClaims.size?route(state,visibleClaims):[];
   if(state.seen.length>=objective.explored&&!counter.length&&(!objective.upgrades||(state.hero.upgrades.command+state.hero.upgrades.scout>=objective.upgrades&&state.resources.gold>=objective.gold)))break;
   const path=counter.length?counter:route(state);
   if(!path.length)break;
   const next=moveHero(state,...path[0]);
   assert.notEqual(next,state);state=next;
   if(state.pendingEncounter)state=fightEncounter(state);
  }
  state=endTurn(state);
 }
 assert.equal(state.status,'victory',JSON.stringify({turn:state.turn,resources:state.resources,seen:state.seen.length,hero:state.hero,settlement:state.settlement,rival:state.rival?.length}));
 if(objective.upgrades)t.diagnostic('Victory on turn '+(state.turn-1)+(profile==='living'?' · sites '+state.resolvedSites.length:''));
 assert.deepEqual(decodeSave(encodeSave(state)),state);
});
test('neglecting food leads to defeat without modifying state',()=>{
 let state=newGame();
 for(let i=0;i<60&&state.status==='playing';i++)state=endTurn(state);
 assert.equal(state.status,'defeat');
 assert.equal(state.resources.food,0);
});

test('a no-building strategy cannot win fresh Classic or Rival worlds',()=>{
 for(const profile of ['balanced','living'])for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  let s=newGame(seed,rival,21,profile);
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


test('paired economic strategies reach the resource goals faster with development, independent of site rewards and victory checks',t=>{
 for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  const results=[];
  for(const develop of [false,true]){
   let s=newGame(seed,rival),resourceTurn=null,fullTurn=null,idle=0,goldOnly=0;
   const goal=objectiveForProfile(21,s.profile);
   while(s.status==='playing'){
    const before=s;
    if(develop){
     if(s.settlement.buildings.farm<2)s=buildStructure(s,'farm');
     if(s.settlement.buildings.lumberMill<1)s=buildStructure(s,'lumberMill');
     if(s.settlement.buildings.barracks<1)s=buildStructure(s,'barracks');
     if(s.resources.food>=8&&s.settlement.troops<2)s=recruitTroop(s);
    }
    if(heroUpgradePoints(s)>0)s=chooseHeroUpgrade(s,s.hero.upgrades.scout<2?'scout':'command');
    while(s.hero.moves>0){
     if(s.resources.food<=7){const n=gatherFood(s);if(n!==s){s=n;continue;}}
     const claims=new Set((s.rival??[]).filter(k=>s.seen.includes(k))),counter=claims.size?route(s,claims):[];
     const path=counter.length?counter:route(s);
     if(!path.length)break;
     s=moveHero(s,...path[0]);
     if(s.pendingEncounter)s=fightEncounter(s);
    }
    if(s===before){idle++;if(s.seen.length>=goal.explored&&s.resources.wood>=goal.wood&&s.resources.gold<goal.gold)goldOnly++;}
    s=endTurn(s);
    if(s.status!=='defeat'&&s.resources.food>0&&s.resources.wood>=goal.wood&&s.resources.gold>=goal.gold){
     resourceTurn??=s.turn-1;
     if(s.seen.length>=goal.explored){fullTurn=s.turn-1;break;}
    }
   }
   assert.notEqual(resourceTurn,null);
   assert.notEqual(fullTurn,null);
   assert.deepEqual(s.resolvedSites,[]);
   results.push({resourceTurn,fullTurn,idle,goldOnly});
  }
  const [unbuilt,built]=results;
  assert.ok(built.resourceTurn<=unbuilt.resourceTurn-3,JSON.stringify({seed,rival,unbuilt,built}));
  assert.ok(built.fullTurn<unbuilt.fullTurn);
  t.diagnostic(JSON.stringify({seed,rival,unbuilt,built}));
 }
});
