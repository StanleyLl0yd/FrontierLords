const TWO_PI = Math.PI * 2;
const GROUND = Object.freeze({plains:'#8eaa64',forest:'#69885a',hills:'#a5a071',water:'#467e89'});

function tileSeed(x, y) {
  let h = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h ^= Math.imul((y | 0) ^ 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return h >>> 0;
}

function vary(seed, shift, amount) {
  const t = (seed >>> (shift & 31)) & 255;
  return (t / 255 - 0.5) * 2 * amount;
}

function beginTile(ctx, x, y, size) {
  const px = x * size;
  const py = y * size;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, size, size);
  ctx.clip();
  ctx.translate(px, py);
  ctx.scale(size / 50, size / 50);
}

function softEllipse(ctx, x, y, rx, ry, rotation, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TWO_PI);
  ctx.fill();
}

function strokeCurve(ctx, points, stroke, width, cap = 'round') {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
}

function drawGrassTuft(ctx, x, y, s, dark = false) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark ? 'rgba(42, 66, 30, 0.85)' : 'rgba(70, 102, 48, 0.82)';
  ctx.lineWidth = 1.15 * s;
  ctx.beginPath();
  ctx.moveTo(x - 2.4 * s, y + 2.3 * s);
  ctx.quadraticCurveTo(x - 3.0 * s, y - 0.8 * s, x - 0.8 * s, y - 3.1 * s);
  ctx.moveTo(x, y + 2.4 * s);
  ctx.quadraticCurveTo(x - 0.1 * s, y - 1.6 * s, x + 0.5 * s, y - 4.1 * s);
  ctx.moveTo(x + 2.4 * s, y + 2.3 * s);
  ctx.quadraticCurveTo(x + 3.0 * s, y - 0.7 * s, x + 1.0 * s, y - 2.9 * s);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(220, 232, 138, 0.62)';
  ctx.lineWidth = 0.75 * s;
  ctx.beginPath();
  ctx.moveTo(x + 0.2 * s, y + 1.5 * s);
  ctx.quadraticCurveTo(x + 0.2 * s, y - 1.1 * s, x + 1.3 * s, y - 3.3 * s);
  ctx.stroke();
}

function drawStone(ctx, x, y, r) {
  softEllipse(ctx, x, y, r, r * 0.72, 0.2, 'rgba(98, 92, 82, 0.9)');
  softEllipse(ctx, x - r * 0.22, y - r * 0.22, r * 0.45, r * 0.32, -0.3, 'rgba(170, 160, 145, 0.45)');
  ctx.strokeStyle = 'rgba(58, 52, 44, 0.65)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.72, 0.2, 0, TWO_PI);
  ctx.stroke();
}

function drawPlains(ctx, seed) {
  ctx.fillStyle = GROUND.plains;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 12 + vary(seed, 0, 3), 14 + vary(seed, 8, 3), 24, 11, -0.35, 'rgba(248, 238, 150, 0.28)');
  softEllipse(ctx, 39 + vary(seed, 16, 3), 40 + vary(seed, 24, 3), 22, 10, -0.25, 'rgba(72, 104, 46, 0.18)');
  softEllipse(ctx, 26 + vary(seed, 4, 2), 30 + vary(seed, 12, 2), 14, 6, 0.3, 'rgba(132, 164, 70, 0.14)');

  for(let i=0;i<32;i++){
    const px=3+(tileSeed(seed+i,7)%440)/10,py=3+(tileSeed(seed+i,13)%440)/10;
    softEllipse(ctx,px,py,.9+(i%3)*.4,.45,-.3,i%2?'rgba(224,220,145,0.19)':'rgba(42,75,37,0.16)');
  }

  const tufts = [
    [9, 11, 1.05], [33, 9, 0.95], [22, 24, 1.0], [43, 26, 0.9],
    [11, 39, 1.0], [31, 42, 0.9], [18, 31, 0.85], [40, 14, 0.95]
  ];
  for (let i = 0; i < tufts.length; i++) {
    const tx = tufts[i][0] + vary(seed, (i * 5) % 24, 2.6);
    const ty = tufts[i][1] + vary(seed, (i * 5 + 11) % 24, 2.6);
    const sc = tufts[i][2] * (0.9 + (((seed >>> ((i * 3) % 24)) & 7) / 7) * 0.2);
    drawGrassTuft(ctx, tx, ty, sc, i % 3 === 0);
  }

  ctx.fillStyle = 'rgba(255, 248, 200, 0.9)';
  const blooms = [[19, 14], [41, 18], [27, 36], [6, 26], [34, 31]];
  for (let i = 0; i < blooms.length; i++) {
    const bx = blooms[i][0] + vary(seed, (i * 6 + 3) % 24, 2.2);
    const by = blooms[i][1] + vary(seed, (i * 6 + 14) % 24, 2.2);
    ctx.beginPath();
    ctx.arc(bx, by, 1.1, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(235, 180, 90, 0.8)';
    ctx.beginPath();
    ctx.arc(bx, by, 0.45, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 200, 0.9)';
  }

  drawStone(ctx, 44 + vary(seed, 2, 1.5), 46 + vary(seed, 10, 1), 2.6);
  drawStone(ctx, 7 + vary(seed, 18, 1), 44 + vary(seed, 22, 1), 2.0);
}

