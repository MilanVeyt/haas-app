// Bewegingsmodel: elke oefening is een rij houdingen, daartussen rekenen we zelf.
const L = { torso: 44, ua: 23, fa: 21, th: 34, sh: 33, hn: 13, foot: 13 };
const G = 145;
const R = Math.PI / 180;
const v = (a, len) => [Math.cos(a * R) * len, Math.sin(a * R) * len];
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
function ik(r, t, L1, L2, s) {
  const dx = t[0] - r[0], dy = t[1] - r[1];
  const d = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
  const dd = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.01);
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd))));
  const m = [r[0] + L1 * Math.cos(base + s * a), r[1] + L1 * Math.sin(base + s * a)];
  const b = Math.atan2(t[1] - m[1], t[0] - m[0]);
  return [m, [m[0] + L2 * Math.cos(b), m[1] + L2 * Math.sin(b)]];
}
function limb(rt, sp, L1, L2) {
  if (sp.ik) return ik(rt, sp.ik, L1, L2, sp.s || 1);
  const m = add(rt, v(sp.fk[0], L1));
  return [m, add(m, v(sp.fk[1], L2))];
}
// houding -> gewrichten
export function solve(p, view) {
  const J = { hip: p.hip };
  J.neck = add(p.hip, v(p.t, L.torso));
  J.head = add(J.neck, v(p.h == null ? p.t : p.h, L.hn));
  const front = view === 'front';
  const sh = front ? null : add(J.neck, v(p.t + 180, 4));
  const roots = front
    ? { la: add(p.hip, [-7, 0]), lb: add(p.hip, [7, 0]), aa: add(J.neck, [-12, 4]), ab: add(J.neck, [12, 4]) }
    : { la: p.hip, lb: p.hip, aa: sh, ab: sh };
  for (const k of ['la', 'lb']) {
    const sp = p[k];
    const [knee, ank] = limb(roots[k], sp, L.th, L.sh);
    let toe;
    if (sp.toe) toe = sp.toe;
    else if (sp.f != null) toe = add(ank, v(sp.f, L.foot));
    else toe = front ? add(ank, [k === 'la' ? -7 : 7, 1]) : add(ank, [L.foot, 0]);
    J[k] = { root: roots[k], mid: knee, end: ank, toe };
  }
  for (const k of ['aa', 'ab']) {
    const [elb, hand] = limb(roots[k], p[k], L.ua, L.fa);
    J[k] = { root: roots[k], mid: elb, end: hand };
  }
  return J;
}
// tussen twee houdingen
function lerpAng(a, b, f) { let d = ((b - a + 540) % 360) - 180; return a + d * f; }
function lerpP(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
function lerpSpec(a, b, f) {
  const o = { s: a.s };
  if (a.ik) o.ik = lerpP(a.ik, b.ik, f); else o.fk = [lerpAng(a.fk[0], b.fk[0], f), lerpAng(a.fk[1], b.fk[1], f)];
  if (a.toe) o.toe = lerpP(a.toe, b.toe, f);
  if (a.f != null) o.f = lerpAng(a.f, b.f, f);
  return o;
}
// maakt twee ledematen vergelijkbaar (vrij bewegend tegenover vastgezet, met of zonder teen)
function match(sa, sb, Ja, Jb, isLeg) {
  let a = Object.assign({}, sa), b = Object.assign({}, sb);
  if (!!a.ik !== !!b.ik) {
    if (a.fk) a = { ik: Ja.end.slice(), s: b.s }; else b = { ik: Jb.end.slice(), s: a.s };
  }
  if (isLeg && (!!a.toe !== !!b.toe || a.f == null !== (b.f == null) || a.toe)) {
    a.toe = sa.toe ? sa.toe : Ja.toe.slice(); b.toe = sb.toe ? sb.toe : Jb.toe.slice();
    delete a.f; delete b.f;
  }
  return [a, b];
}
function lerpPose(a, b, f, view) {
  const o = { hip: lerpP(a.hip, b.hip, f), t: lerpAng(a.t, b.t, f), h: lerpAng(a.h == null ? a.t : a.h, b.h == null ? b.t : b.h, f) };
  let Ja = null, Jb = null;
  for (const k of ['la', 'lb', 'aa', 'ab']) {
    let sa = a[k], sb = b[k];
    const isLeg = k[0] === 'l';
    if (!!sa.ik !== !!sb.ik || (isLeg && (!!sa.toe !== !!sb.toe || (sa.f == null) !== (sb.f == null)))) {
      Ja = Ja || solve(a, view); Jb = Jb || solve(b, view);
      [sa, sb] = match(sa, sb, Ja[k], Jb[k], isLeg);
    }
    o[k] = lerpSpec(sa, sb, f);
  }
  return o;
}
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
// houding op tijdstip t (ms) in de lus
export function at(ex, t) {
  const fr = ex.frames;
  const total = fr.reduce((s, x) => s + x[1] + x[2], 0);
  let r = ((t % total) + total) % total;
  for (let i = 0; i < fr.length; i++) {
    const [p, hold, move] = fr[i];
    if (r < hold) return p;
    r -= hold;
    if (r < move) return lerpPose(p, fr[(i + 1) % fr.length][0], ease(r / move), ex.view);
    r -= move;
  }
  return fr[0][0];
}

// hulpjes om houdingen te schrijven
const leg = (x, y, s, extra) => Object.assign({ ik: [x, y], s: s == null ? -1 : s }, extra || {});
const arm = (x, y, s) => ({ ik: [x, y], s: s == null ? 1 : s });
const fk = (a, b, extra) => Object.assign({ fk: [a, b] }, extra || {});
const A = 142; // enkel boven de grond

export const EX = {};
// 1. Goblet squat
{
  const up = { hip: [109, 75.3], t: -88, la: leg(110, A), lb: leg(113, A), aa: arm(128, 50, 1), ab: arm(130, 52, 1) };
  const down = { hip: [84, 110], t: -58, h: -62, la: leg(110, A), lb: leg(113, A), aa: arm(140, 76, 1), ab: arm(142, 78, 1) };
  EX.squat = { view: 'side', props: { floor: 1, pack: 'back' }, frames: [[up, 600, 1500], [down, 400, 1300]] };
}
// 2. Roemeense deadlift
{
  const up = { hip: [109, 75.3], t: -90, la: leg(110, A), lb: leg(113, A), aa: fk(92, 90), ab: fk(92, 90) };
  const down = { hip: [88, 80], t: -12, h: -20, la: leg(108, A), lb: leg(111, A), aa: fk(90, 90), ab: fk(90, 90) };
  EX.rdl = { view: 'side', props: { floor: 1, pack: 'hands' }, frames: [[up, 600, 1600], [down, 400, 1300]] };
}
// 3. Achterwaartse lunge
{
  const up = { hip: [113, 75.3], t: -90, la: leg(116, A), lb: leg(111, A), aa: fk(92, 90), ab: fk(92, 90) };
  const down = { hip: [100, 108], t: -86, la: leg(120, A), lb: leg(64, 132, -1, { toe: [74, 145] }), aa: fk(90, 90), ab: fk(90, 90) };
  const mid = { hip: [106, 82], t: -90, la: leg(118, A), lb: leg(84, 128, -1, { toe: [95, 140] }), aa: fk(91, 90), ab: fk(91, 90) };
  EX.lunge = { view: 'side', props: { floor: 1, pack: 'back' }, frames: [[up, 500, 700], [mid, 0, 700], [down, 400, 700], [mid, 0, 700]] };
}
// 4. Kuitheffen op de trap, 1 been, knie gestrekt
{
  const st = 133;
  const dn = { hip: [100, 70.2], t: -90, la: leg(100, st + 4, -1, { toe: [112, st] }), lb: fk(100, 150, { f: 60 }), aa: arm(136, 50, -1), ab: arm(136, 54, -1) };
  const upp = { hip: [103, 54.2], t: -90, la: leg(103, st - 12, -1, { toe: [114, st] }), lb: fk(100, 150, { f: 60 }), aa: arm(136, 35, -1), ab: arm(136, 39, -1) };
  EX.calf = { view: 'side', props: { floor: 1, stair: [105, 185, st], rail: 136 }, frames: [[dn, 500, 1000], [upp, 700, 1500]] };
}
// 5. Kuitheffen met gebogen knie
{
  const st = 133;
  const dn = { hip: [94, 82], t: -82, la: leg(100, st + 4, -1, { toe: [112, st] }), lb: leg(103, st + 4, -1, { toe: [115, st] }), aa: arm(136, 58, -1), ab: arm(136, 62, -1) };
  const upp = { hip: [97, 67], t: -82, la: leg(104, st - 11, -1, { toe: [114, st] }), lb: leg(107, st - 11, -1, { toe: [117, st] }), aa: arm(136, 44, -1), ab: arm(136, 48, -1) };
  EX.soleus = { view: 'side', props: { floor: 1, stair: [105, 185, st], rail: 136 }, frames: [[dn, 500, 1000], [upp, 700, 1500]] };
}
// 6. Bilbrug op 1 been (op je rug, hoofd links)
{
  const lowP = { hip: [104, 135], t: 180, h: 184, la: leg(140, 142, -1, { toe: [151, 145] }), lb: fk(-36, -36, { f: -126 }), aa: arm(92, 141, -1), ab: arm(94, 141, -1) };
  const high = { hip: [100, 111], t: 146, h: 188, la: leg(140, 142, -1, { toe: [151, 145] }), lb: fk(-33, -33, { f: -123 }), aa: arm(92, 141, -1), ab: arm(94, 141, -1) };
  EX.bridge = { view: 'side', props: { floor: 1 }, frames: [[lowP, 500, 1100], [high, 900, 1300]] };
}
// 7. Zijwaarts stappen met mini-band (vooraanzicht)
{
  const P = (x, l, r) => ({ hip: [x, 80], t: -90, la: leg(l, A, 1), lb: leg(r, A, -1), aa: arm(x - 10, 80, 1), ab: arm(x + 10, 80, -1) });
  const a = P(100, 88, 112), b = P(106, 88, 128), c = P(114, 102, 128), d = P(120, 102, 142);
  EX.bandwalk = { view: 'front', props: { floor: 1, band: 1 }, frames: [[a, 250, 600], [b, 150, 600], [c, 250, 600], [d, 150, 600], [c, 250, 600], [b, 150, 600]] };
}
// 7b. Zijwaarts been heffen (op je zij, hoofd links)
{
  const base = { hip: [104, 133], t: 180, h: 182, ab: fk(178, -100), aa: arm(92, 141, -1) };
  const dn = Object.assign({}, base, { la: fk(-1, -1, { f: -1 }), lb: fk(2, 2, { f: 2 }) });
  const upp = Object.assign({}, base, { la: fk(-30, -30, { f: -30 }), lb: fk(2, 2, { f: 2 }) });
  EX.sideleg = { view: 'side', props: { floor: 1 }, frames: [[dn, 400, 1100], [upp, 700, 1300]] };
}
// 8. Zijplank met heupheffen
{
  const dn = { hip: [105, 131], t: -33, h: -30, la: leg(42, 140, 1, { toe: [36, 145] }), lb: leg(44, 135, 1, { toe: [38, 139] }), aa: fk(90, 4), ab: fk(150, 150) };
  const upp = { hip: [104, 121], t: -19, h: -19, la: leg(42, 140, 1, { toe: [36, 145] }), lb: leg(44, 135, 1, { toe: [38, 139] }), aa: fk(90, 4), ab: fk(163, 163) };
  EX.sideplank = { view: 'side', props: { floor: 1 }, frames: [[dn, 500, 1100], [upp, 1500, 1100]] };
}
// L1. Hiel zakken op 1 been (excentrisch)
{
  const st = 133;
  const top2 = { hip: [103, 54.2], t: -90, la: leg(103, st - 12, -1, { toe: [114, st] }), lb: leg(106, st - 12, -1, { toe: [117, st] }), aa: arm(136, 35, -1), ab: arm(136, 39, -1) };
  const top1 = { hip: [103, 54.2], t: -90, la: leg(103, st - 12, -1, { toe: [114, st] }), lb: fk(100, 150, { f: 60 }), aa: arm(136, 35, -1), ab: arm(136, 39, -1) };
  const bot1 = { hip: [100, 70.2], t: -90, la: leg(100, st + 4, -1, { toe: [112, st] }), lb: fk(100, 150, { f: 60 }), aa: arm(136, 50, -1), ab: arm(136, 54, -1) };
  const bot2 = { hip: [100, 70.2], t: -90, la: leg(100, st + 4, -1, { toe: [112, st] }), lb: leg(103, st + 4, -1, { toe: [115, st] }), aa: arm(136, 50, -1), ab: arm(136, 54, -1) };
  EX.heeldrop = { view: 'side', props: { floor: 1, stair: [105, 185, st], rail: 136 }, frames: [[top2, 300, 500], [top1, 300, 3000], [bot1, 200, 500], [bot2, 300, 1200]] };
}
// L4. Dead bug (op je rug, hoofd links)
{
  const base = { hip: [104, 136], t: 180, h: 180 };
  const rest = Object.assign({}, base, { la: fk(-90, 0, { f: -90 }), lb: fk(-90, 0, { f: -90 }), aa: fk(-90, -90), ab: fk(-90, -90) });
  const ext1 = Object.assign({}, base, { la: fk(-90, 0, { f: -90 }), lb: fk(-8, -8, { f: -98 }), aa: fk(-165, -170), ab: fk(-90, -90) });
  const ext2 = Object.assign({}, base, { la: fk(-8, -8, { f: -98 }), lb: fk(-90, 0, { f: -90 }), aa: fk(-90, -90), ab: fk(-165, -170) });
  EX.deadbug = { view: 'side', props: { floor: 1 }, frames: [[rest, 400, 1200], [ext1, 500, 1200], [rest, 400, 1200], [ext2, 500, 1200]] };
}
// L5. Op 1 been staan
{
  const two = { hip: [111, 75.3], t: -90, la: leg(112, A), lb: leg(115, A), aa: fk(100, 90), ab: fk(80, 90) };
  const one = { hip: [111, 75.3], t: -90, la: leg(112, A), lb: fk(-20, 90, { f: 10 }), aa: fk(120, 80), ab: fk(60, 100) };
  const sway = { hip: [112, 75.4], t: -92, la: leg(112, A), lb: fk(-18, 92, { f: 10 }), aa: fk(124, 84), ab: fk(56, 96) };
  EX.balance = { view: 'side', props: { floor: 1 }, frames: [[two, 400, 900], [one, 300, 1300], [sway, 300, 1300], [one, 300, 900]] };
}
// ---------- rekken na het lopen ----------
// R1. Kuit tegen de muur, achterste been gestrekt
{
  const a = { hip: [104, 80], t: -76, lb: leg(126, A), la: leg(79, A, -1, { toe: [92, 145] }), aa: arm(150, 52, 1), ab: arm(150, 56, 1) };
  const b = { hip: [112, 84], t: -68, lb: leg(126, A), la: leg(79, A, -1, { toe: [92, 145] }), aa: arm(150, 54, 1), ab: arm(150, 58, 1) };
  EX.r_kuit = { view: 'side', props: { floor: 1, wall: 150 }, frames: [[a, 400, 1500], [b, 2200, 1500]] };
}
// R2. Kuit tegen de muur, achterste knie gebogen
{
  const a = { hip: [104, 84], t: -80, lb: leg(126, A), la: leg(88, A, -1, { toe: [101, 145] }), aa: arm(150, 58, 1), ab: arm(150, 62, 1) };
  const b = { hip: [106, 96], t: -78, lb: leg(126, A), la: leg(88, A, -1, { toe: [101, 145] }), aa: arm(150, 68, 1), ab: arm(150, 72, 1) };
  EX.r_soleus = { view: 'side', props: { floor: 1, wall: 150 }, frames: [[a, 400, 1500], [b, 2200, 1500]] };
}
// R3. Achterkant been: hiel op de trede, voorover met rechte rug
{
  const st = 124;
  const a = { hip: [100, 75.3], t: -88, la: leg(148, st - 3, -1, { toe: [153, st - 15] }), lb: leg(100, A), aa: fk(80, 85), ab: fk(80, 85) };
  const b = { hip: [98, 78], t: -40, h: -38, la: leg(148, st - 3, -1, { toe: [153, st - 15] }), lb: leg(100, A), aa: fk(72, 62), ab: fk(74, 64) };
  EX.r_hamstring = { view: 'side', props: { floor: 1, stair: [130, 200, st] }, frames: [[a, 400, 1600], [b, 2200, 1600]] };
}
// R4. Voorkant bovenbeen: hiel naar je bil
{
  const two = { hip: [111, 75.3], t: -90, lb: leg(112, A), la: leg(115, A), aa: fk(92, 90), ab: fk(80, 90) };
  const one = { hip: [111, 75.3], t: -90, lb: leg(112, A), la: fk(100, -100, { f: -50 }), ab: fk(55, 20), aa: arm(100, 79, -1) };
  EX.r_quad = { view: 'side', props: { floor: 1 }, frames: [[two, 500, 1300], [one, 2500, 1300]] };
}
// R5. Heupbuiger: halve kniezit, heup naar voor
{
  const a = { hip: [100, 106], t: -90, lb: leg(140, A), la: fk(107, 178, { f: 180 }), aa: fk(80, 70), ab: fk(80, 70) };
  const b = { hip: [109, 107], t: -96, lb: leg(140, A), la: fk(119, 182, { f: 182 }), aa: fk(-100, -95), ab: fk(-96, -92) };
  EX.r_heup = { view: 'side', props: { floor: 1 }, frames: [[a, 400, 1500], [b, 2200, 1500]] };
}
// R6. Knie naar borst (op je rug, hoofd links)
{
  const base = { hip: [104, 136], t: 180, h: 182, lb: fk(1, 1, { f: -80 }) };
  const a = Object.assign({}, base, { la: fk(-1, -1, { f: -80 }), aa: arm(88, 141, -1), ab: arm(90, 141, -1) });
  const b = Object.assign({}, base, { la: fk(-128, 48, { f: -40 }), aa: arm(92, 104, -1), ab: arm(94, 106, -1) });
  EX.r_knie = { view: 'side', props: { floor: 1 }, frames: [[a, 400, 1500], [b, 2200, 1500]] };
}
// ---------- opwarmen voor het lopen ----------
// W1. Beenzwaaien voor en achter
{
  const back = { hip: [111, 75.3], t: -90, lb: leg(112, A), la: fk(122, 128, { f: 40 }), aa: arm(136, 68, 1), ab: arm(137, 70, 1) };
  const fwd = { hip: [111, 75.3], t: -92, lb: leg(112, A), la: fk(42, 52, { f: -30 }), aa: arm(136, 68, 1), ab: arm(137, 70, 1) };
  EX.w_zwaai = { view: 'side', props: { floor: 1, rail: 136 }, frames: [[back, 60, 650], [fwd, 60, 650]] };
}
// W2. Knieheffen op de plaats
{
  const l = { hip: [111, 74], t: -92, la: fk(-25, 88, { f: 10 }), lb: leg(113, A), aa: fk(120, 60), ab: fk(55, 120) };
  const r = { hip: [111, 74], t: -92, la: leg(110, A), lb: fk(-25, 88, { f: 10 }), aa: fk(55, 120), ab: fk(120, 60) };
  EX.w_knie = { view: 'side', props: { floor: 1 }, frames: [[l, 120, 420], [r, 120, 420]] };
}

/** Waar alle gewrichten staan op tijdstip t (ms), met wat erbij staat: een trede, een leuning of een muur. */
export function houding(naam, t) { const ex = EX[naam]; return { J: solve(at(ex, t), ex.view), bij: ex.props, grond: G }; }
