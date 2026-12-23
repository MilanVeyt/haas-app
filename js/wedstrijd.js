// Je plan voor de wedstrijd: wanneer je waar bent, wat je eet en wat je meeneemt.
import { DOELEN } from './schema.js';
import { voorspelling } from './tempo.js';

/** Om de hoeveel km we een doorkomst tonen. */
const STAP = { 5: 1, 10: 2, 21: 5, 42: 5, 50: 5, 100: 10 };
const ULTRA = ['50', '100'];
export const isUltra = (doel) => ULTRA.includes(String(doel));
/** gram koolhydraten per uur bij ultra's, zie eet-kh-uur in js/weten.js */
export const ETEN = [30, 40, 50];
export const PAKLIJST = {
  altijd: { nummer: 'Rugnummer en speldjes', schoenen: 'Schoenen waar je al in trainde', kleren: 'Kleren die je al droeg, ook je sokken', drinken: 'Water en ontbijt voor de start', warm: 'Iets warms voor erna', gsm: 'Gsm, opgeladen' },
  lang: { eten: 'Eten dat je al uitprobeerde', vet: 'Vaseline tegen schuren', pleister: 'Blarenpleisters', lamp: 'Hoofdlamp en batterijen, als je in het donker loopt', laag: 'Een extra laag en droge sokken', geld: 'Wat geld en je identiteitskaart' },
};
export const paklijst = (doel) => ({ ...PAKLIJST.altijd, ...(isUltra(doel) ? PAKLIJST.lang : {}) });

/** plan: { start: '10:00', tijd: sec, pauze: min, trager: % }. trager: hoeveel trager je tweede helft gaat. */
export function doorkomsten(doel, { start, tijd, pauze = 0, trager = 0 }) {
  const M = DOELEN[doel].m;
  const lopen = tijd - pauze * 60;
  if (!(lopen > 0)) return null;
  const helft = M / 2;
  const t1 = lopen / (helft + helft * (1 + trager / 100)); // sec per meter in de eerste helft
  const t2 = t1 * (1 + trager / 100);
  const op = (m) => (m <= helft ? m * t1 : helft * t1 + (m - helft) * t2) + pauze * 60 * (m / M);
  const [u, min] = start.split(':').map(Number);
  const rij = [];
  for (let k = STAP[doel]; k * 1000 < M; k += STAP[doel]) rij.push(k * 1000);
  if (rij.length && M - rij.at(-1) < 1000 * STAP[doel] * 0.15) rij.pop();
  return { tempo: [t1 * 1000, t2 * 1000], rij: [...rij, M].map((m) => ({ m, sec: op(m), uur: klokUur(u * 3600 + min * 60 + op(m)), aankomst: m === M })) };
}
/** "14:05", ook na middernacht */
export const klokUur = (sec) => { const m = Math.round(sec / 60) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
/** Een tijd om mee te beginnen, of null als we er niets zinnigs over kunnen zeggen. */
export const voorzet = (staat, doel) => { const v = voorspelling(staat.vorm, DOELEN[doel].m, staat.geschat); return v ? Math.round((v[0] + v[1]) / 2 / 60) * 60 : null; };
const getal = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
export const wedstrijdSchoon = (x) => (x !== null && typeof x === 'object' && !Array.isArray(x) ? {
  start: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.start) ? x.start : '10:00', tijd: getal(x.tijd, 600, 200000) ? x.tijd : null, pauze: getal(x.pauze, 0, 600) ? x.pauze : 0,
  trager: getal(x.trager, 0, 30) ? x.trager : 0, eten: ETEN.includes(x.eten) ? x.eten : ETEN[0], pak: (Array.isArray(x.pak) ? x.pak : []).filter((k) => Object.hasOwn({ ...PAKLIJST.altijd, ...PAKLIJST.lang }, String(k))),
} : null);
