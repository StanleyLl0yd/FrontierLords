const MIN_DIMENSION = 3;
const MAX_DIMENSION = 64;
import {MAX_SEED,objectiveForSize} from './rules.mjs';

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

export function maxRevealedTiles(map) {
  const width = map[0].length;
  const height = map.length;
  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);
  const reached = new Set([startX + ',' + startY]);
  const queue = [[startX, startY]];
  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = nx + ',' + ny;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      if (reached.has(key) || map[ny][nx] === 'water') continue;
      reached.add(key);
      queue.push([nx, ny]);
    }
  }
  const revealed = new Set();
  for (const key of reached) {
    const [x, y] = key.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          revealed.add(nx + ',' + ny);
        }
      }
    }
  }
  return revealed.size;
}

export function isPlayableMap(map,explored=objectiveForSize(map[0].length).explored) {
  return maxRevealedTiles(map) >= explored;
}

// Frozen, seed-based terrain profile for new 21×21 worlds (save v6/v7).
// Smooth lattice noise yields connected forests, ridges and shorelines.
function lattice(seed, x, y) {
  let n = (seed ^ Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000;
}
function noise(seed, x, y, scale) {
  const gx = Math.floor(x / scale), gy = Math.floor(y / scale);
  const smooth = t => t * t * (3 - 2 * t);
  const fx = smooth(x / scale - gx), fy = smooth(y / scale - gy);
  const a = lattice(seed, gx, gy), b = lattice(seed, gx+1, gy);
  const c = lattice(seed, gx, gy+1), d = lattice(seed, gx+1, gy+1);
  return (a + (b-a)*fx)*(1-fy) + (c + (d-c)*fx)*fy;
}
export function createClusteredMap(width, height, seed) {
  validateDimension(width, "width");
  validateDimension(height, "height");
  validateSeed(seed);
  const cx = Math.floor(width / 2), cy = Math.floor(height / 2);
  return Array.from({length:height}, (_,y) => Array.from({length:width}, (_,x) => {
    const elevation = .78 * noise(seed,x,y,6) + .22 * noise(seed ^ 0x9e3779b9,x,y,3);
    const moisture = .78 * noise(seed ^ 0x85ebca6b,x,y,5) + .22 * noise(seed ^ 0xc2b2ae35,x,y,2);
    if (x===cx && y===cy) return "plains";
    if (elevation<.30 && Math.abs(x-cx)+Math.abs(y-cy)>1) return "water";
    if (elevation>.65) return "hills";
    return moisture>.49 ? "forest" : "plains";
  }));
}
