// Toont je haas op elk podium dat op het scherm staat: [data-podium] uit js/figuur.js.
// Eén 3D-tekenaar maakt alle beelden, elk podium krijgt daarvan een kopie op zijn eigen canvas.
import { BoxGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Vector3 } from '../../lib/three.js';
import { tekenaar, maakRuimte, bijVerlies } from './studio.js';
import { maakWezen, maten, SCHAAL, vergeetBol } from './wezen.js';
import { vergeetVormen } from './stof.js';
import { lopen, staan, juichen, mengHouding } from './bewegen.js';
import { solve, at, EX } from '../oefeningen.js';
import { PODIA } from '../figuur.js';

const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = Math.PI / 180;
const naar = (a, b, f) => a + (b - a) * f;
const vlot = (dt, tau) => 1 - Math.exp(-dt / tau);

/** waar de camera naar kijkt: [hoogte van het doel, hoeveel meter er in beeld past, hoe hij gedraaid staat] */
function kijkNaar(waar, nr, knop, h) {
  const m = maten(nr);
  // een kleine haas mag klein lijken, maar niet te
  const heel = m.hoog * 0.78 + 0.62;
  // hangt er een knop onderaan, dan schuift alles wat hoger
  const op = ([hy, past, draai]) => [hy - (knop ? past * 0.1 : 0), past, draai];
  switch (waar) {
    case 'held': return [m.hoog * 0.48, m.hoog * 1.14, 40];
    case 'oren': return op([m.top + m.hoog * 0.02, m.breed * 3.3, 20]);
    case 'gezicht': return op([m.oog, m.breed * 3.1, 16]);
    case 'rug': return op([m.rug, m.breed * 3.9, 158]);
    case 'schoenen': return op([0.12 + m.breed * 0.2, m.breed * 2.9, 34]);
    case 'jij': { const onder = Math.min(0.42, 92 / h); const p = (heel * 0.98) / (1 - onder); return [p * (0.48 - onder), p, 20]; }
    default: return [heel * 0.42, heel, 20];
  }
}
function richtCamera(cam, w, h, hoogte, past, hoek, neig = 0.1, breed = 0.95) {
  const f = 24;
  cam.fov = f; cam.aspect = w / h;
  // smal scherm: ook de breedte moet passen
  const hoog = Math.max(past, (past * breed * 0.62) / (w / h));
  const d = hoog / 2 / Math.tan((f / 2) * G);
  cam.position.set(Math.sin(hoek * G) * d, hoogte + d * neig, Math.cos(hoek * G) * d);
  cam.lookAt(0, hoogte, 0);
  cam.updateProjectionMatrix();
}

