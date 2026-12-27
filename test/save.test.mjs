import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {newGame,moveHero,endTurn,gatherFood,buildStructure,recruitTroop,fightEncounter,retreatEncounter,chooseHeroUpgrade} from '../src/game.mjs';
import {encounterAt} from '../src/combat.mjs';
import {encodeSave,decodeSave,NEW_SAVE_VERSION as SAVE_VERSION} from '../src/save.mjs';
import {BASE_MOVES} from '../src/rules.mjs';
const directions={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]};
const key=(x,y)=>x+','+y;
function roundTrip(s){
 const data=encodeSave(s);
 assert.equal(JSON.parse(data).version,SAVE_VERSION);
 assert.equal(Object.hasOwn(JSON.parse(data).state,'map'),false);
 const restored=decodeSave(data);
 assert.deepEqual(restored,s);
 assert.notEqual(restored,s);
 assert.notEqual(restored.hero,s.hero);
 return restored;
}
// Goes to the nearest reachable unresolved encounter (avoids water and resolved cells).
// Works from a fresh game or continues from an existing state.
function walkToPending(from,pred){
 let s=from?roundTrip(from):roundTrip(newGame());
 const size=s.map.length;
 const q=[{x:s.hero.x,y:s.hero.y,path:[]}];
 const vis=new Set([key(s.hero.x,s.hero.y)]);
 let target=null;
 while(q.length){
  const cur=q.shift();
  if(cur.path.length>0){
   const e=encounterAt(s.seed,cur.x,cur.y,size);
   if(e && s.map[cur.y][cur.x]!=='water' && !s.resolvedEncounters.includes(key(cur.x,cur.y)) && (!pred||pred(e))){target=cur;break;}
  }
  if(cur.path.length>=12)continue;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=cur.x+dx,ny=cur.y+dy,k=key(nx,ny);
   if(nx<0||ny<0||nx>=size||ny>=size)continue;
   if(s.map[ny][nx]==='water'||vis.has(k))continue;
   vis.add(k);q.push({x:nx,y:ny,path:[...cur.path,[dx,dy]]});
  }
 }
 assert.ok(target,'no reachable encounter found');
 for(const [dx,dy] of target.path){
  if(s.hero.moves===0){const nt=endTurn(s);assert.notEqual(nt,s);s=roundTrip(nt);}
  const n=moveHero(s,dx,dy);assert.notEqual(n,s);s=roundTrip(n);
 }
 assert.ok(s.pendingEncounter);
 return s;
}
test('versioned save restores actual gameplay, pending combat, rewards and purchased upgrades',()=>{
 let s=walkToPending(undefined,e=>e.strength<=2);
 const act=f=>{const n=f(s);assert.notEqual(s,n);s=roundTrip(n);};
 act(fightEncounter);assert.ok(s.hero.experience>0);
 assert.equal(fightEncounter(s),s);
 act(endTurn);act(x=>buildStructure(x,'barracks'));act(recruitTroop);act(recruitTroop);
 while(s.hero.level<2){
  s=walkToPending(s,e=>e.strength<=2*s.hero.level+2*s.settlement.troops+s.hero.upgrades.command);
  act(fightEncounter);
 }
 assert.ok(s.hero.level>=2);
 act(x=>chooseHeroUpgrade(x,'scout'));act(endTurn);
 assert.equal(s.hero.moves,BASE_MOVES+1);
});
test('retreat preserves fog and spent action after reload',()=>{
 const s=walkToPending(),next=roundTrip(retreatEncounter(s));
 assert.equal(next.hero.moves,0);assert.equal(next.pendingEncounter,null);
 assert.equal(next.hero.experience,0);assert.deepEqual(next.resolvedEncounters,[]);
});
test('terminal defeat and alternate seeds remain round-trippable',()=>{
 for(const seed of [0,42,4294967295])roundTrip(newGame(seed));
 let s=newGame();
 while(s.status==='playing')s=endTurn(s);
 assert.equal(s.status,'defeat');roundTrip(s);
});
test('rejects malformed, oversized, unsupported and structurally invalid input',()=>{
 for(const raw of [null,undefined,{},'', '{','null','[]',' '.repeat(32769)])assert.throws(()=>decodeSave(raw));
 const base=JSON.parse(encodeSave(newGame()));
 const edits=[
  a=>a.version=2,a=>a.extra=true,a=>a.state.map=[],
  a=>a.state.seed=-1,a=>a.state.turn=61,a=>a.state.turn=1.5,
  a=>a.state.status='won',a=>a.state.hero.x=21,a=>a.state.hero.moves=4,
  a=>a.state.hero.upgrades.command=1,a=>a.state.hero.experience=5,
  a=>a.state.hero.level=2,a=>a.state.settlement.x=4,
  a=>a.state.settlement.troops=1,a=>a.state.settlement.buildings.farm=4,a=>a.state.settlement.buildings.extra=0,
  a=>a.state.resources.food=-1,a=>a.state.resources.gold=10001,
  a=>a.state.seen.push(a.state.seen[0]),a=>a.state.seen.push('5,5\n'),a=>a.state.seen=['05,5'],
  a=>a.state.resolvedEncounters=['5,5'],a=>a.state.seen=[],
  a=>a.state.status='victory',a=>delete a.state.hero.upgrades,
  a=>Object.defineProperty(a.state.hero,'__proto__',{value:{},enumerable:true}),
 ];
 for(const edit of edits){const a=structuredClone(base);edit(a);assert.throws(()=>decodeSave(JSON.stringify(a)),edit.toString());}
 assert.throws(()=>decodeSave('{"version":1,"state":null}'));
});
test('rejects altered pending encounters and re-awarded resolved encounters',()=>{
 const s=walkToPending(undefined,e=>e.strength<=2),base=JSON.parse(encodeSave(s));
 for(const edit of [a=>a.state.pendingEncounter.strength++,a=>a.state.pendingEncounter.rewardGold++,
  a=>a.state.pendingEncounter.fromX=-1,a=>a.state.pendingEncounter.x=-1,
  a=>a.state.pendingEncounter.fromY=-1,a=>a.state.status='defeat',a=>a.state.pendingEncounter=null,
  a=>a.state.resolvedEncounters.push(s.hero.x+','+s.hero.y)]){
  const a=structuredClone(base);edit(a);assert.throws(()=>decodeSave(JSON.stringify(a)),edit.toString());
 }
 const won=JSON.parse(encodeSave(fightEncounter(s)));
 won.state.resolvedEncounters=[];assert.throws(()=>decodeSave(JSON.stringify(won)));
});
test('encoding rejects altered map and invalid state without mutating input',()=>{
 const s=newGame(),before=JSON.stringify(s);
 encodeSave(s);assert.equal(JSON.stringify(s),before);
 const broken=structuredClone(s);broken.map[5][5]='water';
 assert.throws(()=>encodeSave(broken));
 assert.throws(()=>encodeSave({...s,resources:{...s.resources,wood:-1}}));
});
test('round-trips legal states across deterministic varied gameplay',()=>{
 const actions=[s=>moveHero(s,1,0),s=>moveHero(s,-1,0),s=>moveHero(s,0,1),s=>moveHero(s,0,-1),
  gatherFood,endTurn,s=>buildStructure(s,'farm'),s=>buildStructure(s,'lumberMill'),
  s=>buildStructure(s,'barracks'),recruitTroop,s=>chooseHeroUpgrade(s,'command'),
  s=>chooseHeroUpgrade(s,'scout'),fightEncounter,retreatEncounter];
 for(let seed=0;seed<12;seed++){
  let s=newGame(seed),rng=seed+1;
  for(let i=0;i<300&&s.status==='playing';i++){
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;
   const next=actions[rng%actions.length](s);
   if(next!==s)s=roundTrip(next);
  }
  roundTrip(s);
 }
});
test('combat defeat round-trips with an unresolved encounter and cannot resume play',()=>{
 let s=walkToPending(undefined,e=>e.strength>2);
 s=fightEncounter(s);
 assert.equal(s.status,'defeat');
 assert.equal(s.pendingEncounter,null);
 s=roundTrip(s);
 assert.equal(moveHero(s,1,0),s);
 assert.equal(endTurn(s),s);
 assert.equal(s.status,'defeat');
});

