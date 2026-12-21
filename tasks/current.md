# M2 settlement UI
Return a JSON object only, keys "public/index.html", "public/app.mjs", "public/style.css", values complete replacement file contents. No tools or network. Preserve existing UI and CSP, canvas, responsive layout and gameplay. Add accessible buttons for farm (5 wood 2 gold), lumber mill (4 wood 3 gold), barracks (8 wood 5 gold), recruit (2 food 2 gold). Display levels (max 3), troops and capacity (3 per barracks level), production and upkeep. Disable unavailable orders including terminal game. Import buildStructure(state,type), recruitTroop(state) from existing game module; immutable state, rerender after orders. Settlement state contains x,y,buildings:{farm,lumberMill,barracks},troops. No innerHTML, external assets, inline scripts or styles. Existing files:
public/index.html
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'"><title>Frontier Lords</title><link rel="stylesheet" href="style.css"></head>
<body><main><header><h1>Frontier Lords</h1><p>Explore the frontier. Keep your settlement alive.</p></header>
<section id="stats" aria-live="polite"></section>
<div class="layout"><section><canvas id="map" width="550" height="550" aria-label="Frontier terrain map"></canvas><p class="legend">Green: plains · Dark green: forest · Brown: hills · Blue: water · Black: unexplored</p></section>
<aside><h2>Hero orders</h2><p id="position"></p><div class="directions"><button data-move="0,-1">North</button><button data-move="-1,0">West</button><button data-move="1,0">East</button><button data-move="0,1">South</button></div><button id="gather">Gather food (+3)</button><button id="end">End turn</button><h2>Objective</h2><p>Explore 45 tiles, collect 20 wood and 10 gold within 30 turns. Keep food above zero. Each turn: −1 food, +2 wood, +1 gold.</p><p id="message" role="status"></p><button id="restart">Restart scenario</button></aside></div></main><script type="module" src="app.mjs"></script></body></html>


public/app.mjs
import {newGame,moveHero,gatherFood,endTurn} from './src/game.mjs';
const el=id=>document.getElementById(id);
const canvas=el('map'),ctx=canvas.getContext('2d');
const colors={plains:'#719653',forest:'#305b39',hills:'#98764e',water:'#396b8e'};
const buttons=[...document.querySelectorAll('[data-move]')];
let state=newGame();
function render(){
 const seen=new Set(state.seen),size=canvas.width/state.map[0].length;
 for(let y=0;y<state.map.length;y++)for(let x=0;x<state.map[y].length;x++){
  ctx.fillStyle=seen.has(x+','+y)?colors[state.map[y][x]]:'#101713';
  ctx.fillRect(x*size,y*size,size-1,size-1);
 }
 const marker=(x,y,label,color)=>{ctx.fillStyle=color;ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,(x+.5)*size,(y+.5)*size);};
 marker(state.settlement.x,state.settlement.y,'⌂','#fff0c0');
 marker(state.hero.x,state.hero.y,'●','#ffce57');
 const r=state.resources;
 el('stats').textContent='Turn '+Math.min(state.turn,30)+'/30 | Food '+r.food+' | Wood '+r.wood+'/20 | Gold '+r.gold+'/10 | Explored '+state.seen.length+'/45';
 const h=state.hero;
 el('position').textContent='Hero: '+(h.x+1)+', '+(h.y+1)+' · '+state.map[h.y][h.x]+' · Actions '+h.moves+'/3';
 for(const b of buttons)b.disabled=state.status!=='playing'||h.moves===0;
 el('gather').disabled=state.status!=='playing'||h.moves===0||!['forest','plains'].includes(state.map[h.y][h.x]);
 el('end').disabled=state.status!=='playing';
}
function apply(next,message){
 const changed=next!==state;state=next;
 el('message').textContent=state.status==='victory'?'Victory! Frontier secured.':state.status==='defeat'?'Defeat. Your expedition has ended.':changed?message:'Action unavailable.';
 render();
}
for(const b of buttons)b.addEventListener('click',()=>apply(moveHero(state,...b.dataset.move.split(',').map(Number)),'Hero moved.'));
el('gather').addEventListener('click',()=>apply(gatherFood(state),'Food gathered.'));
el('end').addEventListener('click',()=>apply(endTurn(state),'New turn.'));
el('restart').addEventListener('click',()=>apply(newGame(),'Scenario restarted.'));
canvas.addEventListener('click',e=>{
 const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*state.map[0].length/r.width),y=Math.floor((e.clientY-r.top)*state.map.length/r.height);
 apply(moveHero(state,x-state.hero.x,y-state.hero.y),'Hero moved.');
});
render();


public/style.css
*{box-sizing:border-box}body{margin:0;background:#171e1a;color:#eee9d8;font:16px system-ui,sans-serif}main{max-width:1050px;margin:auto;padding:20px}h1,h2{color:#e4c88c}h1{margin-bottom:0}header p,.legend{color:#bfc8b8}#stats{padding:14px;background:#29362c;margin:16px 0;border:1px solid #56654d;border-radius:8px}.layout{display:grid;grid-template-columns:minmax(0,550px) minmax(220px,1fr);gap:24px}canvas{display:block;width:100%;height:auto;border:2px solid #8b7955;touch-action:manipulation}aside{background:#222d25;padding:16px;border-radius:8px}button{font:inherit;color:#fff;background:#435b40;border:1px solid #8a9c76;border-radius:5px;padding:10px;min-height:44px;cursor:pointer}button:disabled{opacity:.45;cursor:default}button:focus-visible{outline:3px solid #e4c88c}aside>button{display:block;width:100%;margin:10px 0}.directions{display:grid;grid-template-columns:1fr 1fr;gap:6px}#message{min-height:3em;color:#f2d38d}@media(max-width:760px){.layout{grid-template-columns:1fr}main{padding:12px}}