/** Hoe lang het duurt om een nieuwe vorm te krijgen, en wanneer hij wisselt. */
const GROEI = 2.6, WISSEL = 1.15;
/** Je haas om te bekijken en te draaien. Krijgt hij een andere vorm, dan zie je hem groeien. */
function maakBekijk(el, soort) {
  const ruimte = maakRuimte();
  const lijf = maakWezen();
  ruimte.wie.add(lijf.groep);
  const held = soort === 'held';
  const s = { draai: held ? 40 : 20, doel: null, waar: null, vaart: 0, hoogte: null, past: null, fase: 0.1, loop: held ? 1 : 0, tot: held ? Infinity : 0, t: 0, vorm: null, toon: null, groei: null, wip: 9 };
  let greep = null;
  const c = el.querySelector('canvas');
  if (!held) {
    c.addEventListener('pointerdown', (e) => { greep = { x: e.clientX, y: e.clientY, van: s.draai, ver: 0, id: e.pointerId, op: e.timeStamp }; s.doel = null; begin(); try { c.setPointerCapture(e.pointerId); } catch { /* dan volgen we hem zolang hij op het podium blijft */ } });
    c.addEventListener('pointermove', (e) => { if (!greep || e.pointerId !== greep.id) return; const dx = e.clientX - greep.x; greep.ver = Math.max(greep.ver, Math.hypot(dx, e.clientY - greep.y)); const nu = greep.van + dx * 0.6; s.vaart = nu - s.draai; s.draai = nu; begin(); });
    const los = (e) => { if (!greep || e.pointerId !== greep.id) return; if (greep.ver < 7 && e.type === 'pointerup' && e.timeStamp - greep.op < 500) s.tot = s.t + 4; greep = null; };
    c.addEventListener('pointerup', los); c.addEventListener('pointercancel', los);
    el.addEventListener('keydown', (e) => { begin(); if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { s.doel = null; s.draai += e.key === 'ArrowLeft' ? -20 : 20; e.preventDefault(); } if (e.key === 'Enter' || e.key === ' ') { s.tot = s.t + 4; e.preventDefault(); } });
  }
  return {
    kader(dt, w, h, d) {
      const stil = rustig();
      s.t += dt;
      const u = d.uiterlijk;
      const vorm = `${u.vorm ?? 0}|${u.ster ?? 0}`;
      if (s.vorm !== null && vorm !== s.vorm) { if (d.groeit && !stil) s.groei = { t: 0, oud: s.toon }; else { s.groei = null; s.wip = stil ? 9 : 0; } }
      s.vorm = vorm;
      // groeien: hij trilt, licht op, en springt eruit in zijn nieuwe vorm
      let [flits, maat, sprong] = [0, 1, null];
      if (s.groei) {
        const g = (s.groei.t += dt);
        s.toon = g < WISSEL ? { ...u, vorm: s.groei.oud.vorm, ster: s.groei.oud.ster } : u;
        const op = Math.min(1, g / WISSEL);
        if (g < WISSEL) { flits = op ** 2.4; maat = 1 + Math.sin(g * 34) * 0.035 * op - 0.1 * op ** 3; } else { const n = g - WISSEL; flits = Math.exp(-n * 5.5); maat = 1 + 0.2 * Math.exp(-n * 6) * Math.sin(n * 17); sprong = Math.min(1, Math.max(0, (n - 0.35) / 1.05)); }
        if (g > GROEI) s.groei = null;
      } else { s.toon = u; if (s.wip < 1) { s.wip += dt; maat = 1 - 0.14 * Math.exp(-s.wip * 7) * Math.cos(s.wip * 15); } }
      const nr = s.toon.vorm ?? 0;
      const [hy, past, draai] = kijkNaar(d.kijk ?? 'heel', nr, d.knop, h);
      const waar = d.kijk ?? 'heel';
      if (waar !== s.waar) { if (s.waar !== null && !held) { s.doel = draai + Math.round((s.draai - draai) / 360) * 360; s.vaart = 0; } else if (!held) s.draai = draai; s.waar = waar; }
      if (!greep) {
        if (s.doel !== null) { s.draai = naar(s.draai, s.doel, stil ? 1 : vlot(dt, 0.2)); if (Math.abs(s.draai - s.doel) < 0.2) s.doel = null; } else { s.draai += s.vaart; s.vaart *= Math.exp(-dt * 5); if (Math.abs(s.vaart) < 0.01) s.vaart = 0; }
      }
      s.loop = naar(s.loop, s.t < s.tot && !stil && !s.groei ? 1 : 0, vlot(dt, 0.16));
      s.fase = (s.fase + dt * naar(1.25, 1.5, d.pas ?? 0.5) * (held ? 0.92 : 1)) % 1;
      lijf.zet(s.toon, { km: d.km ?? 0, vlekken: d.vlekken ?? 0 });
      const S = staan(stil ? 0.3 : s.t + 0.3);
      lijf.houding(sprong > 0 && sprong < 1 ? juichen(sprong) : held && stil ? S : mengHouding(S, lopen(s.fase, d.pas ?? 0.5), s.loop));
      lijf.flits(flits);
      lijf.groep.scale.setScalar(SCHAAL * maat);
      lijf.groep.rotation.y = s.draai * G;
      const f = s.hoogte === null || stil ? 1 : vlot(dt, 0.17);
      s.hoogte = naar(s.hoogte ?? hy, hy, f); s.past = naar(s.past ?? past, past, f);
      richtCamera(ruimte.camera, w, h, s.hoogte, s.past, 0, held ? 0.04 : 0.09, d.breed ?? 1.05);
      // 'kalm': hij ademt enkel, dan volstaat de helft van de beelden
      return greep || s.vaart || s.groei || s.wip < 1 || s.doel !== null || s.loop > 0.01 || Math.abs(s.hoogte - hy) > 0.002 ? 'vlot' : stil ? '' : 'kalm';
    },
    ruimte, weg() { lijf.weg(); },
  };
}

