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