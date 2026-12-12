/* =====================================================================
   draw.js — МАЛЮВАННЯ на <canvas>: графік, склянка, решітка, 3D-поверхня.
   Зазвичай не змінюється. Кожне полотно має власний стан (S / WeakMap).
   ===================================================================== */

/* ---------- 4. МАЛЮВАННЯ ---------- */
function prep(c) {                     // підготувати полотно, повернути [контекст, ширина, висота]
  const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
  return [x, w, h];
}

// Колір з CSS-змінної сторінки (--muted, --grid, --c1, --mark, --surface): графік слідує світлій/темній темі
const themeColor = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();

// Лінійний графік: значення формули залежно від осі f.x; точка — поточні параметри
function drawLine(c, f, small) {
  const [cx, w, h] = prep(c), pr = info(f.x), x0 = pr[2], x1 = pr[3], pts = [];
  const mu = themeColor('muted'), gr = themeColor('grid'), c1 = themeColor('c1'), mk = themeColor('mark'), sf = themeColor('surface');
  for (let i = 0; i <= 60; i++) { const x = x0 + (x1 - x0) * i / 60; pts.push([x, plotVal(f, { ...P, [f.x]: x })]); }
  const ys = pts.map(a => a[1]), y0 = Math.min(0, ...ys), y1 = Math.max(...ys) || 1;
  const L = small ? 8 : 52, T = 14, B = small ? 8 : 42, R = 14;
  const X = x => L + (x - x0) / (x1 - x0) * (w - L - R), Y = y => h - B - (y - y0) / ((y1 - y0) || 1) * (h - B - T);
  if (!small) {
    cx.font = '12px Inter, system-ui, sans-serif'; cx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      const yy = y0 + (y1 - y0) * k / 4, xx = x0 + (x1 - x0) * k / 4;
      cx.strokeStyle = gr; cx.beginPath();
      cx.moveTo(L, Y(yy)); cx.lineTo(w - R, Y(yy)); cx.moveTo(X(xx), T); cx.lineTo(X(xx), h - B); cx.stroke();
      cx.fillStyle = mu; cx.textAlign = 'right'; cx.fillText(fmt(yy, Math.abs(yy) >= 100 ? 0 : 2), L - 6, Y(yy) + 4);
      cx.textAlign = 'center'; cx.fillText(fmt(xx, xx >= 100 ? 0 : 1), X(xx), h - B + 16);
    }
    cx.strokeStyle = mu; cx.beginPath(); cx.moveTo(L, T); cx.lineTo(L, h - B); cx.lineTo(w - R, h - B); cx.stroke();
    cx.fillStyle = mu; cx.textAlign = 'center'; cx.fillText(pr[1], (L + w - R) / 2, h - 6);
    cx.save(); cx.translate(12, h / 2); cx.rotate(-Math.PI / 2); cx.fillStyle = c1; cx.fillText(f.plotLabel || f.label, 0, 0); cx.restore();
  }
  cx.strokeStyle = c1; cx.lineWidth = 2.5; cx.beginPath();
  pts.forEach((p, i) => i ? cx.lineTo(X(p[0]), Y(p[1])) : cx.moveTo(X(p[0]), Y(p[1]))); cx.stroke();
  cx.fillStyle = mk; cx.beginPath(); cx.arc(X(P[f.x]), Y(plotVal(f, P)), small ? 4 : 6, 0, 7); cx.fill();
  cx.strokeStyle = sf; cx.lineWidth = 2; cx.stroke();
}

