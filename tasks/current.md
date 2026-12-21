# M2 combat integration
Return only complete replacement src/game.mjs source. No markdown or tools. Preserve settlement API and existing game behavior outside encounters. Import encounterAt(seed,x,y) and resolveCombat({troops,level,enemyStrength}) from './combat.mjs'. newGame adds hero.level=1, hero.experience=0, pendingEncounter=null, resolvedEncounters=[]; preserve hero fields on movement. On legal movement into unresolved encounter tile, move and reveal normally, spend one action, set pendingEncounter with strength,rewardGold,experience,x,y,fromX,fromY. While pending, reject move, gather, build, recruit, endTurn by returning original state. Export fightEncounter(state), retreatEncounter(state). Both reject absent pending or terminal state. Retreat returns hero to previous tile, keeps spent action and fog, clears pending without marking resolved or rewards. Fight uses combat module, deducts losses from settlement.troops, on victory marks coordinate resolved exactly once, awards gold and XP, level=min(5,1+floor(totalXP/5)); on loss clears pending and sets defeat. No mutation. No repeated rewards, no water encounters. Keep existing victory and defeat rules. Existing exploration tests may require explicit encounter handling; do not silently bypass encounters. Existing game source:
import { createMap } from './map.mjs';
import { resolveProduction } from './economy.mjs';

import { createSettlement, build, recruit, settlementProduction, settlementUpkeep } from './settlement.mjs';

const TURN_LIMIT = 30;
const key = (x,y) => x + ',' + y;
const inside = (map,x,y) => y >= 0 && y < map.length && x >= 0 && x < map[0].length;
function reveal(map, seen, x, y) {
  const next = new Set(seen);
  for (let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
    if (inside(map,x+dx,y+dy)) next.add(key(x+dx,y+dy));
  }
  return [...next];
}
export function newGame(seed=42) {
  const map=createMap(11,11,seed);
  const x=5,y=5;
  return {seed,map,turn:1,hero:{x,y,moves:3},settlement:{...createSettlement(),x,y},
    resources:{food:12,wood:8,gold:4},seen:reveal(map,[],x,y),
    status:'playing'};
}
export function moveHero(state,dx,dy) {
  if (state.status !== 'playing' || !Number.isInteger(dx) || !Number.isInteger(dy) ||
      Math.abs(dx)+Math.abs(dy)!==1 || state.hero.moves===0) return state;
  const x=state.hero.x+dx,y=state.hero.y+dy;
  if (!inside(state.map,x,y) || state.map[y][x]==='water') return state;
  const seen=reveal(state.map,state.seen,x,y);
  return {...state,hero:{x,y,moves:state.hero.moves-1},seen};
}
function applySettlementOrder(state,result) {
  return result.ok ? {...state,settlement:result.settlement,resources:result.resources} : state;
}
export function buildStructure(state,type) {
  return state.status==='playing' ? applySettlementOrder(state,build(state.settlement,state.resources,type)) : state;
}
export function recruitTroop(state) {
  return state.status==='playing' ? applySettlementOrder(state,recruit(state.settlement,state.resources)) : state;
}
export function endTurn(state) {
  if (state.status!=='playing') return state;
  const resources=resolveProduction(state.resources,settlementProduction(state.settlement),settlementUpkeep(state.settlement));
  const won=state.seen.length>=45 && resources.wood>=20 && resources.gold>=10;
  const status=resources.food===0?'defeat':won?'victory':state.turn>=TURN_LIMIT?'defeat':'playing';
  return {...state,resources,status,turn:state.turn+1,hero:{...state.hero,moves:3}};
}
export function gatherFood(state) {
  if(state.status!=='playing' || state.hero.moves===0) return state;
  const {x,y}=state.hero;
  if(!['forest','plains'].includes(state.map[y][x])) return state;
  return {...state,hero:{...state.hero,moves:state.hero.moves-1},
    resources:{...state.resources,food:state.resources.food+3}};
}
