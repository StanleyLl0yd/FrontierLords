import {BASE_MOVES,GATHER_FOOD,MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,BUILD_COSTS,RECRUIT_COST,TURN_LIMIT,OBJECTIVE,RIVAL_GOAL,RIVAL_ACCELERATION_TURN} from './src/rules.mjs';
import {marketOffer,trade,TRADE_ACTIONS,newGame,moveHero,gatherFood,endTurn,buildStructure,recruitTroop,fightEncounter,retreatEncounter,heroUpgradePoints,chooseHeroUpgrade,predictEncounter,investigateSite} from './src/game.mjs';
import {settlementProduction,settlementUpkeep} from './src/settlement.mjs';
import {encodeSave,decodeSave} from './src/save.mjs';
import {createSaveSlot} from './save-slot.mjs';
import {translate} from './i18n.mjs';
import {mapCanvasSize,CELL_PX,createCamera,centerCamera,resizeCamera,panCamera,zoomCamera,heroInCamera,drawMinimap} from './map-canvas.mjs';
import {pointerCell} from './map-input.mjs';
import {createMapRenderer,drawMarker,drawFutureObject} from './map-art.mjs';
import {isPlayableMap} from './src/map.mjs';
import {availableSite,SITE_REWARDS,SALVAGE} from './src/sites.mjs';
const el=id=>document.getElementById(id);
if(!el('market-info')||el('scenario-seed')||!el('language')||!el('scenario-mode')||!el('text-map')||!el('food-stock')||!el('recruit-reason')||!el('map-fallback')||!el('map-details')||!el('objective-description')||!el('objective-development')||!el('map-viewport')||!el('minimap')||!el('map-navigation')||!el('zoom-in')||!el('zoom-out')||!el('center-hero')||!el('map-touch-mode')||!el('site-panel')||!el('investigate')||!el('salvage')){
 const notice=el('message');
 if(notice)notice.textContent='Game update in progress. Reload the page. / Игра обновляется. Перезагрузите страницу.';
 throw new Error('incompatible page revision');
}
const canvas=el('map');
const viewport=el('map-viewport'),minimap=el('minimap');
let camera=null,cameraMap=null,lastHero=null;
const drawMap=createMapRenderer(()=>document.createElement('canvas'));
function resizeCanvas(mapSize){
 const {backing}=mapCanvasSize(mapSize);
 if(backing&&(canvas.width!==backing||canvas.height!==backing)){canvas.width=backing;canvas.height=backing;}
}
let ctx=null;
try{ctx=canvas.getContext('2d');}catch{}
if(!ctx){
 canvas.hidden=true;viewport.hidden=true;el('map-navigation').hidden=true;el('map-help').hidden=true;el('map-fallback').hidden=false;el('map-details').open=true;
}
let lang='en';
try{if(localStorage.getItem('frontierlords.language')==='ru')lang='ru';}catch{}
const t=(key,...values)=>translate(lang,key,...values);
const staticText=[...document.querySelectorAll('[data-text]')].map(e=>[e,e.dataset.text]);
const ariaText=[...document.querySelectorAll('[data-aria]')].map(e=>[e,e.dataset.aria]);
function localize(){
 document.documentElement.lang=lang;
 el('language').value=lang;
 for(const [e,key] of staticText)e.textContent=t(key);
 if(el('map-touch-mode').getAttribute('aria-pressed')==='true')el('map-touch-mode').textContent=t('map.scrollMode');
 for(const [e,key] of ariaText)e.setAttribute('aria-label',t(key));
}

const buttons=[...document.querySelectorAll('[data-move]')];
const tradeButtons=[...document.querySelectorAll('[data-trade]')];
const buildButtons=[...document.querySelectorAll('[data-build]')];
const upgradeButtons=[...document.querySelectorAll('[data-upgrade]')];
const slot=createSaveSlot({getStorage:()=>window.localStorage,encode:encodeSave,decode:decodeSave,
 confirmReplace:()=>window.confirm(t('save.confirm'))});
