/* =====================================================================
   app.js — ІНТЕРФЕЙС. Розмітка вся в index.html; тут лише поведінка:
   вкладки, повзунки, кнопка «Грати», оновлення результату й малювання.
   ===================================================================== */

let playing = false;

// ---- вкладки: змінюємо <body data-f="..."> — решту робить CSS ----
const tabs = document.querySelectorAll('.tabs button');
function showTab(id) {
  document.body.dataset.f = id;
  tabs.forEach(b => { const on = b.dataset.f === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  setPlaying(false);
  try { history.replaceState(null, '', '#' + id); } catch (e) { /* на file:// може бути заборонено */ }
}
tabs.forEach(b => b.addEventListener('click', () => showTab(b.dataset.f)));
const isTab = id => !!document.querySelector('.tabs button[data-f="' + id + '"]');
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (isTab(id) && id !== document.body.dataset.f) showTab(id); });

// ---- «Докладніше» у вкладці «Усе разом»: відкрити одну формулу ----
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { showTab(b.dataset.go); scrollTo(0, 0); }));

// ---- перемикач вигляду малюнка в кожній формулі: 1 склянка, 2 решітка, 3 3D-поверхня ----
document.querySelectorAll('.sec .seg button').forEach(b => b.addEventListener('click', () => {
  b.closest('.sec').dataset.v = b.dataset.k;
  b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b));
}));

// ---- повзунки: записуємо значення в P і підпис <output> ----
document.querySelectorAll('.side input').forEach(inp => {
  inp.addEventListener('input', () => {
    P[inp.name] = +inp.value;
    inp.nextElementSibling.textContent = inp.value;
  });
});

// ---- кнопка «Оптимум зі статті»: значення з таблиць 5 і 7 та оптимум 60 мг, 5 хв, 10 ppm (C_e = 0,3 → R ≈ 97 %) ----
const OPT = { Ci: 10, Ce: 3, W: 60, V: 10, Qm: 47.7, KL: 0.07, BT: 9.36, KT: 0.48, qe: 8.29, K1: 0.0705, t: 5 };
document.getElementById('opt').addEventListener('click', () => {
  setPlaying(false);
  document.querySelectorAll('.side input').forEach(i => {
    if (!(i.name in OPT)) return;
    i.value = i.name === 'Ce' && document.body.dataset.f === 'T' ? 3 : OPT[i.name];   // для Темкіна потрібне K_T·C_e > 1
    P[i.name] = +i.value; i.nextElementSibling.textContent = i.value;
  });
});

// ---- кнопка «Грати»: час t росте від 0 до 30 хв ----
const playBtn = document.getElementById('play');
const tInput = document.querySelector('.side input[name="t"]');
function setPlaying(on) {
  playing = on;
  playBtn.textContent = on ? 'Пауза' : '▶ Грати час t';
}
playBtn.addEventListener('click', () => {
  if (!playing && P.t >= +tInput.max) P.t = 0;
  setPlaying(!playing);
});

// ---- полотна: збираємо всі <canvas data-f data-k> ----
const canvases = [...document.querySelectorAll('canvas[data-f]')].map(c => ({
  c, f: FORMULAS.find(f => f.id === c.dataset.f), k: +c.dataset.k
}));
canvases.filter(o => o.k === 3).forEach(({ c }) => {          // обертання 3D-поверхні мишею/пальцем
  c.addEventListener('pointerdown', e => { drag = e.clientX; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (drag !== null) { ay += (e.clientX - drag) * .01; drag = e.clientX; } });
  c.addEventListener('pointerup', () => drag = null);
});
const onScreen = c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };

// ---- цикл: щокадру малюємо видимі полотна й оновлюємо результати ----
function frame() {
  if (playing) {
    P.t = Math.min(+tInput.max, P.t + .06);
    if (P.t >= +tInput.max) setPlaying(false);
    tInput.value = P.t; tInput.nextElementSibling.textContent = fmt(P.t, 1);
  }
  if (!drag) ay += .005;

  for (const { c, f, k } of canvases) {
    if (!onScreen(c)) continue;                               // не малюємо те, чого не видно
    if (k === 0) drawLine(c, f, false);
    if (k === 1) drawBeaker(c, f.theta(P));
    if (k === 2) drawLattice(c, f.theta(P));
    if (k === 3) drawSurface(c, f);
  }

  for (const f of FORMULAS) {                                 // результат у кожній формулі
    const sec = document.getElementById('sec-' + f.id);
    if (!sec.offsetParent && !onScreen(sec)) continue;
    const th = f.theta(P), unit = f.label.split(', ')[1] || '';
    sec.querySelector('.val').textContent = f.label.split(',')[0] + ' = ' + fmt(val(f)) + ' ' + unit;
    sec.querySelector('.extra').textContent = f.extra ? f.extra(P) : '';
    sec.querySelector('.fill').textContent = 'Заповнення центрів: ' + Math.round(th * 100) + ' %';
  }
  requestAnimationFrame(frame);
}

const start = location.hash.slice(1);
showTab(document.querySelector('.tabs button[data-f="' + start + '"]') ? start : 'R');
frame();
