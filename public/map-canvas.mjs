export const CELL_PX=50;

export function mapCanvasSize(mapSize,cellPx=CELL_PX){
 const size=Number.isInteger(mapSize)&&mapSize>0?mapSize:0;
 const px=Number.isInteger(cellPx)&&cellPx>0?cellPx:0;
 return{size,backing:size>0&&px>0?size*px:0};
}
// Camera coordinates are in world tiles; tile size is in CSS pixels.
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function constrain(camera){
 const {size,width,height}=camera;
 const tile=clamp(camera.tile,Math.max(width,height)/size,Math.max(96,Math.max(width,height)/size));
 return {...camera,tile,x:clamp(camera.x,0,Math.max(0,size-width/tile)),y:clamp(camera.y,0,Math.max(0,size-height/tile))};
}
export function centerCamera(camera,x,y){
 return constrain({...camera,x:x+.5-camera.width/(2*camera.tile),y:y+.5-camera.height/(2*camera.tile)});
}
export function createCamera(size,width,height,x,y){
 const tile=Math.max(40,Math.max(width,height)/size);
 return centerCamera({size,width,height,tile,x:0,y:0},x,y);
}
export function resizeCamera(camera,width,height){
 const cx=camera.x+camera.width/(2*camera.tile),cy=camera.y+camera.height/(2*camera.tile);
 const next=constrain({...camera,width,height});
 return constrain({...next,x:cx-width/(2*next.tile),y:cy-height/(2*next.tile)});
}
export function panCamera(camera,dx,dy){
 return constrain({...camera,x:camera.x-dx/camera.tile,y:camera.y-dy/camera.tile});
}
export function zoomCamera(camera,factor,px=camera.width/2,py=camera.height/2){
 const next=constrain({...camera,tile:camera.tile*factor});
 return constrain({...next,x:camera.x+px/camera.tile-px/next.tile,y:camera.y+py/camera.tile-py/next.tile});
}
export function heroInCamera(camera,x,y){
 return x>=camera.x&&y>=camera.y&&x+1<=camera.x+camera.width/camera.tile&&y+1<=camera.y+camera.height/camera.tile;
}
const MINI_COLORS=Object.freeze({plains:'#a8b870',forest:'#426e4a',hills:'#b99a61',water:'#4985a0'});
export function drawMinimap(ctx,map,seen,hero,settlement,camera,width,height,sites={},resolvedSites=[]){
 const size=map.length,sx=width/size,sy=height/size;
 ctx.fillStyle='#252b29';ctx.fillRect(0,0,width,height);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  if(!seen.has(x+','+y))continue;
  ctx.fillStyle=MINI_COLORS[map[y][x]];
  ctx.fillRect(x*sx,y*sy,sx,sy);
 }
 const resolved=new Set(resolvedSites);
 for(const k of Object.keys(sites))if(seen.has(k)&&!resolved.has(k)){
  const [x,y]=k.split(',').map(Number);ctx.fillStyle='#ffdd74';ctx.fillRect((x+.25)*sx,(y+.25)*sy,sx*.5,sy*.5);
 }
 for(const [marker,color] of [[settlement,'#e4c88c'],[hero,'#f4f6fb']]){
  if(!seen.has(marker.x+','+marker.y))continue;
  ctx.fillStyle=color;ctx.fillRect(marker.x*sx,marker.y*sy,sx,sy);
 }
 ctx.strokeStyle='#f0daa0';ctx.lineWidth=1.5;
 const left=camera.x*sx,top=camera.y*sy;
 const right=Math.min(width,(camera.x+camera.width/camera.tile)*sx);
 const bottom=Math.min(height,(camera.y+camera.height/camera.tile)*sy);
 ctx.strokeRect(Math.max(.75,left),Math.max(.75,top),Math.max(0,right-Math.max(.75,left)-.75),Math.max(0,bottom-Math.max(.75,top)-.75));
}
