import test from 'node:test';
import assert from 'node:assert/strict';
import { createClusteredMap, isPlayableMap, maxRevealedTiles } from '../src/map.mjs';

test('rectangular terrain and safe start across dimensions and seeds', () => {
  const allowed = new Set(['plains', 'forest', 'hills', 'water']);
  for (const [w,h] of [[3,3],[4,6],[7,4],[64,64]]) {
    for (const seed of [0,1,42,0xffffffff,...Array.from({length:64},(_,i)=>i+100)]) {
      const map = createClusteredMap(w,h,seed);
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
  const first=createClusteredMap(16,16,42);
  assert.deepEqual(first,createClusteredMap(16,16,42));
  assert.notDeepEqual(first,createClusteredMap(16,16,43));
  first[0][0]='invalid';
  assert.notEqual(createClusteredMap(16,16,42)[0][0],'invalid');
});

test('rejects invalid dimensions and seeds', () => {
  for (const value of [0,2,65,-1,3.5,NaN,Infinity,'3',null,undefined]) {
    assert.throws(()=>createClusteredMap(value,8,0),RangeError);
    assert.throws(()=>createClusteredMap(8,value,0),RangeError);
  }
  for (const seed of [-1,0x100000000,0.5,NaN,Infinity,'0',null,undefined]) {
    assert.throws(()=>createClusteredMap(8,8,seed),RangeError);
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
  const blocked = createClusteredMap(21, 21, 126);
  assert.equal(maxRevealedTiles(blocked), 126);
  assert.equal(isPlayableMap(blocked), false);
  for (const seed of [42, 7, 0, 0xffffffff]) {
    assert.equal(isPlayableMap(createClusteredMap(21, 21, seed)), true, `seed ${seed}`);
  }
});

test('clustered terrain is seeded, varied, coherent and has a safe starting area',()=>{
 let totalSame=0,totalEdges=0,playable=0,allTerrain=0;
 for(let seed=0;seed<256;seed++){
  const map=createClusteredMap(21,21,seed);
  assert.deepEqual(map,createClusteredMap(21,21,seed));
  assert.equal(map[10][10],'plains');
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])assert.notEqual(map[10+dy][10+dx],'water');
  if(isPlayableMap(map))playable++;
  if(new Set(map.flat()).size===4)allTerrain++;
  for(let y=0;y<21;y++)for(let x=0;x<21;x++)for(const [dx,dy] of [[1,0],[0,1]]){
   const neighbor=map[y+dy]?.[x+dx];
   if(neighbor){totalEdges++;if(map[y][x]===neighbor)totalSame++;}
  }
 }
 assert.ok(totalSame/totalEdges>.70,'most neighboring tiles share natural regions');
 assert.ok(playable>=250,'random seed filter rarely rejects a world');
 assert.ok(allTerrain>=250,'most worlds include every terrain type');
 assert.notDeepEqual(createClusteredMap(21,21,42),createClusteredMap(21,21,43));
 assert.throws(()=>createClusteredMap(21,21,-1),RangeError);
});

test('clustered seed rejection follows the active exploration target',()=>{
 const map=createClusteredMap(21,21,126);
 assert.equal(maxRevealedTiles(map),126);
 assert.equal(isPlayableMap(map,120),true);
 assert.equal(isPlayableMap(map,150),false);
});