function drawTree(ctx, x, y, r, tone, seed) {
  softEllipse(ctx, x + r * 0.3, y + r * 0.55, r * 1.0, r * 0.5, -0.15, 'rgba(12, 28, 18, 0.42)');

  ctx.beginPath();
  ctx.moveTo(x - r * 0.85, y + r * 0.2);
  ctx.bezierCurveTo(x - r * 1.15, y - r * 0.3, x - r * 0.72, y - r * 0.95, x - r * 0.18, y - r * 0.72);
  ctx.bezierCurveTo(x + r * 0.15, y - r * 1.15, x + r * 0.9, y - r * 0.85, x + r * 0.8, y - r * 0.28);
  ctx.bezierCurveTo(x + r * 1.25, y + r * 0.15, x + r * 0.95, y + r * 0.88, x + r * 0.35, y + r * 0.82);
  ctx.bezierCurveTo(x - 0.02, y + r * 1.15, x - r * 0.72, y + r * 0.98, x - r * 0.78, y + r * 0.52);
  ctx.bezierCurveTo(x - r * 1.05, y + r * 0.46, x - r * 1.08, y + r * 0.28, x - r * 0.85, y + r * 0.2);
  ctx.closePath();

  const canopy = ctx.createRadialGradient(x-r*.35,y-r*.38,r*.08,x,y,r*1.1);
  canopy.addColorStop(0,tone===0?'#81a66a':tone===1?'#8eb46e':'#a2b876');
  canopy.addColorStop(.55,tone===0?'#426c47':tone===1?'#4f7b50':'#638b55');
  canopy.addColorStop(1,'#274a37');
  ctx.fillStyle = canopy;
  ctx.fill();
  ctx.strokeStyle = 'rgba(24,52,36,.55)';
  ctx.lineWidth = .65;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = tone === 0 ? 'rgba(120, 188, 92, 0.34)' : 'rgba(138, 200, 102, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.22, y - r * 0.24, r * 0.52, r * 0.42, -0.55, 0, TWO_PI);
  ctx.fill();

  ctx.strokeStyle = 'rgba(20, 58, 38, 0.55)';
  ctx.lineWidth = 1.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.1, y + r * 0.05);
  ctx.quadraticCurveTo(x + r * 0.38, y + r * 0.2, x + r * 0.46, y + r * 0.5);
  ctx.moveTo(x - r * 0.18, y + r * 0.18);
  ctx.quadraticCurveTo(x, y + r * 0.44, x - r * 0.1, y + r * 0.64);
  ctx.stroke();

  ctx.fillStyle = 'rgba(200, 235, 150, 0.3)';
  ctx.beginPath();
  ctx.arc(x - r * 0.38, y - r * 0.44, r * 0.18, 0, TWO_PI);
  ctx.fill();

  for(let i=0;i<7;i++){
    const a=tileSeed(seed+i,Math.floor(x*19+y*13))%628/100;
    const rr=r*(.25+(i%3)*.18);
    softEllipse(ctx,x+Math.cos(a)*rr,y+Math.sin(a)*rr,r*.24,r*.19,.2,i%2?'rgba(185,211,138,.25)':'rgba(22,56,35,.23)');
  }

  // trunk hint
  ctx.strokeStyle = 'rgba(40, 28, 18, 0.5)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.6);
  ctx.lineTo(x + r * 0.05, y + r * 0.85);
  ctx.stroke();
}

function drawConifer(ctx,x,y,r,tone) {
  softEllipse(ctx,x+r*.6,y+r*.48,r*.95,r*.45,-.3,'rgba(18,37,25,.35)');
  ctx.strokeStyle='#594d36';ctx.lineWidth=1.1;
  ctx.beginPath();ctx.moveTo(x,y-r*.3);ctx.lineTo(x,y+r*.9);ctx.stroke();
  for(let i=0;i<3;i++){
    const top=y-r*(1.15-i*.48),bottom=y+r*(-.05+i*.46),w=r*(.48+i*.16);
    ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x+w,bottom);ctx.lineTo(x-w,bottom-r*.08);ctx.closePath();
    const g=ctx.createLinearGradient(x-w,top,x+w,bottom);
    g.addColorStop(0,tone?'#799a62':'#6e966a');g.addColorStop(.45,'#3c6b4c');g.addColorStop(1,'#244936');
    ctx.fillStyle=g;ctx.fill();
  }
}

