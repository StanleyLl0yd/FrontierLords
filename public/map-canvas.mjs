export const CELL_PX=50;

export function mapCanvasSize(mapSize,cellPx=CELL_PX){
 const size=Number.isInteger(mapSize)&&mapSize>0?mapSize:0;
 const px=Number.isInteger(cellPx)&&cellPx>0?cellPx:0;
 return{size,backing:size>0&&px>0?size*px:0};
}