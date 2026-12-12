/* =====================================================================
   data.js — ФОРМУЛИ (математика). Тексти й повзунки — у index.html.
   Тут змінюють самі формули: рядок calc: p => ...
   p.Ci = Cᵢ, p.Ce = C_e, p.W = доза (мг), p.V = об’єм (мл), p.Qm, p.KL, p.BT, p.KT, p.qe, p.K1, p.t
   ===================================================================== */

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const fmt = (x, n = 2) => isFinite(x) ? x.toFixed(n) : '—';

// Поточні значення параметрів: читаємо з повзунків (<input name="..."> в index.html)
const P = {};
document.querySelectorAll('.side input').forEach(i => P[i.name] = +i.value);

// Інформація про параметр для графіків: [ключ, підпис, мін, макс, крок, значення]
const info = k => {
  const i = document.querySelector('.side input[name="' + k + '"]');
  return [k, i.closest('.row').querySelector('label').textContent, +i.min, +i.max, +i.step, +i.value];
};

// q_max за формулою зі статті (W у г, V у л)
const qmaxSlide = p => Math.max(0, (p.Ci - p.Ce) / (p.Ce * (p.W / 1000) * (p.V / 1000)));

// Доза → R: баланс мас + Ленгмюр. Повертає C_e і R
function doseR(p) {
  const k = p.V / p.W, a = p.Qm * p.KL, b = p.KL, A = k * b, B = k + a - k * b * p.Ci;
  const Ce = (-B + Math.sqrt(B * B + 4 * A * k * p.Ci)) / (2 * A);
  return { Ce, R: (p.Ci - Ce) / p.Ci * 100 };
}

/* calc(p)  — значення формули;  theta(p) — частка заповнених центрів 0..1 (для склянки й решітки)
   x, y     — осі графіка та 3D-поверхні;  label — підпис результату;  extra — додатковий рядок */
const FORMULAS = [
  { id: 'R', x: 'Ce', y: 'Ci', label: 'R, %',
    calc:  p => clamp((p.Ci - p.Ce) / p.Ci * 100, 0, 100),
    theta: p => clamp((p.Ci - p.Ce) / p.Ci) },

  { id: 'T', x: 'Ce', y: 'KT', label: 'q_e, мг/г',
    calc:  p => p.BT * Math.log(p.KT * p.Ce),
    theta: p => { const q = c => p.BT * Math.log(p.KT * c); return q(15) > 0 ? clamp(q(p.Ce) / q(15)) : 0; } },

  { id: 'Q', x: 'Ce', y: 'Ci', label: 'q_max, мг/г', plotLabel: 'lg q_max',
    calc:  qmaxSlide,
    plot:  p => Math.log10(Math.max(1, qmaxSlide(p))),          // на графіку — десятковий логарифм
    theta: p => clamp(1 - p.Ce / p.Ci),
    extra: p => 'За стандартною формулою (Cᵢ − C_e)·V/W: ' + fmt((p.Ci - p.Ce) * p.V / p.W) + ' мг/г' },

  { id: 'K', x: 't', y: 'K1', label: 'q_t, мг/г',
    calc:  p => p.qe * (1 - Math.pow(10, -p.K1 * p.t / 2.303)),
    theta: p => 1 - Math.pow(10, -p.K1 * p.t / 2.303) },

  { id: 'L', x: 'Ce', y: 'KL', label: 'q_e, мг/г',
    calc:  p => p.Qm * p.KL * p.Ce / (1 + p.KL * p.Ce),
    theta: p => p.KL * p.Ce / (1 + p.KL * p.Ce) },

  { id: 'D', x: 'W', y: 'Ci', label: 'R, %',
    calc:  p => clamp(doseR(p).R, 0, 100),
    theta: p => clamp(doseR(p).R / 100),
    extra: p => 'Рівноважна концентрація C_e = ' + fmt(doseR(p).Ce) + ' мг/л' }
];

// Значення формули (для тексту) і значення для графіка/поверхні (якщо є plot — беремо його)
const val = (f, p = P) => f.calc(p);
const plotVal = (f, p) => (f.plot || f.calc)(p);