function drawForest(ctx, seed) {
  ctx.fillStyle = GROUND.forest;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 18, 40, 26, 13, -0.25, 'rgba(14, 34, 22, 0.3)');
  softEllipse(ctx, 36, 12, 20, 10, 0.2, 'rgba(90, 130, 70, 0.16)');
  softEllipse(ctx, 12, 24, 14, 7, -0.1, 'rgba(30, 58, 38, 0.18)');

  const trees = [
    [28, 10, 6.4, 1], [10, 13, 6.9, 0], [42, 18, 6.2, 2],
    [14, 33, 7.4, 1], [34, 35, 7.0, 0], [45, 43, 5.6, 2],
    [22, 44, 6.0, 1], [6, 40, 5.2, 0]
  ];
  for (let i = 0; i < trees.length; i++) {
    const tx = trees[i][0] + vary(seed, (i * 7) % 24, 3.4);
    const ty = trees[i][1] + vary(seed, (i * 7 + 9) % 24, 3.4);
    const r=trees[i][2]*(.82+((seed>>>(i*3))&7)*.055);
    if((seed+i)%3===0)drawConifer(ctx,tx,ty,r,trees[i][3]);
    else drawTree(ctx, tx, ty, r, trees[i][3], seed+i);
  }

  // undergrowth
  ctx.fillStyle = 'rgba(20, 46, 30, 0.55)';
  for (let i = 0; i < 6; i++) {
    const fx = 4 + i * 8 + vary(seed, (i * 3) % 24, 3);
    const fy = 44 + vary(seed, (i * 5 + 2) % 24, 2);
    ctx.beginPath();
    ctx.ellipse(fx, fy, 4, 1.5, 0, 0, TWO_PI);
    ctx.fill();
  }

  // light shaft
  ctx.fillStyle = 'rgba(210, 230, 170, 0.08)';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(28, 0);
  ctx.lineTo(34, 50);
  ctx.lineTo(22, 50);
  ctx.closePath();
  ctx.fill();
}

function drawHillShape(ctx, cx, baseY, w, h, variant, seed) {
  softEllipse(ctx, cx + w * 0.08, baseY + 0.4, w * 0.52, h * 0.16, 0, 'rgba(78, 52, 26, 0.25)');

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5, baseY);
  ctx.bezierCurveTo(cx - w * 0.46, baseY - h * 0.44, cx - w * 0.30, baseY - h * 0.88, cx - w * 0.05, baseY - h);
  ctx.bezierCurveTo(cx + w * 0.22, baseY - h * 1.05, cx + w * 0.44, baseY - h * 0.60, cx + w * 0.5, baseY);
  ctx.bezierCurveTo(cx + w * 0.22, baseY + h * 0.13, cx - w * 0.24, baseY + h * 0.14, cx - w * 0.5, baseY);
  ctx.closePath();

  const fill=ctx.createLinearGradient(cx-w*.25,baseY-h,cx+w*.4,baseY);
  fill.addColorStop(0,variant===0?'#d1c59a':'#c6c296');
  fill.addColorStop(.47,'#9b936a');fill.addColorStop(1,'#6d7652');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(79,75,50,.35)';
  ctx.lineWidth = .65;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // sunny face
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, baseY - h * 0.1);
  ctx.bezierCurveTo(cx - w * 0.36, baseY - h * 0.44, cx - w * 0.22, baseY - h * 0.72, cx - w * 0.02, baseY - h * 0.84);
  ctx.bezierCurveTo(cx - w * 0.07, baseY - h * 0.56, cx - w * 0.10, baseY - h * 0.32, cx - w * 0.04, baseY - h * 0.12);
  ctx.bezierCurveTo(cx - w * 0.16, baseY - h * 0.07, cx - w * 0.28, baseY - h * 0.06, cx - w * 0.38, baseY - h * 0.1);
  ctx.closePath();
  ctx.fillStyle = 'rgba(250, 228, 170, 0.5)';
  ctx.fill();

  // rock outcrop
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.05, baseY - h * 0.85);
  ctx.bezierCurveTo(cx + w * 0.18, baseY - h * 0.7, cx + w * 0.32, baseY - h * 0.4, cx + w * 0.3, baseY - h * 0.12);
  ctx.bezierCurveTo(cx + w * 0.18, baseY - h * 0.2, cx + w * 0.08, baseY - h * 0.45, cx + w * 0.05, baseY - h * 0.85);
  ctx.closePath();
  ctx.fillStyle = 'rgba(100, 70, 38, 0.55)';
  ctx.fill();

  // contour lines
  ctx.strokeStyle = 'rgba(90, 60, 30, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.25, baseY - h * 0.2);
  ctx.quadraticCurveTo(cx - w * 0.05, baseY - h * 0.35, cx + w * 0.15, baseY - h * 0.22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245, 220, 155, 0.35)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.3, baseY - h * 0.5);
  ctx.quadraticCurveTo(cx - w * 0.1, baseY - h * 0.62, cx + w * 0.1, baseY - h * 0.52);
  ctx.stroke();
}

