import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,endTurn,gatherFood} from '../src/game.mjs';

test('initial state is deterministic and movement reveals fog',()=>{
 const s=newGame(42), n=moveHero(s,1,0);
 assert.deepEqual(s,newGame(42));
 assert.equal(n.hero.x,11);
 assert.equal(n.hero.moves,1);
 assert.equal(moveHero({...s,hero:{...s.hero,moves:1}},1,0).hero.moves,0);
 assert.equal(moveHero(n,-1,0).hero.moves,0);
 assert.ok(n.seen.length>s.seen.length);
 assert.equal(s.hero.x,10);
 assert.equal(moveHero(s,1,1),s);
 assert.equal(moveHero(s,NaN,0),s);
});
test('movement budget, gathering and production',()=>{
 const s=newGame(), g=gatherFood(s);
 assert.equal(g.resources.food,15);
 assert.equal(g.hero.moves,2);
 const exhausted=gatherFood(gatherFood(g));
 assert.equal(gatherFood(exhausted),exhausted);
 const n=endTurn(exhausted);
 assert.equal(n.turn,2);
 assert.equal(n.hero.moves,3);
 assert.deepEqual(n.resources,{food:20,wood:10,gold:5});
});
test('defeat and victory stop actions',()=>{
 const s=newGame(42);
 const lost=endTurn({...s,resources:{...s.resources,food:1}});
 assert.equal(lost.status,'defeat');
 assert.equal(moveHero(lost,1,0),lost);
 assert.equal(endTurn(lost),lost);

 assert.equal(endTurn({...s,turn:50}).status,'defeat');
});

test('new frontier requires settlement, troops and allocated hero upgrades',()=>{
 const state=newGame();
 const rich={...state,seen:Array.from({length:225},(_,i)=>String(i)),resources:{food:20,wood:130,gold:180}};
 assert.equal(endTurn(rich).status,'playing');
 const buildings={farm:1,lumberMill:1,barracks:1};
 const developed={...rich,settlement:{...rich.settlement,buildings,troops:2},hero:{...rich.hero,level:3,upgrades:{command:1,scout:1}}};
 const won=endTurn(developed);
 assert.equal(won.status,'victory');
 assert.equal(gatherFood(won),won);
 assert.equal(endTurn({...developed,settlement:{...developed.settlement,troops:1}}).status,'playing');
 assert.equal(endTurn({...developed,hero:{...developed.hero,upgrades:{command:1,scout:0}}}).status,'playing');
});
