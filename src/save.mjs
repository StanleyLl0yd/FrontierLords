import { newGame } from './game.mjs';
import {MAP_SIZE,CENTER,TURN_LIMIT,RIVAL_GOAL,RIVAL_ACCELERATION_TURN,BASE_MOVES,HERO_MAX_LEVEL,MAX_ENCOUNTER_XP,MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,MAX_SEED,meetsObjective,levelForExperience} from './rules.mjs';
import { encounterAt } from './combat.mjs';

export const SAVE_VERSION = 1;
const LEGACY_RIVAL_SAVE_VERSION = 2;
export const RIVAL_SAVE_VERSION = 3;

const MAX_TEXT = 32768;
const MAX_CELL = MAP_SIZE-1;
const MAX_SAFE_RESOURCE = 10000;
const ENVELOPE_KEYS = ['version', 'state'];
const GAME_KEYS = ['seed', 'map', 'turn', 'hero', 'settlement', 'resources', 'seen', 'pendingEncounter', 'resolvedEncounters', 'status'];
const STATE_KEYS = ['seed', 'turn', 'hero', 'settlement', 'resources', 'seen', 'pendingEncounter', 'resolvedEncounters', 'status'];
const HERO_KEYS = ['x', 'y', 'moves', 'level', 'experience', 'upgrades'];
const UPGRADE_KEYS = ['command', 'scout'];
const SETTLEMENT_KEYS = ['x', 'y', 'buildings', 'troops'];
const BUILDING_KEYS = ['farm', 'lumberMill', 'barracks'];
const RESOURCE_KEYS = ['food', 'wood', 'gold'];
const PENDING_KEYS = ['strength', 'rewardGold', 'experience', 'x', 'y', 'fromX', 'fromY'];
const COORD = /^(?:0|[1-9][0-9]*),(?:0|[1-9][0-9]*)$/;

function invalid() {
  throw new Error('invalid save');
}

function isIntegerIn(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function key(x, y) {
  return x + ',' + y;
}

function isRecord(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function exact(value, keys) {
  if (!isRecord(value)) invalid();
  const own = Object.keys(value);
  if (own.length !== keys.length) invalid();
  for (const name of keys) {
    if (!Object.prototype.hasOwnProperty.call(value, name)) invalid();
  }
  return value;
}

function sameMap(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  for (let y = 0; y < expected.length; y++) {
    if (!Array.isArray(actual[y]) || actual[y].length !== expected[y].length) return false;
    for (let x = 0; x < expected[y].length; x++) {
      if (actual[y][x] !== expected[y][x]) return false;
    }
  }
  return true;
}

function parseHero(raw) {
  exact(raw, HERO_KEYS);
  const { x, y, moves, level, experience } = raw;
  if (!isIntegerIn(x, 0, MAX_CELL) || !isIntegerIn(y, 0, MAX_CELL)) invalid();
  if (!isIntegerIn(experience, 0, MAP_SIZE*MAP_SIZE*MAX_ENCOUNTER_XP)) invalid();
  if (!Number.isInteger(level) || level !== levelForExperience(experience)) invalid();

  const upgrades = exact(raw.upgrades, UPGRADE_KEYS);
  const command = upgrades.command;
  const scout = upgrades.scout;
  if (!isIntegerIn(command, 0, HERO_MAX_LEVEL-1) || !isIntegerIn(scout, 0, HERO_MAX_LEVEL-1)) invalid();
  if (command + scout > level - 1) invalid();
  if (!isIntegerIn(moves, 0, BASE_MOVES + scout)) invalid();

  return { x, y, moves, level, experience, upgrades: { command, scout } };
}

function parseSettlement(raw) {
  exact(raw, SETTLEMENT_KEYS);
  const { x, y, troops } = raw;
  const { farm, lumberMill, barracks } = exact(raw.buildings, BUILDING_KEYS);
  if (!isIntegerIn(x, CENTER, CENTER) || !isIntegerIn(y, CENTER, CENTER)) invalid();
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

function parseCoordinateList(raw) {
  if (!Array.isArray(raw) || raw.length > MAP_SIZE*MAP_SIZE) invalid();
  const items = [];
  const set = new Set();
  for (let i = 0; i < raw.length; i++) {
    const text = raw[i];
    if (typeof text !== 'string' || !COORD.test(text) || set.has(text)) invalid();
    const comma = text.indexOf(',');
    const x = Number(text.slice(0, comma));
    const y = Number(text.slice(comma + 1));
    if (!isIntegerIn(x,0,MAX_CELL) || !isIntegerIn(y,0,MAX_CELL) || text !== key(x, y)) invalid();
    set.add(text);
    items.push({ text, x, y });
  }
  return { items, set };
}

function requireReveal(seen, x, y) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx <= MAX_CELL && ny >= 0 && ny <= MAX_CELL && !seen.has(key(nx, ny))) invalid();
    }
  }
}