const restored=slot.restore();
function randomGame(rival=false){
 for(let attempt=0;attempt<256;attempt+=1){
  const state=newGame(crypto.getRandomValues(new Uint32Array(1))[0],rival);
  if(isPlayableMap(state.map,OBJECTIVE.explored)&&Object.keys(SITE_REWARDS).every(kind=>Object.values(state.sites).includes(kind)))return state;
 }
 throw new Error('unable to generate a playable random map');
}
let state=restored.state??randomGame();
let miniCtx=null;
if(ctx){try{miniCtx=minimap.getContext('2d');}catch{}if(!miniCtx)minimap.hidden=true;}
el('scenario-mode').value=state.rival?'rival':'classic';
const saveMessages={
 empty:'save.empty',
 restored:'save.restored',
 reset:'save.reset',
 unreadable:'save.unreadable',
 conflict:'save.conflict',
 saved:'save.saved',
 failed:'save.failed'
};
let saveStatus=restored.status,message='';
function showSave(){el('save-status').textContent=t(saveMessages[saveStatus]);}
function persistSave(explicit=false){
 const result=slot.save(state,explicit);
 if(saveMessages[result])saveStatus=result;
 showSave();
}
const upgradeLabels={
 farm:'upgrade.farm',
 lumberMill:'upgrade.lumberMill',
 barracks:'upgrade.barracks'
};
const buildLabels={
 farm:'build.farm',
 lumberMill:'build.lumberMill',
 barracks:'build.barracks'
};
function blockedReason(){
 return state.status!=='playing'?'reason.ended':state.pendingEncounter?'reason.encounter':'';
}
function paintCamera(){
 if(!ctx||!camera)return;
 canvas.style.width=canvas.style.height=camera.size*camera.tile+'px';
 canvas.style.left=-camera.x*camera.tile+'px';
 canvas.style.top=-camera.y*camera.tile+'px';
 if(miniCtx)drawMinimap(miniCtx,state.map,new Set(state.seen),state.hero,state.settlement,camera,minimap.width,minimap.height,state.sites,state.resolvedSites);
}
function fitCamera(){
 if(!ctx)return;
 const width=viewport.clientWidth,height=viewport.clientHeight;
 if(!width||!height)return;
 if(cameraMap!==state.map||!camera){
  camera=createCamera(state.map.length,width,height,state.hero.x,state.hero.y);
  cameraMap=state.map;
 }else if(width!==camera.width||height!==camera.height)camera=resizeCamera(camera,width,height);
 const heroKey=state.hero.x+','+state.hero.y;
 if(lastHero!==heroKey&&!heroInCamera(camera,state.hero.x,state.hero.y))camera=centerCamera(camera,state.hero.x,state.hero.y);
 lastHero=heroKey;
 paintCamera();
}
function pan(dx,dy){if(camera){camera=panCamera(camera,dx,dy);paintCamera();}}
function zoom(factor,x,y){if(camera){camera=zoomCamera(camera,factor,x,y);paintCamera();}}
function centerHero(){if(camera){camera=centerCamera(camera,state.hero.x,state.hero.y);paintCamera();}}
function renderMap(state,seen){
 resizeCanvas(state.map.length);
 const size=CELL_PX;
 if(ctx){
  drawMap(ctx,state.map,seen,size);
  const resolved=new Set(state.resolvedSites??[]);
  for(const [k,kind] of Object.entries(state.sites??{}))if(seen.has(k)&&!resolved.has(k)){const [x,y]=k.split(',').map(Number);drawFutureObject(ctx,kind,x,y,size);}
 }
 for(const k of state.rival??[]){
  if(ctx&&seen.has(k)){const [x,y]=k.split(',').map(Number);drawMarker(ctx,'rival',x,y,size);}
 }
 if(ctx){
  drawMarker(ctx,'settlement',state.settlement.x,state.settlement.y,size,{buildings:state.settlement.buildings});
  drawMarker(ctx,'hero',state.hero.x,state.hero.y,size,{shared:state.hero.x===state.settlement.x&&state.hero.y===state.settlement.y});
  fitCamera();
 }
}
function renderSettlement(){
 const s=state.settlement,p=settlementProduction(s),u=settlementUpkeep(s);
 for(const type of ['food','wood','gold']){
  el(type+'-stock').textContent=state.resources[type];
  el(type+'-flow').textContent=t('hud.flow',p[type],u[type]);
 }
 const shortage=state.status==='playing'&&state.resources.food+p.food-u.food<=0;
 el('food-card').classList.toggle('shortage',shortage);
 el('food-warning').textContent=shortage?t('hud.shortage'):'';
 const turnLimit=TURN_LIMIT;
 el('turn-stock').textContent=Math.min(state.turn,turnLimit)+'/'+turnLimit;
 el('map-seed-display').textContent=t('hud.map',state.seed);
 const objective=OBJECTIVE;
 el('objective-progress').textContent=t('objective.progress',state.seen.length,objective.explored,state.resources.wood,objective.wood,state.resources.gold,objective.gold);
 el('objective-description').textContent=t('objective.description',objective.explored,objective.wood,objective.gold,turnLimit);
 const development=el('objective-development');development.hidden=false;development.textContent=t('objective.development',s.buildings.farm,objective.buildings,s.buildings.lumberMill,s.buildings.barracks,s.troops,objective.troops,state.hero.upgrades.command+state.hero.upgrades.scout,objective.upgrades);
 el('gather').textContent=t('orders.gather',GATHER_FOOD);
 el('recruit').textContent=t('recruit.action',RECRUIT_COST.food,RECRUIT_COST.gold);
 el('troops').textContent=t('settlement.troops',s.troops,TROOPS_PER_BARRACKS*s.buildings.barracks);
 for(const b of buildButtons){
  const type=b.dataset.build,level=s.buildings[type];
  el(type+'-level').textContent=t('building.level',level,MAX_BUILDING_LEVEL)+' · '+t('building.goldIncome',level);
  b.textContent=t(level>0?upgradeLabels[type]:buildLabels[type],BUILD_COSTS[type].wood,BUILD_COSTS[type].gold);
  b.disabled=buildStructure(state,type)===state;
  el(type+'-reason').textContent=b.disabled?t(blockedReason()||(level>=MAX_BUILDING_LEVEL?'reason.maximum':'reason.resources')):'';
 }
 el('market-info').textContent=t(marketOffer(state,'foodWood')?'market.rates':'market.locked',TRADE_ACTIONS);
 for(const b of tradeButtons){
  const type=b.dataset.trade,offer=marketOffer(state,type);
  b.hidden=!offer;
  b.disabled=trade(state,type)===state;
  b.textContent=offer?t('market.'+type,offer.cost,offer.amount):'';
 }
 el('recruit').disabled=recruitTroop(state)===state;
 el('recruit-reason').textContent=el('recruit').disabled?t(blockedReason()||(s.buildings.barracks===0?'reason.barracksFirst':s.troops>=TROOPS_PER_BARRACKS*s.buildings.barracks?'reason.barracksFull':'reason.resources')):'';
}
function render(){
 const seen=new Set(state.seen);
 renderMap(state,seen);
 el('rival-status').hidden=el('rival-legend').hidden=!state.rival;
 if(state.rival){const rg=RIVAL_GOAL;const ra=RIVAL_ACCELERATION_TURN;el('rival-status').textContent=t('rival.status',state.rival.length,rg,ra);}
 el('site-legend').hidden=false;
 const resolvedSites=new Set(state.resolvedSites??[]);
 const table=el('text-map'),rows=[];
 const head=document.createElement('tr');
 for(let x=0;x<=state.map[0].length;x++){const th=document.createElement('th');th.scope='col';th.textContent=x||' ';head.append(th);}
 rows.push(head);
 for(let y=0;y<state.map.length;y++){
  const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=t('map.row',y+1);row.append(th);
  for(let x=0;x<state.map[y].length;x++){
   const td=document.createElement('td'),k=x+','+y;
   const labels=[seen.has(k)?t('terrain.'+state.map[y][x]):t('map.unknown')];
   if(x===state.settlement.x&&y===state.settlement.y)labels.push(t('settlement.title'));
   if(x===state.hero.x&&y===state.hero.y)labels.push(t('map.hero'));
   if(seen.has(k)&&state.rival?.includes(k))labels.push(t('map.rival'));
   if(seen.has(k)&&state.sites?.[k]&&!resolvedSites.has(k))labels.push(t('site.'+state.sites[k]));
   td.textContent=labels.join(' · ');row.append(td);
  }
  rows.push(row);
 }
 table.replaceChildren(...rows);
 const h=state.hero;
 el('position').textContent=t('hero.position',h.x+1,h.y+1,t('terrain.'+state.map[h.y][h.x]),h.moves,BASE_MOVES+h.upgrades.scout,h.level,h.experience);
 for(const b of buttons){
  const next=moveHero(state,...b.dataset.move.split(',').map(Number));
  b.disabled=next===state;
  b.textContent=t(b.dataset.text)+(b.disabled?'':' (−'+(h.moves-next.hero.moves)+')');
 }
 el('gather').disabled=state.status!=='playing'||!!state.pendingEncounter||h.moves===0||!['forest','plains'].includes(state.map[h.y][h.x]);
 el('end').disabled=state.status!=='playing'||!!state.pendingEncounter;
 el('upgrade-points').textContent=t('hero.points',heroUpgradePoints(state),h.upgrades.command,h.upgrades.scout);
 for(const b of upgradeButtons)b.disabled=chooseHeroUpgrade(state,b.dataset.upgrade)===state;
 const e=state.pendingEncounter;
 el('fight').disabled=el('retreat').disabled=!e||state.status!=='playing';
 if(e){
  const result=predictEncounter(state);
  el('encounter').textContent=t('encounter.prediction',e.strength,result.playerStrength,t(result.victory?'encounter.victory':'encounter.defeat'),result.troopLosses,e.rewardGold,e.experience);
 }else el('encounter').textContent=t('encounter.none');
 const kind=availableSite(state);
 el('site-panel').hidden=!kind;
 if(kind){
  const reward=SITE_REWARDS[kind];
  el('site-info').textContent=t('site.'+kind)+' · '+t('site.reward.'+kind,reward.gold,reward.wood,reward.experience);
 }
 el('salvage').textContent=t('site.salvage',SALVAGE.wood);
 el('salvage').disabled=el('investigate').disabled=investigateSite(state)===state;
 renderSettlement();
}
function showMessage(){
 const key=state.status==='victory'?'result.victory':state.status==='defeat'?(state.rival?.length>=RIVAL_GOAL&&state.resources.food>0?'result.rival':'result.defeat'):message;
 el('message').textContent=t(key);
}
function apply(next,action){
 const changed=next!==state;state=next;
 message=changed?action:'message.unavailable';showMessage();
 if(changed)persistSave();
 render();
}
for(const b of buttons)b.addEventListener('click',()=>apply(moveHero(state,...b.dataset.move.split(',').map(Number)),'message.moved'));
el('investigate').addEventListener('click',()=>{const kind=availableSite(state);if(kind)apply(investigateSite(state),'site.done.'+kind);});
el('salvage').addEventListener('click',()=>apply(investigateSite(state,'salvage'),'site.salvaged'));
el('gather').addEventListener('click',()=>apply(gatherFood(state),'message.gathered'));
el('end').addEventListener('click',()=>apply(endTurn(state),'message.turn'));
el('fight').addEventListener('click',()=>apply(fightEncounter(state),'message.fight'));
el('retreat').addEventListener('click',()=>apply(retreatEncounter(state),'message.retreat'));
el('save-now').addEventListener('click',()=>persistSave(true));
el('restart').addEventListener('click',()=>{
 if(window.confirm(t('scenario.confirm')))apply(randomGame(el('scenario-mode').value==='rival'),'message.scenario');
});
for(const b of buildButtons)b.addEventListener('click',()=>apply(buildStructure(state,b.dataset.build),'message.build'));
for(const b of upgradeButtons)b.addEventListener('click',()=>apply(chooseHeroUpgrade(state,b.dataset.upgrade),'message.upgrade'));
for(const b of tradeButtons)b.addEventListener('click',()=>apply(trade(state,b.dataset.trade),'market.done'));
el('recruit').addEventListener('click',()=>apply(recruitTroop(state),'message.recruit'));
// Drag/pinch gestures are consumed before considering a movement tap.
const pointers=new Map();
let gesture=false,origin=null,touchPan=false;
const touchMode=el('map-touch-mode');
touchMode.addEventListener('click',()=>{
 touchPan=!touchPan;
 gesture=true;pointers.clear();
 viewport.classList.toggle('touch-pan',touchPan);
 touchMode.setAttribute('aria-pressed',String(touchPan));
 touchMode.textContent=t(touchPan?'map.scrollMode':'map.touchMode');
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||!camera)return;
 canvas.focus({preventScroll:true});
 if(e.pointerType!=='touch'||touchPan)canvas.setPointerCapture(e.pointerId);
 const point={x:e.clientX,y:e.clientY};
 if(!pointers.size){gesture=false;origin=point;}
 else gesture=true;
 pointers.set(e.pointerId,point);
});
canvas.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);
 if(!old)return;
 const point={x:e.clientX,y:e.clientY};
 if(e.pointerType==='touch'&&!touchPan){if(distance(origin,point)>6)gesture=true;return;}
 if(pointers.size===2){
  const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];
  const before=distance(old,other),after=distance(point,other),r=viewport.getBoundingClientRect();
  if(before>0&&after>0){
   pan((point.x-old.x)/2,(point.y-old.y)/2);
   zoom(after/before,(point.x+other.x)/2-r.left-viewport.clientLeft,(point.y+other.y)/2-r.top-viewport.clientTop);
  }
 }else if(pointers.size===1){
  if(!gesture&&distance(origin,point)>6){gesture=true;pan(point.x-origin.x,point.y-origin.y);}
  else if(gesture)pan(point.x-old.x,point.y-old.y);
 }
 pointers.set(e.pointerId,point);
});
canvas.addEventListener('pointerup',e=>{
 if(!pointers.has(e.pointerId))return;
 const tap=!gesture&&pointers.size===1&&distance(origin,{x:e.clientX,y:e.clientY})<=6;
 pointers.delete(e.pointerId);
 if(!tap)return;
 const r=viewport.getBoundingClientRect();
 if(e.clientX<r.left+viewport.clientLeft||e.clientY<r.top+viewport.clientTop||e.clientX>=r.left+viewport.clientLeft+viewport.clientWidth||e.clientY>=r.top+viewport.clientTop+viewport.clientHeight)return;
 const cell=pointerCell(canvas.getBoundingClientRect(),canvas.clientLeft,canvas.clientTop,canvas.clientWidth,canvas.clientHeight,e.clientX,e.clientY,state.map[0].length,state.map.length);
 if(cell)apply(moveHero(state,cell.x-state.hero.x,cell.y-state.hero.y),'message.moved');
});
for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(pointers.has(e.pointerId)){gesture=true;pointers.delete(e.pointerId);}});
canvas.addEventListener('wheel',e=>{
 if(!camera||!e.ctrlKey)return;
 e.preventDefault();
 const r=viewport.getBoundingClientRect();
 zoom(e.deltaY<0?1.2:1/1.2,e.clientX-r.left-viewport.clientLeft,e.clientY-r.top-viewport.clientTop);
},{passive:false});
canvas.addEventListener('keydown',e=>{
 const move=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
 if(move){e.preventDefault();if(e.shiftKey){if(camera)pan(-move[0]*camera.tile*2,-move[1]*camera.tile*2);}else apply(moveHero(state,...move),'message.moved');}
 else if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();zoom(e.key==='-'?1/1.25:1.25);}
 else if(e.key==='Home'){e.preventDefault();centerHero();}
});
el('zoom-in').addEventListener('click',()=>zoom(1.25));
el('zoom-out').addEventListener('click',()=>zoom(1/1.25));
el('center-hero').addEventListener('click',centerHero);
minimap.addEventListener('click',e=>{
 if(!camera)return;
 const cell=pointerCell(minimap.getBoundingClientRect(),minimap.clientLeft,minimap.clientTop,minimap.clientWidth,minimap.clientHeight,e.clientX,e.clientY,camera.size,camera.size);
 if(cell){camera=centerCamera(camera,cell.x,cell.y);paintCamera();}
});
if(ctx)new ResizeObserver(fitCamera).observe(viewport);
el('language').addEventListener('change',()=>{
 lang=el('language').value==='ru'?'ru':'en';
 try{localStorage.setItem('frontierlords.language',lang);}catch{}
 localize();showSave();showMessage();render();
});
localize();showSave();showMessage();render();
if(restored.status==='empty'||restored.status==='reset'){
 persistSave();
 if(restored.status==='reset'&&saveStatus==='saved'){saveStatus='reset';showSave();}
}
