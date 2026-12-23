const MIN_DIMENSION = 3;
const MAX_DIMENSION = 64;
import {MAX_SEED} from './rules.mjs';

function validateDimension(value, name) {
  if (
    !Number.isInteger(value) ||
    value < MIN_DIMENSION ||
    value > MAX_DIMENSION
  ) {
    throw new RangeError(
      `${name} must be an integer between ${MIN_DIMENSION} and ${MAX_DIMENSION}`
    );
  }
}

function validateSeed(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    throw new RangeError("seed must be an unsigned 32-bit integer");
  }
}

export function createMap(width, height, seed) {
  validateDimension(width, "width");
  validateDimension(height, "height");
  validateSeed(seed);

  let state = seed >>> 0;

  function nextUint32() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return (value ^ (value >>> 14)) >>> 0;
  }

  function chooseTerrain() {
    const roll = nextUint32();
    if (roll < 0x24000000) return "water";
    if (roll < 0x4d000000) return "hills";
    if (roll < 0x96000000) return "forest";
    return "plains";
  }

  function chooseTraversableTerrain() {
    const roll = nextUint32();
    if (roll < 0x66666666) return "plains";
    if (roll < 0xb3333333) return "forest";
    return "hills";
  }

  const centerX = Math.floor(width / 2);
  const centerY = Math.floor(height / 2);
  const map = [];

  for (let y = 0; y < height; y += 1) {
    const row = new Array(width);
    for (let x = 0; x < width; x += 1) {
      if (x === centerX && y === centerY) {
        row[x] = "plains";
      } else if (Math.abs(x - centerX) + Math.abs(y - centerY) === 1) {
        row[x] = chooseTraversableTerrain();
      } else {
        row[x] = chooseTerrain();
      }
    }
    map.push(row);
  }

  return map;
}
