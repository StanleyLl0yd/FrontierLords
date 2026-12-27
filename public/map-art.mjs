const TWO_PI = Math.PI * 2;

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
  const g = ctx.createLinearGradient(0, 0, 50, 50);
  g.addColorStop(0, '#c8d47a');
  g.addColorStop(0.45, '#b7c76e');
  g.addColorStop(1, '#9fb45f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 12 + vary(seed, 0, 3), 14 + vary(seed, 8, 3), 24, 11, -0.35, 'rgba(248, 238, 150, 0.28)');
  softEllipse(ctx, 39 + vary(seed, 16, 3), 40 + vary(seed, 24, 3), 22, 10, -0.25, 'rgba(72, 104, 46, 0.18)');
  softEllipse(ctx, 26 + vary(seed, 4, 2), 30 + vary(seed, 12, 2), 14, 6, 0.3, 'rgba(132, 164, 70, 0.14)');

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

  const canopy = tone === 0 ? '#2b6f46' : tone === 1 ? '#357a4f' : '#3f8558';
  ctx.fillStyle = canopy;
  ctx.fill();
  ctx.strokeStyle = '#163424';
  ctx.lineWidth = 1.3;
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

  // trunk hint
  ctx.strokeStyle = 'rgba(40, 28, 18, 0.5)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.6);
  ctx.lineTo(x + r * 0.05, y + r * 0.85);
  ctx.stroke();
}

