import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,endTurn,moveHero,buildStructure,gatherFood,RIVAL_GOAL,fightEncounter,retreatEncounter} from '../src/game.mjs';
import {encodeSave,decodeSave} from '../src/save.mjs';
import {translate} from '../public/i18n.mjs';

test('classic saves remain byte-compatible and rival saves use separate version',()=>{
 const classic=newGame(42,false,11),data=encodeSave(classic);
 assert.equal(JSON.parse(data).version,1);
 assert.deepEqual(decodeSave(data),classic);
 const rival=newGame(42,true,11),raw=encodeSave(rival);
 assert.equal(JSON.parse(raw).version,3);
 assert.deepEqual(decodeSave(raw),rival);
 assert.equal(Object.hasOwn(decodeSave(data),'rival'),false);
});
test('rival expands deterministically into unexplored non-water territory and can win',()=>{
 let a=buildStructure(newGame(42,true),'farm'),b=structuredClone(a);
 for(let i=0;i<60&&a.status==='playing';i++){
  const previous=a;
  a=endTurn(a);b=endTurn(b);
  assert.deepEqual(a,b);
  assert.ok(a.rival.length<=previous.rival.length+(previous.turn>=16?2:1));
  for(const k of a.rival){
   const [x,y]=k.split(',').map(Number);
   assert.notEqual(a.map[y][x],'terrain.water');assert.ok(!a.seen.includes(k));
  }
  assert.deepEqual(decodeSave(encodeSave(a)),a);
  if(a.status==='playing'&&a.resources.food<5){a=gatherFood(a);b=gatherFood(b);}
 }
 assert.equal(a.status,'defeat');
 assert.equal(a.rival.length,RIVAL_GOAL);
 assert.ok(a.resources.food>0);
 assert.equal(endTurn(a),a);
});
test('reclaiming territory requires actually entering and resolving an encounter',()=>{
 let state=newGame(42,true,11);
 // Use a legal adjacent tile as a controlled rival test fixture.
 state={...state,turn:5,rival:['4,5']};
 const next=moveHero(state,-1,0);
 assert.notEqual(next,state);
 assert.deepEqual(state.rival,['4,5']);
 if(next.pendingEncounter){
  assert.deepEqual(next.rival,['4,5']);
  assert.deepEqual(retreatEncounter(next).rival,['4,5']);
  const won=fightEncounter(next);
  if(won.status==='playing')assert.deepEqual(won.rival,[]);
 }else assert.deepEqual(next.rival,[]);
 assert.deepEqual(decodeSave(encodeSave(next)),next);
});
test('rival save rejects invalid claims and unsupported versions',()=>{
 const base=JSON.parse(encodeSave(endTurn(newGame(42,true))));
 for(const mutate of [s=>s.version=1,s=>s.version=4,s=>s.state.rival=['10,10'],s=>s.state.rival=['0,0','1,0'],s=>s.state.rival=['21,1'],s=>s.state.rival=null,s=>s.state.status='defeat']){
  const copy=structuredClone(base);mutate(copy);assert.throws(()=>decodeSave(JSON.stringify(copy)));
 }
});
test('localization preserves template values, handles unsupported languages and translates terrain',()=>{
 assert.equal(translate('ru','building.level',2,3),'Уровень 2 / 3');
 assert.equal(translate('en','building.level',2,3),'Level 2 / 3');
 assert.equal(translate('ru','terrain.water'),'вода');
 assert.equal(translate('fr','terrain.water'),'water');
});

test('v2 rival saves migrate unchanged while v2 keeps its historical claim limit',()=>{
 let state=buildStructure(newGame(42,true,11),'farm');
 while(state.turn<8)state=endTurn(state);
 const legacy=JSON.parse(encodeSave(state));legacy.version=2;
 assert.deepEqual(decodeSave(JSON.stringify(legacy)),state);
 assert.equal(JSON.parse(encodeSave(decodeSave(JSON.stringify(legacy)))).version,3);
 const accelerated=endTurn(state);
 assert.equal(accelerated.rival.length,state.rival.length+2);
 const modern=JSON.parse(encodeSave(accelerated));
 assert.deepEqual(decodeSave(JSON.stringify(modern)),accelerated);
 modern.version=2;
 assert.throws(()=>decodeSave(JSON.stringify(modern)));
});
test('surrounded rival starts a new frontier at the edge',()=>{
 let state=endTurn(buildStructure(newGame(42,true),'farm'));
 const [x,y]=state.rival[0].split(',').map(Number);
 const blocked=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>state.map[b]?.[a]).map(([a,b])=>a+','+b);
 state={...state,seen:[...new Set([...state.seen,...blocked])]};
 const next=endTurn(state);
 assert.equal(next.rival.length,2);
 const [a,b]=next.rival[1].split(',').map(Number);
 assert.ok(a===0||b===0||a===20||b===20);
 assert.ok(!state.seen.includes(next.rival[1]));
});
