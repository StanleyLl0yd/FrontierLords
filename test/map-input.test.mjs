import test from 'node:test';
import assert from 'node:assert/strict';
import {pointerCell} from '../public/map-input.mjs';
test('map pointer resolves scaled content cells and excludes borders',()=>{
 const cell=(x,y)=>pointerCell({left:10,top:20},2,2,220,220,x,y,11,11);
 assert.deepEqual(cell(12,22),{x:0,y:0});
 assert.deepEqual(cell(32,42),{x:1,y:1});
 assert.deepEqual(cell(231.9,241.9),{x:10,y:10});
 for(const [x,y] of [[11,22],[12,21],[232,22],[12,242],[NaN,22]])assert.equal(cell(x,y),null);
});
