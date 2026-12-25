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

function drawGrassTuft(ctx, x, y, s) {
  ctx.lineCap = 'round';

  ctx.strokeStyle = 'rgba(66, 96, 45, 0.8)';
  ctx.lineWidth = 1.15 * s;
  ctx.beginPath();
  ctx.moveTo(x - 2.4 * s, y + 2.3 * s);
  ctx.quadraticCurveTo(x - 3.0 * s, y - 0.8 * s, x - 0.8 * s, y - 3.1 * s);
  ctx.moveTo(x, y + 2.4 * s);
  ctx.quadraticCurveTo(x - 0.1 * s, y - 1.6 * s, x + 0.5 * s, y - 4.1 * s);
  ctx.moveTo(x + 2.4 * s, y + 2.3 * s);
  ctx.quadraticCurveTo(x + 3.0 * s, y - 0.7 * s, x + 1.0 * s, y - 2.9 * s);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(228, 235, 148, 0.6)';
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.moveTo(x + 0.2 * s, y + 1.5 * s);
  ctx.quadraticCurveTo(x + 0.2 * s, y - 1.1 * s, x + 1.3 * s, y - 3.3 * s);
  ctx.stroke();
}

function drawPlains(ctx, seed) {
  ctx.fillStyle = '#b8c772';
  ctx.fillRect(0, 0, 50, 50);

  ctx.fillStyle = 'rgba(238, 225, 143, 0.26)';
  ctx.beginPath();
  ctx.ellipse(13 + vary(seed, 0, 3), 16 + vary(seed, 8, 3), 22, 10, -0.35, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = 'rgba(88, 120, 56, 0.16)';
  ctx.beginPath();
  ctx.ellipse(38 + vary(seed, 16, 3), 38 + vary(seed, 24, 3), 21, 10, -0.3, 0, TWO_PI);
  ctx.fill();

  const tufts = [
    [11.5, 13, 1.0],
    [34, 10.5, 0.9],
    [23, 25, 0.95],
    [42.5, 27, 0.9],
    [12.5, 38, 1.0],
    [33, 41, 0.85]
  ];

  for (let i = 0; i < tufts.length; i++) {
    const tx = tufts[i][0] + vary(seed, (i * 5) % 24, 2.5);
    const ty = tufts[i][1] + vary(seed, (i * 5 + 11) % 24, 2.5);
    const sc = tufts[i][2] * (0.92 + (((seed >>> ((i * 3) % 24)) & 7) / 7) * 0.16);
    drawGrassTuft(ctx, tx, ty, sc);
  }

  ctx.fillStyle = 'rgba(253, 245, 190, 0.85)';
  const blooms = [
    [20, 15],
    [40, 19],
    [28, 37],
    [7, 27]
  ];

  for (let i = 0; i < blooms.length; i++) {
    const bx = blooms[i][0] + vary(seed, (i * 6 + 3) % 24, 2);
    const by = blooms[i][1] + vary(seed, (i * 6 + 14) % 24, 2);
    ctx.beginPath();
    ctx.arc(bx, by, 1.05, 0, TWO_PI);
    ctx.fill();
  }
}

function drawTree(ctx, x, y, r, tone) {
  ctx.fillStyle = 'rgba(13, 33, 23, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.22, y + r * 0.45, r * 0.95, r * 0.55, -0.15, 0, TWO_PI);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x - r * 0.82, y + r * 0.18);
  ctx.bezierCurveTo(x - r * 1.12, y - r * 0.28, x - r * 0.70, y - r * 0.92, x - r * 0.18, y - r * 0.70);
  ctx.bezierCurveTo(x + r * 0.12, y - r * 1.12, x + r * 0.84, y - r * 0.82, x + r * 0.78, y - r * 0.26);
  ctx.bezierCurveTo(x + r * 1.22, y + r * 0.12, x + r * 0.94, y + r * 0.84, x + r * 0.34, y + r * 0.80);
  ctx.bezierCurveTo(x - r * 0.02, y + r * 1.12, x - r * 0.70, y + r * 0.95, x - r * 0.76, y + r * 0.50);
  ctx.bezierCurveTo(x - r * 1.02, y + r * 0.44, x - r * 1.04, y + r * 0.26, x - r * 0.82, y + r * 0.18);
  ctx.closePath();

  ctx.fillStyle = tone === 0 ? '#2f774c' : '#378255';
  ctx.fill();
  ctx.strokeStyle = '#183828';
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = tone === 0 ? 'rgba(144, 200, 104, 0.38)' : 'rgba(158, 210, 112, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.20, y - r * 0.22, r * 0.50, r * 0.40, -0.55, 0, TWO_PI);
  ctx.fill();

  ctx.strokeStyle = 'rgba(22, 62, 42, 0.55)';
  ctx.lineWidth = 1.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.08, y + r * 0.05);
  ctx.quadraticCurveTo(x + r * 0.36, y + r * 0.18, x + r * 0.44, y + r * 0.48);
  ctx.moveTo(x - r * 0.15, y + r * 0.18);
  ctx.quadraticCurveTo(x + r * 0.02, y + r * 0.42, x - r * 0.08, y + r * 0.62);
  ctx.stroke();

  ctx.fillStyle = 'rgba(212, 238, 166, 0.28)';
  ctx.beginPath();
  ctx.arc(x - r * 0.36, y - r * 0.42, r * 0.16, 0, TWO_PI);
  ctx.fill();
}

