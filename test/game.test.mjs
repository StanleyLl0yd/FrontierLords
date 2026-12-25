import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,endTurn,gatherFood} from '../src/game.mjs';

test('initial state is deterministic and movement reveals fog',()=>{
 const s=newGame(42), n=moveHero(s,1,0);
 assert.deepEqual(s,newGame(42));
 assert.equal(n.hero.x,11);
 assert.equal(n.hero.moves,2);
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
 const s=newGame();
 const lost=endTurn({...s,resources:{...s.resources,food:1}});
 assert.equal(lost.status,'defeat');
 assert.equal(moveHero(lost,1,0),lost);
 assert.equal(endTurn(lost),lost);
 const won=endTurn({...s,seen:Array.from({length:120},(_,i)=>String(i)),resources:{food:5,wood:40,gold:20}});
 assert.equal(won.status,'victory');
 assert.equal(gatherFood(won),won);
 assert.equal(endTurn({...s,turn:60}).status,'defeat');
});
