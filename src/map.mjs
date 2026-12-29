const MIN_DIMENSION = 3;
const MAX_DIMENSION = 64;
import {MAX_SEED,OBJECTIVE} from './rules.mjs';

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

export function reachableTiles(startX, startY, canEnter) {
  const reached = new Set([startX + ',' + startY]);
  const queue = [[startX, startY]];
  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = nx + ',' + ny;
      if (reached.has(key) || !canEnter(nx, ny)) continue;
      reached.add(key);
      queue.push([nx, ny]);
    }
  }
  return queue;
}

export function maxRevealedTiles(map) {
  const width = map[0].length;
  const height = map.length;
  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);
  const land = reachableTiles(startX, startY, (x, y) =>
    x >= 0 && x < width && y >= 0 && y < height && map[y][x] !== 'water');
  const revealed = new Set();
  for (const [x, y] of land) {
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

export function isPlayableMap(map,explored=OBJECTIVE.explored) {
  return maxRevealedTiles(map) >= explored;
}

// Smooth lattice noise yields connected forests, ridges and shorelines.
export function tileRank(seed, x, y) {
  let n = (seed ^ Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function lattice(seed, x, y) {
  return tileRank(seed, x, y) / 0x100000000;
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