function drawHills(ctx, seed) {
  ctx.fillStyle = GROUND.hills;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 14 + vary(seed, 0, 2), 13 + vary(seed, 8, 2), 20, 10, -0.25, 'rgba(248, 228, 170, 0.22)');
  softEllipse(ctx, 40 + vary(seed, 12, 2), 42 + vary(seed, 20, 1.5), 19, 9, -0.25, 'rgba(90, 62, 30, 0.16)');

  drawHillShape(ctx, 34 + vary(seed, 2, 4), 25 + vary(seed, 10, 3), 34, 18+vary(seed,5,4), 0, seed);
  drawHillShape(ctx, 18 + vary(seed, 16, 4), 43 + vary(seed, 24, 3), 34, 23+vary(seed,9,4), 1, seed);
  drawHillShape(ctx, 41 + vary(seed, 6, 3), 45 + vary(seed, 14, 2), 20, 11+vary(seed,17,3), 0, seed);

  // grass tufts on flats
  drawGrassTuft(ctx, 8 + vary(seed, 4, 2), 8 + vary(seed, 12, 2), 0.7, true);
  drawGrassTuft(ctx, 46 + vary(seed, 20, 1.5), 10 + vary(seed, 6, 1.5), 0.6, true);
  drawStone(ctx, 6 + vary(seed, 14, 1.5), 46 + vary(seed, 22, 1), 2.4);
}

function drawWater(ctx, seed) {
  ctx.fillStyle = GROUND.water;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 14, 16, 16, 8, -0.3, 'rgba(180, 230, 245, 0.18)');
  softEllipse(ctx, 38, 40, 20, 9, 0.2, 'rgba(15, 60, 85, 0.22)');
  softEllipse(ctx, 26, 30, 12, 5, -0.1, 'rgba(220, 245, 255, 0.12)');

  ctx.lineCap='round';
  for(let i=0;i<24;i++){
    const px=3+(tileSeed(seed+i,19)%430)/10,py=3+(tileSeed(seed+i,29)%430)/10;
    const length=3+(tileSeed(seed+i,31)%90)/10;
    ctx.strokeStyle=i%3===0?'rgba(197,229,220,.45)':'rgba(22,63,79,.24)';
    ctx.lineWidth=i%3===0?.85:1.05;
    ctx.beginPath();ctx.moveTo(px,py);
    ctx.quadraticCurveTo(px+length*.5,py-1.25,px+length,py-.2);ctx.stroke();
  }
}

// Opaque, terrain-independent fog over unexplored cells.
export function drawUnexploredFog(ctx, unexplored, size, width, height) {
  if (!ctx || !size) return;
  const cells=[];
  for (const k of unexplored) {
    const [x, y] = k.split(',').map(Number);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0) continue;
    cells.push([x,y]);
  }
  if (!cells.length) return;
  // One opaque atmospheric fog mass clipped to the unexplored cells.
  ctx.save();
  ctx.beginPath();
  for (const [x,y] of cells) ctx.rect(x*size, y*size, size, size);
  ctx.clip();
  const g=ctx.createRadialGradient((width??0)/2,(height??0)/2,Math.min(width??0,height??0)*0.1,(width??0)/2,(height??0)/2,Math.max(width??0,height??0)*0.75);
  g.addColorStop(0,'#222628');
  g.addColorStop(0.55,'#1a1e20');
  g.addColorStop(1,'#121618');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,width??size*100,height??size*100);
  // Decorative haze independent of the actual terrain.
  ctx.globalAlpha=0.12;
  for(let i=0;i<6;i++){
    const x=(i*37)%Math.max(1,(width??size*100)/size);
    const y=(i*53)%Math.max(1,(height??size*100)/size);
    softEllipse(ctx,x*size,y*size,size*0.6,size*0.25,i*0.7,'rgba(180, 200, 150, 0.5)');
  }
  ctx.restore();
}

function drawFog(ctx) {
  const g = ctx.createLinearGradient(0, 0, 50, 50);
  g.addColorStop(0, '#2b2e30');
  g.addColorStop(0.5, '#202224');
  g.addColorStop(1, '#151617');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 17, 16, 22, 8, -0.35, 'rgba(95, 98, 100, 0.14)');
  softEllipse(ctx, 35, 37, 20, 7, -0.35, 'rgba(95, 98, 100, 0.12)');
  softEllipse(ctx, 38, 13, 18, 6, 0.3, 'rgba(8, 9, 10, 0.2)');

  ctx.strokeStyle = 'rgba(125, 128, 130, 0.12)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5, 34);
  ctx.bezierCurveTo(14, 30, 21, 38, 33, 32);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(24, 9);
  ctx.bezierCurveTo(31, 7, 37, 11, 46, 8);
  ctx.stroke();

  // vignette
  for (let r = 38; r >= 24; r -= 3) {
    ctx.fillStyle = 'rgba(0, 0, 0, ' + ((38 - r) * 0.018) + ')';
    ctx.fillRect(0, 0, 50, 50);
  }
}

