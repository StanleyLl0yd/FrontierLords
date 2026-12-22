import test from 'node:test';
import assert from 'node:assert/strict';
import {drawTerrain,drawMarker} from '../public/map-art.mjs';

function record(draw){
 const calls=[];
 const ctx=new Proxy({},{
  set(_,key,value){calls.push(['set',key,typeof value==='object'?'gradient':value]);return true;},
  get(_,key){return (...args)=>{
   calls.push([key,...args]);
   if(key==='createLinearGradient')return {addColorStop:(...a)=>calls.push(['addColorStop',...a])};
  };}
 });
 draw(ctx);
 return calls;
}
function clipped(calls){
 assert.deepEqual(calls.slice(0,6),[['save'],['beginPath'],['rect',80,120,40,40],['clip'],['translate',80,120],['scale',.8,.8]]);
 assert.deepEqual(calls.at(-1),['restore']);
 assert.equal(calls.filter(c=>c[0]==='save').length,1);
 assert.equal(calls.filter(c=>c[0]==='restore').length,1);
 for(const call of calls)for(const arg of call)if(typeof arg==='number')assert.ok(Number.isFinite(arg));
}
test('terrain drawings are deterministic, distinct and confined to their tile',()=>{
 const drawings=['plains','forest','hills','water'].map(kind=>{
  const draw=ctx=>drawTerrain(ctx,kind,2,3,40,true);
  const calls=record(draw);
  clipped(calls);
  assert.deepEqual(calls,record(draw));
  return JSON.stringify(calls);
 });
 assert.equal(new Set(drawings).size,4);
});
test('fog reveals no hidden terrain through the drawing operations',()=>{
 const hidden=record(ctx=>drawTerrain(ctx,'plains',2,3,40,false));
 clipped(hidden);
 for(const kind of ['forest','hills','water',undefined])assert.deepEqual(record(ctx=>drawTerrain(ctx,kind,2,3,40,false)),hidden);
});
test('all three distinct markers are deterministic and clipped',()=>{
 const drawings=['settlement','hero','rival'].map(kind=>{
  const draw=ctx=>drawMarker(ctx,kind,2,3,40);
  const calls=record(draw);
  clipped(calls);
  assert.deepEqual(calls,record(draw));
  return JSON.stringify(calls);
 });
 assert.equal(new Set(drawings).size,3);
 assert.deepEqual(record(ctx=>drawMarker(ctx,'unknown',2,3,40)),[]);
});