function drawForest(ctx, seed) {
  ctx.fillStyle = '#396747';
  ctx.fillRect(0, 0, 50, 50);

  ctx.fillStyle = 'rgba(20, 46, 34, 0.22)';
  ctx.beginPath();
  ctx.ellipse(18, 39, 24, 13, -0.25, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = 'rgba(112, 145, 85, 0.14)';
  ctx.beginPath();
  ctx.ellipse(36, 12, 19, 10, 0.2, 0, TWO_PI);
  ctx.fill();

  const trees = [
    [29, 10, 6.2, 1],
    [10, 13.5, 6.7, 0],
    [42.5, 19, 6.4, 0],
    [15, 34, 7.2, 1],
    [34.5, 36, 7.0, 0],
    [45.5, 44, 5.4, 1]
  ];

  for (let i = 0; i < trees.length; i++) {
    const tx = trees[i][0] + vary(seed, (i * 7) % 24, 1.6);
    const ty = trees[i][1] + vary(seed, (i * 7 + 9) % 24, 1.6);
    drawTree(ctx, tx, ty, trees[i][2], trees[i][3]);
  }
}

function drawHill(ctx, cx, baseY, w, h, variant) {
  ctx.fillStyle = 'rgba(93, 63, 31, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + w * 0.06, baseY + 0.2, w * 0.49, h * 0.14, 0, 0, TWO_PI);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5, baseY);
  ctx.bezierCurveTo(cx - w * 0.46, baseY - h * 0.42, cx - w * 0.30, baseY - h * 0.86, cx - w * 0.05, baseY - h);
  ctx.bezierCurveTo(cx + w * 0.20, baseY - h * 1.03, cx + w * 0.42, baseY - h * 0.58, cx + w * 0.5, baseY);
  ctx.bezierCurveTo(cx + w * 0.22, baseY + h * 0.12, cx - w * 0.24, baseY + h * 0.13, cx - w * 0.5, baseY);
  ctx.closePath();

  ctx.fillStyle = variant === 0 ? '#c69b58' : '#cfa45f';
  ctx.fill();
  ctx.strokeStyle = '#6d4d2b';
  ctx.lineWidth = 1.35;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, baseY - h * 0.08);
  ctx.bezierCurveTo(cx - w * 0.36, baseY - h * 0.42, cx - w * 0.22, baseY - h * 0.70, cx - w * 0.02, baseY - h * 0.82);
  ctx.bezierCurveTo(cx - w * 0.07, baseY - h * 0.54, cx - w * 0.10, baseY - h * 0.30, cx - w * 0.04, baseY - h * 0.10);
  ctx.bezierCurveTo(cx - w * 0.16, baseY - h * 0.05, cx - w * 0.28, baseY - h * 0.04, cx - w * 0.38, baseY - h * 0.08);
  ctx.closePath();
  ctx.fillStyle = 'rgba(250, 225, 164, 0.48)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(101, 69, 35, 0.62)';
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.01, baseY - h * 0.88);
  ctx.bezierCurveTo(cx + w * 0.08, baseY - h * 0.58, cx + w * 0.20, baseY - h * 0.34, cx + w * 0.31, baseY - h * 0.12);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(250, 226, 166, 0.42)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.14, baseY - h * 0.60);
  ctx.quadraticCurveTo(cx - w * 0.05, baseY - h * 0.44, cx + w * 0.02, baseY - h * 0.26);
  ctx.stroke();
}

