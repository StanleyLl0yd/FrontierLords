# M2 hero upgrade choices
Return one JSON object only, with keys "src/game.mjs" and "src/combat.mjs" and string values containing complete replacement source. No external tools, no markdown. Preserve all existing exported APIs and behavior when upgrades are zero. Add hero.upgrades={command:0,scout:0} to newGame. Levels continue to advance automatically by experience, up to 5; each earned level grants one unspent upgrade point. Export heroUpgradePoints(state) returning level minus 1 minus used ranks. Export chooseHeroUpgrade(state,type) supporting only 'command' and 'scout', immutable, no-op for unknown type, no points, pending encounter, terminal state. Command adds +1 combat strength per rank (no change to troop-loss formula); add optional command=0 argument to resolveCombat input, validate integer 0..4, and use it in player strength. Scout adds +1 action per rank, awarded only when endTurn resets moves, not immediately on purchase. Export predictEncounter(state) returning null when no pending encounter and otherwise the resolveCombat result with command included. fightEncounter must use the same prediction. Keep retreat, rewards, duplicate protection, and all other behavior unchanged. No network or dependencies. Keep concise English comments. Current source:
--- src/game.mjs ---
import { createMap } from './map.mjs';
import { resolveProduction } from './economy.mjs';
import { encounterAt, resolveCombat } from './combat.mjs';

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
  return {seed,map,turn:1,hero:{x,y,moves:3,level:1,experience:0},settlement:{...createSettlement(),x,y},
    resources:{food:12,wood:8,gold:4},seen:reveal(map,[],x,y),
    pendingEncounter:null,resolvedEncounters:[],status:'playing'};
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
  return next;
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
export function endTurn(state) {
  if (state.status!=='playing' || state.pendingEncounter) return state;
  const resources=resolveProduction(state.resources,settlementProduction(state.settlement),settlementUpkeep(state.settlement));
  const won=state.seen.length>=45 && resources.wood>=20 && resources.gold>=10;
  const status=resources.food===0?'defeat':won?'victory':state.turn>=TURN_LIMIT?'defeat':'playing';
  return {...state,resources,status,turn:state.turn+1,hero:{...state.hero,moves:3}};
}
export function gatherFood(state) {
  if(state.status!=='playing' || state.pendingEncounter || state.hero.moves===0) return state;
  const {x,y}=state.hero;
  if(!['forest','plains'].includes(state.map[y][x])) return state;
  return {...state,hero:{...state.hero,moves:state.hero.moves-1},
    resources:{...state.resources,food:state.resources.food+3}};
}
export function fightEncounter(state) {
  if (state.status!=='playing' || !state.pendingEncounter) return state;
  const pending=state.pendingEncounter;
  const coordinate=key(pending.x,pending.y);
  if (state.resolvedEncounters.includes(coordinate)) return {...state,pendingEncounter:null};
  const troops=state.settlement.troops;
  const outcome=resolveCombat({troops,level:state.hero.level,enemyStrength:pending.strength});
  const settlement={...state.settlement,troops:troops-outcome.troopLosses};
  if (!outcome.victory) return {...state,settlement,pendingEncounter:null,status:'defeat'};
  const experience=state.hero.experience+pending.experience;
  return {...state,settlement,resources:{...state.resources,gold:state.resources.gold+pending.rewardGold},
    hero:{...state.hero,experience,level:Math.min(5,1+Math.floor(experience/5))},
    pendingEncounter:null,resolvedEncounters:[...state.resolvedEncounters,coordinate]};
}
export function retreatEncounter(state) {
  if (state.status!=='playing' || !state.pendingEncounter) return state;
  const {fromX,fromY}=state.pendingEncounter;
  return {...state,hero:{...state.hero,x:fromX,y:fromY},pendingEncounter:null};
}

--- src/combat.mjs ---
const MAX_UINT32 = 0xffffffff;

function assertIntegerInRange(value, min, max, name) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
  }
}

function mix32(value) {
  let h = value >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

function hashCell(seed, x, y) {
  let h = seed >>> 0;
  h = mix32(h ^ Math.imul(x + 1, 0x9e3779b1));
  h = mix32(h ^ Math.imul(y + 1, 0x85ebca6b));
  return h;
}

function deriveStat(hash, salt) {
  return mix32((hash ^ salt) >>> 0);
}

export function encounterAt(seed, x, y) {
  assertIntegerInRange(seed, 0, MAX_UINT32, 'seed');
  assertIntegerInRange(x, 0, 10, 'x');
  assertIntegerInRange(y, 0, 10, 'y');

  if (x >= 4 && x <= 6 && y >= 4 && y <= 6) {
    return null;
  }

  const hash = hashCell(seed, x, y);
  if (hash % 100 >= 15) {
    return null;
  }

  return {
    strength: 2 + (deriveStat(hash, 0x243f6a88) % 7),
    rewardGold: 2 + (deriveStat(hash, 0x85a308d3) % 4),
    experience: 2 + (deriveStat(hash, 0x13198a2e) % 4)
  };
}

export function resolveCombat(input) {
  if (input === null || typeof input !== 'object') {
    throw new RangeError('resolveCombat expects an object with troops, level, and enemyStrength');
  }

  const { troops, level, enemyStrength } = input;
  assertIntegerInRange(troops, 0, 9, 'troops');
  assertIntegerInRange(level, 1, 5, 'level');
  assertIntegerInRange(enemyStrength, 2, 8, 'enemyStrength');

  const playerStrength = 2 * level + 2 * troops;
  const victory = playerStrength >= enemyStrength;
  const troopLosses = victory
    ? Math.min(troops, Math.floor(enemyStrength / 4))
    : Math.min(troops, Math.ceil(enemyStrength / 3));

  return { victory, troopLosses, playerStrength };
}