function drawForest(ctx, seed) {
  const g = ctx.createLinearGradient(0, 0, 50, 50);
  g.addColorStop(0, '#3a6a4a');
  g.addColorStop(0.55, '#2f5b40');
  g.addColorStop(1, '#244834');
  ctx.fillStyle = g;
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
    const tx = trees[i][0] + vary(seed, (i * 7) % 24, 1.8);
    const ty = trees[i][1] + vary(seed, (i * 7 + 9) % 24, 1.8);
    drawTree(ctx, tx, ty, trees[i][2], trees[i][3], seed);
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

  const fill = variant === 0 ? '#c99a58' : '#d2a462';
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#6a4928';
  ctx.lineWidth = 1.35;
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
  const g = ctx.createLinearGradient(0, 0, 50, 50);
  g.addColorStop(0, '#d2b07a');
  g.addColorStop(0.5, '#c5a066');
  g.addColorStop(1, '#b8935a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 14 + vary(seed, 0, 2), 13 + vary(seed, 8, 2), 20, 10, -0.25, 'rgba(248, 228, 170, 0.22)');
  softEllipse(ctx, 40 + vary(seed, 12, 2), 42 + vary(seed, 20, 1.5), 19, 9, -0.25, 'rgba(90, 62, 30, 0.16)');

  drawHillShape(ctx, 33 + vary(seed, 2, 1.8), 25 + vary(seed, 10, 1.0), 28, 16, 0, seed);
  drawHillShape(ctx, 17 + vary(seed, 16, 1.8), 42 + vary(seed, 24, 1.0), 28, 20, 1, seed);
  drawHillShape(ctx, 40 + vary(seed, 6, 1.5), 45 + vary(seed, 14, 0.8), 18, 12, 0, seed);

  // grass tufts on flats
  drawGrassTuft(ctx, 8 + vary(seed, 4, 2), 8 + vary(seed, 12, 2), 0.7, true);
  drawGrassTuft(ctx, 46 + vary(seed, 20, 1.5), 10 + vary(seed, 6, 1.5), 0.6, true);
  drawStone(ctx, 6 + vary(seed, 14, 1.5), 46 + vary(seed, 22, 1), 2.4);
}

function waveLine(ctx, y, offset, amp) {
  ctx.beginPath();
  const x0 = -12 + offset;
  ctx.moveTo(x0, y);
  for (let j = 0; j < 5; j++) {
    const x = x0 + j * 16;
    ctx.quadraticCurveTo(x + 4, y - 3.6 * amp, x + 8, y);
    ctx.quadraticCurveTo(x + 12, y + 3.6 * amp, x + 16, y);
  }
  ctx.stroke();
}

function drawWater(ctx, seed) {
  const g = ctx.createLinearGradient(0, 0, 50, 50);
  g.addColorStop(0, '#5bb0cc');
  g.addColorStop(0.35, '#4799b8');
  g.addColorStop(0.7, '#3583a4');
  g.addColorStop(1, '#276d8f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 50, 50);

  softEllipse(ctx, 14, 16, 16, 8, -0.3, 'rgba(180, 230, 245, 0.18)');
  softEllipse(ctx, 38, 40, 20, 9, 0.2, 'rgba(15, 60, 85, 0.22)');
  softEllipse(ctx, 26, 30, 12, 5, -0.1, 'rgba(220, 245, 255, 0.12)');

  ctx.lineCap = 'round';
  const rows = [9, 20, 31, 42];
  for (let i = 0; i < rows.length; i++) {
    const off = (((seed >>> ((i * 6) % 24)) & 15) / 15 - 0.5) * 7;
    const y = rows[i] + vary(seed, (i * 6 + 4) % 24, 1.3);

    ctx.strokeStyle = 'rgba(18, 62, 88, 0.42)';
    ctx.lineWidth = 1.5;
    waveLine(ctx, y + 1.4, off + 1.2, 0.9);

    ctx.strokeStyle = i % 2 === 0 ? 'rgba(205, 238, 248, 0.65)' : 'rgba(185, 228, 242, 0.62)';
    ctx.lineWidth = 1.2;
    waveLine(ctx, y, off, 1.05);
  }

  ctx.strokeStyle = 'rgba(235, 252, 255, 0.78)';
  ctx.lineWidth = 1.05;
  const glints = [[14, 15], [38, 16], [25, 44], [8, 35], [44, 32], [20, 26]];
  for (let i = 0; i < glints.length; i++) {
    const gx = glints[i][0] + vary(seed, (i * 5 + 2) % 24, 2.6);
    const gy = glints[i][1] + vary(seed, (i * 5 + 13) % 24, 1.6);
    ctx.beginPath();
    ctx.moveTo(gx - 2.4, gy);
    ctx.quadraticCurveTo(gx, gy - 1.3, gx + 2.4, gy);
    ctx.stroke();
  }

  // shore foam hints
  ctx.strokeStyle = 'rgba(230, 248, 255, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(2, 48);
  ctx.quadraticCurveTo(12, 44, 24, 47);
  ctx.quadraticCurveTo(36, 50, 48, 46);
  ctx.stroke();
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

// Cache immutable terrain by map identity. Only explored pixels reach the
// visible canvas; no hidden terrain is ever composited underneath the fog.
export function createMapRenderer(createCanvas) {
  let cachedMap, cachedSize, layer;
  return (ctx, map, seen, size) => {
    const rows = map.length, cols = map[0].length;
    const width = cols * size, height = rows * size;
    if (cachedMap !== map || cachedSize !== size) {
      layer = createCanvas();
      layer.width = width;
      layer.height = height;
      const terrain = layer.getContext('2d');
      if (terrain) drawFullMap(terrain, map, width, height, size);
      else layer = null;
      cachedMap = map;
      cachedSize = size;
    }
    const unexplored = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!seen.has(x + ',' + y)) {
        unexplored.push(x + ',' + y);
      } else if (layer) {
        const px = x * size, py = y * size;
        ctx.drawImage(layer, px, py, size, size, px, py, size, size);
      } else {
        drawTerrain(ctx, map[y][x], x, y, size, true);
      }
    }
    drawUnexploredFog(ctx, unexplored, size, width, height);
  };
}

function allKeys(rows, cols) {
  const keys = new Set();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) keys.add(x + ',' + y);
  return keys;
}

// ---------- markers ----------