// Склянка: іони (помаранчеві) прилипають до частинок (стають зеленими); частка = theta
const NB = 60;
const stOf = new WeakMap();                                  // власний стан для кожного полотна
const S = (c, make) => { let s = stOf.get(c); if (!s) { s = make(); stOf.set(c, s); } return s; };
function newBeaker() {
  const ions = [], grains = [];
  for (let i = 0; i < NB; i++) ions.push({ x: 80 + Math.random() * 240, y: 80 + Math.random() * 180, vx: 0, vy: 0, g: -1, a: 0 });
  for (let i = 0; i < 5; i++) grains.push({ x: 100 + Math.random() * 200, y: 120 + Math.random() * 120, vx: 0, vy: 0, r: 22 + Math.random() * 8 });
  return { ions, grains, bt: 0 };
}
const rnd = () => Math.random() - 0.5;
function drawBeaker(c, th) {
  const st = S(c, newBeaker), ions = st.ions, grains = st.grains;
  const [cx, w, h] = prep(c), s = Math.min(w / 400, h / 300), F = Math.round(th * NB);
  const captured = ions.filter(i => i.g >= 0).length;
  if (st.bt++ % 2 === 0) {                                   // один іон за раз прилипає або відлітає
    if (captured < F) { const fr = ions.filter(i => i.g < 0), i = fr[Math.random() * fr.length | 0]; i.g = Math.random() * 5 | 0; i.a = Math.random() * 6.283; }
    else if (captured > F) { const ca = ions.filter(i => i.g >= 0), i = ca[Math.random() * ca.length | 0]; i.g = -1; i.vx = rnd() * 3; i.vy = rnd() * 3; }
  }
  for (const g of grains) {
    g.vx = clamp(g.vx + rnd() * .05, -.5, .5); g.vy = clamp(g.vy + rnd() * .05, -.5, .5); g.x += g.vx; g.y += g.vy;
    if (g.x < 75 + g.r || g.x > 325 - g.r) g.vx *= -1; if (g.y < 75 + g.r || g.y > 260 - g.r) g.vy *= -1;
  }
  for (const i of ions) {
    if (i.g >= 0) { const g = grains[i.g]; i.x += (g.x + Math.cos(i.a) * (g.r + 4) - i.x) * .12; i.y += (g.y + Math.sin(i.a) * (g.r + 4) - i.y) * .12; }
    else { i.vx = clamp(i.vx + rnd() * .5, -2, 2); i.vy = clamp(i.vy + rnd() * .5, -2, 2); i.x += i.vx; i.y += i.vy;
      if (i.x < 72 || i.x > 328) i.vx *= -1; if (i.y < 72 || i.y > 264) i.vy *= -1; }
  }
  cx.save(); cx.scale(s, s);
  const free = (NB - F) / NB;                             // колір води: більше іонів → помаранчевіша
  cx.fillStyle = `rgba(${60 + 195 * free | 0},${140 - 34 * free | 0},${210 - 149 * free | 0},${.14 + .2 * free})`; cx.fillRect(65, 70, 270, 200);
  cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(60, 40); cx.lineTo(60, 270); cx.lineTo(340, 270); cx.lineTo(340, 40); cx.stroke();
  for (const g of grains) { cx.fillStyle = '#6a7f99'; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, 7); cx.fill(); }
  for (const i of ions) { cx.fillStyle = i.g >= 0 ? '#3dd68c' : '#ff6a3d'; cx.beginPath(); cx.arc(i.x, i.y, 4.2, 0, 7); cx.fill(); }
  cx.fillStyle = 'rgba(255,255,255,.1)'; cx.fillRect(362, 40, 18, 230); cx.fillStyle = '#ff6a3d'; cx.fillRect(362, 270 - 230 * free, 18, 230 * free);
  cx.fillStyle = '#9fb0c4'; cx.font = '11px system-ui'; cx.textAlign = 'center'; cx.textAlign = 'right'; cx.fillText('Pb у розчині', 396, 284); cx.textAlign = 'center'; cx.fillText(Math.round(free * 100) + ' %', 371, 34);
  cx.restore();
}

// Решітка: 60 центрів; іони падають на вільні центри (зелені), якщо заповнення зменшується — відлітають
const newLattice = () => ({ tiles: [...Array(60)].map((_, k) => ({ i: k % 10, j: k / 10 | 0, st: 0, h: 0 })), lt: 0 });
function drawLattice(c, th) {
  const ls = S(c, newLattice), tiles = ls.tiles;
  const [cx, w, h] = prep(c), s = Math.min(w / 400, h / 300), F = Math.round(th * 60);
  const cap = tiles.filter(t => t.st === 1 || t.st === 2).length;
  if (ls.lt++ % 3 === 0) {
    if (cap < F) { const e = tiles.filter(t => t.st === 0), t = e[Math.random() * e.length | 0]; t.st = 2; t.h = 220; }
    else if (cap > F) { const e = tiles.filter(t => t.st === 1), t = e[Math.random() * e.length | 0]; if (t) t.st = 3; }
  }
  for (const t of tiles) {
    if (t.st === 2) { t.h -= Math.max(3, t.h * .07); if (t.h <= 0) { t.h = 0; t.st = 1; } }
    if (t.st === 3) { t.h += 4; if (t.h > 240) { t.st = 0; t.h = 0; } }
  }
  cx.save(); cx.scale(s, s);
  const ball = (x, y, col) => { cx.fillStyle = col; cx.beginPath(); cx.arc(x, y, 6, 0, 7); cx.fill(); };
  [...tiles].sort((a, b) => a.i + a.j - b.i - b.j).forEach(t => {
    const x = 200 + (t.i - t.j) * 18, y = 130 + (t.i + t.j) * 10, on = t.st === 1;
    cx.fillStyle = on ? '#1f7f56' : '#34465f'; cx.beginPath(); cx.moveTo(x - 18, y); cx.lineTo(x, y + 10); cx.lineTo(x, y + 20); cx.lineTo(x - 18, y + 10); cx.fill();
    cx.fillStyle = on ? '#17674a' : '#2a3a50'; cx.beginPath(); cx.moveTo(x + 18, y); cx.lineTo(x, y + 10); cx.lineTo(x, y + 20); cx.lineTo(x + 18, y + 10); cx.fill();
    cx.fillStyle = on ? '#3dd68c' : '#5f7a9c'; cx.beginPath(); cx.moveTo(x, y - 10); cx.lineTo(x + 18, y); cx.lineTo(x, y + 10); cx.lineTo(x - 18, y); cx.closePath(); cx.fill();
    if (t.st > 0) ball(x, y - 5 - t.h, on ? '#3dd68c' : '#ff6a3d');
  });
  cx.fillStyle = 'rgba(255,255,255,.1)'; cx.fillRect(20, 275, 360, 8); cx.fillStyle = '#3dd68c'; cx.fillRect(20, 275, 360 * F / 60, 8);
  cx.fillStyle = '#9fb0c4'; cx.font = '11px system-ui'; cx.fillText('Заповнення поверхні θ = ' + Math.round(F / 60 * 100) + ' %', 20, 268);
  cx.restore();
}

