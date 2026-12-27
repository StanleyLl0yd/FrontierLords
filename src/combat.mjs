import {MAP_SIZE,MAX_SEED,HERO_MAX_LEVEL,MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,MAX_ENCOUNTER_XP,centerForSize} from './rules.mjs';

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

export function encounterAt(seed, x, y, size = MAP_SIZE) {
  if (!Number.isInteger(size) || size < 3 || size > 64) throw new RangeError('size must be a valid map dimension');
  const center = centerForSize(size);
  assertIntegerInRange(seed, 0, MAX_SEED, 'seed');
  assertIntegerInRange(x, 0, size-1, 'x');
  assertIntegerInRange(y, 0, size-1, 'y');

  if (Math.abs(x-center)<=1 && Math.abs(y-center)<=1) {
    return null;
  }

  const hash = hashCell(seed, x, y);
  if (hash % 100 >= 15) {
    return null;
  }

  return {
    strength: 2 + (deriveStat(hash, 0x243f6a88) % 7),
    rewardGold: 2 + (deriveStat(hash, 0x85a308d3) % 4),
    experience: 2 + (deriveStat(hash, 0x13198a2e) % (MAX_ENCOUNTER_XP-1))
  };
}

export function resolveCombat(input) {
  if (input === null || typeof input !== 'object') {
    throw new RangeError('resolveCombat expects an object with troops, level, and enemyStrength');
  }

  const { troops, level, enemyStrength, command = 0 } = input;
  assertIntegerInRange(troops, 0, MAX_BUILDING_LEVEL*TROOPS_PER_BARRACKS, 'troops');
  assertIntegerInRange(level, 1, HERO_MAX_LEVEL, 'level');
  assertIntegerInRange(enemyStrength, 2, 8, 'enemyStrength');
  assertIntegerInRange(command, 0, HERO_MAX_LEVEL-1, 'command');

  const playerStrength = 2 * level + 2 * troops + command;
  const victory = playerStrength >= enemyStrength;
  const troopLosses = victory
    ? Math.min(troops, Math.floor(Math.max(0,enemyStrength-command) / 4))
    : Math.min(troops, Math.ceil(enemyStrength / 3));

  return { victory, troopLosses, playerStrength };
}