// ---- jij tegenover je vrienden ----
const DIEP = 4.8; // meter tussen de laagste en de hoogste streep
function maakVrienden(el) {
  const ruimte = maakRuimte({ bereik: 5 });
  const wie = new Map();
  const strepen = [];
  const lijn = new MeshBasicMaterial({ color: '#85868c', transparent: true, opacity: 0.55 });
  const v = new Vector3();
  const oog = { doel: null, ver: 0 };
  const kant = new Vector3(0.12, 0.42, 1).normalize();
  let sleutel = '';
  let t = 0;
  return {
    kader(dt, w, h, d) {
      const stil = rustig();
      t += dt;
      const plek = (ver) => ((ver - d.begin) / Math.max(1, d.eind - d.begin)) * DIEP;
      const nu = `${d.soort}|${d.lopers.map((l) => l.id).join()}`;
      if (nu !== sleutel) {
        // iedereen loopt van waar hij stond naar zijn nieuwe plek
        for (const [id, x] of wie) if (!d.lopers.some((l) => l.id === id)) { ruimte.wie.remove(x.lijf.groep); x.lijf.weg(); wie.delete(id); }
        sleutel = nu;
      }
      // ook binnen dezelfde categorie kan de meetlat veranderen, bv. na een nieuw bestand van een vriend
      while (strepen.length > d.strepen.length) { const m = strepen.pop(); ruimte.scene.remove(m); m.geometry.dispose(); }
      while (strepen.length < d.strepen.length) { const m = new Mesh(new PlaneGeometry(60, 0.022), lijn); m.rotation.x = -Math.PI / 2; m.position.y = 0.002; ruimte.scene.add(m); strepen.push(m); }
      const n = d.lopers.length;
      const tussen = n > 4 ? 0.98 : 1.08;
      let bezig = false;
      d.lopers.forEach((l, i) => {
        let x = wie.get(l.id);
        if (!x) { x = { lijf: maakWezen(), z: stil ? plek(l.ver) : -0.9, x: (i - (n - 1) / 2) * tussen, fase: i * 0.37, loop: 0, vaart: 0 }; ruimte.wie.add(x.lijf.groep); wie.set(l.id, x); }
        x.lijf.zet(l.man, { km: l.km ?? 0, vlekken: l.vlekken ?? 0 }, l.schim ? '#c9ccd3' : null);
        x.hoog = maten(l.man.vorm ?? 0).hoog;
        const doel = plek(l.ver);
        const weg = doel - x.z;
        // snel vertrekken en zacht aankomen
        const wil = Math.max(-3.4, Math.min(3.4, weg * 2.4));
        x.vaart = naar(x.vaart, wil, vlot(dt, 0.22));
        x.z = stil || Math.abs(weg) < 0.004 ? doel : x.z + x.vaart * dt;
        x.x = naar(x.x, (i - (n - 1) / 2) * tussen, stil ? 1 : vlot(dt, 0.3));
        const snel = Math.min(1, Math.abs(x.vaart) / 1.1);
        x.loop = naar(x.loop, Math.abs(weg) > 0.05 ? snel : 0, vlot(dt, 0.14));
        x.fase = (x.fase + dt * naar(0.9, 1.4, snel)) % 1;
        x.lijf.houding(mengHouding(staan(stil ? 0 : t + i * 2.1), lopen(x.fase, l.pas ?? 0.5), stil ? 0 : x.loop));
        x.lijf.groep.position.set(x.x, 0, x.z);
        x.lijf.groep.rotation.y = naar(x.x * -0.09, 0, x.loop) ;
        if (Math.abs(weg) > 0.01) bezig = true;
      });
      d.strepen.forEach((q, i) => { strepen[i].position.z = plek(q.ver); });
      // schuin van boven. De camera gaat zo dichtbij als kan, met iedereen in beeld.
      const cam = ruimte.camera;
      cam.fov = 26; cam.aspect = w / h;
      const punten = d.lopers.flatMap((l, i) => { const x = wie.get(l.id); const [a, z] = [(i - (n - 1) / 2) * tussen, plek(l.ver)]; return [[a - 0.36, 0, z], [a + 0.36, 0, z], [a, x.hoog + 0.4, z], [x.x, 0, Math.max(0, x.z)]]; });
      // de getallen op de grond staan rechts: daar loopt niemand voor
      const zij = ((n - 1) / 2) * tussen + 0.78;
      for (const q of d.strepen) punten.push([zij + 0.12, 0, plek(q.ver)]);
      const zs = punten.map((q) => q[2]);
      const doel = new Vector3(0.18, 0.7, (Math.min(...zs) + Math.max(...zs)) / 2);
      let [dicht, ver] = [2, 40];
      const past = (a) => { cam.position.copy(doel).addScaledVector(kant, a); cam.lookAt(doel); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return punten.every((q) => { v.set(...q).project(cam); return Math.abs(v.x) < 0.93 && v.y < 0.8 && v.y > -0.94; }); };
      for (let i = 0; i < 14; i++) { const m = (dicht + ver) / 2; if (past(m)) ver = m; else dicht = m; }
      const f = oog.doel && !stil ? vlot(dt, 0.35) : 1;
      oog.doel ??= doel.clone(); oog.doel.lerp(doel, f); oog.ver = naar(oog.ver || ver, ver, f);
      cam.position.copy(oog.doel).addScaledVector(kant, oog.ver); cam.lookAt(oog.doel); cam.updateProjectionMatrix();
      ruimte.zon.position.set(2.2, 7.5, DIEP * 0.5 + 3.4); ruimte.zon.target.position.set(0, 0, DIEP * 0.5);
      // namen en getallen boven de hoofden, gewone tekst zodat iedereen ze kan lezen
      ruimte.scene.updateMatrixWorld(); cam.updateMatrixWorld();
      const zetPlek = (e, x, y, z, marge = 0) => { if (!e) return; v.set(x, y, z).project(cam); const px = Math.min(w - marge, Math.max(marge, (v.x * 0.5 + 0.5) * w)); e.style.transform = `translate(${px.toFixed(1)}px, ${((0.5 - v.y * 0.5) * h).toFixed(1)}px)`; e.style.opacity = v.z < 1 ? '1' : '0'; };
      d.lopers.forEach((l) => { const x = wie.get(l.id); const e = el.querySelector(`[data-wie="${l.id}"]`); if (e) { const breed = Math.max(44, w / n - 6); if (e.dataset.breed !== String(breed)) { e.dataset.breed = breed; e.firstElementChild.style.maxWidth = `${breed}px`; } zetPlek(e, x.x, x.hoog + 0.08, x.z, (e.firstElementChild.offsetWidth || 40) / 2 + 4); } });
      d.strepen.forEach((q, i) => zetPlek(el.querySelector(`[data-streep="${i}"]`), zij, 0, plek(q.ver)));
      return bezig ? 'vlot' : stil ? '' : 'kalm';
    },
    ruimte, weg() { for (const x of wie.values()) x.lijf.weg(); },
  };
}