function drawTerrainDetail(ctx, terrain, seed) {
  // subtle additional texture pass; kept for compatibility with tests
  if (terrain === 'plains') {
    ctx.fillStyle = 'rgba(255, 252, 220, 0.12)';
    ctx.beginPath();
    ctx.ellipse(16 + vary(seed, 0, 4), 14 + vary(seed, 8, 3), 9, 4, -0.3, 0, TWO_PI);
    ctx.fill();
  } else if (terrain === 'forest') {
    ctx.fillStyle = 'rgba(8, 24, 16, 0.16)';
    ctx.beginPath();
    ctx.ellipse(25, 42, 18, 5, 0, 0, TWO_PI);
    ctx.fill();
  } else if (terrain === 'hills') {
    ctx.fillStyle = 'rgba(255, 236, 180, 0.12)';
    ctx.beginPath();
    ctx.ellipse(18, 12, 12, 4, -0.2, 0, TWO_PI);
    ctx.fill();
  } else if (terrain === 'water') {
    ctx.strokeStyle = 'rgba(235, 250, 255, 0.2)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(6, 18);
    ctx.quadraticCurveTo(16, 12, 28, 17);
    ctx.quadraticCurveTo(40, 22, 46, 16);
    ctx.stroke();
  }
}

export function drawTerrain(ctx, terrain, x, y, size, visible) {
  if (!visible) {
    beginTile(ctx, x, y, size);
    drawFog(ctx);
    ctx.restore();
    return;
  }

  if (terrain !== 'plains' && terrain !== 'forest' && terrain !== 'hills' && terrain !== 'water') {
    return;
  }

  beginTile(ctx, x, y, size);
  const seed = tileSeed(x, y);

  if (terrain === 'plains') {
    drawPlains(ctx, seed);
  } else if (terrain === 'forest') {
    drawForest(ctx, seed);
  } else if (terrain === 'hills') {
    drawHills(ctx, seed);
  } else {
    drawWater(ctx, seed);
  }

  drawTerrainDetail(ctx, terrain, seed);
  ctx.restore();
}

// Subtle continuous landscape pass: low-frequency value noise + a unifying
// warm/cool wash so adjacent tiles read as one terrain instead of separated
// squares. The logical grid stays; only the seams get softened.
export function drawLandscapeBlend(ctx, width, height, map, seen, size) {
  if (!ctx || !width || !height) return;
  const cols = map[0] ? map[0].length : 0;
  const rows = map.length;
  if (!cols || !rows) return;
  // Clip to explored territory so unexplored fog is left untouched.
  ctx.save();
  ctx.beginPath();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!seen.has(x + ',' + y)) continue;
      ctx.rect(x * size, y * size, size, size);
    }
  }
  ctx.clip();
  // Broad, deterministic low-frequency washes unify adjacent tiles into one
  // continuous landscape; the smooth gradients hide any per-cell seams.
  const washes = [
    [0.30, 0.28, Math.min(width, height) * 0.55, 'rgba(255, 244, 214, 0.16)'],
    [0.72, 0.66, Math.min(width, height) * 0.50, 'rgba(120, 150, 90, 0.12)'],
    [0.55, 0.60, Math.min(width, height) * 0.60, 'rgba(255, 250, 235, 0.08)'],
  ];
  for (const [cx, cy, r, fill] of washes) {
    const g = ctx.createRadialGradient(cx * width, cy * height, 0, cx * width, cy * height, r);
    g.addColorStop(0, fill);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
  // Soft vignette to pull the eye inward and soften cell corners.
  const vg = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.72);
  vg.addColorStop(0, 'rgba(12, 18, 14, 0)');
  vg.addColorStop(1, 'rgba(10, 16, 12, 0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, width, height);
}

// Render the entire map as one natural, continuous landscape (every cell's
// terrain, no fog). The caller overlays a fog mask on unexplored cells so the
// logical grid only appears as a progressive reveal.
export function drawFullMap(ctx, map, width, height, size) {
  if (!ctx || !width || !height) return;
  const rows = map.length;
  const cols = rows ? map[0].length : 0;
  if (!rows || !cols) return;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      drawTerrain(ctx, map[y][x], x, y, size, true);
    }
  }
  drawLandscapeBlend(ctx, width, height, map, allKeys(rows, cols), size);
}

// Blend shared terrain boundaries only after both cells have been revealed.
export function drawTerrainTransitions(ctx,map,seen,size) {
  const edges=[];
  for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
    if(!seen.has(x+','+y))continue;
    for(const [dx,dy] of [[1,0],[0,1]]){
      const nx=x+dx,ny=y+dy;
      if(!seen.has(nx+','+ny)||!map[ny]?.[nx]||map[y][x]===map[ny][nx])continue;
      edges.push([x,y,dx,dy,map[y][x],map[ny][nx]]);
    }
  }
  if(!edges.length)return;
  ctx.save();ctx.beginPath();
  for(const key of seen){const [x,y]=key.split(',').map(Number);ctx.rect(x*size,y*size,size,size);}
  ctx.clip();
  ctx.lineCap='butt';
  for(const [x,y,dx,dy,a,b] of edges){
    const edgeX=(x+dx)*size,edgeY=(y+dy)*size,w=size*.14;
    const g=ctx.createLinearGradient(edgeX-dx*w,edgeY-dy*w,edgeX+dx*w,edgeY+dy*w);
    g.addColorStop(0,GROUND[a]+'00');g.addColorStop(.35,GROUND[a]+'c0');
    g.addColorStop(.65,GROUND[b]+'c0');g.addColorStop(1,GROUND[b]+'00');
    const jitter=vary(tileSeed(x,y),dx?3:12,size*.065);
    ctx.beginPath();
    if(dx){
      ctx.moveTo(edgeX,edgeY+size*.1);
      ctx.bezierCurveTo(edgeX+jitter,edgeY+size*.35,edgeX-jitter,edgeY+size*.65,edgeX,edgeY+size*.9);
    }else{
      ctx.moveTo(edgeX+size*.1,edgeY);
      ctx.bezierCurveTo(edgeX+size*.35,edgeY+jitter,edgeX+size*.65,edgeY-jitter,edgeX+size*.9,edgeY);
    }
    ctx.lineWidth=w*2;ctx.strokeStyle=g;ctx.stroke();
    if(a==='water'||b==='water'){
      ctx.lineWidth=size*.065;ctx.strokeStyle='rgba(173,184,144,.55)';ctx.stroke();
      ctx.lineWidth=size*.022;ctx.strokeStyle='rgba(223,228,199,.65)';ctx.stroke();
    }
  }
  ctx.restore();
}

