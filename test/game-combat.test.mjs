import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,endTurn,gatherFood,buildStructure,recruitTroop,fightEncounter,retreatEncounter} from '../src/game.mjs';
function fixture(troops=3,strength=8){
 const s=newGame();
 return {...s,hero:{...s.hero,x:7,y:5,moves:0},settlement:{...s.settlement,troops},pendingEncounter:{x:7,y:5,fromX:6,fromY:5,strength,rewardGold:4,experience:5}};
}
test('pending encounter blocks orders',()=>{
 const s=fixture();
 for(const next of [moveHero(s,1,0),endTurn(s),gatherFood(s),buildStructure(s,'farm'),recruitTroop(s)])assert.equal(next,s);
});
test('victory deducts losses and awards experience once',()=>{
 const s=fixture(),before=JSON.stringify(s),n=fightEncounter(s);
 assert.equal(n.settlement.troops,1);assert.equal(n.hero.level,2);assert.equal(n.hero.experience,5);
 assert.equal(n.resources.gold,s.resources.gold+4);assert.deepEqual(n.resolvedEncounters,['7,5']);
 assert.equal(n.pendingEncounter,null);assert.equal(fightEncounter(n),n);assert.equal(JSON.stringify(s),before);
});
test('defeat deducts losses without reward',()=>{
 const s=fixture(1),n=fightEncounter(s);
 assert.equal(n.status,'defeat');assert.equal(n.settlement.troops,0);assert.equal(n.resources.gold,s.resources.gold);
});
test('retreat preserves spent action and grants no rewards',()=>{
 const s=fixture(),n=retreatEncounter(s);
 assert.equal(n.hero.x,6);assert.equal(n.hero.moves,0);assert.equal(n.pendingEncounter,null);
 assert.equal(n.resources,s.resources);assert.equal(n.resolvedEncounters,s.resolvedEncounters);
});
