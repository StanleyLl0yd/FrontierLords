# M3 versioned local saves
Return only full contents of a new src/save.mjs ES module. Do not edit any other file or use tools. Implement export const SAVE_VERSION=1, export function encodeSave(state) -> JSON string (throws on invalid state), export function decodeSave(text) -> restored game state (throws on invalid input). No storage or browser APIs; no network, dependencies, eval, or arbitrary object merging. Import newGame from './game.mjs' and encounterAt from './combat.mjs'. Save envelope exactly {version:1,state:{seed,turn,hero,settlement,resources,seen,pendingEncounter,resolvedEncounters,status}}. Exclude map; reconstruct deterministic map via newGame(seed). Strictly bound text <= 32768 chars before JSON.parse. Reject non-string, malformed JSON, unknown version, arrays/nonobjects where objects expected, unknown/missing fields, non-integers/range violations. Rebuild only explicitly validated fields. Validate seed uint32, turn 1..31 (playing max 30), status playing/victory/defeat, hero x/y 0..10 traversable, moves 0..3+scout, XP 0..605, level=min(5,1+floor(XP/5)), command/scout each 0..4 and sum <=level-1. Settlement fixed x/y 5,5, buildings farm/lumberMill/barracks 0..3, troops 0..3*barracks. Resources nonnegative safe integers <=10000, not require positive food when playing (last recruitment may spend down to zero). Seen/resolved arrays bounded length 121, unique canonical 'x,y' coordinates 0..10. Seen contains 3x3 in-bounds reveal around both settlement and hero. Each resolved tile seen, traversable, encounterAt non-null; XP equals sum of resolved encounter experience; no duplicate rewards. Pending is null or exact object {strength,rewardGold,experience,x,y,fromX,fromY}; only playing, position equals hero, from adjacent traversable and seen, target unresolved, stats match encounterAt. Terminal victory requires resources and exploration objective satisfied, food>0, turn>=2; defeat may be from combat before turn limit or endTurn. Encode by projecting exact fields and validating via decode; preserve valid state exactly in round-trip including pending and upgrades and terminal. Exclude map from saved representation, reject an altered input map if encoding by comparing to regenerated map. No unbounded allocations; errors should be simple and not include raw user data. Keep concise. Current game source:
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
function heroUpgrades(state) {
  // Older states default to zero ranks.
  return {command:0,scout:0,...state.hero.upgrades};
}
export function newGame(seed=42) {
  const map=createMap(11,11,seed);
  const x=5,y=5;
  return {seed,map,turn:1,hero:{x,y,moves:3,level:1,experience:0,upgrades:{command:0,scout:0}},settlement:{...createSettlement(),x,y},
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
  const won=state.seen.length>=45 && resources.wood>=20 && resources.gold>=10;
  const status=resources.food===0?'defeat':won?'victory':state.turn>=TURN_LIMIT?'defeat':'playing';
  // Scout actions are granted only on the turn reset.
  const moves=3+heroUpgrades(state).scout;
  return {...state,resources,status,turn:state.turn+1,hero:{...state.hero,moves}};
}
export function gatherFood(state) {
  if(state.status!=='playing' || state.pendingEncounter || state.hero.moves===0) return state;
  const {x,y}=state.hero;
  if(!['forest','plains'].includes(state.map[y][x])) return state;
  return {...state,hero:{...state.hero,moves:state.hero.moves-1},
    resources:{...state.resources,food:state.resources.food+3}};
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
  return {...state,settlement,resources:{...state.resources,gold:state.resources.gold+pending.rewardGold},
    hero:{...state.hero,experience,level:Math.min(5,1+Math.floor(experience/5))},
    pendingEncounter:null,resolvedEncounters:[...state.resolvedEncounters,coordinate]};
}
export function retreatEncounter(state) {
  if (state.status!=='playing' || !state.pendingEncounter) return state;
  const {fromX,fromY}=state.pendingEncounter;
  return {...state,hero:{...state.hero,x:fromX,y:fromY},pendingEncounter:null};
}
Current combat source:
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

  const { troops, level, enemyStrength, command = 0 } = input;
  assertIntegerInRange(troops, 0, 9, 'troops');
  assertIntegerInRange(level, 1, 5, 'level');
  assertIntegerInRange(enemyStrength, 2, 8, 'enemyStrength');
  assertIntegerInRange(command, 0, 4, 'command');

  // Command adds to player strength only; troop losses keep their formula.
  const playerStrength = 2 * level + 2 * troops + command;
  const victory = playerStrength >= enemyStrength;
  const troopLosses = victory
    ? Math.min(troops, Math.floor(enemyStrength / 4))
    : Math.min(troops, Math.ceil(enemyStrength / 3));

  return { victory, troopLosses, playerStrength };
}