// Cache immutable terrain by map identity. Only explored pixels reach the
// visible canvas; no hidden terrain is ever composited underneath the fog.
export function createMapRenderer(createCanvas) {
  let cachedMap, cachedSize, terrainLayer, revealLayer, revealCtx, visibility;
  function paintReveal(ctx,map,seen,size,width,height){
    const unexplored=[];
    for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
      if(!seen.has(x+','+y))unexplored.push(x+','+y);
      else if(terrainLayer){
        const px=x*size,py=y*size;
        ctx.drawImage(terrainLayer,px,py,size,size,px,py,size,size);
      }else drawTerrain(ctx,map[y][x],x,y,size,true);
    }
    drawUnexploredFog(ctx,unexplored,size,width,height);
    drawTerrainTransitions(ctx,map,seen,size);
  }
  return (ctx,map,seen,size)=>{
    const width=map[0].length*size,height=map.length*size;
    if(cachedMap!==map||cachedSize!==size){
      terrainLayer=createCanvas();terrainLayer.width=width;terrainLayer.height=height;
      const terrain=terrainLayer.getContext('2d');
      if(terrain)drawFullMap(terrain,map,width,height,size);else terrainLayer=null;
      revealLayer=createCanvas();revealLayer.width=width;revealLayer.height=height;
      revealCtx=revealLayer.getContext('2d');
      cachedMap=map;cachedSize=size;visibility=null;
    }
    if(!revealCtx){paintReveal(ctx,map,seen,size,width,height);return;}
    const current=[...seen].sort().join('|');
    if(current!==visibility){paintReveal(revealCtx,map,seen,size,width,height);visibility=current;}
    ctx.drawImage(revealLayer,0,0);
  };
}

function allKeys(rows, cols) {
  const keys = new Set();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) keys.add(x + ',' + y);
  return keys;
}

// ---------- markers ----------

