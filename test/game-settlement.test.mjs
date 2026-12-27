import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,buildStructure,recruitTroop,endTurn} from '../src/game.mjs';
test('baseline production unchanged and farm bonus counted once',()=>{
 const s=newGame(42,false,21,'balanced');
 assert.deepEqual(endTurn(s).resources,{food:11,wood:10,gold:5});
 const f=buildStructure(s,'farm');
 assert.deepEqual(f.resources,{food:12,wood:3,gold:2});
 assert.equal(f.settlement.buildings.farm,1);
 assert.equal(f.settlement.x,s.settlement.x);
 assert.equal(f.hero,s.hero);
 assert.equal(s.settlement.buildings.farm,0);
 assert.deepEqual(endTurn(f).resources,{food:13,wood:5,gold:3});
});
test('recruitment, upkeep and rejected orders',()=>{
 const s={...newGame(42,false,21,'balanced'),resources:{food:20,wood:20,gold:20}};
 assert.equal(recruitTroop(s),s);
 assert.equal(buildStructure(s,'constructor'),s);
 const b=buildStructure(s,'barracks');
 const r=recruitTroop(b);
 assert.equal(r.settlement.troops,1);
 assert.equal(r.hero,b.hero);
 assert.deepEqual(endTurn(r).resources,{food:16,wood:14,gold:14});
 const terminal={...r,status:'victory'};
 assert.equal(buildStructure(terminal,'farm'),terminal);
 assert.equal(recruitTroop(terminal),terminal);
});