function normalizeState(raw, gameInput, rivalMode, legacyRival = false) {
  const keys=gameInput ? GAME_KEYS : STATE_KEYS;
  exact(raw, rivalMode ? [...keys,'rival'] : keys);

  const seed = raw.seed;
  if (!isIntegerIn(seed, 0, MAX_SEED)) invalid();
  const base = newGame(seed);
  const map = base.map;
  if (gameInput && !sameMap(raw.map, map)) invalid();

  const turn = raw.turn;
  if (!isIntegerIn(turn, 1, TURN_LIMIT+1)) invalid();
  const status = raw.status;
  if (status !== 'playing' && status !== 'victory' && status !== 'defeat') invalid();
  if (status === 'playing' && turn > TURN_LIMIT) invalid();

  const hero = parseHero(raw.hero);
  if (map[hero.y][hero.x] === 'water') invalid();

  const settlement = parseSettlement(raw.settlement);
  const resources = parseResources(raw.resources);

  const seen = parseCoordinateList(raw.seen);
  requireReveal(seen.set, CENTER, CENTER);
  requireReveal(seen.set, hero.x, hero.y);

  const resolved = parseCoordinateList(raw.resolvedEncounters);
  let experience = 0;
  for (const tile of resolved.items) {
    if (!seen.set.has(tile.text) || map[tile.y][tile.x] === 'water') invalid();
    const encounter = encounterAt(seed, tile.x, tile.y);
    if (encounter === null) invalid();
    experience += encounter.experience;
  }
  if (hero.experience !== experience) invalid();

  let pendingEncounter = null;
  if (raw.pendingEncounter !== null) {
    if (status !== 'playing') invalid();
    const pending = exact(raw.pendingEncounter, PENDING_KEYS);
    if (pending.x !== hero.x || pending.y !== hero.y) invalid();
    if (!isIntegerIn(pending.fromX, 0, MAX_CELL) || !isIntegerIn(pending.fromY, 0, MAX_CELL)) invalid();
    if (Math.abs(pending.fromX - pending.x) + Math.abs(pending.fromY - pending.y) !== 1) invalid();
    if (!seen.set.has(key(pending.fromX, pending.fromY))) invalid();
    requireReveal(seen.set, pending.fromX, pending.fromY);
    if (encounterAt(seed, pending.fromX, pending.fromY) && !resolved.set.has(key(pending.fromX, pending.fromY))) invalid();
    if (map[pending.fromY][pending.fromX] === 'water') invalid();
    if (resolved.set.has(key(pending.x, pending.y))) invalid();

    const encounter = encounterAt(seed, pending.x, pending.y);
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
  if(rivalMode){
    const claims=parseCoordinateList(raw.rival);
    const maxClaims = turn-1+(legacyRival?0:Math.max(0,turn-RIVAL_ACCELERATION_TURN));
    if(claims.items.length>Math.min(maxClaims,RIVAL_GOAL))invalid();
    for(const tile of claims.items){
      if(map[tile.y][tile.x]==='water'||tile.text===key(CENTER,CENTER))invalid();
      if(tile.text===key(hero.x,hero.y)&&!pendingEncounter&&status!=='defeat')invalid();
    }
    rival=claims.items.map(tile=>tile.text);
    if(status==='playing'&&rival.length>=RIVAL_GOAL)invalid();
  }
  const unresolvedHero = encounterAt(seed, hero.x, hero.y) && !resolved.set.has(key(hero.x, hero.y));
  if ((status === 'playing' && !pendingEncounter || status === 'victory') && unresolvedHero) invalid();
  if (status === 'victory') {
    if (turn < 2 || resources.food <= 0 || !meetsObjective(seen.set.size,resources)) invalid();
  } else if (status === 'defeat') {
    if (turn < TURN_LIMIT+1 && resources.food > 0 && !unresolvedHero && rival?.length!==RIVAL_GOAL) invalid();
    if (turn === TURN_LIMIT+1 && resources.food > 0 && meetsObjective(seen.set.size,resources)) invalid();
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
    ...(rivalMode?{rival}: {})
  };
}

function projectSave(state) {
  const hero = state.hero;
  const settlement = state.settlement;
  const resources = state.resources;
  const pending = state.pendingEncounter;

  return {
    version: state.rival ? RIVAL_SAVE_VERSION : SAVE_VERSION,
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
      ...(state.rival?{rival:state.rival.slice()}: {})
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
    if (![SAVE_VERSION, LEGACY_RIVAL_SAVE_VERSION, RIVAL_SAVE_VERSION].includes(envelope.version)) invalid();
    return normalizeState(envelope.state, false, envelope.version!==SAVE_VERSION, envelope.version===LEGACY_RIVAL_SAVE_VERSION);
  } catch {
    throw new Error('invalid save');
  }
}
