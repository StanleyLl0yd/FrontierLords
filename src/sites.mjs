import {encounterAt} from './combat.mjs';
import {centerForSize} from './rules.mjs';

export const SALVAGE=Object.freeze({gold:0,wood:10,experience:0});
export const SITE_REWARDS=Object.freeze({
 cave:Object.freeze({gold:4,wood:0,experience:0}),
 treasure:Object.freeze({gold:6,wood:0,experience:0}),
 ruin:Object.freeze({gold:0,wood:0,experience:3}),
 mine:Object.freeze({gold:2,wood:6,experience:0})
});

function rank(seed,x,y,salt){
 let h=(seed^Math.imul(x+1,0x9e3779b1)^Math.imul(y+1,0x85ebca6b)^salt)>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 return (h^(h>>>16))>>>0;
}

// Frozen living-world placement. Only four-way reachable land is eligible.
export function createSites(map,seed){
 const size=map.length,c=centerForSize(size),queue=[[c,c]],visited=new Set([c+','+c]),cells=[];
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  if(Math.max(Math.abs(x-c),Math.abs(y-c))>1)cells.push({x,y,key:x+','+y,distance:Math.abs(x-c)+Math.abs(y-c),guard:!!encounterAt(seed,x,y,size)});
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,ny=y+dy,key=nx+','+ny;
   if(map[ny]?.[nx]===undefined||map[ny][nx]==='water'||visited.has(key))continue;
   visited.add(key);queue.push([nx,ny]);
  }
 }
 const sites={};
 for(const [index,kind] of Object.keys(SITE_REWARDS).entries()){
  const eligible=cells.filter(p=>p.guard===(kind==='cave')&&!Object.hasOwn(sites,p.key));
  const order=(a,b)=>rank(seed,a.x,a.y,index+13)-rank(seed,b.x,b.y,index+13)||a.y-b.y||a.x-b.x;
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
