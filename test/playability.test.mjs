import test from 'node:test';
import assert from 'node:assert/strict';
import {trade,newGame,moveHero,gatherFood,endTurn,fightEncounter,retreatEncounter,buildStructure,recruitTroop,chooseHeroUpgrade,heroUpgradePoints,investigateSite} from '../src/game.mjs';

import {OBJECTIVE,TURN_LIMIT,RIVAL_GOAL} from '../src/rules.mjs';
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
function play(seed,rival,slow=false,lean=false,report={waits:0,trades:0},market=false){
 let state=newGame(seed,rival);
 const objective=OBJECTIVE;
 for(let turn=0;turn<TURN_LIMIT&&state.status==='playing';turn++){
  const before=state;
  if(state.settlement.buildings.farm===0)state=buildStructure(state,'farm');
  if(state.settlement.buildings.barracks===0)state=buildStructure(state,'barracks');
  {
   if(state.settlement.buildings.farm<2)state=buildStructure(state,'farm');
   if(state.settlement.buildings.lumberMill<(slow||lean?1:2))state=buildStructure(state,'lumberMill');
   if(state.resources.food>=8&&state.settlement.troops<2)state=recruitTroop(state);
   if(heroUpgradePoints(state)>0)state=chooseHeroUpgrade(state,!slow&&state.hero.upgrades.scout<(rival||lean?2:1)?'scout':'command');
  }
  while(state.hero.moves>0){
   {const next=investigateSite(state);if(next!==state){state=next;continue;}}
   if(state.resources.food<=6){
    const next=gatherFood(state);
    if(next!==state){state=next;continue;}
   }
   if(market&&state.seen.length>=objective.explored&&state.resources.food>=12){
    const type=state.resources.wood<objective.wood?'foodWood':state.resources.gold<objective.gold?'foodGold':null;
    const next=trade(state,type);
    if(next!==state){state=next;report.trades++;continue;}
   }
   const visibleClaims=new Set((state.rival??[]).filter(k=>state.seen.includes(k)));
   const counter=!slow&&visibleClaims.size?route(state,visibleClaims):[];
   if(state.seen.length>=objective.explored&&state.resources.wood>=objective.wood&&state.resources.gold>=objective.gold&&state.settlement.troops>=2)break;
   const targets=new Set(Object.keys(state.sites).filter(k=>state.seen.includes(k)&&!state.resolvedSites.includes(k)));
   const detour=!lean&&targets.size?route(state,targets):[];
   const path=counter.length?counter:detour.length?detour:route(state);
   if(!path.length)break;
   const next=moveHero(state,...path[0]);
   assert.notEqual(next,state);state=next;
   if(state.pendingEncounter)state=fightEncounter(state);
  }
  assert.notEqual(state,before,'completely idle turn');
  const productive=state.resources.wood>before.resources.wood||state.resources.gold>before.resources.gold||state.resolvedSites.length>before.resolvedSites.length||
   state.resolvedEncounters.length>before.resolvedEncounters.length||state.settlement!==before.settlement||
   state.rival?.length<before.rival?.length||state.resources.food>before.resources.food;
  if(before.seen.length>=objective.explored&&(before.resources.wood<objective.wood||before.resources.gold<objective.gold))
   if(!productive){
    report.waits++;
    assert.ok(lean&&!market,'waiting for resources on turn '+state.turn+' seed '+seed);
   }
  state=endTurn(state);
 }
 return state;
}
test('slow command-focused expansion can lose to time or rival pressure',()=>{
 const slow=[42,0,1,7,12345,4294967295].flatMap(seed=>[play(seed,false,true),play(seed,true,true)]);
 for(const state of slow){
  assert.ok(state.resources.food>0&&state.seen.length>150);
  assert.deepEqual(decodeSave(encodeSave(state)),state);
 }
 assert.ok(slow.some(s=>!s.rival&&s.status==='defeat'&&s.turn===TURN_LIMIT+1));
 assert.ok(slow.some(s=>s.rival?.length===RIVAL_GOAL&&s.status==='defeat'&&s.turn<=TURN_LIMIT));
 assert.ok(slow.some(s=>s.status==='victory'));
});
for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295])test('scenario '+seed+' rival='+rival+' can be won through legal actions',t=>{
 const state=play(seed,rival,false,true);
 assert.ok(state.turn-1>=35&&state.turn-1<=50,String(state.turn-1));
 assert.equal(state.status,'victory',JSON.stringify({turn:state.turn,resources:state.resources,seen:state.seen.length,hero:state.hero,settlement:state.settlement,rival:state.rival?.length}));
 t.diagnostic('Victory on turn '+(state.turn-1)+' · sites '+state.resolvedSites.length);
 assert.deepEqual(decodeSave(encodeSave(state)),state);
});
test('simultaneous rival expansion and completed objectives cannot be saved as a loss',()=>{
 const win=play(42,true,false,true);
 const data=JSON.parse(encodeSave(win));
 const s=data.state;
 assert.equal(s.status,'victory');
 assert.ok(s.turn<=TURN_LIMIT);
 s.turn=40;
 s.rival=win.map.flatMap((row,y)=>row.map((cell,x)=>cell==='water'?null:x+','+y))
  .filter(k=>k&&k!==s.hero.x+','+s.hero.y&&k!==s.settlement.x+','+s.settlement.y).slice(0,RIVAL_GOAL);
 assert.equal(decodeSave(JSON.stringify(data)).status,'victory');
 s.status='defeat';
 assert.throws(()=>decodeSave(JSON.stringify(data)));
 s.resources.food=0;
 assert.equal(decodeSave(JSON.stringify(data)).status,'defeat');
});
test('site-seeking development wins both modes without resource-only waits',t=>{
 const turns=[];
 for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  const state=play(seed,rival);
  assert.equal(state.status,'victory');
  assert.deepEqual(decodeSave(encodeSave(state)),state);
  turns.push(state.turn-1);
 }
 t.diagnostic('Site routes: '+turns.join(', '));
 assert.ok(turns.filter(n=>n>=35&&n<=50).length>=11);
});
test('neglecting food leads to defeat without modifying state',()=>{
 let state=newGame();
 for(let i=0;i<TURN_LIMIT&&state.status==='playing';i++)state=endTurn(state);
 assert.equal(state.status,'defeat');
 assert.equal(state.resources.food,0);
});