// ---- een oefening voordoen ----
function maakOefening() {
  const ruimte = maakRuimte();
  const lijf = maakPop();
  ruimte.wie.add(lijf.groep);
  const hout = new MeshPhysicalMaterial({ color: '#efece7', roughness: 0.85 });
  const buis = new MeshPhysicalMaterial({ color: '#8f8a84', roughness: 0.4, metalness: 0.4 });
  const dingen = [];
  let [naam, t, blik] = ['', 0, null];
  const M = 0.01246;
  const v = new Vector3();
  // op je zij: dan kijken we recht op zijn borst
  const vooraan = (n) => EX[n].view === 'front' || ['sideplank', 'sideleg'].includes(n);
  const houd = (tijd) => { const ex = EX[naam]; lijf.groep.position.y = 0; lijf.groep.position.y = -lijf.gewrichten(solve(at(ex, tijd), ex.view), vooraan(naam), 145); lijf.groep.updateMatrixWorld(true); };
  const zet = (n) => {
    for (const m of dingen.splice(0)) { ruimte.wie.remove(m); m.geometry.dispose(); }
    naam = n; t = 0;
    const P = EX[n].props ?? {};
    const z = (x) => (x - 100) * M;
    const doos = (b, h, d, x, y, zz, mat) => { const m = new Mesh(new BoxGeometry(b, h, d), mat); m.position.set(x, y, zz); m.castShadow = m.receiveShadow = true; ruimte.wie.add(m); dingen.push(m); };
    if (P.stair) { const h = (145 - P.stair[2]) * M; doos(0.9, h, (Math.min(192, P.stair[1]) - P.stair[0]) * M, 0, h / 2, (z(P.stair[0]) + z(Math.min(192, P.stair[1]))) / 2, hout); }
    if (P.rail) doos(0.035, 1.5, 0.035, 0.22, 0.75, z(P.rail) + 0.08, buis);
    if (P.wall) doos(1.5, 1.9, 0.05, 0.1, 0.95, z(P.wall) + 0.13, hout);
    // één vaste camera die de hele beweging in beeld houdt
    const duur = EX[n].frames.reduce((s, f) => s + f[1] + f[2], 0);
    const punten = [];
    for (let i = 0; i < 12; i++) { houd((duur * i) / 12); for (const [b, p] of [['hoofd', [0, 0.26, 0]], ['hoofd', [0, 0.1, 0.1]], ['heup', [0, 0, -0.14]], ['handL', [0.05, -0.12, 0]], ['handR', [-0.05, -0.12, 0]], ['teenL', [0, 0, 0.1]], ['teenR', [0, 0, 0.1]], ['voetL', [0, -0.09, -0.07]], ['voetR', [0, -0.09, -0.07]]]) punten.push(v.set(...p).applyMatrix4(lijf.bot(b).matrixWorld).clone()); }
    const hoek = (vooraan(n) ? 14 : P.wall ? 112 : 60) * G;
    blik = { punten, kant: new Vector3(-Math.sin(hoek), 0.2, Math.cos(hoek)).normalize(), maat: '' };
  };
  const richt = (w, h) => {
    const cam = ruimte.camera;
    cam.fov = 24; cam.aspect = w / h;
    const laag = new Vector3(Infinity, Infinity, Infinity), hoog = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const p of blik.punten) { laag.min(p); hoog.max(p); }
    const doel = laag.add(hoog).multiplyScalar(0.5);
    // eerst het midden zoeken op het scherm, dan zo dichtbij als kan
    let ver = 8;
    for (let k = 0; k < 4; k++) {
      cam.position.copy(doel).addScaledVector(blik.kant, ver); cam.lookAt(doel); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const q = blik.punten.map((p) => p.clone().project(cam));
      const [x0, x1, y0, y1] = [Math.min(...q.map((p) => p.x)), Math.max(...q.map((p) => p.x)), Math.min(...q.map((p) => p.y)), Math.max(...q.map((p) => p.y))];
      const half = Math.tan(12 * G) * ver;
      doel.addScaledVector(v.setFromMatrixColumn(cam.matrixWorld, 0), ((x0 + x1) / 2) * half * cam.aspect).addScaledVector(v.setFromMatrixColumn(cam.matrixWorld, 1), ((y0 + y1) / 2) * half);
      ver *= Math.max((x1 - x0) / 1.66, (y1 - y0) / 1.7);
    }
    cam.position.copy(doel).addScaledVector(blik.kant, ver); cam.lookAt(doel); cam.updateProjectionMatrix();
  };
  return {
    kader(dt, w, h, d) {
      if (naam !== d.oefening) zet(d.oefening);
      if (blik.maat !== `${w}x${h}`) { richt(w, h); blik.maat = `${w}x${h}`; }
      const stil = rustig();
      t += dt * 1000;
      houd(stil ? 1500 : t);
      return stil ? '' : 'vlot';
    },
    ruimte, weg() { lijf.weg(); },
  };
}

