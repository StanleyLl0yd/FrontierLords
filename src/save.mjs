import { createClusteredMap } from './map.mjs';
import {MAP_SIZE,CENTER,TURN_LIMIT,RIVAL_GOAL,RIVAL_ACCELERATION_TURN,BASE_MOVES,HERO_MAX_LEVEL,MAX_ENCOUNTER_XP,MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,MAX_SEED,meetsObjective,levelForExperience} from './rules.mjs';
import { encounterAt } from './combat.mjs';
import {createSites,SITE_REWARDS} from './sites.mjs';

export const SAVE_VERSION = 14;

const MAX_TEXT = 32768;
const MAX_SAFE_RESOURCE = 10000;
const ENVELOPE_KEYS = ['version', 'mode', 'state'];
const GAME_KEYS = ['seed', 'map', 'turn', 'hero', 'settlement', 'resources', 'seen', 'pendingEncounter', 'resolvedEncounters', 'status'];
const STATE_KEYS = ['seed', 'turn', 'hero', 'settlement', 'resources', 'seen', 'pendingEncounter', 'resolvedEncounters', 'status'];
const HERO_KEYS = ['x', 'y', 'moves', 'level', 'experience', 'upgrades'];
const UPGRADE_KEYS = ['command', 'scout'];
const SETTLEMENT_KEYS = ['x', 'y', 'buildings', 'troops'];
const BUILDING_KEYS = ['farm', 'lumberMill', 'barracks'];
const RESOURCE_KEYS = ['food', 'wood', 'gold'];
const PENDING_KEYS = ['strength', 'rewardGold', 'experience', 'x', 'y', 'fromX', 'fromY'];
const COORD = /^(?:0|[1-9][0-9]*),(?:0|[1-9][0-9]*)$/;

function invalid() { throw new Error('invalid save'); }
function isIntegerIn(value, min, max) { return Number.isInteger(value) && value >= min && value <= max; }
function key(x, y) { return x + ',' + y; }
function isRecord(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function exact(value, keys) {
  if (!isRecord(value)) invalid();
  const own = Object.keys(value);
  if (own.length !== keys.length) invalid();
  for (const name of keys) if (!Object.prototype.hasOwnProperty.call(value, name)) invalid();
  return value;
}
function sameMap(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  for (let y = 0; y < expected.length; y++) {
    if (!Array.isArray(actual[y]) || actual[y].length !== expected[y].length) return false;
    for (let x = 0; x < expected[y].length; x++) if (actual[y][x] !== expected[y][x]) return false;
  }
  return true;
}

function parseHero(raw, maxCell, mapSize) {
  exact(raw, HERO_KEYS);
  const { x, y, moves, level, experience } = raw;
  if (!isIntegerIn(x, 0, maxCell) || !isIntegerIn(y, 0, maxCell)) invalid();
  if (!isIntegerIn(experience, 0, mapSize*mapSize*MAX_ENCOUNTER_XP)) invalid();
  if (!Number.isInteger(level) || level !== levelForExperience(experience)) invalid();
  const upgrades = exact(raw.upgrades, UPGRADE_KEYS);
  const command = upgrades.command;
  const scout = upgrades.scout;
  if (!isIntegerIn(command, 0, HERO_MAX_LEVEL-1) || !isIntegerIn(scout, 0, HERO_MAX_LEVEL-1)) invalid();
  if (command + scout > level - 1) invalid();
  if (!isIntegerIn(moves, 0, BASE_MOVES + scout)) invalid();
  return { x, y, moves, level, experience, upgrades: { command, scout } };
}
function parseSettlement(raw, center) {
  exact(raw, SETTLEMENT_KEYS);
  const { x, y, troops } = raw;
  const { farm, lumberMill, barracks } = exact(raw.buildings, BUILDING_KEYS);
  if (!isIntegerIn(x, center, center) || !isIntegerIn(y, center, center)) invalid();
  if (!isIntegerIn(farm, 0, MAX_BUILDING_LEVEL) || !isIntegerIn(lumberMill, 0, MAX_BUILDING_LEVEL) || !isIntegerIn(barracks, 0, MAX_BUILDING_LEVEL)) invalid();
  if (!isIntegerIn(troops, 0, TROOPS_PER_BARRACKS * barracks)) invalid();
  return { buildings: { farm, lumberMill, barracks }, troops, x, y };
}
function parseResources(raw) {
  exact(raw, RESOURCE_KEYS);
  const { food, wood, gold } = raw;
  if (![food, wood, gold].every((value) => Number.isSafeInteger(value) && value >= 0 && value <= MAX_SAFE_RESOURCE)) invalid();
  return { food, wood, gold };
}
function parseCoordinateList(raw, maxCell) {
  if (!Array.isArray(raw) || raw.length > (maxCell+1)**2) invalid();
  const items = [];
  const set = new Set();
  for (let i = 0; i < raw.length; i++) {
    const text = raw[i];
    if (typeof text !== 'string' || !COORD.test(text) || set.has(text)) invalid();
    const comma = text.indexOf(',');
    const x = Number(text.slice(0, comma));
    const y = Number(text.slice(comma + 1));
    if (!isIntegerIn(x,0,maxCell) || !isIntegerIn(y,0,maxCell) || text !== key(x, y)) invalid();
    set.add(text);
    items.push({ text, x, y });
  }
  return { items, set };
}
function requireReveal(seen, x, y, maxCell) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx <= maxCell && ny >= 0 && ny <= maxCell && !seen.has(key(nx, ny))) invalid();
    }
  }
}

