import {newGame,moveHero,gatherFood,endTurn,buildStructure,recruitTroop,fightEncounter,retreatEncounter,heroUpgradePoints,chooseHeroUpgrade,predictEncounter} from './src/game.mjs';
import {settlementProduction,settlementUpkeep} from './src/settlement.mjs';
import {encodeSave,decodeSave} from './src/save.mjs';
import {createSaveSlot} from './save-slot.mjs';
const el=id=>document.getElementById(id);
const canvas=el('map'),ctx=canvas.getContext('2d');
const colors={plains:'#719653',forest:'#305b39',hills:'#98764e',water:'#396b8e'};
const buttons=[...document.querySelectorAll('[data-move]')];
const buildButtons=[...document.querySelectorAll('[data-build]')];
const upgradeButtons=[...document.querySelectorAll('[data-upgrade]')];
const slot=createSaveSlot({getStorage:()=>window.localStorage,encode:encodeSave,decode:decodeSave,
 confirmReplace:()=>window.confirm('Replace the unavailable or changed local save with the current game?')});
const restored=slot.restore();
let state=restored.state??newGame();
el('scenario-seed').value=String(state.seed);
const saveMessages={
 empty:'Progress saves automatically on this device.',
 restored:'Saved progress restored.',
 unreadable:'Could not restore the save. Autosave paused; use Save now to replace it.',
 conflict:'Save changed in another tab. Reload or use Save now to replace it.',
 saved:'Progress saved on this device.',
 failed:'Could not save progress. Your game continues; try Save now again.'
};
el('save-status').textContent=saveMessages[restored.status];
function persistSave(explicit=false){
 const result=slot.save(state,explicit);
 if(saveMessages[result])el('save-status').textContent=saveMessages[result];
}
function renderSettlement(){
 const s=state.settlement,p=settlementProduction(s),u=settlementUpkeep(s);
 el('production').textContent='Production: +'+p.food+' food, +'+p.wood+' wood, +'+p.gold+' gold / turn';
 el('upkeep').textContent='Upkeep: '+u.food+' food / turn';
 el('troops').textContent='Troops: '+s.troops+' / '+(3*s.buildings.barracks);
 for(const b of buildButtons){
  const type=b.dataset.build;
  el(type+'-level').textContent='Level '+s.buildings[type]+' / 3';
  b.disabled=buildStructure(state,type)===state;
 }
 el('recruit').disabled=recruitTroop(state)===state;
}
function render(){
 const seen=new Set(state.seen),size=canvas.width/state.map[0].length;
 for(let y=0;y<state.map.length;y++)for(let x=0;x<state.map[y].length;x++){
  ctx.fillStyle=seen.has(x+','+y)?colors[state.map[y][x]]:'#101713';
  ctx.fillRect(x*size,y*size,size-1,size-1);
 }
 const marker=(x,y,label,color)=>{ctx.fillStyle=color;ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,(x+.5)*size,(y+.5)*size);};
 marker(state.settlement.x,state.settlement.y,'⌂','#fff0c0');
 marker(state.hero.x,state.hero.y,'●','#ffce57');
 const r=state.resources;
 el('stats').textContent='Map '+state.seed+' | Turn '+Math.min(state.turn,30)+'/30 | Food '+r.food+' | Wood '+r.wood+'/20 | Gold '+r.gold+'/10 | Explored '+state.seen.length+'/45';
 const h=state.hero;
 el('position').textContent='Hero: '+(h.x+1)+', '+(h.y+1)+' · '+state.map[h.y][h.x]+' · Actions '+h.moves+' (next turn '+(3+h.upgrades.scout)+') · Level '+h.level+' · XP '+h.experience;
 for(const b of buttons)b.disabled=state.status!=='playing'||!!state.pendingEncounter||h.moves===0;
 el('gather').disabled=state.status!=='playing'||!!state.pendingEncounter||h.moves===0||!['forest','plains'].includes(state.map[h.y][h.x]);
 el('end').disabled=state.status!=='playing'||!!state.pendingEncounter;
 el('upgrade-points').textContent='Available points: '+heroUpgradePoints(state)+' · Command '+h.upgrades.command+' · Scout '+h.upgrades.scout;
 for(const b of upgradeButtons)b.disabled=chooseHeroUpgrade(state,b.dataset.upgrade)===state;
 const e=state.pendingEncounter;
 el('fight').disabled=el('retreat').disabled=!e||state.status!=='playing';
 if(e){
  const result=predictEncounter(state);
  el('encounter').textContent='Enemy strength '+e.strength+' · Your strength '+result.playerStrength+' · '+(result.victory?'Victory':'Defeat')+' predicted · Troop losses '+result.troopLosses+' · Reward '+e.rewardGold+' gold, '+e.experience+' XP';
 }else el('encounter').textContent='No active encounter.';
 renderSettlement();
}
function apply(next,message){
 const changed=next!==state;state=next;
 el('message').textContent=state.status==='victory'?'Victory! Frontier secured.':state.status==='defeat'?'Defeat. Your expedition has ended.':changed?message:'Action unavailable.';
 if(changed)persistSave();
 render();
}
for(const b of buttons)b.addEventListener('click',()=>apply(moveHero(state,...b.dataset.move.split(',').map(Number)),'Hero moved.'));
el('gather').addEventListener('click',()=>apply(gatherFood(state),'Food gathered.'));
el('end').addEventListener('click',()=>apply(endTurn(state),'New turn.'));
el('fight').addEventListener('click',()=>apply(fightEncounter(state),'Encounter won.'));
el('retreat').addEventListener('click',()=>apply(retreatEncounter(state),'Retreated.'));
el('save-now').addEventListener('click',()=>persistSave(true));
el('restart').addEventListener('click',()=>{
 const input=el('scenario-seed'),seed=input.valueAsNumber;
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff){el('message').textContent='Enter a valid map seed.';return;}
 if(window.confirm('Start a new game? Current game progress will be replaced.'))apply(newGame(seed),'Scenario started.');
});
for(const b of buildButtons)b.addEventListener('click',()=>apply(buildStructure(state,b.dataset.build),'Construction complete.'));
for(const b of upgradeButtons)b.addEventListener('click',()=>apply(chooseHeroUpgrade(state,b.dataset.upgrade),'Hero upgraded.'));
el('recruit').addEventListener('click',()=>apply(recruitTroop(state),'Troop recruited.'));
canvas.addEventListener('click',e=>{
 const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*state.map[0].length/r.width),y=Math.floor((e.clientY-r.top)*state.map.length/r.height);
 apply(moveHero(state,x-state.hero.x,y-state.hero.y),'Hero moved.');
});
if(state.status==='victory')el('message').textContent='Victory! Frontier secured.';
if(state.status==='defeat')el('message').textContent='Defeat. Your expedition has ended.';
render();
