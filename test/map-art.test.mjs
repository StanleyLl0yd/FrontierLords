import test from 'node:test';
import assert from 'node:assert/strict';
import {drawTerrain,drawMarker,drawLandscapeBlend,drawFullMap,drawUnexploredFog,createMapRenderer,drawTerrainTransitions,drawFutureObject} from '../public/map-art.mjs';

function record(draw){
 const calls=[];
 const ctx=new Proxy({},{
  set(_,key,value){calls.push(['set',key,typeof value==='object'?'gradient':value]);return true;},
  get(_,key){return (...args)=>{
   calls.push([key,...args]);
   if(key==='createLinearGradient'||key==='createRadialGradient')return {addColorStop:(...a)=>calls.push(['addColorStop',...a])};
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
 test('landscape blend is deterministic and unifies the visible terrain',()=>{
 const map=Array.from({length:5},()=>['plains','forest','hills','water','plains']);
 const seen=new Set(['0,0','1,1','4,4']);
 const calls=record(ctx=>drawLandscapeBlend(ctx,250,250,map,seen,50));
 assert.ok(calls.some(c=>c[0]==='clip'));
 assert.equal(calls.filter(c=>c[0]==='createRadialGradient').length,4); // 3 washes + vignette
 // No per-tile fills: every fillRect covers the full canvas (smooth wash, no seams).
 for(const c of calls.filter(c=>c[0]==='fillRect')){
  assert.deepEqual([c[1],c[2],c[3],c[4]],[0,0,250,250]);
 }
 assert.deepEqual(calls,record(ctx=>drawLandscapeBlend(ctx,250,250,map,seen,50))); // deterministic
});
test('landscape blend leaves hidden fog untouched by washes',()=>{
 const map=Array.from({length:4},()=>['plains','forest','hills','water']);
 const hidden=new Set();
 const calls=record(ctx=>drawLandscapeBlend(ctx,200,200,map,hidden,50));
 assert.ok(calls.some(c=>c[0]==='clip'));
 // Only full-canvas fills (vignette) and no partial tile coverage.
 for(const c of calls.filter(c=>c[0]==='fillRect'))assert.deepEqual([c[1],c[2],c[3],c[4]],[0,0,200,200]);
 assert.ok(calls.some(c=>c[0]==='createRadialGradient'));
});
test('full map draws every cell terrain (no fog) then blends the whole canvas',()=>{
 const map=Array.from({length:4},()=>['plains','forest','hills','water']);
 const calls=record(ctx=>drawFullMap(ctx,map,200,200,50));
 // 16 terrain tiles + 16 clip rects in the landscape blend = 32 size-50 rects.
 const tiles=calls.filter(c=>c[0]==='rect'&&c[3]===50&&c[4]===50);
 assert.equal(tiles.length,32);
 assert.ok(calls.some(c=>c[0]==='createRadialGradient'));
 assert.ok(calls.some(c=>c[0]==='clip'));
});
test('unexplored fog mask is one soft mass clipped to the given cells',()=>{
 const calls=record(ctx=>drawUnexploredFog(ctx,['1,2','3,0'],50,200,200));
 // clip path = one rect per unexplored cell
 const tiles=calls.filter(c=>c[0]==='rect'&&c[3]===50&&c[4]===50);
 assert.deepEqual(tiles,[['rect',50,100,50,50],['rect',150,0,50,50]]);
 assert.ok(calls.some(c=>c[0]==='clip'));
 assert.ok(calls.some(c=>c[0]==='createRadialGradient'));
 // A single opaque veil, not a translucent terrain overlay.
 assert.equal(calls.filter(c=>c[0]==='fillRect').length,1);
 assert.ok(calls.filter(c=>c[0]==='addColorStop').every(c=>/^#[0-9a-f]{6}$/.test(c[2])));
 assert.equal(calls.filter(c=>c[0]==='save').length,1);
 assert.equal(calls.filter(c=>c[0]==='restore').length,1);
});
test('unexplored fog mask skips invalid/negative coordinates',()=>{
 const calls=record(ctx=>drawUnexploredFog(ctx,['NaN,0','2,x','-1,3'],50,200,200));
 assert.equal(calls.filter(c=>c[0]==='rect').length,0); // no clip cells
 assert.equal(calls.filter(c=>c[0]==='fillRect').length,0); // nothing painted
});
test('unexplored fog mask with no cells paints nothing',()=>{
 const calls=record(ctx=>drawUnexploredFog(ctx,[],50,200,200));
 assert.equal(calls.length,0);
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

test('app renderer copies only explored pixels and caches both terrain and reveal',()=>{
 const map=[['plains','water'],['forest','hills']];
 const layers=[];
 const draw=createMapRenderer(()=>{
  const calls=[];
  const ctx=new Proxy({},{
   get:(_,key)=>(...args)=>{calls.push([key,...args]);if(key==='createLinearGradient'||key==='createRadialGradient')return {addColorStop:(...a)=>calls.push(['addColorStop',...a])};},
   set:(_,key,value)=>{calls.push(['set',key,typeof value==='object'?'gradient':value]);return true;}
  });
  const canvas={getContext:()=>ctx,calls};layers.push(canvas);return canvas;
 });
 const render=(m,seen)=>record(ctx=>draw(ctx,m,new Set(seen),50));
 const copies=c=>c.filter(x=>x[0]==='drawImage').map(x=>x.slice(2));
 const a=render(map,['0,0']);
 const revealed=layers[1].calls;
 assert.deepEqual(copies(revealed),[[0,0,50,50,0,0,50,50]]);
 assert.deepEqual(copies(a),[[0,0]]);
 const first=revealed.slice(),count=revealed.length;
 render(map,['0,0']);
 assert.equal(revealed.length,count,'static fog and terrain must not repaint');
 render(map,['0,0','1,1']);
 assert.deepEqual(copies(revealed.slice(count)),[[0,0,50,50,0,0,50,50],[50,50,50,50,50,50,50,50]]);
 assert.equal(layers.length,2);
 const changed=[['plains','forest'],['water','hills']];
 render(changed,['0,0']);
 assert.deepEqual(layers[3].calls.filter(x=>x[0]!=='drawImage'),first.filter(x=>x[0]!=='drawImage'));
 assert.equal(layers.length,4);
});
test('terrain transitions depend only on explored neighboring cells',()=>{
 const map=[['plains','water'],['forest','hills']];
 const hidden=new Set(['0,0']);
 assert.deepEqual(record(ctx=>drawTerrainTransitions(ctx,map,hidden,50)),[]);
 const seen=new Set(['0,0','1,0']);
 const edge=record(ctx=>drawTerrainTransitions(ctx,map,seen,50));
 assert.ok(edge.some(c=>c[0]==='bezierCurveTo'));
 assert.ok(edge.some(c=>c[0]==='clip'));
 assert.deepEqual(edge,record(ctx=>drawTerrainTransitions(ctx,[['plains','water'],['water','forest']],seen,50)));
 assert.deepEqual(record(ctx=>drawTerrainTransitions(ctx,[['plains','plains'],['water','hills']],seen,50)),[]);
});
test('settlement development changes the artwork; future objects remain distinct',()=>{
 const village=record(ctx=>drawMarker(ctx,'settlement',2,3,40,{buildings:{farm:0,lumberMill:0,barracks:0}}));
 const developed=record(ctx=>drawMarker(ctx,'settlement',2,3,40,{buildings:{farm:2,lumberMill:1,barracks:2}}));
 assert.notDeepEqual(village,developed);
 clipped(village);clipped(developed);
 const drawings=['cave','treasure','ruin','mine'].map(kind=>{
  const draw=ctx=>drawFutureObject(ctx,kind,2,3,40);
  const a=record(draw);clipped(a);assert.deepEqual(a,record(draw));return JSON.stringify(a);
 });
 assert.equal(new Set(drawings).size,4);
});
