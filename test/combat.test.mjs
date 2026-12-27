import test from 'node:test';
import assert from 'node:assert/strict';
import {encounterAt,resolveCombat} from '../src/combat.mjs';
test('all 350 combat combinations',()=>{
 for(let troops=0;troops<=9;troops++)for(let level=1;level<=5;level++)for(let enemyStrength=2;enemyStrength<=8;enemyStrength++){
  const input=Object.freeze({troops,level,enemyStrength});
  const playerStrength=2*(level+troops),victory=playerStrength>=enemyStrength;
  assert.deepEqual(resolveCombat(input),{playerStrength,victory,troopLosses:Math.min(troops,victory?Math.floor(enemyStrength/4):Math.ceil(enemyStrength/3))});
 }
});
test('deterministic encounters, safe zone, bounds and distribution',()=>{
 let count=0,total=0;
 for(let seed=0;seed<256;seed++)for(let y=0;y<21;y++)for(let x=0;x<21;x++){
  const e=encounterAt(seed,x,y);
  assert.deepEqual(e,encounterAt(seed,x,y));
  if(x>=9&&x<=11&&y>=9&&y<=11){assert.equal(e,null);continue;}
  total++;
  if(e){count++;for(const [v,min,max] of [[e.strength,2,8],[e.rewardGold,2,5],[e.experience,2,5]])assert.ok(Number.isInteger(v)&&v>=min&&v<=max);}
 }
 assert.ok(count/total>0.13&&count/total<0.17);
});
test('invalid inputs rejected',()=>{
 for(const n of [-1,NaN,Infinity,0.5,'1',undefined]){
  assert.throws(()=>encounterAt(n,0,0),RangeError);
  assert.throws(()=>encounterAt(0,n,0),RangeError);
  assert.throws(()=>resolveCombat({troops:n,level:1,enemyStrength:2}),RangeError);
 }
 assert.throws(()=>encounterAt(2**32,0,0),RangeError);
 assert.throws(()=>encounterAt(0,0,21),RangeError);
 for(const input of [null,{}, {troops:10,level:1,enemyStrength:2},{troops:0,level:6,enemyStrength:2},{troops:0,level:1,enemyStrength:9}])assert.throws(()=>resolveCombat(input),RangeError);
});