function polygon(ctx,points,color,outline=null){
 ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();
 ctx.fillStyle=color;ctx.fill();
 if(outline){ctx.strokeStyle=outline;ctx.lineWidth=.65;ctx.stroke();}
}
function drawHouse(ctx,x,y,w,h,roof='#9b593d'){
 softEllipse(ctx,x+w*.55,y+h*.8,w*.75,h*.4,-.14,'rgba(34,39,26,.28)');
 polygon(ctx,[[x,y],[x+w*.68,y-h*.28],[x+w,y],[x+w,y+h],[x+w*.32,y+h*1.22],[x,y+h*.88]],'#b9ab89','#574d3c');
 polygon(ctx,[[x,y],[x+w*.32,y+h*.3],[x+w*.32,y+h*1.22],[x,y+h*.88]],'#e0cba5');
 polygon(ctx,[[x+w*.32,y+h*.3],[x+w,y],[x+w,y+h],[x+w*.32,y+h*1.22]],'#ab9878');
 polygon(ctx,[[x-1,y],[x+w*.28,y-h*.7],[x+w*.91,y-h*.93],[x+w+1,y-.2],[x+w*.32,y+h*.32]],roof,'#594536');
 polygon(ctx,[[x-1,y],[x+w*.28,y-h*.7],[x+w*.32,y+h*.32]],'#c98055');
 ctx.fillStyle='#594b37';ctx.fillRect(x+w*.49,y+h*.47,w*.13,h*.49);
 ctx.fillStyle='#efd296';ctx.fillRect(x+w*.77,y+h*.22,w*.11,h*.22);
}
function drawSettlement(ctx,buildings={}){
 const farm=buildings.farm??0,mill=buildings.lumberMill??0,barracks=buildings.barracks??0;
 softEllipse(ctx,25,30,20,15,0,'rgba(190,177,120,.50)');
 if(farm){
  polygon(ctx,[[5,30],[17,25],[27,32],[15,39]],'#a98b4f','#806f42');
  for(let i=0;i<4;i++){ctx.strokeStyle='#d5bc72';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(6+i*3,30-i);ctx.lineTo(15+i*3,36-i);ctx.stroke();}
  if(farm>1)polygon(ctx,[[5,38],[15,34],[23,40],[13,44]],'#8f8e4a');
 }
 if(mill){
  for(let i=0;i<Math.min(5,mill+2);i++){
   const x=30+i*2.7,y=39-i*.8;
   ctx.strokeStyle='#715136';ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(x-5,y-3);ctx.lineTo(x,y);ctx.stroke();
   softEllipse(ctx,x,y,1.3,1.5,.4,'#c7a576');
  }
  drawHouse(ctx,30,25,10,7,'#71634c');
 }
 drawHouse(ctx,11,16,15,12);
 if(farm||mill)drawHouse(ctx,24,12,11,8,'#b3754c');
 if(barracks){
  polygon(ctx,[[7,21],[25,8],[43,19],[43,24],[25,14],[7,27]],'#817c66','#4b4a3e');
  for(const [x,y] of [[7,23],[25,10],[41,22]]){
   ctx.fillStyle='#9e9980';ctx.fillRect(x-2,y-6,5,10);
   ctx.fillStyle='#c1b89a';ctx.fillRect(x-2,y-7,1.4,2);ctx.fillRect(x+1.6,y-7,1.4,2);
  }
  if(barracks>1)drawHouse(ctx,18,8,9,9,'#836c50');
 }
}
function drawFigure(ctx,enemy=false,shared=false){
 ctx.translate(shared?8:0,0);
 const cloth=enemy?'#913f39':'#345d79',shade=enemy?'#562d2f':'#213e56';
 softEllipse(ctx,25,44,10,2.7,0,'rgba(19,24,20,.36)');
 ctx.strokeStyle=enemy?'#d69a88':'#e5d4a0';ctx.lineWidth=1.2;
 ctx.beginPath();ctx.ellipse(25,41,12,5,0,0,TWO_PI);ctx.stroke();
 // Legs and boots, then the draped cloak, articulated body and head.
 polygon(ctx,[[20,29],[25,29],[24,42],[19,43],[18,40]],'#4e5048','#292c28');
 polygon(ctx,[[26,29],[31,29],[32,41],[27,43],[26,39]],'#5a5b50','#292c28');
 polygon(ctx,[[18,40],[24,40],[24,44],[17,44]],'#3a3028');
 polygon(ctx,[[27,40],[32,40],[34,44],[27,44]],'#3a3028');
 polygon(ctx,[[19,13],[29,12],[34,20],[35,36],[26,40],[16,34],[17,19]],shade,'#292d29');
 polygon(ctx,[[19,14],[26,15],[24,29],[17,33]],cloth);
 polygon(ctx,[[28,14],[32,18],[31,31],[26,38],[27,25]],cloth);
 polygon(ctx,[[20,15],[30,15],[32,27],[26,32],[19,27]],'#a9aa99','#4f554d');
 polygon(ctx,[[20,15],[25,17],[24,29],[19,27]],'#d5d4bd');
 ctx.fillStyle='#66513c';ctx.fillRect(21,27,9,2);
 // Arm, glove, blade or standard.
 polygon(ctx,[[29,17],[34,20],[35,26],[31,27],[29,22]],'#9da89c','#4f554d');
 ctx.strokeStyle=enemy?'#77513a':'#d6ddd4';ctx.lineWidth=1.9;ctx.beginPath();ctx.moveTo(33,25);ctx.lineTo(enemy?35:40,enemy?5:12);ctx.stroke();
 if(enemy)polygon(ctx,[[35,5],[45,8],[40,12],[35,11]],'#a7443d','#642f2e');
 else{ctx.strokeStyle='#d5b66d';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(31,22);ctx.lineTo(36,25);ctx.stroke();}
 // Face and helm.
 softEllipse(ctx,25,11,4,4,.02,'#c8a47f');
 const helm=ctx.createLinearGradient(21,6,29,14);helm.addColorStop(0,'#e2dfc8');helm.addColorStop(1,'#7c847e');
 ctx.beginPath();ctx.arc(25,10,5,Math.PI,TWO_PI);ctx.lineTo(30,11);ctx.lineTo(20,11);ctx.closePath();ctx.fillStyle=helm;ctx.fill();
 ctx.fillStyle='#42483e';ctx.fillRect(21,11,8,1.2);
 polygon(ctx,[[24,5],[27,2],[31,5],[27,6]],enemy?'#c96359':'#d1bd7c');
 // Shield offset from the face and body, as a recognizable faction badge.
 polygon(ctx,[[16,19],[23,17],[28,21],[26,31],[22,36],[17,31]],enemy?'#873b36':'#3e7394','#d4c18b');
 polygon(ctx,[[16.5,20],[22,19],[21,33],[17.5,30]],enemy?'#bc6052':'#70a0b0');
 ctx.strokeStyle='#eee0b2';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(22,22);ctx.lineTo(22,30);ctx.moveTo(19.5,25);ctx.lineTo(24.5,25);ctx.stroke();
}