test('full exploration survives every shipped save version and excess cells are rejected',()=>{
 for (const [size,rival,version] of [[11,false,1],[11,true,2],[11,true,3],[21,false,4],[21,true,5],[21,false,6],[21,true,7],[21,false,8],[21,true,9],[21,false,10],[21,true,11]]) {
  const state=version<6?newGame(42,rival,size,null):version<8?newGame(42,rival,size,'clustered'):version<10?newGame(42,rival,size,'balanced'):newGame(42,rival,size);
  state.seen=state.map.flatMap((row,y)=>row.map((_,x)=>key(x,y)));
  assert.equal(state.seen.length,size*size);
  const envelope=JSON.parse(encodeSave(state));
  envelope.version=version;
  assert.deepEqual(decodeSave(JSON.stringify(envelope)),state);
  const encoded=encodeSave(decodeSave(JSON.stringify(envelope)));
  assert.deepEqual(decodeSave(encoded),state);
  envelope.state.seen.push('0,0');
  assert.throws(()=>decodeSave(JSON.stringify(envelope)));
 }
});

test('v1/v3/v4/v5 fixtures retain their exact prior bytes, v6/v7 rebuild the clustered map',()=>{
 for (const [size,rival,hash] of [
  [11,false,'f831ad2c5d07320d8ea31394eaf160f149c8cb0bdb160db3d35cae81524bee92'],
  [11,true,'49b4e637c848a419c070e09f03ba4f621236682bc79284a2cddb8fd025f41f7d'],
  [21,false,'c4c964d076c37e860e9fcaf3eebb6f12cb8185bb5de93d990f149568bb26bd14'],
  [21,true,'56a132d9f068de807966ebcc36346963f8808d50c01d03b68ae8069167fc8ac5']
 ]) {
  const old=newGame(42,rival,size,null), raw=encodeSave(old);
  assert.equal(createHash('sha256').update(raw).digest('hex'),hash);
  assert.deepEqual(decodeSave(raw),old);
  assert.equal(encodeSave(decodeSave(raw)),raw);
  if(size===21)assert.notDeepEqual(newGame(42,rival).map,old.map);
 }
 for(const rival of [false,true]){
  const state=newGame(42,rival,21,'clustered'), data=encodeSave(state);
  assert.equal(JSON.parse(data).version,rival?7:6);
  assert.deepEqual(decodeSave(data),state);
  const old=newGame(42,rival,21,null);
  assert.throws(()=>encodeSave({...state,map:old.map}));
  assert.throws(()=>encodeSave({...old,profile:'clustered'}));
 }
});

test('new victory validates development requirements without changing v6/v7',()=>{
 for(const rival of [false,true]){
  const old=newGame(42,rival,21,'clustered'),state=newGame(42,rival,21,'balanced');
  assert.deepEqual(state.map,old.map);
  assert.equal(JSON.parse(encodeSave(state)).version,rival?9:8);
  assert.deepEqual(decodeSave(encodeSave(state)),state);
  const a=JSON.parse(encodeSave(state));
  a.state.turn=2;a.state.status='victory';a.state.resources={food:20,wood:60,gold:30};
  a.state.seen=state.map.flatMap((row,y)=>row.map((_,x)=>key(x,y)));
  assert.throws(()=>decodeSave(JSON.stringify(a)));
  a.version=rival?7:6;
  assert.equal(decodeSave(JSON.stringify(a)).status,'victory');
 }
});