/** De oefenpop halen we pas op als er een oefening openstaat. */
let maakPop = null;
let popKomt = false;
const haalPop = () => { if (popKomt) return; popKomt = true; import('./pop.js').then((m) => { maakPop = m.maakPop; begin(); }, () => { popKomt = false; }); };
const MAAK = { bekijk: (el) => maakBekijk(el, 'bekijk'), held: (el) => maakBekijk(el, 'held'), vrienden: maakVrienden, oefening: maakOefening };
const levend = new Map();
const portretten = new Map();
let foto = null;
let bezig = 0;
let vorig = 0;
let scherpte = Math.min(2, window.devicePixelRatio || 1);
let traag = 0;
let [kalm, aan] = [false, false];

function kader(nu) {
  if (kalm && vorig && nu - vorig < 30 && !aan) { bezig = requestAnimationFrame(kader); return; }
  [bezig, aan] = [0, false];
  const dt = Math.min(0.05, vorig ? (nu - vorig) / 1000 : 0.016);
  // hapert de gsm, dan tekenen we iets minder scherp
  if (vorig && nu - vorig > (kalm ? 60 : 34) && nu - vorig < 400) { if (++traag > 24 && scherpte > 1.25) { scherpte = Math.max(1.25, scherpte - 0.35); traag = 0; } } else traag = Math.max(0, traag - 0.5);
  vorig = nu;
  for (const [el, p] of levend) if (!el.isConnected) { p.weg(); levend.delete(el); }
  let nog = '';
  const r = tekenaar();
  const blad = document.querySelector('dialog[open]'); // wat achter een open blad staat, mag even stilstaan
  for (const el of document.querySelectorAll('[data-podium]')) {
    if (blad && !blad.contains(el)) continue;
    const d = PODIA.get(el.dataset.podium);
    const c = el.querySelector('canvas');
    const k = el.getBoundingClientRect();
    if (!d || !k.width || !k.height) continue;
    if (k.bottom < -40 || k.top > innerHeight + 40) { nog ||= 'kalm'; continue; }
    let p = levend.get(el);
    if (d.soort3d === 'oefening' && !maakPop) { haalPop(); continue; }
    if (!p) { p = MAAK[d.soort3d](el); levend.set(el, p); }
    const [w, h] = [Math.round(k.width), Math.round(k.height)];
    const wil = p.kader(dt, w, h, d);
    if (wil && nog !== 'vlot') nog = wil;
    r.setPixelRatio(scherpte); r.setSize(w, h, false);
    r.render(p.ruimte.scene, p.ruimte.camera);
    const [bw, bh] = [r.domElement.width, r.domElement.height];
    if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
    const x = c.getContext('2d');
    x.clearRect(0, 0, bw, bh); x.drawImage(r.domElement, 0, 0);
    if (!c.classList.contains('klaar')) c.classList.add('klaar');
  }
  kalm = nog === 'kalm';
  if (nog && !document.hidden) bezig = requestAnimationFrame(kader); else vorig = 0;
}
/** Kijk of er podia zijn en begin te tekenen. */
export function begin() { tekenaar(); aan = true; if (!bezig) { vorig = 0; bezig = requestAnimationFrame(kader); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) begin(); });
addEventListener('resize', () => begin());
addEventListener('scroll', () => { if (!bezig) begin(); }, { passive: true });
// Een gsm kan het 3D-geheugen terugnemen, bv. als de app lang op de achtergrond stond. Dan beginnen we opnieuw.
bijVerlies(() => {
  cancelAnimationFrame(bezig); bezig = 0;
  for (const p of levend.values()) try { p.weg(); } catch { /* was al weg */ }
  levend.clear(); portretten.clear(); foto = null; vergeetVormen(); vergeetBol();
  setTimeout(() => { if (document.querySelector('[data-podium]')) begin(); }, 300);
});