function drawHills(ctx, seed) {
  ctx.fillStyle = '#c9a66a';
  ctx.fillRect(0, 0, 50, 50);

  ctx.fillStyle = 'rgba(246, 224, 168, 0.22)';
  ctx.beginPath();
  ctx.ellipse(15 + vary(seed, 0, 2), 13 + vary(seed, 8, 2), 20, 10, -0.25, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = 'rgba(103, 72, 36, 0.13)';
  ctx.beginPath();
  ctx.ellipse(39 + vary(seed, 12, 2), 41 + vary(seed, 20, 1.5), 19, 9, -0.25, 0, TWO_PI);
  ctx.fill();

  drawHill(ctx, 33 + vary(seed, 2, 1.8), 24.5 + vary(seed, 10, 1.0), 27, 16, 0);
  drawHill(ctx, 17 + vary(seed, 16, 1.8), 41.0 + vary(seed, 24, 1.0), 27, 19, 1);
  drawHill(ctx, 39 + vary(seed, 6, 1.5), 44.0 + vary(seed, 14, 0.8), 17, 12, 0);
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
  g.addColorStop(0, '#4b9bba');
  g.addColorStop(0.55, '#3986a8');
  g.addColorStop(1, '#2b7094');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 50, 50);

  ctx.fillStyle = 'rgba(20, 78, 110, 0.18)';
  ctx.beginPath();
  ctx.ellipse(36 + vary(seed, 0, 2.5), 36 + vary(seed, 8, 2), 22, 10, -0.25, 0, TWO_PI);
  ctx.fill();

  ctx.lineCap = 'round';
  const rows = [10, 21, 32, 43];

  for (let i = 0; i < rows.length; i++) {
    const off = (((seed >>> ((i * 6) % 24)) & 15) / 15 - 0.5) * 6;
    const y = rows[i] + vary(seed, (i * 6 + 4) % 24, 1.2);

    ctx.strokeStyle = 'rgba(20, 78, 108, 0.45)';
    ctx.lineWidth = 1.45;
    waveLine(ctx, y + 1.35, off + 1.2, 0.86);

    ctx.strokeStyle = i % 2 === 0 ? 'rgba(197, 233, 243, 0.62)' : 'rgba(176, 222, 236, 0.62)';
    ctx.lineWidth = 1.15;
    waveLine(ctx, y, off, 1);
  }

  ctx.strokeStyle = 'rgba(231, 248, 252, 0.72)';
  ctx.lineWidth = 1.05;

  const glints = [
    [14, 16],
    [38, 17],
    [25, 45],
    [8, 36],
    [44, 33]
  ];

  for (let i = 0; i < glints.length; i++) {
    const gx = glints[i][0] + vary(seed, (i * 5 + 2) % 24, 2.5);
    const gy = glints[i][1] + vary(seed, (i * 5 + 13) % 24, 1.5);
    ctx.beginPath();
    ctx.moveTo(gx - 2.3, gy);
    ctx.quadraticCurveTo(gx, gy - 1.2, gx + 2.3, gy);
    ctx.stroke();
  }
}