function normalizeState(raw, gameInput, rivalMode) {
  const mapSize=MAP_SIZE, maxCell=MAP_SIZE-1, center=CENTER;
  const turnLimit=TURN_LIMIT, rivalGoal=RIVAL_GOAL, rivalAcceleration=RIVAL_ACCELERATION_TURN;
  exact(raw, [...(gameInput ? GAME_KEYS : STATE_KEYS), 'resolvedSites', 'salvagedSites', ...(gameInput?['sites']:[]), ...(rivalMode ? ['rival'] : [])]);

  const seed = raw.seed;
  if (!isIntegerIn(seed, 0, MAX_SEED)) invalid();
  const map = createClusteredMap(mapSize, mapSize, seed);
  if (gameInput && !sameMap(raw.map, map)) invalid();

  const turn = raw.turn;
  if (!isIntegerIn(turn, 1, turnLimit+1)) invalid();
  const status = raw.status;
  if (status !== 'playing' && status !== 'victory' && status !== 'defeat') invalid();
  if (status === 'playing' && turn > turnLimit) invalid();

  const hero = parseHero(raw.hero, maxCell, mapSize);
  if (map[hero.y][hero.x] === 'water') invalid();

  const settlement = parseSettlement(raw.settlement, center);
  const resources = parseResources(raw.resources);

  const seen = parseCoordinateList(raw.seen, maxCell);
  requireReveal(seen.set, center, center, maxCell);
  requireReveal(seen.set, hero.x, hero.y, maxCell);

  const resolved = parseCoordinateList(raw.resolvedEncounters, maxCell);
  let experience = 0;
  for (const tile of resolved.items) {
    if (!seen.set.has(tile.text) || map[tile.y][tile.x] === 'water') invalid();
    const encounter = encounterAt(seed, tile.x, tile.y, mapSize);
    if (encounter === null) invalid();
    experience += encounter.experience;
  }
  const sites=createSites(map,seed);
  if(gameInput){
    exact(raw.sites,Object.keys(sites));
    for(const [coordinate,kind] of Object.entries(sites))if(raw.sites[coordinate]!==kind)invalid();
  }
  const visited=parseCoordinateList(raw.resolvedSites,maxCell);
  const salvage=parseCoordinateList(raw.salvagedSites,maxCell);
  for(const k of salvage.set)if(!visited.set.has(k))invalid();
  for(const tile of visited.items){
    if(!seen.set.has(tile.text)||!Object.hasOwn(sites,tile.text))invalid();
    if(encounterAt(seed,tile.x,tile.y,mapSize)&&!resolved.set.has(tile.text))invalid();
    if(!salvage.set.has(tile.text))experience+=SITE_REWARDS[sites[tile.text]].experience;
  }
  const resolvedSites=visited.items.map(tile=>tile.text);
  if (hero.experience !== experience) invalid();

  let pendingEncounter = null;
  if (raw.pendingEncounter !== null) {
    if (status !== 'playing') invalid();
    const pending = exact(raw.pendingEncounter, PENDING_KEYS);
    if (pending.x !== hero.x || pending.y !== hero.y) invalid();
    if (!isIntegerIn(pending.fromX, 0, maxCell) || !isIntegerIn(pending.fromY, 0, maxCell)) invalid();
    if (Math.abs(pending.fromX - pending.x) + Math.abs(pending.fromY - pending.y) !== 1) invalid();
    if (!seen.set.has(key(pending.fromX, pending.fromY))) invalid();
    requireReveal(seen.set, pending.fromX, pending.fromY, maxCell);
    if (encounterAt(seed, pending.fromX, pending.fromY, mapSize) && !resolved.set.has(key(pending.fromX, pending.fromY))) invalid();
    if (map[pending.fromY][pending.fromX] === 'water') invalid();
    if (resolved.set.has(key(pending.x, pending.y))) invalid();

    const encounter = encounterAt(seed, pending.x, pending.y, mapSize);
    if (encounter === null) invalid();
    if (pending.strength !== encounter.strength ||
        pending.rewardGold !== encounter.rewardGold ||
        pending.experience !== encounter.experience) invalid();

    pendingEncounter = {
      strength: pending.strength,
      rewardGold: pending.rewardGold,
      experience: pending.experience,
      x: pending.x,
      y: pending.y,
      fromX: pending.fromX,
      fromY: pending.fromY
    };
  }

  let rival;
  if (rivalMode) {
    const claims = parseCoordinateList(raw.rival, maxCell);
    const maxClaims = turn-1+Math.max(0,turn-rivalAcceleration);
    if (claims.items.length > Math.min(maxClaims, rivalGoal)) invalid();
    for (const tile of claims.items) {
      if (map[tile.y][tile.x] === 'water' || tile.text === key(center, center)) invalid();
      if (tile.text === key(hero.x, hero.y) && !pendingEncounter && status !== 'defeat') invalid();
    }
    rival = claims.items.map(tile => tile.text);
    if (status === 'playing' && rival.length >= rivalGoal) invalid();
  }
  const unresolvedHero = encounterAt(seed, hero.x, hero.y, mapSize) && !resolved.set.has(key(hero.x, hero.y));
  if ((status === 'playing' && !pendingEncounter || status === 'victory') && unresolvedHero) invalid();
  const objectiveMet = meetsObjective(seen.set.size,resources,settlement,hero);
  if (status === 'victory') {
    if (turn < 2 || resources.food <= 0 || !objectiveMet) invalid();
  } else if (status === 'defeat') {
    if (turn < turnLimit+1 && resources.food > 0 && !unresolvedHero && rival?.length !== rivalGoal) invalid();
    if ((turn === turnLimit+1 || rival?.length === rivalGoal) && resources.food > 0 && objectiveMet) invalid();
  }

  return {
    seed,
    map,
    turn,
    hero,
    settlement,
    resources,
    seen: seen.items.map((tile) => tile.text),
    pendingEncounter,
    resolvedEncounters: resolved.items.map((tile) => tile.text),
    status,
    sites, resolvedSites, salvagedSites:[...salvage.set],
    ...(rivalMode ? { rival } : {})
  };
}

