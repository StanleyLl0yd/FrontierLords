import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,endTurn,fightEncounter,heroUpgradePoints,chooseHeroUpgrade,predictEncounter,retreatEncounter} from '../src/game.mjs';
import {resolveCombat} from '../src/combat.mjs';
function earned(){
 const s=newGame();
 return fightEncounter({...s,settlement:{...s.settlement,buildings:{...s.settlement.buildings,barracks:1},troops:3},
  hero:{...s.hero,x:7,y:5,moves:0},
  pendingEncounter:{x:7,y:5,fromX:6,fromY:5,strength:8,rewardGold:4,experience:5}});
}
test('earned point requires a meaningful choice and is spent only once',()=>{
 const initial=newGame();
 assert.equal(heroUpgradePoints(initial),0);
 assert.equal(chooseHeroUpgrade(initial,'command'),initial);
 const s=earned(),before=JSON.stringify(s);
 assert.equal(heroUpgradePoints(s),1);
 assert.equal(chooseHeroUpgrade(s,'constructor'),s);
 const command=chooseHeroUpgrade(s,'command'),scout=chooseHeroUpgrade(s,'scout');
 assert.deepEqual(command.hero.upgrades,{command:1,scout:0});
 assert.deepEqual(scout.hero.upgrades,{command:0,scout:1});
 assert.equal(heroUpgradePoints(command),0);
 assert.equal(chooseHeroUpgrade(command,'scout'),command);
 assert.equal(JSON.stringify(s),before);
 assert.equal(scout.hero.moves,s.hero.moves);
 assert.equal(endTurn(scout).hero.moves,4);
 assert.equal(endTurn(command).hero.moves,3);
});
test('command bonus is shared by preview and actual resolution',()=>{
 const s=earned(), command=chooseHeroUpgrade(s,'command');
 const encounter={x:8,y:5,fromX:7,fromY:5,strength:5,rewardGold:2,experience:2};
 const withEncounter=state=>({...state,settlement:{...state.settlement,troops:0},
  hero:{...state.hero,x:8,y:5},pendingEncounter:encounter});
 const untrained=withEncounter(s),trained=withEncounter(command);
 assert.equal(predictEncounter(s),null);
 assert.equal(predictEncounter(untrained).victory,false);
 assert.equal(predictEncounter(trained).victory,true);
 assert.equal(predictEncounter(trained).playerStrength,5);
 assert.equal(fightEncounter(untrained).status,'defeat');
 const won=fightEncounter(trained);
 assert.equal(won.status,'playing');
 assert.equal(won.resources.gold,trained.resources.gold+2);
 assert.equal(fightEncounter(won),won);
 assert.equal(chooseHeroUpgrade(untrained,'scout'),untrained);
 assert.equal(retreatEncounter(trained).hero.upgrades.command,1);
});
test('command can preserve troops while scouting gives movement instead',()=>{
 const s=earned(),battle={...s,pendingEncounter:{x:8,y:5,fromX:7,fromY:5,strength:4,rewardGold:3,experience:2}};
 const command={...battle,hero:{...chooseHeroUpgrade(s,'command').hero,x:8}};
 const scout={...battle,hero:{...chooseHeroUpgrade(s,'scout').hero,x:8}};
 assert.equal(predictEncounter(command).troopLosses,0);
 assert.equal(predictEncounter(scout).troopLosses,1);
 assert.equal(fightEncounter(command).settlement.troops,fightEncounter(scout).settlement.troops+1);
});
test('terminal states and maximum four ranks cannot spend additional points',()=>{
 const s=earned();
 const terminal={...s,status:'victory'};
 assert.equal(chooseHeroUpgrade(terminal,'command'),terminal);
 let n={...s,hero:{...s.hero,level:5,experience:40}};
 for(let i=0;i<4;i++)n=chooseHeroUpgrade(n,'scout');
 assert.equal(heroUpgradePoints(n),0);
 assert.equal(chooseHeroUpgrade(n,'scout'),n);
 assert.equal(endTurn(n).hero.moves,7);
 assert.throws(()=>resolveCombat({troops:1,level:1,enemyStrength:4,command:5}),RangeError);
 assert.throws(()=>resolveCombat({troops:1,level:1,enemyStrength:4,command:-1}),RangeError);
});
