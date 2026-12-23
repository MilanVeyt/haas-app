// Je haas in 3D: vijf vormen met hetzelfde gezicht, elk met zijn eigen botten. Oren, schoenen en ogen zijn losse stukken die eraan vastzitten.
import { Bone, Color, Group, Matrix4, Mesh, MeshBasicMaterial, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from '../../lib/three.js';
import { VORMEN as MATEN, KROONBOTTEN, SCHOENBOTTEN, DELEN, DATA } from './model.js';
import { uitpakker, stof, maakBord } from './stof.js';
import { KLEUR, LIJF, manSchoon } from '../mannetje.js';

const vorm = uitpakker(DELEN, DATA);
const G = Math.PI / 180;
/** De grootste haas is zo groot als een mens. */
export const SCHAAL = 0.8;
const BREED = [1.38, 1.3, 1.22]; // de schoen: breder en hoger dan een gewone
/** hoogte, midden van het lijf en breedte per vorm, voor de camera */
export const maten = (nr) => { const [m] = MATEN[nr]; return { hoog: (m.top + 0.54 * m.kroon) * SCHAAL, top: m.top * SCHAAL, oog: m.oog[1] * SCHAAL, rug: ((m.laag + m.top) / 2) * SCHAAL, breed: m.breed * SCHAAL, naam: m.naam }; };

// ---- het vel: verloop, lichte buik, blosjes, de lach en de vlekken op zijn rug ----
const VLEKKEN = [[0, 0.6, 0.105], [0.0, 0.36, 0.125], [0.44, 0.47, 0.1], [0.4, 0.75, 0.088], [0, 0.82, 0.07], [0.42, 0.22, 0.08], [0.84, 0.6, 0.078], [0.83, 0.34, 0.07], [0, 0.14, 0.07], [0.76, 0.84, 0.05], [1.14, 0.47, 0.05], [1.12, 0.72, 0.04]];
const KOP = `uniform vec3 kOnder, kBoven, kBuik, kVlek, kGloed; uniform vec4 mond; uniform vec4 maat; uniform float vlekken, rugsoort, gloed, sproeten;
  float lach_(vec2 p){ vec2 u = (p - vec2(0.0, mond.x)) / mond.y; float a = (length(vec2(u.x / 0.86, (u.y - 0.36) / 0.92)) - 1.0) * 0.86; return max(u.y - 0.3 - 0.16 * u.x * u.x, a) * mond.y; }
  // hoogte van de vlekken, 0 tot 1
  float rug_(vec3 p){ if (p.z > 0.02 || rugsoort < 0.5) return 0.0; float t = (p.y - maat.x) / (maat.y - maat.x); float f = abs(atan(p.x, -p.z)); float R = maat.z / 0.395; float uit = 0.0;
    float golf = 0.012 * sin(f * 9.0 + t * 17.0) + 0.009 * sin(t * 31.0 - f * 13.0);
    if (rugsoort < 1.5) { ${VLEKKEN.map(([f, t, r], i) => `{ float k = clamp(vlekken - ${i}.0, 0.0, 1.0); if (k > 0.0) { float d = length(vec2((f - ${f.toFixed(3)}) * 0.39, (t - ${t.toFixed(3)}) * 0.86)) + golf * 0.8 - ${r.toFixed(3)} * sqrt(k); uit = max(uit, smoothstep(0.0, -0.026, d)); } }`).join('\n')} }
    else { float n = min(5.0, 1.0 + vlekken * 0.4); for (int i = 0; i < 5; i++) { float k = clamp(n - float(i), 0.0, 1.0); float m = 0.72 - float(i) * 0.135; float b = 0.042 * sqrt(k) * smoothstep(1.35, 0.35, f); float d = abs(t - m + 0.05 * f * f + golf * 0.5) - b; if (b > 0.002) uit = max(uit, smoothstep(0.0, -0.02, d)); } }
    return uit; }`;
const VERF = `vec3 q = vRust; float ty = clamp((q.y - maat.x) / (maat.y - maat.x), 0.0, 1.0);
  vec3 vel = mix(kOnder, kBoven, smoothstep(0.12, 0.98, ty));
  float voor = smoothstep(-0.05, 0.26, q.z);
  float buik = exp(-pow(length(vec2(q.x / (maat.z * 0.74), (q.y - mond.x + mond.y * 0.5) / (mond.y * 2.9))), 3.0)) * voor;
  vel = mix(vel, kBuik, buik * 0.62);
  float blos = 0.0; { vec2 w = vec2(abs(q.x) - mond.y * 2.15, q.y - mond.x - mond.y * 0.62) / mond.y; blos = exp(-dot(w, w) * 1.9) * voor; }
  vel = mix(vel, vec3(1.0, 0.42, 0.5), blos * 0.42);
  // een gloeiende sproet per prestige, op elke wang
  float sp = 0.0; if (sproeten > 0.5 && q.z > 0.0) { vec2 w = vec2(abs(q.x) - mond.y * 2.25, q.y - mond.x - mond.y * 0.85) / mond.y; for (int i = 0; i < 5; i++) { if (float(i) >= sproeten) break; float f = float(i); vec2 o = i == 0 ? vec2(0.0) : vec2(cos(f * 1.65 + 2.6), sin(f * 1.65 + 2.6)) * vec2(0.62, 0.42); sp = max(sp, rand_(length(w - o), 0.165 - 0.02 * f)); } }
  float vk = rug_(q);
  vel = mix(vel, kVlek, smoothstep(0.25, 0.6, vk));
  { float d = lach_(q.xy); float binnen_ = rand_(d, mond.y * 0.06) * rand_(q.z, mond.z - q.x * q.x * 1.6 - abs(q.y - mond.x) * 0.15 - mond.y * 0.17); float in_ = max(rand_(d, 0.0), binnen_) * step(0.05, q.z); vel = mix(vel, mix(vec3(0.26, 0.02, 0.05), vec3(0.42, 0.05, 0.08), smoothstep(0.0, -mond.y * 0.5, q.y - mond.x)), in_); }
  vel = mix(vel, kGloed, sp);
  diffuseColor.rgb = vel;`;
const RELIEF = `if (vk > 0.0) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 gr = sign(det) * (dFdx(vk) * r1 + dFdy(vk) * r2) * 0.011; normal = normalize(abs(det) * normal - gr); }`;
const GLOEI = 'outgoingLight += kGloed * max(smoothstep(0.3, 0.9, vk), sp) * gloed;';

// ---- het oog ----
const OOG_VERF = `{ vec3 p = normalize(vRust - vec3(0.0)); vec3 r = normalize(vec3(blik, 1.0)); float a = acos(clamp(dot(p, r), -1.0, 1.0)); vec2 v = p.xy - r.xy;
  vec3 k = vec3(0.985, 0.98, 0.97) * mix(0.8, 1.0, smoothstep(0.95, 0.2, p.y));
  float w = fwidth(a) * 1.2;
  vec3 ir = mix(iris * 0.28, iris * 1.5 + 0.1, smoothstep(0.35, -0.6, v.y)); ir = mix(ir, iris * 0.16, smoothstep(0.82, 0.98, a));
  k = mix(k, ir, 1.0 - smoothstep(0.98 - w, 0.98 + w, a)); k = mix(k, vec3(0.012, 0.012, 0.03), 1.0 - smoothstep(0.66 - w * 2.0, 0.66 + w * 2.0, a + 0.05 * v.y));
  diffuseColor.rgb = k; }`;
const OOG_GLOEI = `{ vec3 p = normalize(vRust); vec2 v = p.xy - normalize(vec3(blik, 1.0)).xy; float w = fwidth(v.x) * 1.5; float g = 1.0 - smoothstep(0.24 - w, 0.24 + w, length((v - vec2(-0.24, 0.36)) * vec2(1.0, 0.88))); g += (1.0 - smoothstep(0.1 - w, 0.1 + w, length(v - vec2(0.3, -0.33)))) * 0.85; outgoingLight = mix(outgoingLight, vec3(1.0), clamp(g, 0.0, 1.0)); }`;

const licht = (k) => { const c = new Color(k); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.45; };
const bol = () => (bol.g ??= (() => { const g = new SphereGeometry(1, 36, 26); zetWit(g); return g; })());
const kapje = () => (kapje.g ??= (() => { const g = new SphereGeometry(1.075, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); zetWit(g); return g; })());
/** losse vormen uit three.js hebben onze schaduw nog niet */
function zetWit(g) { const n = g.attributes.position.count; const A = g.attributes.position.constructor; g.setAttribute('schaduw', new A(new Float32Array(n * 4).fill(1), 4)); }

function maakBotten(lijst, plek = (p) => p) {
  const nr = new Map(lijst.map(([n], i) => [n, i]));
  const botten = lijst.map(([n, ouder, p]) => { const b = new Bone(); b.name = n; const o = ouder === null ? [0, 0, 0] : lijst[nr.get(ouder)][2]; b.position.set(...plek([p[0] - o[0], p[1] - o[1], p[2] - o[2]])); b.userData.rust = b.position.clone(); return b; });
  const wortel = new Group();
  lijst.forEach(([, ouder], i) => (ouder === null ? wortel : botten[nr.get(ouder)]).add(botten[i]));
  wortel.updateMatrixWorld(true);
  return { wortel, skelet: new Skeleton(botten), bot: (n) => botten[nr.get(n)], botten };
}
const NUL = new Matrix4();

export function maakWezen() {
  const groep = new Group();
  groep.scale.setScalar(SCHAAL);
  const eigenVel = { kOnder: { value: new Color() }, kBoven: { value: new Color() }, kBuik: { value: new Color() }, kVlek: { value: new Color() }, kGloed: { value: new Color() }, mond: { value: null }, maat: { value: null }, vlekken: { value: 0 }, rugsoort: { value: 1 }, gloed: { value: 0 }, sproeten: { value: 0 } };
  const oogEigen = (k) => ({ blik: { value: k }, iris: { value: new Color() } });
  const oogStof = () => stof('#fff', { roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04 }, { rand: 0, kop: 'uniform vec2 blik; uniform vec3 iris;', verf: OOG_VERF, gloei: OOG_GLOEI, eigen: oogEigen(new Vector3()), naam: 'oog' });
  const S = {
    vel: stof('#fff', { roughness: 0.52, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new Color('#fff') }, { rand: 0.34, kop: KOP, verf: VERF, relief: RELIEF, gloei: GLOEI, eigen: eigenVel, naam: 'vel' }),
    oogL: oogStof(), oogR: oogStof(), lid: stof('#fff', { roughness: 0.55 }), brauw: stof('#fff', { roughness: 0.7 }), neus: stof('#fff', { roughness: 0.3, clearcoat: 0.6 }), tong: stof('#ff6a72', { roughness: 0.45 }), tand: stof('#fffdf8', { roughness: 0.25, clearcoat: 0.5 }),
    veter: stof('#fff', { roughness: 0.78 }, { rand: 0.3, kop: '', verf: 'float dr = sin((vRust.x * 0.8 + vRust.y) * 300.0) * sin((vRust.y * 0.7 - vRust.x + vRust.z * 0.7) * 300.0); diffuseColor.rgb *= 0.95 + 0.07 * dr;', naam: 'veter' }),
    oor: stof('#fff', { roughness: 0.55, sheen: 0.4, sheenRoughness: 0.6 }, { rand: 0.34, kop: 'uniform vec3 binnen; uniform vec3 punt;', verf: 'diffuseColor.rgb = mix(diffuseColor.rgb, punt, smoothstep(0.12, 0.52, vRust.y)); { float kuil = smoothstep(0.92, 0.5, vSchaduw.r) * step(0.0, vRust.z + 0.05 * vRust.y * vRust.y * 3.0 + 0.01); diffuseColor.rgb = mix(diffuseColor.rgb, binnen, kuil * smoothstep(0.03, 0.1, vRust.y)); }', eigen: { binnen: { value: new Color() }, punt: { value: new Color() } }, naam: 'oor' }),
    nestel: stof('#fff', { roughness: 0.25, clearcoat: 0.8 }), schoen: stof('#fff', { roughness: 0.6 }), zool: stof('#fbfaf6', { roughness: 0.55 }), sok: stof('#fbfaf7', { roughness: 0.92 }), staart: stof('#fff', { roughness: 0.9, sheen: 0.6, sheenRoughness: 0.5 }, { rand: 0.4 }),
    band: stof('#fff', { roughness: 0.85 }), glas: stof('#0c0c10', { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }, { rand: 0.7, verf: 'diffuseColor.rgb = mix(vec3(0.9, 0.12, 0.05), vec3(0.03, 0.03, 0.06), smoothstep(-0.1, 0.09, fract(vRust.y * 0.0) + (vRust.x * 0.5))) * 0.35;', naam: 'glas' }), zwart: stof('#141417', { roughness: 0.6 }), broek: stof('#141417', { roughness: 0.82 }, { rand: 0.08 }),
    nummer: stof('#fff', { roughness: 0.8 }, { kop: 'uniform sampler2D bord; uniform vec3 vak;', verf: 'if (vNormal.z > -9.0) { vec2 u = vec2(vRust.x / (vak.y * 2.0) + 0.5, (vRust.y - vak.x) / (vak.z * 2.0) + 0.5); diffuseColor.rgb = texture2D(bord, clamp(u, 0.0, 1.0)).rgb; }', eigen: { bord: { value: null }, vak: { value: new Vector3() } }, naam: 'nummer' }),
  };
  let bord = null;
  const lijven = new Map();
  /** bouw één vorm: botten, ogen, mond, oren en schoenen op hun plaats */
  function bouw(nr) {
    const [m, lijst] = MATEN[nr];
    const B = maakBotten(lijst);
    const doos = new Group();
    doos.add(B.wortel);
    const netten = new Map();
    const los = (geo, mat, ouder, plek, maat) => { const x = new Mesh(geo, mat); x.position.set(...plek); if (maat) x.scale.set(...maat); x.castShadow = x.receiveShadow = true; ouder.add(x); return x; };
    const vel = (naam, mat, skelet = B.skelet, ouder = doos) => { const x = new SkinnedMesh(vorm(naam), mat); x.name = naam; x.frustumCulled = false; x.castShadow = x.receiveShadow = true; ouder.add(x); x.bind(skelet, NUL); return x; };
    const aan = (bot, p) => { const g = new Group(); const r = lijst.find(([n]) => n === bot)[2]; g.position.set(p[0] - r[0], p[1] - r[1], p[2] - r[2]); B.bot(bot).add(g); return g; };
    vel(`lijf${nr}`, S.vel);
    // gezicht
    const [ox, oy, oz, rx, ry, rz] = m.oog;
    const ogen = ['L', 'R'].map((k) => {
      const s = k === 'L' ? 1 : -1;
      const g = aan('top', [s * ox, oy, oz - rz * 0.3]);
      const hoek = Math.atan2(m.oogKant[0], m.oogKant[2]) * 0.62;
      g.rotation.set(-Math.asin(m.oogKant[1]) * 0.35, s * hoek, 0, 'YXZ');
      g.scale.set(rx, ry, rz);
      const bal = los(bol(), S[`oog${k}`], g, [0, 0, 0]);
      bal.receiveShadow = false;
      const lid = los(kapje(), S.lid, g, [0, 0, 0]);
      const [bx, by, bz, ba, bb] = m.brauw;
      const br = aan('top', [s * bx, by, bz]);
      br.rotation.set(-bb, s * ba, 0, 'YXZ'); br.userData.y = br.position.y;
      const w = los(vorm('brauw'), S.brauw, br, [0, 0, 0], [s * rx * 0.72, rx * 0.72, rx * 0.72]);
      return { lid, br, w, hoek: s * hoek, s, g, ry };
    });
    const [my, mb, mz] = m.mond;
    los(vorm('tong'), S.tong, aan('top', [0, my + mb * 0.12, mz - mb * 0.4]), [0, 0, 0], [mb, mb, mb]);
    los(vorm('tanden'), S.tand, aan('top', [0, my + mb * 0.02, mz - mb * 0.2]), [0, 0, 0], [mb * 0.72, mb * 0.72, mb * 0.72]);
    los(vorm('neus'), S.neus, aan('top', [0, m.neus[0], m.neus[1] + mb * 0.02]), [0, 0, 0], [mb * 0.95, mb * 0.95, mb * 0.95]);
    // oren
    const kroon = aan('top', [0, m.top - 0.012, -0.01]);
    kroon.scale.setScalar(m.kroon);
    const KB = maakBotten(KROONBOTTEN);
    kroon.add(KB.wortel);
    // schoenen
    const voeten = ['L', 'R'].map((k) => { const g = new Group(); g.scale.set(...BREED.map((b) => b * m.schoen)); B.bot(`voet${k}`).add(g); const SB = maakBotten(SCHOENBOTTEN); g.add(SB.wortel); const d = {}; for (const n of ['zool', 'schoen', 'sok', 'veter', 'strik']) d[n] = vel(n, S[n === 'strik' ? 'veter' : n], SB.skelet, g); return { teen: SB.bot('teen'), voet: B.bot(`voet${k}`), g, skelet: SB.skelet }; });
    const staart = m.staart ? aan('lijf', m.staartP) : null;
    if (staart) { staart.scale.setScalar(m.staart); los(vorm('staart'), S.staart, staart, [0, 0, 0]); }
    groep.add(doos);
    return { nr, m, B, doos, netten, vel, ogen, kroon, KB, voeten, staart };
  }
  let L = null;
  let laatste = '';
  let kijk = [0, 0];
  /** uiterlijk: keuzes met vorm en ster erbij. g: { km, vlekken }. schim: alles in één kleur. */
  function zet(uiterlijk, { km = 0, vlekken = 0 } = {}, schim = null) {
    const m = manSchoon(uiterlijk);
    const nr = m.vorm ?? 0, ster = m.ster ?? 0;
    const nu = JSON.stringify([m, Math.round(km), Math.round(vlekken * 50), schim]);
    if (nu === laatste) return;
    laatste = nu;
    if (L?.nr !== nr) { if (L) L.doos.visible = false; if (!lijven.has(nr)) lijven.set(nr, bouw(nr)); L = lijven.get(nr); L.doos.visible = true; }
    const K = LIJF[m.lijf];
    const heeft = (x) => m.extra.includes(x);
    const E = eigenVel;
    E.kOnder.value.set(K.onder); E.kBoven.value.set(K.boven); E.kBuik.value.set(K.buik); E.kVlek.value.set(K.vlek);
    E.mond.value = { x: L.m.mond[0], y: L.m.mond[1], z: L.m.mond[2], w: 0 }; E.maat.value = { x: L.m.laag, y: L.m.top, z: L.m.breed, w: 0 };
    E.vlekken.value = nr === 0 ? Math.min(4, ster * 2) : Math.max(2, 1 + vlekken, Math.min(4, ster * 2)); E.sproeten.value = Math.min(5, ster); E.rugsoort.value = { geen: 0, vlek: 1, streep: 2 }[m.rug];
    E.kGloed.value.set(K.buik).lerp(new Color('#ffffff'), 0.15); E.gloed.value = ster ? Math.min(0.9, 0.3 + ster * 0.12) : 0;
    const midden = new Color(K.onder).lerp(new Color(K.boven), 0.62);
    // schaduw op zijn vel houdt de kleur van zijn vel, dan wordt hij nergens grauw
    S.vel.userData.eigen.donker.value.set(K.onder).multiplyScalar(0.55).addScalar(0.16);
    S.vel.sheenColor.copy(midden); S.lid.color.copy(midden).multiplyScalar(0.93); S.brauw.color.set(K.vlek).multiplyScalar(0.8); S.neus.color.set(K.vlek).lerp(new Color('#ff5f6d'), m.lijf === 5 || m.lijf === 7 ? 0.75 : 0.0); S.staart.color.set(K.buik); S.staart.sheenColor.set('#fff');
    for (const k of ['oogL', 'oogR']) S[k].userData.eigen.iris.value.set(K.iris);
    const goud = ster >= 2;
    S.veter.color.set(KLEUR[m.veter]); S.nestel.color.set(goud ? '#ffb921' : licht(KLEUR[m.veter]) ? '#1a1a1e' : '#ffffff'); S.nestel.metalness = goud ? 0.75 : 0; S.nestel.roughness = goud ? 0.22 : 0.25;
    S.oor.color.copy(m.oren === 'haas' ? new Color(K.boven) : new Color(KLEUR[m.veter])); S.oor.userData.eigen.punt.value.copy(m.oren === 'haas' ? new Color(K.boven) : new Color(KLEUR[m.veter]).lerp(new Color('#fff'), 0.28)); S.oor.userData.eigen.binnen.value.set(m.oren === 'haas' ? K.buik : KLEUR[m.veter]); S.oor.sheenColor.set('#fff');
    S.schoen.color.set(KLEUR[m.schoen]); S.zool.color.set(goud ? '#ffc331' : '#fbfaf6'); S.zool.metalness = goud ? 0.55 : 0; S.zool.roughness = goud ? 0.3 : 0.55;
    S.vel.iridescence = ster >= 3 ? 1 : 0; S.vel.iridescenceIOR = 1.6; S.vel.clearcoat = ster >= 3 ? 0.7 : 0; S.vel.clearcoatRoughness = 0.25;
    S.band.color.set(licht(KLEUR[m.schoen]) ? '#17171a' : '#f7f5f1');
    if (heeft('nummer')) { bord ??= maakBord('0'); bord.zet(String(Math.round(km))); const n = S.nummer.userData.eigen; n.bord.value = bord; n.vak.value.set(...L.m.nr); }
    // wat hij draagt
    const wil = { [`kroon-${m.oren}`]: ['oor', true], ...(m.oren === 'veter' ? { 'kroon-veter': ['veter', true], nestel: ['nestel', true] } : {}) };
    if (heeft('band')) wil[`band${nr}`] = ['band'];
    if (heeft('bril')) { wil[`bril${nr}`] = ['glas']; wil[`brilband${nr}`] = ['zwart']; }
    if (heeft('nummer')) wil[`nummer${nr}`] = ['nummer'];
    if (heeft('broek')) wil[`broek${nr}`] = ['broek'];
    if (heeft('horloge') && nr > 0) { wil[`horloge${nr}`] = ['glas']; wil[`klokband${nr}`] = ['zwart']; }
    for (const [n, x] of L.netten) if (!wil[n]) { x.removeFromParent(); L.netten.delete(n); }
    for (const [n, [mat, op]] of Object.entries(wil)) { if (!L.netten.has(n)) L.netten.set(n, op ? L.vel(n, S[mat], L.KB.skelet, L.kroon) : L.vel(n, S[mat])); }
    // sterker: dikkere armen
    L.kracht = 1 + 0.07 * Math.min(4, ster);
    for (const x of Object.values(S)) { const e = x.userData.eigen; e.flitsKleur.value.set(schim ?? '#ffffff'); }
    basis = schim ? 0.86 : 0;
    flits(0);
  }
  let basis = 0;
  /** hoe wit hij oplicht, van 0 tot 1: voor het moment dat hij een nieuwe vorm krijgt */
  function flits(f) { for (const x of Object.values(S)) x.userData.eigen.flits.value = Math.max(basis, f); }

  const v1 = new Vector3();
  /**
   * H: { lijf: [x,y,z], top: [x,y,z], rek, hoog, opzij, been: { L: { dij, knie, voet, uit }, R }, arm: { L: { voor, uit, elleboog }, R }, oor: [naar achter, opzij, na], blik: [x,y], knip, brauw, staart }
   * Hoeken in graden, voor is plus. rek: hoe lang het lijf uitgerekt is, 1 is gewoon.
   */
  function houding(H) {
    const { B, m } = L;
    const b = B.bot;
    for (const x of B.botten) { x.position.copy(x.userData.rust); x.scale.setScalar(1); }
    const draai = (n, [x, y, z]) => b(n).rotation.set(x * G, y * G, z * G, 'YXZ');
    draai('heup', H.heup ?? [0, 0, 0]); draai('lijf', H.lijf ?? [0, 0, 0]); draai('top', H.top ?? [0, 0, 0]);
    const r = H.rek ?? 1; const br = 1 / Math.sqrt(r);
    b('lijf').scale.set(br, r, br);
    for (const k of ['L', 'R']) {
      const s = k === 'L' ? 1 : -1;
      const l = H.been[k];
      b(`dij${k}`).rotation.set(-l.dij * G, 0, s * (l.uit ?? 0) * G);
      b(`scheen${k}`).rotation.set(l.knie * G, 0, 0);
      b(`voet${k}`).rotation.set(((l.voet ?? 0) - (H.heup?.[0] ?? 0) + l.dij - l.knie) * G, s * (l.draai ?? 0) * G, -s * (l.uit ?? 0) * G);
      const V = L.voeten[k === 'L' ? 0 : 1];
      V.teen.rotation.x = -Math.max(0, Math.min(40, (l.voet ?? 0) * 0.8)) * G;
      if (m.oog && L.nr > 0) {
        const a = H.arm[k];
        const arm = b(`arm${k}`);
        arm.rotation.set(-(a.voor ?? 0) * G, 0, s * ((a.uit ?? 20) - 38) * G);
        // buigen in de elleboog: de onderarm komt naar voor
        b(`onder${k}`).rotation.set(-(a.elleboog ?? 10) * G, 0, s * -(a.elleboog ?? 10) * 0.35 * G);
        b(`hand${k}`).rotation.set(-(a.hand ?? 6) * G, 0, 0);
        arm.scale.set(L.kracht, 1 + (L.kracht - 1) * 0.3, L.kracht);
      }
    }
    // de oren hinken altijd een beetje achterna
    const [ach, uit, na] = H.oor ?? [0, 0, 0];
    const kb = L.KB.bot;
    for (const k of ['L', 'R']) { const s = k === 'L' ? 1 : -1; kb(`${k}1`).rotation.set(-ach * G, 0, -s * uit * G); kb(`${k}2`).rotation.set(-(ach * 0.9 + na) * G, 0, -s * uit * 0.8 * G); kb(`e${k}`).rotation.set(-ach * 0.7 * G, 0, s * (na * 1.4 - 4) * G); }
    const [bx, by] = H.blik ?? [0, 0];
    const knip = H.knip ?? 0;
    L.ogen.forEach((o, i) => {
      o.lid.rotation.x = (-58 + 146 * knip - by * 8) * G;
      o.br.position.y = o.br.userData.y + ((H.brauw ?? 0) - knip * 0.5) * o.ry * 0.28;
      o.w.rotation.z = -o.s * (0.12 + (H.brauw ?? 0) * 0.12);
      S[i ? 'oogR' : 'oogL'].userData.eigen.blik.value.set(Math.tan(-o.hoek * 0.92) + bx * 0.3, by * 0.25 + 0.02, 0);
    });
    if (L.staart) L.staart.rotation.set(0, (H.staart ?? 0) * G, 0);
    const heup = b('heup');
    heup.position.set(0, heup.userData.rust.y, 0);
    groep.updateMatrixWorld(true);
    // zet de laagste zool op de grond
    let laag = 9;
    for (const V of L.voeten) for (const p of [[0, -0.092, -0.06], [0, -0.092, 0.09], [0, -0.088, 0.16]]) { V.g.localToWorld(v1.set(...p)); groep.worldToLocal(v1); laag = Math.min(laag, v1.y); }
    heup.position.y += (H.hoog ?? 0) - laag; heup.position.x = H.opzij ?? 0;
    groep.updateMatrixWorld(true);
  }
  return { groep, zet, houding, flits, materialen: S, get nr() { return L?.nr ?? 0; }, weg() { bord?.dispose(); for (const l of lijven.values()) { l.B.skelet.dispose(); l.KB.skelet.dispose(); for (const v of l.voeten) v.skelet.dispose(); } for (const m of Object.values(S)) m.dispose(); } };
}
export const vergeetBol = () => { bol.g = kapje.g = null; };
