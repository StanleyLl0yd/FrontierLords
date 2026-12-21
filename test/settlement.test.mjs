import test from 'node:test';
import assert from 'node:assert/strict';
import {createSettlement,build,recruit,settlementProduction,settlementUpkeep} from '../src/settlement.mjs';
const funds=()=>({food:20,wood:50,gold:50});
test('construction costs, caps, production and immutable inputs',()=>{
 for(const [type,wood,gold] of [['farm',5,2],['lumberMill',4,3],['barracks',8,5]]){
  const initial=createSettlement(),r=funds();
  Object.freeze(initial.buildings);Object.freeze(initial);Object.freeze(r);
  let result=build(initial,r,type);
  assert.equal(result.ok,true);
  assert.deepEqual(result.resources,{food:20,wood:50-wood,gold:50-gold});
  assert.equal(result.settlement.buildings[type],1);
  assert.equal(initial.buildings[type],0);
  for(let i=0;i<2;i++)result=build(result.settlement,result.resources,type);
  assert.equal(result.settlement.buildings[type],3);
  assert.equal(build(result.settlement,result.resources,type).ok,false);
  assert.equal(build(initial,{food:0,wood:wood-1,gold},type).ok,false);
  assert.equal(build(initial,{food:0,wood,gold:gold-1},type).ok,false);
 }
 const s={buildings:{farm:3,lumberMill:2,barracks:1},troops:3};
 assert.deepEqual(settlementProduction(s),{food:9,wood:6,gold:1});
 assert.deepEqual(settlementUpkeep(s),{food:6,wood:0,gold:0});
});
test('recruitment requires capacity and resources',()=>{
 const s=createSettlement(),r=funds();
 assert.equal(recruit(s,r).ok,false);
 let result=build(s,r,'barracks');
 for(let i=1;i<=3;i++){
  const previous=result;
  result=recruit(previous.settlement,previous.resources);
  assert.equal(result.ok,true);
  assert.equal(result.settlement.troops,i);
  assert.equal(result.resources.food,previous.resources.food-2);
  assert.equal(result.resources.gold,previous.resources.gold-2);
 }
 assert.equal(recruit(result.settlement,result.resources).ok,false);
 assert.equal(recruit(build(s,r,'barracks').settlement,{food:1,wood:0,gold:2}).ok,false);
});
test('invalid state and untrusted building names',()=>{
 const s=createSettlement(),r=funds();
 for(const type of ['__proto__','constructor','toString',null,{}]){
  const result=build(s,r,type);assert.equal(result.ok,false);
  assert.equal(result.settlement,s);assert.equal(result.resources,r);
 }
 for(const n of [-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1]){
  assert.throws(()=>build(s,{...r,wood:n},'farm'),RangeError);
  assert.throws(()=>settlementProduction({...s,troops:n}),RangeError);
 }
 assert.throws(()=>settlementUpkeep({...s,troops:1}),RangeError);
 assert.throws(()=>settlementProduction({...s,buildings:{...s.buildings,farm:4}}),RangeError);
});
