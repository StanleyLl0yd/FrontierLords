import test from 'node:test';
import assert from 'node:assert/strict';
import { createMap, isPlayableMap, maxRevealedTiles } from '../src/map.mjs';

test('rectangular terrain and safe start across dimensions and seeds', () => {
  const allowed = new Set(['plains', 'forest', 'hills', 'water']);
  for (const [w,h] of [[3,3],[4,6],[7,4],[64,64]]) {
    for (const seed of [0,1,42,0xffffffff,...Array.from({length:64},(_,i)=>i+100)]) {
      const map = createMap(w,h,seed);
      assert.equal(map.length,h);
      for (const row of map) {
        assert.equal(row.length,w);
        assert.ok(row.every(tile=>allowed.has(tile)));
      }
      const x=Math.floor(w/2), y=Math.floor(h/2);
      assert.equal(map[y][x],'plains');
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        assert.notEqual(map[y+dy][x+dx],'water');
      }
    }
  }
});

test('determinism, seed variation and independent results', () => {
  const first=createMap(16,16,42);
  assert.deepEqual(first,createMap(16,16,42));
  assert.notDeepEqual(first,createMap(16,16,43));
  first[0][0]='invalid';
  assert.notEqual(createMap(16,16,42)[0][0],'invalid');
});

test('rejects invalid dimensions and seeds', () => {
  for (const value of [0,2,65,-1,3.5,NaN,Infinity,'3',null,undefined]) {
    assert.throws(()=>createMap(value,8,0),RangeError);
    assert.throws(()=>createMap(8,value,0),RangeError);
  }
  for (const seed of [-1,0x100000000,0.5,NaN,Infinity,'0',null,undefined]) {
    assert.throws(()=>createMap(8,8,seed),RangeError);
  }
});

test('reachability counts only four-way traversable tiles and a 3x3 reveal', () => {
  const map = Array.from({length: 5}, () => Array(5).fill('water'));
  map[2][2] = 'plains';
  map[1][1] = 'plains';
  assert.equal(maxRevealedTiles(map), 9);
  map[2][3] = 'plains';
  assert.equal(maxRevealedTiles(map), 12);
  map[0][0] = 'plains';
  assert.equal(maxRevealedTiles(map), 12);
  assert.equal(isPlayableMap(map), false);
});

test('unwinnable random map seed is rejected while known seeds pass', () => {
  const blocked = createMap(11, 11, 905822282);
  assert.equal(maxRevealedTiles(blocked), 21);
  assert.equal(isPlayableMap(blocked), false);
  for (const seed of [42, 7, 0, 0xffffffff]) {
    assert.equal(isPlayableMap(createMap(11, 11, seed)), true, `seed ${seed}`);
  }
});