export function drawMarker(ctx, kind, x, y, size, details={}) {
  if (kind !== 'settlement' && kind !== 'hero' && kind !== 'rival') {
    return;
  }

  beginTile(ctx, x, y, size);

  ctx.fillStyle = 'rgba(12, 18, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(25, 41, 16, 4.5, 0, 0, TWO_PI);
  ctx.fill();

  if (kind === 'settlement') {
    drawSettlement(ctx,details.buildings);
  } else if (kind === 'hero') {
    drawFigure(ctx,false,details.shared);
  } else {
    drawFigure(ctx,true);
  }

  ctx.restore();
}

export function drawFutureObject(ctx, kind, x, y, size) {
  if (kind !== 'cave' && kind !== 'treasure' && kind !== 'ruin' && kind !== 'mine') {
    return;
  }

  beginTile(ctx, x, y, size);

  ctx.fillStyle = 'rgba(24, 20, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(25, 40, 12, 4, 0, 0, TWO_PI);
  ctx.fill();

  if (kind === 'cave' || kind === 'mine') {
    polygon(ctx,[[7,35],[11,22],[16,12],[25,8],[34,15],[42,26],[44,36]],'#8b8671','#59594c');
    polygon(ctx,[[11,22],[16,12],[25,8],[23,20],[15,26]],'#bbb49c');
    polygon(ctx,[[25,8],[34,15],[42,26],[44,36],[29,28]],'#666b5b');
    ctx.fillStyle='#242923';ctx.beginPath();ctx.moveTo(15,35);ctx.arc(25,27,10,Math.PI,TWO_PI);ctx.lineTo(35,35);ctx.closePath();ctx.fill();
    ctx.fillStyle='#101714';ctx.beginPath();ctx.moveTo(19,35);ctx.arc(25,28,6,Math.PI,TWO_PI);ctx.lineTo(31,35);ctx.closePath();ctx.fill();
    for(let i=0;i<5;i++)drawStone(ctx,9+i*8,37+(i%2)*2,2.4+(i%3)*.65);
    if(kind==='mine'){
      ctx.strokeStyle='#815b39';ctx.lineWidth=3.5;
      ctx.beginPath();ctx.moveTo(16,35);ctx.lineTo(16,23);ctx.lineTo(34,23);ctx.lineTo(34,35);ctx.stroke();
      ctx.strokeStyle='#c19b6b';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(17,35);ctx.lineTo(17,24);ctx.lineTo(33,24);ctx.stroke();
      ctx.strokeStyle='#777b70';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(21,34);ctx.lineTo(16,45);ctx.moveTo(29,34);ctx.lineTo(34,45);ctx.stroke();
      for(let i=0;i<3;i++){ctx.strokeStyle='#735c42';ctx.beginPath();ctx.moveTo(20-i,36+i*3);ctx.lineTo(30+i,36+i*3);ctx.stroke();}
    }
  } else if (kind === 'treasure') {
    polygon(ctx,[[13,25],[31,21],[38,27],[38,35],[20,40],[13,33]],'#805437','#4c3728');
    polygon(ctx,[[13,25],[20,30],[20,40],[13,33]],'#a87549');
    polygon(ctx,[[20,30],[38,27],[38,35],[20,40]],'#95643d');
    ctx.beginPath();ctx.moveTo(13,25);ctx.quadraticCurveTo(13,17,20,17);ctx.lineTo(31,15);ctx.quadraticCurveTo(38,17,38,27);ctx.lineTo(20,30);ctx.closePath();
    const lid=ctx.createLinearGradient(13,15,38,30);lid.addColorStop(0,'#c39965');lid.addColorStop(1,'#735034');ctx.fillStyle=lid;ctx.fill();ctx.strokeStyle='#4c3728';ctx.lineWidth=.85;ctx.stroke();
    ctx.strokeStyle='#d3b46d';ctx.lineWidth=2;for(const x of [20,32]){ctx.beginPath();ctx.moveTo(x,18);ctx.lineTo(x+3,29);ctx.lineTo(x+3,36);ctx.stroke();}
    ctx.fillStyle='#e3c179';ctx.fillRect(27,27,4,5);ctx.fillStyle='#514232';ctx.fillRect(28.3,29,1.3,2);
    ctx.strokeStyle='rgba(255,230,158,.85)';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(36,12);ctx.lineTo(36,20);ctx.moveTo(32,16);ctx.lineTo(40,16);ctx.stroke();
  } else {
    polygon(ctx,[[9,37],[16,34],[19,12],[26,15],[29,31],[34,18],[41,23],[42,37],[32,41],[15,42]],'#9a9682','#625e52');
    polygon(ctx,[[16,13],[22,9],[26,15],[23,37],[15,39]],'#c0b9a2');
    polygon(ctx,[[34,18],[39,16],[41,23],[40,36],[34,37]],'#b2ac96');
    for(let i=0;i<5;i++){ctx.strokeStyle='rgba(57,58,47,.40)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(16,17+i*4);ctx.lineTo(24,18+i*4);ctx.stroke();}
    for(let i=0;i<4;i++){drawStone(ctx,12+i*8,38+(i%2)*3,2.1);drawGrassTuft(ctx,12+i*8,40,.55,true);}
  }

  ctx.restore();
}
