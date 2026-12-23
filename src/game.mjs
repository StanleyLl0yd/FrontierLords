import { createMap } from './map.mjs';
import { resolveProduction } from './economy.mjs';
import { encounterAt, resolveCombat } from './combat.mjs';

import { createSettlement, build, recruit, settlementProduction, settlementUpkeep } from './settlement.mjs';

import {MAP_SIZE,CENTER,TURN_LIMIT,RIVAL_GOAL,RIVAL_ACCELERATION_TURN,BASE_MOVES,GATHER_FOOD,meetsObjective,levelForExperience} from './rules.mjs';
export {RIVAL_GOAL,RIVAL_ACCELERATION_TURN} from './rules.mjs';
const key = (x,y) => x + ',' + y;
const inside = (map,x,y) => y >= 0 && y < map.length && x >= 0 && x < map[0].length;
function reveal(map, seen, x, y) {
  const next = new Set(seen);
  for (let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
    if (inside(map,x+dx,y+dy)) next.add(key(x+dx,y+dy));
  }
  return [...next];
}
function heroUpgrades(state) {
  // Older states default to zero ranks.
  return {command:0,scout:0,...state.hero.upgrades};
}
export function newGame(seed=42, rival=false) {
  const map=createMap(MAP_SIZE,MAP_SIZE,seed);
  const x=CENTER,y=CENTER;
  return {seed,map,turn:1,hero:{x,y,moves:BASE_MOVES,level:1,experience:0,upgrades:{command:0,scout:0}},settlement:{...createSettlement(),x,y},
    resources:{food:12,wood:8,gold:4},seen:reveal(map,[],x,y),
    pendingEncounter:null,resolvedEncounters:[],status:'playing',...(rival?{rival:[]}: {})};
}
export function moveHero(state,dx,dy) {
  if (state.status !== 'playing' || state.pendingEncounter || !Number.isInteger(dx) || !Number.isInteger(dy) ||
      Math.abs(dx)+Math.abs(dy)!==1 || state.hero.moves===0) return state;
  const x=state.hero.x+dx,y=state.hero.y+dy;
  if (!inside(state.map,x,y) || state.map[y][x]==='water') return state;
  const seen=reveal(state.map,state.seen,x,y);
  const next={...state,hero:{...state.hero,x,y,moves:state.hero.moves-1},seen};
  if (!state.resolvedEncounters.includes(key(x,y))) {
    const encounter=encounterAt(state.seed,x,y);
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
  const candidates=[];
  for(let y=0;y<state.map.length;y++)for(let x=0;x<state.map[y].length;x++){
    const k=key(x,y),terrain=state.map[y][x];
    if(terrain==='water'||seen.has(k)||claimed.has(k))continue;
    const adjacent=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>claimed.has(key(x+dx,y+dy)));
    if(claimed.size?!adjacent:Math.min(x,y,state.map.length-1-y,state.map[0].length-1-x)>0)continue;
    candidates.push({k,score:(terrain==='plains'?0:20)-Math.abs(x-CENTER)-Math.abs(y-CENTER)});
  }
  candidates.sort((a,b)=>b.score-a.score);
  if(!candidates.length&&claimed.size){
    for(let y=0;y<state.map.length;y++)for(let x=0;x<state.map[y].length;x++){
      const k=key(x,y),terrain=state.map[y][x];
      if(terrain==='water'||seen.has(k)||claimed.has(k)||Math.min(x,y,state.map.length-1-y,state.map[0].length-1-x)>0)continue;
      candidates.push({k,score:(terrain==='plains'?0:20)-Math.abs(x-CENTER)-Math.abs(y-CENTER)});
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
  // Spend one earned point without mutating the existing state.
  return {...state,hero:{...state.hero,upgrades:{...upgrades,[type]:upgrades[type]+1}}};
}
export function endTurn(state) {
  if (state.status!=='playing' || state.pendingEncounter) return state;
  const resources=resolveProduction(state.resources,settlementProduction(state.settlement),settlementUpkeep(state.settlement));
  const won=meetsObjective(state.seen.length,resources);
  let rival=state.rival && expandRival(state);
  if(rival&&state.turn>=RIVAL_ACCELERATION_TURN&&rival.length<RIVAL_GOAL)rival=expandRival({...state,rival});
  const status=resources.food===0?'defeat':won?'victory':state.turn>=TURN_LIMIT||rival?.length>=RIVAL_GOAL?'defeat':'playing';
  // Scout actions are granted only on the turn reset.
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
  // Prediction includes the hero's command rank.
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
  return {...state,hero:{...state.hero,x:fromX,y:fromY},pendingEncounter:null};
}