// ---- een klein portret, voor in een lijst ----
/** heel: van top tot teen. schim: enkel zijn omtrek, voor een vorm die hij nog niet heeft. */
export function portret(uiterlijk, { heel = false, schim = false } = {}) {
  const s = JSON.stringify([uiterlijk, heel, schim]);
  if (portretten.has(s)) return portretten.get(s);
  foto ??= (() => { const f = { ruimte: maakRuimte(), lijf: maakWezen() }; f.ruimte.wie.add(f.lijf.groep); return f; })();
  const r = tekenaar();
  foto.lijf.zet(uiterlijk, { vlekken: 5 }, schim ? '#b9bcc3' : null); foto.lijf.houding(staan(0.3)); foto.lijf.groep.rotation.y = 20 * G;
  foto.ruimte.vloer.visible = false;
  const m = maten(uiterlijk.vorm ?? 0);
  if (heel) richtCamera(foto.ruimte.camera, 1, 1, m.hoog * 0.5, m.hoog * 0.55 + 0.98, 0, 0.05, 1); else richtCamera(foto.ruimte.camera, 1, 1, m.oog - m.breed * 0.02, m.breed * 2.5, 0, 0.05, 1);
  const n = heel ? 168 : 144;
  r.setPixelRatio(1); r.setSize(n, n, false); r.render(foto.ruimte.scene, foto.ruimte.camera);
  const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(r.domElement, 0, 0);
  if (r.getContext().isContextLost()) return '';
  const u = c.toDataURL('image/png');
  portretten.set(s, u);
  return u;
}
