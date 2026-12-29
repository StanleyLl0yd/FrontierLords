import {reachableTiles, tileRank} from './map.mjs';
import {encounterAt} from './combat.mjs';
import {centerForSize} from './rules.mjs';

export const SALVAGE=Object.freeze({gold:0,wood:10,experience:0});
export const SITE_REWARDS=Object.freeze({
 cave:Object.freeze({gold:4,wood:0,experience:0}),
 treasure:Object.freeze({gold:6,wood:0,experience:0}),
 ruin:Object.freeze({gold:0,wood:0,experience:3}),
 mine:Object.freeze({gold:2,wood:6,experience:0})
});

// Frozen living-world placement. Only four-way reachable land is eligible.
export function createSites(map,seed){
 const size=map.length,c=centerForSize(size),cells=[];
 const land=reachableTiles(c,c,(x,y)=>map[y]?.[x]!==undefined && map[y][x]!=='water');
 for(const [x,y] of land){
  if(Math.max(Math.abs(x-c),Math.abs(y-c))<=1)continue;
  cells.push({x,y,key:x+','+y,distance:Math.abs(x-c)+Math.abs(y-c),guard:!!encounterAt(seed,x,y,size)});
 }
 const sites={};
 for(const [index,kind] of Object.keys(SITE_REWARDS).entries()){
  const eligible=cells.filter(p=>p.guard===(kind==='cave')&&!Object.hasOwn(sites,p.key));
  const siteSeed=seed^(index+13);
  const order=(a,b)=>tileRank(siteSeed,a.x,a.y)-tileRank(siteSeed,b.x,b.y)||a.y-b.y||a.x-b.x;
  eligible.sort((a,b)=>a.distance-b.distance||order(a,b));
  const near=eligible.shift();
  if(near)sites[near.key]=kind;
  eligible.sort(order);
  for(const p of eligible.slice(0,2))sites[p.key]=kind;
 }
 return sites;
}

export function availableSite(state){
 const coordinate=state.hero.x+','+state.hero.y;
 if(!state.sites||!Object.hasOwn(state.sites,coordinate)||state.resolvedSites.includes(coordinate))return null;
 return state.sites[coordinate];
}