test('a no-building strategy cannot win fresh Classic or Rival worlds',()=>{
 for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  let s=newGame(seed,rival);
  for(let turn=0;turn<TURN_LIMIT&&s.status==='playing';turn++){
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


function economy(seed,rival,develop,defendAt){
   let s=newGame(seed,rival),early=null,resourceTurn=null,fullTurn=null,idle=0,goldOnly=0;
   const goal=OBJECTIVE;
   while(s.status==='playing'){
    const before=s;
    if(develop){
     if(s.settlement.buildings.farm<2)s=buildStructure(s,'farm');
     if(s.settlement.buildings.lumberMill<1)s=buildStructure(s,'lumberMill');
     if(s.settlement.buildings.barracks<1)s=buildStructure(s,'barracks');
     if(s.resources.food>=8&&s.settlement.troops<2)s=recruitTroop(s);
    }
    if(heroUpgradePoints(s)>0)s=chooseHeroUpgrade(s,s.hero.upgrades.scout<3?'scout':'command');
    while(s.hero.moves>0){
     if(s.resources.food<=7){const n=gatherFood(s);if(n!==s){s=n;continue;}}
     const claims=new Set((s.rival??[]).filter(k=>s.seen.includes(k))),counter=s.rival?.length>=defendAt&&claims.size?route(s,claims):[];
     const path=counter.length?counter:route(s);
     if(!path.length)break;
     s=moveHero(s,...path[0]);
     if(s.pendingEncounter)s=fightEncounter(s);
    }
    if(s===before){idle++;if(s.seen.length>=goal.explored&&s.resources.wood>=goal.wood&&s.resources.gold<goal.gold)goldOnly++;}
    s=endTurn(s);
    if(s.resources.food>0&&s.resources.wood>=60&&s.resources.gold>=30)early??=s.turn-1;
    if(s.status!=='defeat'&&s.resources.food>0&&s.resources.wood>=goal.wood&&s.resources.gold>=goal.gold){
     resourceTurn??=s.turn-1;
     if(s.seen.length>=goal.explored){fullTurn=s.turn-1;break;}
    }
   }
   assert.deepEqual(s.resolvedSites,[]);
   return {early,resourceTurn,fullTurn,idle,goldOnly,status:s.status,seen:s.seen.length,turn:s.turn};
}
test('chasing every claim can miss the exploration deadline even with sufficient resources',()=>{
 const overextended=economy(0,true,true,0);
 assert.equal(overextended.status,'defeat');
 assert.equal(overextended.turn,TURN_LIMIT+1);
 assert.ok(overextended.resourceTurn>0&&overextended.seen<OBJECTIVE.explored);
});
test('paired economic strategies reach resource goals faster with development, excluding site rewards and victory checks',t=>{
 for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  const results=[false,true].map(develop=>economy(seed,rival,develop,35));
  const [unbuilt,built]=results;
  assert.ok(built.early>0&&unbuilt.early>0);
  assert.ok(built.resourceTurn>0&&built.fullTurn>0);
  assert.equal(unbuilt.resourceTurn,null);
  assert.equal(unbuilt.fullTurn,null);
  assert.equal(unbuilt.status,'defeat');
  assert.ok(built.early<=unbuilt.early-3,JSON.stringify({seed,rival,unbuilt,built}));
  assert.ok(built.resourceTurn<=TURN_LIMIT-3);
  assert.ok(built.fullTurn<=TURN_LIMIT);
  assert.equal(built.idle,0);
  t.diagnostic(JSON.stringify({seed,rival,unbuilt,built}));
 }
});

test('market removes late resource waits on paired direct routes',t=>{
 let waits=0,saved=0,inRange=0;
 for(const rival of [false,true])for(const seed of [42,0,1,7,12345,4294967295]){
  const control={waits:0,trades:0},active={waits:0,trades:0};
  const baseline=play(seed,rival,false,true,control);
  const result=play(seed,rival,false,true,active,true);
  t.diagnostic(JSON.stringify({seed,rival,control,active,before:baseline.turn-1,after:result.turn-1}));
  assert.equal(result.status,'victory');
  assert.equal(active.waits,0);
  assert.ok(result.turn<=baseline.turn);
  assert.deepEqual(decodeSave(encodeSave(result)),result);
  if(result.turn-1>=35&&result.turn-1<=50)inRange++;
  waits+=control.waits;
  saved+=baseline.turn-result.turn;
 }
 assert.ok(inRange>=10);
 assert.equal(waits,5);
 assert.ok(saved>0);
});
