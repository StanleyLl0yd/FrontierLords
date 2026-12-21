import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,moveHero,endTurn,gatherFood,buildStructure,recruitTroop,fightEncounter,retreatEncounter,chooseHeroUpgrade} from '../src/game.mjs';
import {encodeSave,decodeSave,SAVE_VERSION} from '../src/save.mjs';
const directions={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]};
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
function walkToPending(){
 let s=roundTrip(newGame());
 const act=f=>{const n=f(s);assert.notEqual(s,n);s=roundTrip(n);};
 const move=name=>act(x=>moveHero(x,...directions[name]));
 move('west');move('west');move('west');act(endTurn);
 act(x=>buildStructure(x,'barracks'));
 move('west');move('north');move('west');
 assert.ok(s.pendingEncounter);
 return s;
}
test('versioned save restores actual gameplay, pending combat, rewards and purchased upgrades',()=>{
 let s=walkToPending();
 const act=f=>{const n=f(s);assert.notEqual(s,n);s=roundTrip(n);};
 const move=name=>act(x=>moveHero(x,...directions[name]));
 act(fightEncounter);assert.equal(s.hero.experience,4);
 assert.equal(fightEncounter(s),s);
 act(endTurn);act(recruitTroop);act(recruitTroop);act(gatherFood);
 move('east');move('east');act(endTurn);act(gatherFood);
 move('south');move('south');assert.ok(s.pendingEncounter);act(fightEncounter);
 assert.equal(s.hero.level,2);assert.equal(s.hero.experience,9);
 act(x=>chooseHeroUpgrade(x,'scout'));act(endTurn);assert.equal(s.hero.moves,4);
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
  a=>a.state.seed=-1,a=>a.state.turn=31,a=>a.state.turn=1.5,
  a=>a.state.status='won',a=>a.state.hero.x=11,a=>a.state.hero.moves=4,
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
 const s=walkToPending(),base=JSON.parse(encodeSave(s));
 for(const edit of [a=>a.state.pendingEncounter.strength++,a=>a.state.pendingEncounter.rewardGold++,
  a=>a.state.pendingEncounter.fromX=10,a=>a.state.pendingEncounter.x=9,
  a=>a.state.pendingEncounter.fromY=10,a=>a.state.status='defeat',a=>a.state.pendingEncounter=null,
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
 let s=fightEncounter(walkToPending());
 s=endTurn(s);
 for(const direction of ['east','east','south'])s=moveHero(s,...directions[direction]);
 s=endTurn(s);s=moveHero(s,...directions.south);
 assert.ok(s.pendingEncounter);s=fightEncounter(s);
 assert.equal(s.status,'defeat');
 s=roundTrip(s);assert.equal(moveHero(s,1,0),s);assert.equal(endTurn(s),s);
});
