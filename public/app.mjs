import {newGame,moveHero,gatherFood,endTurn,buildStructure,recruitTroop,fightEncounter,retreatEncounter,heroUpgradePoints,chooseHeroUpgrade,predictEncounter,RIVAL_GOAL,RIVAL_ACCELERATION_TURN} from './src/game.mjs?v=7';
import {settlementProduction,settlementUpkeep} from './src/settlement.mjs';
import {encodeSave,decodeSave} from './src/save.mjs?v=7';
import {createSaveSlot} from './save-slot.mjs?v=7';
import {translate} from './i18n.mjs?v=7';
import {pointerCell} from './map-input.mjs?v=7';
import {drawTerrain,drawMarker} from './map-art.mjs?v=7';
const el=id=>document.getElementById(id);
if(!el('language')||!el('scenario-mode')||!el('text-map')||!el('food-stock')||!el('recruit-reason')||!el('map-fallback')||!el('map-details')){
 const notice=el('message');
 if(notice)notice.textContent='Game update in progress. Reload the page. / Игра обновляется. Перезагрузите страницу.';
 throw new Error('incompatible page revision');
}
const canvas=el('map');
let ctx=null;
try{ctx=canvas.getContext('2d');}catch{}
if(!ctx){
 canvas.hidden=true;el('map-help').hidden=true;el('map-fallback').hidden=false;el('map-details').open=true;
}
let lang='en';
try{if(localStorage.getItem('frontierlords.language')==='ru')lang='ru';}catch{}
const t=(key,...values)=>translate(lang,key,...values);
const staticText=[...document.querySelectorAll('h2,h3,header p,button,label,.legend,aside > p:not([id]),[data-text],#scenario-mode option')].map(e=>[e,e.textContent]);
const ariaText=[...document.querySelectorAll('[aria-label]')].map(e=>[e,e.getAttribute('aria-label')]);
function localize(){
 document.documentElement.lang=lang;
 el('language').value=lang;
 for(const [e,key] of staticText)e.textContent=t(key);
 for(const [e,key] of ariaText)e.setAttribute('aria-label',t(key));
}

const buttons=[...document.querySelectorAll('[data-move]')];
const buildButtons=[...document.querySelectorAll('[data-build]')];
const upgradeButtons=[...document.querySelectorAll('[data-upgrade]')];
const slot=createSaveSlot({getStorage:()=>window.localStorage,encode:encodeSave,decode:decodeSave,
 confirmReplace:()=>window.confirm(t('Replace the unavailable or changed local save with the current game?'))});
