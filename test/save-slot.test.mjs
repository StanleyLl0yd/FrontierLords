import test from 'node:test';
import assert from 'node:assert/strict';
import {createSaveSlot} from '../public/save-slot.mjs';
function memory(initial=null){
 let raw=initial;
 return {getItem:()=>raw,setItem:(key,value)=>{raw=value},raw:()=>raw};
}
function slot(storage,confirmReplace=()=>false){
 return createSaveSlot({getStorage:()=>storage,encode:JSON.stringify,decode:JSON.parse,confirmReplace});
}
test('slot saves and restores without overwriting on startup',()=>{
 const storage=memory(),first=slot(storage);
 assert.deepEqual(first.restore(),{state:null,status:'empty'});
 assert.equal(first.save({turn:2}),'saved');
 const second=slot(storage);
 assert.deepEqual(second.restore(),{state:{turn:2},status:'restored'});
});
test('unreadable save is protected unless replacement explicitly confirmed',()=>{
 const storage=memory('bad'),first=slot(storage);
 assert.equal(first.restore().status,'unreadable');
 assert.equal(first.save({turn:2}),'paused');
 assert.equal(first.save({turn:2},true),'cancelled');
 assert.equal(storage.raw(),'bad');
 const second=slot(storage,()=>true);second.restore();
 assert.equal(second.save({turn:2},true),'saved');
 assert.deepEqual(JSON.parse(storage.raw()),{turn:2});
});
test('stale tab does not automatically overwrite a newer save',()=>{
 const storage=memory(),a=slot(storage),b=slot(storage);
 a.restore();b.restore();
 assert.equal(a.save({turn:2}),'saved');
 assert.equal(b.save({turn:3}),'conflict');
 assert.equal(b.save({turn:3}),'paused');
 assert.equal(b.save({turn:3},true),'cancelled');
 assert.deepEqual(JSON.parse(storage.raw()),{turn:2});
});
test('a change during confirmation prevents overwriting third-party progress',()=>{
 const storage=memory('{"turn":2}');
 const b=slot(storage,()=>{storage.setItem('', '{"turn":4}');return true;});
 b.restore();storage.setItem('', '{"turn":3}');
 assert.equal(b.save({turn:5},true),'conflict');
 assert.deepEqual(JSON.parse(storage.raw()),{turn:4});
});
test('storage access and write failures are nonfatal and old data survives',()=>{
 const denied=createSaveSlot({getStorage:()=>{throw Error('denied')},encode:JSON.stringify,
  decode:JSON.parse,confirmReplace:()=>true});
 assert.equal(denied.restore().status,'unreadable');
 assert.equal(denied.save({},true),'failed');
 const storage=memory('{"turn":2}'),s=slot({...storage,setItem(){throw Error('quota')}});
 s.restore();assert.equal(s.save({turn:3}),'failed');
 assert.deepEqual(JSON.parse(storage.raw()),{turn:2});
});
test('a concurrent change during encoding does not overwrite the newer save',()=>{
 const storage=memory('{"turn":2}');
 const s=createSaveSlot({getStorage:()=>storage,decode:JSON.parse,
  encode:state=>{storage.setItem('', '{"turn":4}');return JSON.stringify(state);},confirmReplace:()=>true});
 s.restore();
 assert.equal(s.save({turn:3}),'conflict');
 assert.deepEqual(JSON.parse(storage.raw()),{turn:4});
});