function drawSettlement(ctx) {
  // ground shadow
  softEllipse(ctx, 25, 41, 15, 3.5, 0, 'rgba(12, 16, 14, 0.3)');

  // walls
  ctx.fillStyle = '#6b5a46';
  ctx.strokeStyle = '#2e241c';
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  // back wall
  ctx.beginPath();
  ctx.rect(8, 22, 34, 14);
  ctx.fill();
  ctx.stroke();
  // crenellations
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = '#7a6a52';
    ctx.fillRect(9 + i * 5.5, 19, 3.5, 3);
    ctx.strokeStyle = '#2e241c';
    ctx.strokeRect(9 + i * 5.5, 19, 3.5, 3);
  }

  // houses inside
  ctx.fillStyle = '#f0e0bd';
  ctx.strokeStyle = '#2e241c';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.rect(12, 26, 8, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c15a3b';
  ctx.beginPath();
  ctx.moveTo(11, 26);
  ctx.lineTo(16, 19);
  ctx.lineTo(21, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e8d6ad';
  ctx.beginPath();
  ctx.rect(24, 25, 9, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b95037';
  ctx.beginPath();
  ctx.moveTo(22.5, 25);
  ctx.lineTo(28.5, 18);
  ctx.lineTo(34.5, 25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#efe0bc';
  ctx.beginPath();
  ctx.rect(33, 27, 7, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c66140';
  ctx.beginPath();
  ctx.moveTo(32, 27);
  ctx.lineTo(36.5, 21);
  ctx.lineTo(41, 27);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // tower
  ctx.fillStyle = '#d9c9a2';
  ctx.strokeStyle = '#2e241c';
  ctx.beginPath();
  ctx.rect(18, 14, 7, 13);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8a4a30';
  ctx.beginPath();
  ctx.moveTo(17, 14);
  ctx.lineTo(21.5, 8);
  ctx.lineTo(26, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // flag
  ctx.strokeStyle = '#2e241c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(21.5, 8);
  ctx.lineTo(21.5, 3);
  ctx.stroke();
  ctx.fillStyle = '#e4c88c';
  ctx.beginPath();
  ctx.moveTo(21.5, 3);
  ctx.lineTo(27, 5);
  ctx.lineTo(21.5, 7);
  ctx.closePath();
  ctx.fill();

  // gate
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath();
  ctx.arc(25, 36, 3, Math.PI, TWO_PI);
  ctx.lineTo(28, 36);
  ctx.lineTo(22, 36);
  ctx.closePath();
  ctx.fill();
}

function drawHero(ctx) {
  softEllipse(ctx, 34, 40, 7, 2, 0, 'rgba(8, 12, 18, 0.35)');

  // cloak
  ctx.fillStyle = '#1f2a36';
  ctx.beginPath();
  ctx.moveTo(34, 10);
  ctx.lineTo(42, 16);
  ctx.lineTo(41, 30);
  ctx.bezierCurveTo(40, 36, 37, 40, 34, 42);
  ctx.bezierCurveTo(31, 40, 28, 36, 27, 30);
  ctx.lineTo(26, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0e151c';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // armor body
  ctx.fillStyle = '#e6b84d';
  ctx.beginPath();
  ctx.moveTo(34, 12);
  ctx.lineTo(40, 15);
  ctx.lineTo(39.2, 25);
  ctx.bezierCurveTo(38.8, 31, 36.6, 35, 34, 38);
  ctx.bezierCurveTo(31.4, 35, 29.2, 31, 28.8, 25);
  ctx.lineTo(28, 15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6a20';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // shield blue
  ctx.fillStyle = '#2f71aa';
  ctx.beginPath();
  ctx.moveTo(34, 15);
  ctx.lineTo(38.5, 17);
  ctx.lineTo(38, 24);
  ctx.bezierCurveTo(37.7, 28, 35.8, 31, 34, 33);
  ctx.bezierCurveTo(32.2, 31, 30.3, 28, 30, 24);
  ctx.lineTo(29.5, 17);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1a3a5a';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // cross emblem
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.moveTo(34, 18);
  ctx.lineTo(36.5, 23);
  ctx.lineTo(35.2, 23);
  ctx.lineTo(35.2, 28);
  ctx.lineTo(32.8, 28);
  ctx.lineTo(32.8, 23);
  ctx.lineTo(31.5, 23);
  ctx.closePath();
  ctx.fill();

  // helmet
  ctx.fillStyle = '#c9c9c9';
  ctx.beginPath();
  ctx.arc(34, 11.5, 4.2, Math.PI, TWO_PI);
  ctx.lineTo(38.2, 13);
  ctx.lineTo(29.8, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a4a4a';
  ctx.lineWidth = 1.0;
  ctx.stroke();
  // plume
  ctx.fillStyle = '#d94d4b';
  ctx.beginPath();
  ctx.moveTo(34, 7.5);
  ctx.quadraticCurveTo(36, 5, 38, 7);
  ctx.quadraticCurveTo(36, 9, 34, 8.5);
  ctx.closePath();
  ctx.fill();

  // sword
  ctx.strokeStyle = '#bfc9d6';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(40, 18);
  ctx.lineTo(44, 12);
  ctx.stroke();
  ctx.fillStyle = '#8a6a20';
  ctx.fillRect(39.2, 17.2, 2, 2.5);
}

function drawRival(ctx) {
  softEllipse(ctx, 25, 40, 10, 2.6, 0, 'rgba(18, 8, 12, 0.4)');

  // aura
  for (let r = 22; r >= 6; r -= 4) {
    ctx.fillStyle = 'rgba(217, 77, 75, ' + (0.06 + (22 - r) * 0.018) + ')';
    ctx.beginPath();
    ctx.arc(25, 25, r, 0, TWO_PI);
    ctx.fill();
  }

  const star = [
    [25, 7], [29, 19], [42, 24], [29, 29], [25, 42],
    [21, 29], [8, 24], [21, 19]
  ];
  const diamond = [[25, 16], [33, 24], [25, 32], [17, 24]];

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // star outline
  ctx.beginPath();
  ctx.moveTo(star[0][0], star[0][1]);
  for (let i = 1; i < star.length; i++) ctx.lineTo(star[i][0], star[i][1]);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(28, 12, 16, 0.95)';
  ctx.lineWidth = 4.6;
  ctx.stroke();
  ctx.strokeStyle = '#d94d4b';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // diamond
  ctx.beginPath();
  ctx.moveTo(diamond[0][0], diamond[0][1]);
  for (let i = 1; i < diamond.length; i++) ctx.lineTo(diamond[i][0], diamond[i][1]);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(28, 12, 16, 0.95)';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = '#eb6d69';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // dark core
  ctx.fillStyle = '#2a1418';
  ctx.beginPath();
  ctx.arc(25, 24, 4, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#d94d4b';
  ctx.beginPath();
  ctx.arc(25, 24, 2, 0, TWO_PI);
  ctx.fill();

  // spikes
  ctx.strokeStyle = '#eb6d69';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TWO_PI;
    ctx.beginPath();
    ctx.moveTo(25 + Math.cos(a) * 6, 24 + Math.sin(a) * 6);
    ctx.lineTo(25 + Math.cos(a) * 10, 24 + Math.sin(a) * 10);
    ctx.stroke();
  }
}

export function drawMarker(ctx, kind, x, y, size) {
  if (kind !== 'settlement' && kind !== 'hero' && kind !== 'rival') {
    return;
  }

  beginTile(ctx, x, y, size);

  ctx.fillStyle = 'rgba(12, 18, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(25, 41, 16, 4.5, 0, 0, TWO_PI);
  ctx.fill();

  if (kind === 'settlement') {
    drawSettlement(ctx);
  } else if (kind === 'hero') {
    drawHero(ctx);
  } else {
    drawRival(ctx);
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

  if (kind === 'cave') {
    ctx.fillStyle = '#2f2a24';
    ctx.beginPath();
    ctx.arc(25, 27, 9, Math.PI, TWO_PI);
    ctx.lineTo(34, 36);
    ctx.lineTo(16, 36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#15120f';
    ctx.beginPath();
    ctx.arc(25, 28, 5, Math.PI, TWO_PI);
    ctx.closePath();
    ctx.fill();
    // rocks around
    ctx.fillStyle = '#4a4036';
    ctx.beginPath();
    ctx.arc(16, 33, 3, 0, TWO_PI);
    ctx.arc(34, 32, 3.2, 0, TWO_PI);
    ctx.fill();
  } else if (kind === 'treasure') {
    ctx.fillStyle = '#d8b04a';
    ctx.fillRect(17, 24, 16, 10);
    ctx.fillStyle = '#8a5b25';
    ctx.fillRect(23, 22, 4, 5);
    ctx.fillStyle = '#f4d77a';
    ctx.fillRect(19, 26, 3, 2);
    // glow
    for (let r = 12; r >= 3; r -= 3) {
      ctx.fillStyle = 'rgba(255, 230, 120, ' + (0.06 + (12 - r) * 0.025) + ')';
      ctx.beginPath();
      ctx.arc(25, 29, r, 0, TWO_PI);
      ctx.fill();
    }
  } else if (kind === 'ruin') {
    ctx.fillStyle = '#8b7d68';
    ctx.fillRect(15, 20, 6, 18);
    ctx.fillRect(29, 24, 6, 14);
    ctx.fillRect(15, 34, 20, 4);
    ctx.fillStyle = 'rgba(42, 36, 28, 0.35)';
    ctx.fillRect(17, 22, 2, 6);
    // cracks
    ctx.strokeStyle = 'rgba(40, 34, 26, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(18, 24);
    ctx.lineTo(20, 30);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#5b5f63';
    ctx.fillRect(18, 22, 14, 13);
    ctx.fillStyle = '#3a3d40';
    ctx.fillRect(22, 18, 6, 6);
    ctx.fillStyle = '#2b2e31';
    ctx.fillRect(20, 24, 3, 3);
    ctx.fillStyle = '#8a8e92';
    ctx.fillRect(20, 20, 2, 2);
  }

  ctx.restore();
}
