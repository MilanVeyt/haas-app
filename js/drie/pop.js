// De oefenpop: een mens in één kleur, zonder gezicht. Hij toont enkel hoe een oefening moet. Je haas heeft daar te korte benen voor.
import { Bone, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3 } from '../../lib/three.js';
import { BOTTEN, DELEN, DATA } from './popmodel.js';
import { uitpakker, stof } from './stof.js';

const vorm = uitpakker(DELEN, DATA);
const NR = new Map(BOTTEN.map(([n], i) => [n, i]));
/** huid onder het shirt, de broek en de sok tekenen we niet */
const ONDER = 1 | 2 | 8 | 32;
const A30 = Math.PI / 6;
const v1 = new Vector3();

export function maakPop() {
  const groep = new Group();
  const botten = BOTTEN.map(([n]) => { const b = new Bone(); b.name = n; return b; });
  BOTTEN.forEach(([, ouder, p], i) => { const o = ouder === null ? null : BOTTEN[NR.get(ouder)][2]; botten[i].position.set(p[0] - (o?.[0] ?? 0), p[1] - (o?.[1] ?? 0), p[2] - (o?.[2] ?? 0)); botten[i].userData.rust = botten[i].position.clone(); (ouder === null ? groep : botten[NR.get(ouder)]).add(botten[i]); });
  groep.updateMatrixWorld(true);
  const skelet = new Skeleton(botten);
  const bot = (n) => botten[NR.get(n)];
  const S = { lijf: stof('#e8dcd0', { roughness: 0.7 }), shirt: stof('#2f6bf0', { roughness: 0.85 }), broek: stof('#1c2233', { roughness: 0.85 }), sok: stof('#f4f3f0', { roughness: 0.95 }), schoen: stof('#ff5a3c', { roughness: 0.6 }), zool: stof('#fbfaf6', { roughness: 0.6 }) };
  for (const n of ['lijf', 'hoofd', 'shirt', 'broek', 'sok', 'zool', 'schoen']) { const m = new SkinnedMesh(vorm(n, n === 'lijf' ? ONDER : 0), S[n] ?? S.lijf); m.name = n; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; groep.add(m); m.bind(skelet, new Matrix4()); }
  const armas = { L: new Vector3(Math.sin(A30), -Math.cos(A30), 0), R: new Vector3(-Math.sin(A30), -Math.cos(A30), 0) };
  /** Zet het lijf in de houding van een oefening. J: gewrichten in 2D, uit js/oefeningen.js. Geeft de maat van 1 punt in meter. */
  const M = 0.01246;
  const [wq, dq, basis, rv, dv] = [new Quaternion(), new Quaternion(), new Matrix4(), new Vector3(), new Vector3()];
  const richt = (k, ouder, rust, naar) => { dq.copy(ouder); rv.copy(rust).normalize().applyQuaternion(dq); dv.copy(naar).normalize(); wq.setFromUnitVectors(rv, dv).multiply(dq); bot(k).quaternion.copy(dq.clone().invert()).multiply(wq); return wq.clone(); };
  const rustNaar = (a, b) => new Vector3(...BOTTEN[NR.get(b)][2]).sub(new Vector3(...BOTTEN[NR.get(a)][2]));
  function gewrichten(J, voor, grond) {
    for (const b of botten) { b.position.copy(b.userData.rust); b.scale.setScalar(1); b.quaternion.identity(); }
    bot('hoofd').scale.setScalar(1.055); bot('hoofd').position.y -= 0.014;
    // zijaanzicht: rechts op de tekening is voor hem vooruit. vooraanzicht: we kijken hem recht aan.
    const punt = (p) => (voor ? new Vector3((p[0] - 100) * M, (grond - p[1]) * M, 0) : new Vector3(0, (grond - p[1]) * M, (p[0] - 100) * M));
    const heup = bot('heup');
    const [hp, nk] = [punt(J.hip), punt(J.neck)];
    const op = nk.clone().sub(hp).normalize();
    const rechts = voor ? new Vector3().crossVectors(op, new Vector3(0, 0, 1)).normalize() : new Vector3(1, 0, 0);
    const vooruit = new Vector3().crossVectors(rechts, op).normalize();
    const qR = new Quaternion().setFromRotationMatrix(basis.makeBasis(rechts, op, vooruit));
    heup.quaternion.copy(qR);
    heup.position.copy(hp);
    richt('nek', qR, new Vector3(0, 1, 0), op.clone().lerp(punt(J.head).sub(nk).normalize(), 0.45));
    groep.updateMatrixWorld(true);
    const nekQ = qR.clone().multiply(bot('nek').quaternion);
    richt('hoofd', nekQ, new Vector3(0, 1, 0), punt(J.head).sub(nk));
    // in het zijaanzicht is a zijn rechterkant (vooraan), in het vooraanzicht staat a links op de tekening
    // ligt hij op zijn zij met zijn hoofd rechts, dan is links onder
    const om = voor && op.x > 0.5;
    for (const [k, b, a] of [[om ? 'L' : 'R', J.la, J.aa], [om ? 'R' : 'L', J.lb, J.ab]]) {
      const [r0, m0, e0, t0] = [punt(b.root), punt(b.mid), punt(b.end), punt(b.toe)];
      const q1_ = richt(`dij${k}`, qR, rustNaar(`dij${k}`, `scheen${k}`), m0.clone().sub(r0));
      const q2_ = richt(`scheen${k}`, q1_, rustNaar(`scheen${k}`, `voet${k}`), e0.clone().sub(m0));
      const plat = t0.sub(e0);
      if (voor) plat.set(plat.x * 0.4, plat.y, Math.max(0.12, plat.length()));
      // de enkel op de tekening zit 3 punten boven de zool
      else plat.y += Math.abs(plat.z) > 0.06 ? 0.0 : 0;
      richt(`voet${k}`, q2_, new Vector3(0, 0, 1), plat);
      const s = k === 'L' ? 1 : -1;
      const [r2, m2, e2] = [punt(a.root), punt(a.mid), punt(a.end)];
      const open = new Vector3(s * (voor ? 0 : 0.05), 0, 0);
      const q3 = richt(`arm${k}`, qR, armas[k], m2.clone().sub(r2).add(open));
      richt(`onder${k}`, q3, armas[k], e2.clone().sub(m2));
    }
    groep.updateMatrixWorld(true);
    // niets mag door de vloer: we zetten het lijf op zijn laagste punt
    let laag = 9;
    const raak = (n, d, p = null) => { v1.set(...(p ?? [0, 0, 0])).applyMatrix4(bot(n).matrixWorld); groep.worldToLocal(v1); laag = Math.min(laag, v1.y - d); };
    raak('heup', 0.1); raak('borst', 0.105); raak('hoofd', 0.085, [0, 0.13, 0]);
    for (const k of ['L', 'R']) { raak(`scheen${k}`, 0.05); raak(`onder${k}`, 0.037); raak(`hand${k}`, 0.02); raak(`hand${k}`, 0.015, [0.05 * (k === 'L' ? 1 : -1), -0.09, 0]); raak(`voet${k}`, 0, [0, -0.092, -0.07]); raak(`teen${k}`, 0, [0, -0.03, 0.06]); }
    return laag;
  }
  return { groep, gewrichten, bot, materialen: S, weg() { skelet.dispose(); for (const m of Object.values(S)) m.dispose(); } };
}
