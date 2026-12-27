import { createClusteredMap } from './map.mjs';
import { resolveProduction } from './economy.mjs';
import { encounterAt, resolveCombat } from './combat.mjs';
import {createSites,availableSite,SITE_REWARDS,SALVAGE} from './sites.mjs';

import { createSettlement, build, recruit, settlementProduction, settlementUpkeep } from './settlement.mjs';

import {MAP_SIZE,CENTER,TURN_LIMIT,RIVAL_GOAL,RIVAL_ACCELERATION_TURN,BASE_MOVES,GATHER_FOOD,meetsObjective,levelForExperience} from './rules.mjs';
export {RIVAL_GOAL,RIVAL_ACCELERATION_TURN} from './rules.mjs';

const key = (x,y) => x + ',' + y;
function mapSize(state){return state.map[0].length;}
function inside(map,x,y) { return y >= 0 && y < map.length && x >= 0 && x < map[0].length; }
function reveal(map, seen, x, y) {
  const next = new Set(seen);
  for (let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
    if (inside(map,x+dx,y+dy)) next.add(key(x+dx,y+dy));
  }
  return [...next];
}
function heroUpgrades(state) {
  return {command:0,scout:0,...state.hero.upgrades};
}
export function newGame(seed=42, rival=false) {
  const map=createClusteredMap(MAP_SIZE,MAP_SIZE,seed);
  const x=CENTER,y=CENTER;
  return {seed,map,turn:1,hero:{x,y,moves:BASE_MOVES,level:1,experience:0,upgrades:{command:0,scout:0}},settlement:{...createSettlement(),x,y},
    resources:{food:12,wood:8,gold:4},seen:reveal(map,[],x,y),
    pendingEncounter:null,resolvedEncounters:[],status:'playing',sites:createSites(map,seed),resolvedSites:[],salvagedSites:[],...(rival?{rival:[]}: {})};
}
export function moveHero(state,dx,dy) {
  if (state.status !== 'playing' || state.pendingEncounter || !Number.isInteger(dx) || !Number.isInteger(dy) ||
      Math.abs(dx)+Math.abs(dy)!==1 || state.hero.moves===0) return state;
  const x=state.hero.x+dx,y=state.hero.y+dy;
  if (!inside(state.map,x,y) || state.map[y][x]==='water') return state;
  const seen=reveal(state.map,state.seen,x,y);
  const size=mapSize(state);
  const next={...state,hero:{...state.hero,x,y,moves:Math.max(0,state.hero.moves-(state.map[y][x]==='plains'?1:2))},seen};
  if (!state.resolvedEncounters.includes(key(x,y))) {
    const encounter=encounterAt(state.seed,x,y,size);
    if (encounter) return {...next,pendingEncounter:{...encounter,x,y,fromX:state.hero.x,fromY:state.hero.y}};
  }
  return reclaim(next);
}
function reclaim(state) {
  const tile=key(state.hero.x,state.hero.y);
  return state.rival?.includes(tile)?{...state,rival:state.rival.filter(k=>k!==tile)}:state;
}
function expandRival(state) {
  const claimed=new Set(state.rival),seen=new Set(state.seen);
  const size=mapSize(state);
  const c=CENTER;
  const candidates=[];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=key(x,y),terrain=state.map[y][x];
    if(terrain==='water'||seen.has(k)||claimed.has(k))continue;
    const adjacent=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>claimed.has(key(x+dx,y+dy)));
    if(claimed.size?!adjacent:Math.min(x,y,size-1-y,size-1-x)>0)continue;
    candidates.push({k,score:(terrain==='plains'?0:20)-Math.abs(x-c)-Math.abs(y-c)});
  }
  candidates.sort((a,b)=>b.score-a.score);
  if(!candidates.length&&claimed.size){
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const k=key(x,y),terrain=state.map[y][x];
      if(terrain==='water'||seen.has(k)||claimed.has(k)||Math.min(x,y,size-1-y,size-1-x)>0)continue;
      candidates.push({k,score:(terrain==='plains'?0:20)-Math.abs(x-c)-Math.abs(y-c)});
    }
    candidates.sort((a,b)=>b.score-a.score);
  }
  return candidates.length?[...claimed,candidates[0].k]:state.rival;
}
function applySettlementOrder(state,result) {
  return result.ok ? {...state,settlement:result.settlement,resources:result.resources} : state;
}
export function buildStructure(state,type) {
  return state.status==='playing' && !state.pendingEncounter ? applySettlementOrder(state,build(state.settlement,state.resources,type)) : state;
}
export function recruitTroop(state) {
  return state.status==='playing' && !state.pendingEncounter ? applySettlementOrder(state,recruit(state.settlement,state.resources)) : state;
}
export function heroUpgradePoints(state) {
  const upgrades=heroUpgrades(state);
  return state.hero.level-1-upgrades.command-upgrades.scout;
}
export function chooseHeroUpgrade(state,type) {
  if (state.status!=='playing' || state.pendingEncounter || (type!=='command' && type!=='scout') ||
      heroUpgradePoints(state)<=0) return state;
  const upgrades=heroUpgrades(state);
  return {...state,hero:{...state.hero,upgrades:{...upgrades,[type]:upgrades[type]+1}}};
}
export function endTurn(state) {
  if (state.status!=='playing' || state.pendingEncounter) return state;
  const resources=resolveProduction(state.resources,settlementProduction(state.settlement),settlementUpkeep(state.settlement));
  const won=meetsObjective(state.seen.length,resources,state.settlement,state.hero);
  let rival=state.rival && expandRival(state);
  const accel=RIVAL_ACCELERATION_TURN;
  const rg=RIVAL_GOAL;
  if(rival&&state.turn>=accel&&rival.length<rg)rival=expandRival({...state,rival});
  const tl=TURN_LIMIT;
  const status=resources.food===0?'defeat':won?'victory':state.turn>=tl||rival?.length>=rg?'defeat':'playing';
  const moves=BASE_MOVES+heroUpgrades(state).scout;
  return {...state,resources,status,turn:state.turn+1,hero:{...state.hero,moves},...(rival?{rival}: {})};
}
export function gatherFood(state) {
  if(state.status!=='playing' || state.pendingEncounter || state.hero.moves===0) return state;
  const {x,y}=state.hero;
  if(!['forest','plains'].includes(state.map[y][x])) return state;
  return {...state,hero:{...state.hero,moves:state.hero.moves-1},
    resources:{...state.resources,food:state.resources.food+GATHER_FOOD}};
}
export function predictEncounter(state) {
  if (!state.pendingEncounter) return null;
  const pending=state.pendingEncounter;
  return resolveCombat({troops:state.settlement.troops,level:state.hero.level,
    enemyStrength:pending.strength,command:heroUpgrades(state).command});
}
export function fightEncounter(state) {
  if (state.status!=='playing' || !state.pendingEncounter) return state;
  const pending=state.pendingEncounter;
  const coordinate=key(pending.x,pending.y);
  if (state.resolvedEncounters.includes(coordinate)) return {...state,pendingEncounter:null};
  const troops=state.settlement.troops;
  const outcome=predictEncounter(state);
  const settlement={...state.settlement,troops:troops-outcome.troopLosses};
  if (!outcome.victory) return {...state,settlement,pendingEncounter:null,status:'defeat'};
  const experience=state.hero.experience+pending.experience;
  return reclaim({...state,settlement,resources:{...state.resources,gold:state.resources.gold+pending.rewardGold},
    hero:{...state.hero,experience,level:levelForExperience(experience)},
    pendingEncounter:null,resolvedEncounters:[...state.resolvedEncounters,coordinate]});
}
export function retreatEncounter(state) {
  if (state.status!=='playing' || !state.pendingEncounter) return state;
  const {fromX,fromY}=state.pendingEncounter;
  return {...state,hero:{...state.hero,x:fromX,y:fromY,moves:0},pendingEncounter:null};
}
export function investigateSite(state,choice='investigate'){
 if(choice!=='investigate'&&choice!=='salvage')return state;
 if(state.status!=='playing'||state.pendingEncounter||state.hero.moves===0)return state;
 const kind=availableSite(state);
 if(!kind)return state;
 const coordinate=key(state.hero.x,state.hero.y);
 if(encounterAt(state.seed,state.hero.x,state.hero.y,mapSize(state))&&!state.resolvedEncounters.includes(coordinate))return state;
 const reward=choice==='salvage'?SALVAGE:SITE_REWARDS[kind],experience=state.hero.experience+reward.experience;
 return {...state,hero:{...state.hero,moves:state.hero.moves-1,experience,level:levelForExperience(experience)},
  resources:{...state.resources,gold:state.resources.gold+reward.gold,wood:state.resources.wood+reward.wood},
  salvagedSites:choice==='salvage'?[...state.salvagedSites,coordinate]:state.salvagedSites,
  resolvedSites:[...state.resolvedSites,coordinate]};
}

export const TRADE_ACTIONS=3;
export function marketOffer(state,type){
 const {farm,lumberMill}=state.settlement.buildings;
 if(!farm||!lumberMill)return null;
 if(type==='woodGold')return {pay:'wood',cost:6,get:'gold',amount:lumberMill>=2?5:3};
 if(type==='foodWood'||type==='foodGold')
  return {pay:'food',cost:6,get:type==='foodWood'?'wood':'gold',amount:farm>=2?3:2};
 return null;
}
export function trade(state,type){
 if(state.status!=='playing'||state.pendingEncounter||state.hero.moves<TRADE_ACTIONS)return state;
 const offer=marketOffer(state,type);
 if(!offer)return state;
 const {pay,cost,get,amount}=offer,r=state.resources;
 if(r[pay]<cost)return state;
 return {...state,hero:{...state.hero,moves:state.hero.moves-TRADE_ACTIONS},
  resources:{...r,[pay]:r[pay]-cost,[get]:r[get]+amount}};
}
