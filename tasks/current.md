# M2: integrate settlement into game state
Return only complete replacement source for src/game.mjs. No markdown, tools, network or dependencies. Preserve existing exports and behavior for players who do not build or recruit. Import createSettlement, build, recruit, settlementProduction, settlementUpkeep from './settlement.mjs'. Extend state.settlement with buildings and troops while retaining x,y. Export buildStructure(state,type) and recruitTroop(state): only while playing, use module results, return original state on failure, immutable updates on success. Construction and recruitment are settlement orders independent of hero movement budget. Use settlementProduction and settlementUpkeep in endTurn. Preserve current victory/defeat conditions, turn limit, fog, gathering and movement. No other changes. Existing source follows:
import { createMap } from './map.mjs';
import { resolveProduction } from './economy.mjs';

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
  return {seed,map,turn:1,hero:{x,y,moves:3},settlement:{x,y},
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
export function endTurn(state) {
  if (state.status!=='playing') return state;
  const resources=resolveProduction(state.resources,{food:3,wood:2,gold:1},{food:4,wood:0,gold:0});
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