const restored=slot.restore();
let state=restored.state??newGame();
el('scenario-seed').value=String(state.seed);
el('scenario-mode').value=state.rival?'rival':'classic';
const saveMessages={
 empty:'Progress saves automatically on this device.',
 restored:'Saved progress restored.',
 unreadable:'Could not restore the save. Autosave paused; use Save now to replace it.',
 conflict:'Save changed in another tab. Reload or use Save now to replace it.',
 saved:'Progress saved on this device.',
 failed:'Could not save progress. Your game continues; try Save now again.'
};
let saveStatus=restored.status,message='';
function showSave(){el('save-status').textContent=t(saveMessages[saveStatus]);}
function persistSave(explicit=false){
 const result=slot.save(state,explicit);
 if(saveMessages[result])saveStatus=result;
 showSave();
}
const upgradeLabels={
 farm:'Upgrade farm (5 wood, 2 gold)',
 lumberMill:'Upgrade lumber mill (4 wood, 3 gold)',
 barracks:'Upgrade barracks (8 wood, 5 gold)'
};
const buildLabels=Object.fromEntries(buildButtons.map(b=>[b.dataset.build,b.textContent]));
function blockedReason(){
 return state.status!=='playing'?'Game has ended.':state.pendingEncounter?'Resolve the encounter first.':'';
}
function renderSettlement(){
 const s=state.settlement,p=settlementProduction(s),u=settlementUpkeep(s);
 for(const type of ['food','wood','gold']){
  el(type+'-stock').textContent=state.resources[type];
  el(type+'-flow').textContent=t('+{0} / −{1} per turn',p[type],u[type]);
 }
 const shortage=state.status==='playing'&&state.resources.food+p.food-u.food<=0;
 el('food-card').classList.toggle('shortage',shortage);
 el('food-warning').textContent=shortage?t('Food runs out next turn'):'';
 el('turn-stock').textContent=Math.min(state.turn,30)+'/30';
 el('map-seed-display').textContent=t('Map {0}',state.seed);
 el('objective-progress').textContent=t('Explored {0}/45 · Wood {1}/20 · Gold {2}/10',state.seen.length,state.resources.wood,state.resources.gold);
 el('troops').textContent=t('Troops: {0} / {1}',s.troops,3*s.buildings.barracks);
 for(const b of buildButtons){
  const type=b.dataset.build,level=s.buildings[type];
  el(type+'-level').textContent=t('Level {0} / 3',level);
  b.textContent=t(level>0?upgradeLabels[type]:buildLabels[type]);
  b.disabled=buildStructure(state,type)===state;
  el(type+'-reason').textContent=b.disabled?t(blockedReason()||(level>=3?'Maximum level.':'Not enough resources.')):'';
 }
 el('recruit').disabled=recruitTroop(state)===state;
 el('recruit-reason').textContent=el('recruit').disabled?t(blockedReason()||(s.buildings.barracks===0?'Build barracks first.':s.troops>=3*s.buildings.barracks?'Barracks are full.':'Not enough resources.')):'';
}
function render(){
 const seen=new Set(state.seen),size=canvas.width/state.map[0].length;
 if(ctx)for(let y=0;y<state.map.length;y++)for(let x=0;x<state.map[y].length;x++){
  drawTerrain(ctx,state.map[y][x],x,y,size,seen.has(x+','+y));
  ctx.strokeStyle='#171e1a';ctx.lineWidth=1;
  ctx.strokeRect(x*size+.5,y*size+.5,size-1,size-1);
 }
 for(const k of state.rival??[]){
  if(ctx&&seen.has(k)){const [x,y]=k.split(',').map(Number);drawMarker(ctx,'rival',x,y,size);}
 }
 el('rival-status').hidden=el('rival-legend').hidden=!state.rival;
 if(state.rival)el('rival-status').textContent=t('Rival claims {0}/{1}. You lose if the rival reaches {1} before you win. From turn {2}, the rival claims up to two tiles per turn and can start a new frontier if blocked. Reclaim rival tiles by entering them.',state.rival.length,RIVAL_GOAL,RIVAL_ACCELERATION_TURN);
 const table=el('text-map'),rows=[];
 const head=document.createElement('tr');
 for(let x=0;x<=state.map[0].length;x++){const th=document.createElement('th');th.scope='col';th.textContent=x||' ';head.append(th);}
 rows.push(head);
 for(let y=0;y<state.map.length;y++){
  const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=t('Row {0}',y+1);row.append(th);
  for(let x=0;x<state.map[y].length;x++){
   const td=document.createElement('td'),k=x+','+y;
   const labels=[seen.has(k)?t(state.map[y][x]):t('Unknown')];
   if(x===state.settlement.x&&y===state.settlement.y)labels.push(t('Settlement'));
   if(x===state.hero.x&&y===state.hero.y)labels.push(t('Hero'));
   if(seen.has(k)&&state.rival?.includes(k))labels.push(t('Rival'));
   td.textContent=labels.join(' · ');row.append(td);
  }
  rows.push(row);
 }
 table.replaceChildren(...rows);
 if(ctx){
  drawMarker(ctx,'settlement',state.settlement.x,state.settlement.y,size);
  drawMarker(ctx,'hero',state.hero.x,state.hero.y,size);
 }
 const h=state.hero;
 el('position').textContent=t('Hero: {0}, {1} · {2} · Actions {3} (next turn {4}) · Level {5} · XP {6}',h.x+1,h.y+1,t(state.map[h.y][h.x]),h.moves,3+h.upgrades.scout,h.level,h.experience);
 for(const b of buttons)b.disabled=moveHero(state,...b.dataset.move.split(',').map(Number))===state;
 el('gather').disabled=state.status!=='playing'||!!state.pendingEncounter||h.moves===0||!['forest','plains'].includes(state.map[h.y][h.x]);
 el('end').disabled=state.status!=='playing'||!!state.pendingEncounter;
 el('upgrade-points').textContent=t('Available points: {0} · Command {1} · Scout {2}',heroUpgradePoints(state),h.upgrades.command,h.upgrades.scout);
 for(const b of upgradeButtons)b.disabled=chooseHeroUpgrade(state,b.dataset.upgrade)===state;
 const e=state.pendingEncounter;
 el('fight').disabled=el('retreat').disabled=!e||state.status!=='playing';
 if(e){
  const result=predictEncounter(state);
  el('encounter').textContent=t('Enemy strength {0} · Your strength {1} · {2} predicted · Troop losses {3} · Reward {4} gold, {5} XP',e.strength,result.playerStrength,t(result.victory?'Victory':'Defeat'),result.troopLosses,e.rewardGold,e.experience);
 }else el('encounter').textContent=t('No active encounter.');
 renderSettlement();
}
function showMessage(){
 const key=state.status==='victory'?'Victory! Frontier secured.':state.status==='defeat'?(state.rival?.length>=RIVAL_GOAL&&state.resources.food>0?'Defeat. The rival secured the frontier.':'Defeat. Your expedition has ended.'):message;
 el('message').textContent=t(key);
}
function apply(next,action){
 const changed=next!==state;state=next;
 message=changed?action:'Action unavailable.';showMessage();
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
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff){message='Enter a valid map seed.';el('message').textContent=t(message);return;}
 if(window.confirm(t('Start a new game? Current game progress will be replaced.')))apply(newGame(seed,el('scenario-mode').value==='rival'),'Scenario started.');
});
for(const b of buildButtons)b.addEventListener('click',()=>apply(buildStructure(state,b.dataset.build),'Construction complete.'));
for(const b of upgradeButtons)b.addEventListener('click',()=>apply(chooseHeroUpgrade(state,b.dataset.upgrade),'Hero upgraded.'));
el('recruit').addEventListener('click',()=>apply(recruitTroop(state),'Troop recruited.'));
canvas.addEventListener('click',e=>{
 const cell=pointerCell(canvas.getBoundingClientRect(),canvas.clientLeft,canvas.clientTop,canvas.clientWidth,canvas.clientHeight,e.clientX,e.clientY,state.map[0].length,state.map.length);
 if(cell)apply(moveHero(state,cell.x-state.hero.x,cell.y-state.hero.y),'Hero moved.');
});
canvas.addEventListener('keydown',e=>{
 const move=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
 if(move){e.preventDefault();apply(moveHero(state,...move),'Hero moved.');}
});
el('language').addEventListener('change',()=>{
 lang=el('language').value==='ru'?'ru':'en';
 try{localStorage.setItem('frontierlords.language',lang);}catch{}
 localize();showSave();showMessage();render();
});
localize();showSave();showMessage();render();