// 3D-поверхня: значення формули залежно від двох змінних f.x і f.y; крутиться, можна тягнути
let ay = .7, drag = null;
function drawSurface(c, f) {
  const gs = S(c, () => ({ grid: null, key: '' }));
  const [cx, w, h] = prep(c), G = 24, px = info(f.x), py = info(f.y);
  const key = f.id + JSON.stringify({ ...P, [f.x]: 0, [f.y]: 0 });
  if (key !== gs.key) {                                  // перераховуємо сітку лише коли змінились параметри
    gs.key = key; const Z = []; let lo = 1e18, hi = -1e18;
    for (let i = 0; i <= G; i++) { Z[i] = []; for (let j = 0; j <= G; j++) {
      const z = plotVal(f, { ...P, [f.x]: px[2] + (px[3] - px[2]) * i / G, [f.y]: py[2] + (py[3] - py[2]) * j / G });
      Z[i][j] = z; lo = Math.min(lo, z); hi = Math.max(hi, z); } }
    gs.grid = { Z, lo, hi: hi === lo ? lo + 1 : hi };
  }
  const R = Math.min(w, h) * .33, ca = Math.cos(ay), sa = Math.sin(ay), ct = Math.cos(.5), st = Math.sin(.5);
  const proj = (X, Y, Z) => { const x = X * ca + Z * sa, z = -X * sa + Z * ca, y = Y * ct - z * st, z2 = Y * st + z * ct, k = 3.4 / (3.4 - z2); return [w / 2 + x * k * R, h / 2 - y * k * R + R * .1, z2]; };
  const grid = gs.grid, nz = z => (z - grid.lo) / (grid.hi - grid.lo), Yw = z => (nz(z) - .5) * 1.3, Z = grid.Z, quads = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => proj((a / G - .5) * 2, Yw(Z[a][b]), (b / G - .5) * 2));
    quads.push({ d: (q[0][2] + q[2][2]) / 2, q, t: nz((Z[i][j] + Z[i + 1][j + 1]) / 2) });
  }
  quads.sort((a, b) => a.d - b.d); cx.lineWidth = .6; cx.strokeStyle = 'rgba(255,255,255,.22)';
  for (const o of quads) { cx.fillStyle = `hsla(${215 - 170 * o.t},70%,${32 + 28 * o.t}%,.92)`; cx.beginPath(); o.q.forEach((p, k) => k ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); cx.fill(); cx.stroke(); }
  const fx = (P[f.x] - px[2]) / (px[3] - px[2]), fy = (P[f.y] - py[2]) / (py[3] - py[2]), top = proj((fx - .5) * 2, Yw(plotVal(f, P)), (fy - .5) * 2);
  cx.fillStyle = '#ff4a2a'; cx.beginPath(); cx.arc(top[0], top[1], 8, 0, 7); cx.fill();
  cx.fillStyle = '#b7c6d8'; cx.font = '12px system-ui'; cx.textAlign = 'center';
  const lb = (t, X, Y, Zz) => { const p = proj(X, Y, Zz); cx.fillText(t, p[0], p[1]); };
  lb(px[1].split(' — ')[0] + ' →', 0, -.75, 1.25); lb(py[1].split(' — ')[0] + ' →', 1.4, -.75, 0); lb((f.plotLabel || f.label) + ' ↑', -1.15, .75, -1.15);
}
