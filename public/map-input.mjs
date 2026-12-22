export function pointerCell(rect,borderX,borderY,width,height,clientX,clientY,columns,rows){
 const x=clientX-rect.left-borderX,y=clientY-rect.top-borderY;
 if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||x<0||y<0||x>=width||y>=height)return null;
 return {x:Math.floor(x*columns/width),y:Math.floor(y*rows/height)};
}