function drawFog(ctx) {
  const g = ctx.createLinearGradient(0, 0, 50, 50);
  g.addColorStop(0, '#292c2e');
  g.addColorStop(0.55, '#1e2022');
  g.addColorStop(1, '#151617');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 50, 50);

  ctx.fillStyle = 'rgba(112, 115, 117, 0.10)';
  ctx.beginPath();
  ctx.ellipse(17, 16, 22, 8, -0.35, 0, TWO_PI);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(35, 37, 20, 7, -0.35, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = 'rgba(5, 6, 7, 0.18)';
  ctx.beginPath();
  ctx.ellipse(38, 13, 18, 6, 0.3, 0, TWO_PI);
  ctx.fill();

  ctx.strokeStyle = 'rgba(132, 135, 137, 0.10)';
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
}

function tracePolygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }

  ctx.closePath();
}

function drawSettlement(ctx) {
  ctx.fillStyle = 'rgba(14, 18, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(16.8, 36.8, 10.3, 2.4, 0, 0, TWO_PI);
  ctx.fill();

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2e241c';
  ctx.lineWidth = 1.35;

  ctx.fillStyle = '#f4e6c5';
  ctx.beginPath();
  ctx.rect(14.0, 19.5, 6.2, 16.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c15a3b';
  ctx.beginPath();
  ctx.moveTo(12.4, 19.8);
  ctx.lineTo(17.1, 11.2);
  ctx.lineTo(21.9, 19.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4e3828';
  ctx.beginPath();
  ctx.arc(17.1, 24.2, 1.05, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = '#efe0bc';
  ctx.beginPath();
  ctx.rect(7.7, 27.0, 7.4, 9.0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b95037';
  ctx.beginPath();
  ctx.moveTo(6.1, 27.3);
  ctx.lineTo(11.4, 19.9);
  ctx.lineTo(16.7, 27.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#513827';
  ctx.beginPath();
  ctx.moveTo(10.0, 36.0);
  ctx.lineTo(10.0, 32.3);
  ctx.quadraticCurveTo(11.1, 31.3, 12.2, 32.3);
  ctx.lineTo(12.2, 36.0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f2e3c0';
  ctx.beginPath();
  ctx.rect(18.8, 27.0, 7.0, 9.0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c66140';
  ctx.beginPath();
  ctx.moveTo(17.4, 27.3);
  ctx.lineTo(22.3, 20.3);
  ctx.lineTo(27.2, 27.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5a402d';
  ctx.beginPath();
  ctx.arc(22.3, 31.2, 1.1, 0, TWO_PI);
  ctx.fill();
}

function drawHero(ctx) {
  ctx.fillStyle = 'rgba(10, 16, 22, 0.25)';
  ctx.beginPath();
  ctx.ellipse(34.5, 39.1, 6.3, 1.8, 0, 0, TWO_PI);
  ctx.fill();

  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(34.5, 11.4);
  ctx.lineTo(41.7, 14.7);
  ctx.lineTo(40.9, 24.8);
  ctx.bezierCurveTo(40.4, 31.0, 37.7, 35.8, 34.5, 39.1);
  ctx.bezierCurveTo(31.3, 35.8, 28.6, 31.0, 28.1, 24.8);
  ctx.lineTo(27.3, 14.7);
  ctx.closePath();
  ctx.fillStyle = '#202a33';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(34.5, 13.25);
  ctx.lineTo(40.0, 15.95);
  ctx.lineTo(39.35, 24.45);
  ctx.bezierCurveTo(38.94, 29.63, 36.7, 33.55, 34.5, 36.1);
  ctx.bezierCurveTo(32.3, 33.55, 30.06, 29.63, 29.65, 24.45);
  ctx.lineTo(29.0, 15.95);
  ctx.closePath();
  ctx.fillStyle = '#e6b84d';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(34.5, 15.1);
  ctx.lineTo(38.15, 16.9);
  ctx.lineTo(37.65, 24.1);
  ctx.bezierCurveTo(37.34, 28.25, 35.74, 31.4, 34.5, 33.15);
  ctx.bezierCurveTo(33.26, 31.4, 31.66, 28.25, 31.35, 24.1);
  ctx.lineTo(30.85, 16.9);
  ctx.closePath();
  ctx.fillStyle = '#2f71aa';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(34.5, 18.2);
  ctx.lineTo(37.55, 23.35);
  ctx.lineTo(35.75, 23.35);
  ctx.lineTo(35.75, 28.8);
  ctx.lineTo(33.25, 28.8);
  ctx.lineTo(33.25, 23.35);
  ctx.lineTo(31.45, 23.35);
  ctx.closePath();
  ctx.fillStyle = '#fff3cf';
  ctx.fill();
}

function drawRival(ctx) {
  const star = [
    [25, 8.8],
    [28.7, 20.6],
    [41, 25],
    [28.7, 29.4],
    [25, 41.2],
    [21.3, 29.4],
    [9, 25],
    [21.3, 20.6]
  ];

  const diamond = [
    [25, 17.6],
    [32.2, 25],
    [25, 32.4],
    [17.8, 25]
  ];

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  tracePolygon(ctx, star);
  ctx.strokeStyle = 'rgba(34, 18, 23, 0.92)';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  tracePolygon(ctx, star);
  ctx.strokeStyle = '#d94d4b';
  ctx.lineWidth = 2.3;
  ctx.stroke();

  tracePolygon(ctx, diamond);
  ctx.strokeStyle = 'rgba(34, 18, 23, 0.92)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  tracePolygon(ctx, diamond);
  ctx.strokeStyle = '#eb6d69';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}


function drawTerrainDetail(ctx, terrain, seed) {
  if (terrain === 'plains') {
    ctx.fillStyle = 'rgba(255, 252, 220, 0.16)';
    ctx.beginPath();
    ctx.ellipse(16 + vary(seed, 0, 4), 14 + vary(seed, 8, 3), 9, 4, -0.3, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(76, 108, 52, 0.12)';
    ctx.beginPath();
    ctx.ellipse(36 + vary(seed, 16, 4), 38 + vary(seed, 24, 3), 10, 5, 0.2, 0, TWO_PI);
    ctx.fill();
  } else if (terrain === 'forest') {
    ctx.fillStyle = 'rgba(8, 24, 16, 0.18)';
    ctx.beginPath();
    ctx.ellipse(25, 42, 18, 5, 0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 232, 160, 0.12)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.quadraticCurveTo(25, 5, 42, 12);
    ctx.stroke();
  } else if (terrain === 'hills') {
    ctx.fillStyle = 'rgba(255, 236, 180, 0.14)';
    ctx.beginPath();
    ctx.ellipse(18, 12, 12, 4, -0.2, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(92, 62, 30, 0.12)';
    ctx.beginPath();
    ctx.ellipse(34, 40, 13, 4, 0.1, 0, TWO_PI);
    ctx.fill();
  } else if (terrain === 'water') {
    ctx.strokeStyle = 'rgba(235, 250, 255, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(6, 18);
    ctx.quadraticCurveTo(16, 12, 28, 17);
    ctx.quadraticCurveTo(40, 22, 46, 16);
    ctx.stroke();
    ctx.fillStyle = 'rgba(18, 72, 102, 0.16)';
    ctx.beginPath();
    ctx.ellipse(18, 38, 10, 3.5, -0.2, 0, TWO_PI);
    ctx.fill();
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
  } else if (kind === 'treasure') {
    ctx.fillStyle = '#d8b04a';
    ctx.fillRect(17, 24, 16, 10);
    ctx.fillStyle = '#8a5b25';
    ctx.fillRect(23, 22, 4, 5);
    ctx.fillStyle = '#f4d77a';
    ctx.fillRect(19, 26, 3, 2);
  } else if (kind === 'ruin') {
    ctx.fillStyle = '#8b7d68';
    ctx.fillRect(15, 20, 6, 18);
    ctx.fillRect(29, 24, 6, 14);
    ctx.fillRect(15, 34, 20, 4);
    ctx.fillStyle = 'rgba(42, 36, 28, 0.35)';
    ctx.fillRect(17, 22, 2, 6);
  } else {
    ctx.fillStyle = '#5b5f63';
    ctx.fillRect(18, 22, 14, 13);
    ctx.fillStyle = '#3a3d40';
    ctx.fillRect(22, 18, 6, 6);
    ctx.fillStyle = '#2b2e31';
    ctx.fillRect(20, 24, 3, 3);
  }

  ctx.restore();
}
