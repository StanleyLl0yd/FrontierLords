import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCanvasSize,CELL_PX} from '../public/map-canvas.mjs';

test('cell size stays fixed regardless of map dimensions',()=>{
 assert.equal(CELL_PX,50);
 assert.equal(mapCanvasSize(11,50).backing,550);
 assert.equal(mapCanvasSize(21,50).backing,1050);
});

test('11x11 keeps the original 550 canvas, 21x21 grows proportionally',()=>{
 assert.equal(mapCanvasSize(11).backing,550);
 assert.equal(mapCanvasSize(21).backing,1050);
 const {backing:backing21}=mapCanvasSize(21);
 const {size:size21}=mapCanvasSize(21);
 assert.equal(backing21/size21,50);
});

test('invalid dimensions produce no backing store',()=>{
 assert.equal(mapCanvasSize(0).backing,0);
 assert.equal(mapCanvasSize(-1).backing,0);
 assert.equal(mapCanvasSize(11,0).backing,0);
 assert.equal(mapCanvasSize(11,-5).backing,0);
});
import {createCamera,centerCamera,resizeCamera,panCamera,zoomCamera,heroInCamera,drawMinimap} from '../public/map-canvas.mjs';

test('phone starts with usable tiles and pan/zoom stay inside the world',()=>{
 const c=createCamera(21,362,362,10,10);
 assert.ok(c.tile>=32);assert.ok(heroInCamera(c,10,10));
 const edge=panCamera(c,10000,10000);
 assert.equal(edge.x,0);assert.equal(edge.y,0);
 const far=panCamera(c,-10000,-10000);
 assert.equal(far.x,21-362/c.tile);assert.equal(far.y,far.x);
 const z=zoomCamera(c,1.5,90,120);
 assert.ok(Math.abs((z.x+90/z.tile)-(c.x+90/c.tile))<1e-10);
 assert.ok(Math.abs((z.y+120/z.tile)-(c.y+120/c.tile))<1e-10);
 assert.ok(heroInCamera(centerCamera(far,10,10),10,10));
 const resized=resizeCamera(c,780,780);
 assert.ok(resized.tile*21>=780);
 assert.ok(heroInCamera(resized,10,10));
});
test('minimap draws only explored terrain and a visible viewport rectangle',()=>{
 const calls=[];
 const ctx=new Proxy({},{
  set(_,k,v){calls.push([k,v]);return true;},
  get(_,k){return (...args)=>calls.push([k,...args]);}
 });
 const map=[['plains','water'],['forest','hills']];
 const c=createCamera(2,80,80,0,0),seen=new Set(['0,0']);
 const draw=m=>{calls.length=0;drawMinimap(ctx,m,seen,{x:0,y:0},{x:1,y:1},c,120,120);return structuredClone(calls)};
 const first=draw(map);
 assert.deepEqual(draw([['plains','hills'],['water','forest']]),first);
 assert.equal(first.filter(c=>c[0]==='fillRect').length,3); // fog, explored terrain, hero
 assert.equal(first.filter(c=>c[0]==='strokeRect').length,1);
});

test('minimap never draws undiscovered or resolved exploration sites',()=>{
 const calls=[],ctx=new Proxy({},{set(_,k,v){calls.push([k,v]);return true;},get(_,k){return (...args)=>calls.push([k,...args]);}});
 const map=[['plains','hills'],['forest','hills']],camera=createCamera(2,80,80,0,0),seen=new Set(['0,0','1,0']);
 const draw=(sites,done=[])=>{calls.length=0;drawMinimap(ctx,map,seen,{x:0,y:0},{x:0,y:0},camera,120,120,sites,done);return structuredClone(calls)};
 const plain=draw({});
 assert.deepEqual(draw({'1,1':'cave'}),plain);
 assert.deepEqual(draw({'1,0':'treasure'},['1,0']),plain);
 assert.notDeepEqual(draw({'1,0':'treasure'}),plain);
});
