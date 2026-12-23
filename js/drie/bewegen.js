// Hoe je haas staat, loopt en juicht. Hoeken in graden. pas: hoe geoefend (0 tot 1), dat groeit met je kilometers.
const FASE = [0, 0.15, 0.35, 0.55, 0.75, 0.91, 1];
const GOED = { dij: [34, 10, -34, 2, 64, 52, 34], knie: [12, 34, 10, 112, 92, 26, 12], voet: [-14, 0, 46, 72, 14, -14, -14] };
const BEGIN = { dij: [22, 7, -20, 2, 38, 32, 22], knie: [14, 26, 14, 64, 54, 24, 14], voet: [-8, 0, 30, 44, 8, -7, -8] };
const meng = (a, b, f) => a + (b - a) * f;
const T = 2 * Math.PI;
/** vloeiend door de punten, ook over de naad van de pas */
function lees(rij, f) {
  let i = 1;
  while (FASE[i] < f) i++;
  const n = FASE.length - 1;
  const at = (k) => (k < 0 ? [FASE[n + k] - 1, rij[n + k]] : k > n ? [FASE[k - n] + 1, rij[k - n]] : [FASE[k], rij[k]]);
  const [p0, p1, p2, p3] = [at(i - 2), at(i - 1), at(i), at(i + 1)];
  const d = p2[0] - p1[0];
  const u = (f - p1[0]) / d;
  const [m1, m2] = [((p2[1] - p0[1]) / (p2[0] - p0[0])) * d, ((p3[1] - p1[1]) / (p3[0] - p1[0])) * d];
  const [a, b] = [u * u, u * u * u];
  return (2 * b - 3 * a + 1) * p1[1] + (b - 2 * a + u) * m1 + (3 * a - 2 * b) * p2[1] + (b - a) * m2;
}
const been = (f, p) => { const x = ((f % 1) + 1) % 1; const g = (k) => meng(lees(BEGIN[k], x), lees(GOED[k], x), p); return { dij: g('dij'), knie: Math.max(2, g('knie')), voet: g('voet'), uit: 0, draai: 2 }; };

export function lopen(fase, p) {
  const w = Math.sin(fase * T + 0.6); // plus: linkerbeen naar voor
  const f = (fase * 2) % 1;
  const zweef = f > 0.64 ? Math.sin(((f - 0.64) / 0.36) * Math.PI) * meng(0.025, 0.1, p) : 0;
  const veer = Math.cos((f - 0.22) * T); // 1: ingeveerd, midden op zijn voet
  const arm = (r) => ({ voor: meng(6, 0, p) + r * w * meng(30, 46, p), uit: meng(34, 24, p) + 3 * veer, elleboog: meng(56, 84, p) + r * w * 14, hand: 10 });
  const wip = Math.sin((f - 0.12) * T);
  return {
    hoog: zweef, rek: 1 - 0.055 * veer - 0.005, heup: [meng(4, 10, p), -w * 5, w * 2.5], lijf: [2, w * 9, -w * 3.5], top: [-3 + veer * 1.5, -w * 4, w * 2],
    been: { L: been(fase, p), R: been(fase + 0.5, p) }, arm: { L: arm(-1), R: arm(1) },
    oor: [meng(14, 26, p) + wip * 13, 3 + wip * 5, Math.sin((f - 0.34) * T) * 17], blik: [0, 0.1], knip: 0, brauw: 0.55, staart: w * 18,
  };
}
/** Rustig staan: hij ademt, kijkt rond, knippert met zijn ogen en veert soms even op zijn tenen. */
export function staan(t) {
  const adem = Math.sin(t * 1.9);
  const stap = (s) => { const x = (t / s) % 1; return x; };
  // om de paar tellen kijkt hij ergens anders heen
  const kijkpunt = [[0, 0], [0.9, 0.1], [0, 0], [-0.8, 0.25], [0.2, -0.3]];
  const deel = t / 2.6, n = Math.floor(deel), u = Math.min(1, (deel - n) * 7);
  const s = u * u * (3 - 2 * u);
  const [a, b] = [kijkpunt[n % 5], kijkpunt[(n + 1) % 5]];
  const blik = [meng(a[0], b[0], s), meng(a[1], b[1], s)];
  const k = t % 3.7; const k2 = t % 11.1;
  const knip = k > 3.5 ? Math.sin(((k - 3.5) / 0.2) * Math.PI) : k2 > 7.75 && k2 < 7.93 ? Math.sin(((k2 - 7.75) / 0.18) * Math.PI) : 0;
  const w = Math.sin(t * 0.62);
  const oor = Math.sin(t * 1.3) * 2.2;
  return {
    hoog: 0, opzij: w * 0.008, rek: 1 + adem * 0.011, heup: [0, 0, w * 0.8], lijf: [-1, 3 + blik[0] * 3, -w * 1.2], top: [-1.5 - blik[1] * 5, blik[0] * 9, w * 1.8 + blik[0] * 1.6],
    been: { L: { dij: 5, knie: 6, voet: 0, uit: 1, draai: 14 }, R: { dij: -2, knie: 3, voet: 0, uit: 1, draai: 14 } },
    arm: { L: { voor: 4 + adem, uit: 24 + adem * 2, elleboog: 22, hand: 10 }, R: { voor: 0 - adem, uit: 23 + adem * 2, elleboog: 18, hand: 10 } },
    oor: [3 + oor, 1 + adem * 0.8, Math.sin(t * 1.3 - 0.7) * 3.5 + (stap(7.3) > 0.94 ? Math.sin(t * 40) * 3 : 0)], blik, knip, brauw: 0.15 + 0.2 * Math.max(0, blik[1]), staart: Math.sin(t * 2.2) * 5,
  };
}
/** Een sprong van plezier. f van 0 tot 1. */
export function juichen(f) {
  const S = staan(0.3);
  const op = f < 0.2 ? 0 : f > 0.8 ? 0 : Math.sin(((f - 0.2) / 0.6) * Math.PI);
  const zak = f < 0.2 ? Math.sin((f / 0.2) * Math.PI) : f > 0.8 ? Math.sin(((f - 0.8) / 0.2) * Math.PI) : 0;
  const been_ = { dij: 6 + zak * 26 + op * 24, knie: 8 + zak * 46 + op * 52, voet: op * 34, uit: op * 6, draai: 12 };
  const arm = { voor: op * 26, uit: 24 + op * 118, elleboog: 18 + op * 8, hand: 4 };
  return { ...S, hoog: op * 0.42, rek: 1 - zak * 0.09 + op * 0.05, been: { L: been_, R: { ...been_, dij: been_.dij * 0.8 } }, arm: { L: arm, R: arm }, oor: [-op * 8 + zak * 16, op * 9, Math.cos(f * T) * 16], brauw: 0.9, blik: [0, 0.3], top: [-6 * op, 0, 0], knip: 0 };
}
const vul = (H) => ({ hoog: 0, opzij: 0, rek: 1, knip: 0, brauw: 0, staart: 0, ...H });
export function mengHouding(a, b, f) {
  if (f <= 0) return a; if (f >= 1) return b;
  const m = (x, y) => (Array.isArray(x) || Array.isArray(y) ? (x ?? [0, 0, 0]).map((v, i) => meng(v, (y ?? [0, 0, 0])[i], f)) : typeof x === 'object' || typeof y === 'object' ? Object.fromEntries([...new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])].map((k) => [k, m(x?.[k], y?.[k])])) : meng(x ?? y ?? 0, y ?? x ?? 0, f));
  return m(vul(a), vul(b));
}
