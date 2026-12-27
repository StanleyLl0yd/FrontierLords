import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,buildStructure,endTurn,marketOffer,trade} from '../src/game.mjs';
import {encodeSave,decodeSave} from '../src/save.mjs';

test('market requires both buildings, available actions and payment',()=>{
 const start=newGame();
 const farm=buildStructure(start,'farm');
 const mill=buildStructure(start,'lumberMill');
 const open=buildStructure(endTurn(farm),'lumberMill');
 for(const s of [start,farm,mill,{...open,hero:{...open.hero,moves:2}},
  {...open,status:'defeat'},{...open,status:'victory'},{...open,pendingEncounter:{}},
  {...open,resources:{...open.resources,food:5}}]){
  assert.equal(trade(s,'foodWood'),s);
 }
 assert.equal(trade(open,'woodGold'),open);
 assert.equal(trade(open,'constructor'),open);
 assert.equal(marketOffer(open,'foodGold').amount,2);
 const sold=trade(open,'foodWood');
 assert.deepEqual(sold.resources,{food:7,wood:3,gold:1});
 assert.deepEqual(open.resources,{food:13,wood:1,gold:1});
 assert.equal(sold.hero.moves,0);
 assert.equal(trade(sold,'foodGold'),sold);
 assert.deepEqual(decodeSave(encodeSave(sold)),sold);
});

test('second levels specialize exports independently in both modes',()=>{
 for(const rival of [false,true]){
  let s=newGame(42,rival);
  for(const type of ['farm','lumberMill','farm','lumberMill']){
   while(s.status==='playing'&&buildStructure(s,type)===s)s=endTurn(s);
   s=buildStructure(s,type);
   if(s.settlement.buildings.farm===2){
    assert.equal(marketOffer(s,'foodWood').amount,3);
    assert.equal(marketOffer(s,'woodGold').amount,s.settlement.buildings.lumberMill===2?5:3);
   }
  }
  s=endTurn(s);
  for(const [type,food,wood,gold] of [['foodGold',-6,0,3],['foodWood',-6,3,0],['woodGold',0,-6,5]]){
   const next=trade(s,type);
   assert.deepEqual(next.resources,{food:s.resources.food+food,wood:s.resources.wood+wood,gold:s.resources.gold+gold});
   assert.deepEqual(decodeSave(encodeSave(next)),next);
  }
 }
});