function projectSave(state) {
  const hero = state.hero;
  const settlement = state.settlement;
  const resources = state.resources;
  const pending = state.pendingEncounter;
  return {
    version: SAVE_VERSION,
    mode: state.rival ? 'rival' : 'classic',
    state: {
      seed: state.seed,
      turn: state.turn,
      hero: {
        x: hero.x,
        y: hero.y,
        moves: hero.moves,
        level: hero.level,
        experience: hero.experience,
        upgrades: {
          command: hero.upgrades.command,
          scout: hero.upgrades.scout
        }
      },
      settlement: {
        buildings: {
          farm: settlement.buildings.farm,
          lumberMill: settlement.buildings.lumberMill,
          barracks: settlement.buildings.barracks
        },
        troops: settlement.troops,
        x: settlement.x,
        y: settlement.y
      },
      resources: {
        food: resources.food,
        wood: resources.wood,
        gold: resources.gold
      },
      seen: state.seen.slice(),
      pendingEncounter: pending === null ? null : {
        strength: pending.strength,
        rewardGold: pending.rewardGold,
        experience: pending.experience,
        x: pending.x,
        y: pending.y,
        fromX: pending.fromX,
        fromY: pending.fromY
      },
      resolvedEncounters: state.resolvedEncounters.slice(),
      status: state.status,
      resolvedSites:state.resolvedSites.slice(),
      salvagedSites:state.salvagedSites.slice(),
      ...(state.rival ? { rival: state.rival.slice() } : {})
    }
  };
}

export function encodeSave(state) {
  try {
    const clean = normalizeState(state, true, Object.hasOwn(state,'rival'));
    const text = JSON.stringify(projectSave(clean));
    decodeSave(text);
    return text;
  } catch {
    throw new Error('invalid state');
  }
}

export function decodeSave(text) {
  try {
    if (typeof text !== 'string' || text.length > MAX_TEXT) invalid();
    const envelope = JSON.parse(text);
    exact(envelope, ENVELOPE_KEYS);
    if (envelope.version !== SAVE_VERSION || !['classic','rival'].includes(envelope.mode)) invalid();
    return normalizeState(envelope.state, false, envelope.mode==='rival');
  } catch {
    throw new Error('invalid save');
  }
}