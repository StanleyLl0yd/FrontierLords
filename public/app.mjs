import {newGame,moveHero,gatherFood,endTurn,buildStructure,recruitTroop} from './src/game.mjs';
import {settlementProduction,settlementUpkeep} from './src/settlement.mjs';
const el=id=>document.getElementById(id);
const canvas=el('map'),ctx=canvas.getContext('2d');
const colors={plains:'#719653',forest:'#305b39',hills:'#98764e',water:'#396b8e'};
const buttons=[...document.querySelectorAll('[data-move]')];
const buildButtons=[...document.querySelectorAll('[data-build]')];
let state=newGame();
function renderSettlement(){
 const s=state.settlement,p=settlementProduction(s),u=settlementUpkeep(s);
 el('production').textContent='Production: +'+p.food+' food, +'+p.wood+' wood, +'+p.gold+' gold / turn';
 el('upkeep').textContent='Upkeep: '+u.food+' food / turn';
 el('troops').textContent='Troops: '+s.troops+' / '+(3*s.buildings.barracks);
 for(const b of buildButtons){
  const type=b.dataset.build;
  el(type+'-level').textContent='Level '+s.buildings[type]+' / 3';
  b.disabled=buildStructure(state,type)===state;
 }
 el('recruit').disabled=recruitTroop(state)===state;
}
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
 renderSettlement();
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
for(const b of buildButtons)b.addEventListener('click',()=>apply(buildStructure(state,b.dataset.build),'Construction complete.'));
el('recruit').addEventListener('click',()=>apply(recruitTroop(state),'Troop recruited.'));
canvas.addEventListener('click',e=>{
 const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*state.map[0].length/r.width),y=Math.floor((e.clientY-r.top)*state.map.length/r.height);
 apply(moveHero(state,x-state.hero.x,y-state.hero.y),'Hero moved.');
});
render();
