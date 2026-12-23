// Hoe ver je staat tegenover je vrienden, zonder account en zonder server. Je stuurt elkaar een klein bestand.
// Daarin staan enkel je naam, je haas en per loop de dag, de afstand, de tijd, je snelste tijden en of het op de loopband was.
// Nooit pijn, ziek zijn, hartslag, notities, je schema of je reeks weken: aan een pauze zou je zien dat iemand ziek is.
import { isDag, maandag, plus } from './datum.js';
import { AFSTANDEN, tijdOver } from './reeks.js';
import { manSchoon, wezen } from './mannetje.js';

export const VRIEND = { soort: 'haas-vriend', dagen: 400, naam: 20, vrienden: 30, tekens: 400000 };
/** Een loop zoals de vergelijking hem nodig heeft: { d, m, s, t: { '5': sec, ... } } */
export function kortLoop(r) {
  const t = Object.fromEntries(AFSTANDEN.map((a) => [a.id, tijdOver(r, a.m)]).filter(([, x]) => x !== null));
  return { d: r.datum, m: Math.round(r.m), s: Math.round(r.sec), ...(Object.keys(t).length ? { t } : {}), ...(r.band ? { b: 1 } : {}) };
}
// ---- hoe ver sta je ----
export const SOORTEN = [['week', 'Deze week'], ['maand', 'Deze maand'], ['langste', 'Langste loop'], ...AFSTANDEN.map((a) => [a.id, a.naam])];
const JAAR = 365;
/** Het getal van één loper: meters, of seconden bij een vaste afstand. null: hier is niets over te zeggen. */
export function waarde(l, soort, dag) {
  if (soort === 'week' || soort === 'maand') {
    const van = soort === 'week' ? maandag(dag) : `${dag.slice(0, 7)}-01`;
    // van een vriend met een ouder bestand weten we het niet, dus zeggen we ook niet dat hij 0 km liep
    if (l.op && l.op < van) return null;
    return { getal: l.loopjes.filter((x) => x.d >= van && x.d <= dag).reduce((a, x) => a + x.m, 0), loop: null };
  }
  let b = null;
  for (const x of l.loopjes) {
    if (x.d > dag || x.d < plus(dag, -JAAR)) continue;
    if (soort === 'langste') { if (!b || x.m > b.getal) b = { getal: x.m, loop: x }; } else { const t = x.b ? undefined : x.t?.[soort]; if (t && (!b || t < b.getal)) b = { getal: t, loop: x }; }
  }
  return b;
}
/**
 * Zet lopers op afstand. Bij een tijd: hoe ver iedereen is op het moment dat de snelste aankomt.
 * Geeft { rij: [{ id, getal, loop, ver, plaats }], zonder: [id], begin, eind }, van voor naar achter. ver, begin en eind in meter.
 */
export function vergelijk(lopers, soort, dag) {
  const afstand = AFSTANDEN.find((a) => a.id === soort);
  const rij = [];
  const zonder = [];
  for (const l of lopers) { const w = waarde(l, soort, l.dag ?? dag); if (w) rij.push({ id: l.id, ...w }); else zonder.push(l.id); }
  const snelst = afstand ? Math.min(...rij.map((x) => x.getal)) : 0;
  for (const x of rij) x.ver = afstand ? (afstand.m * snelst) / x.getal : x.getal;
  rij.sort((a, b) => b.ver - a.ver || (a.id === 'ik' ? -1 : b.id === 'ik' ? 1 : 0));
  rij.forEach((x, i) => { x.plaats = i && rij[i - 1].getal === x.getal ? rij[i - 1].plaats : i + 1; });
  const [hoog, laag] = [rij[0]?.ver ?? 0, rij.at(-1)?.ver ?? 0];
  // liggen ze ver uit elkaar, dan start de meetlat op 0. Anders zoomen we in, zodat je het verschil ziet.
  const begin = laag < hoog * 0.5 ? 0 : hoog - Math.max((hoog - laag) * 1.5, hoog * 0.04);
  return { rij, zonder, begin, eind: hoog || 1000 };
}
/** Een paar ronde getallen tussen begin en eind, voor de strepen op de grond. */
export function strepen(begin, eind) {
  const ruim = eind - begin;
  const stap = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000].find((s) => ruim / s <= 4.2) ?? 1000000;
  const uit = [];
  for (let v = Math.ceil(begin / stap - 1e-9) * stap; v <= eind + 1e-6; v += stap) uit.push(v);
  return uit;
}
/** Bij veel vrienden tonen we er hoogstens 5: de eerste, wie vlak bij jou staat, en de laatste. */
export function inBeeld(rij, max = 5) {
  if (rij.length <= max) return rij;
  const ik = Math.max(0, rij.findIndex((x) => x.id === 'ik'));
  const kies = new Set([ik, 0, ik - 1, ik + 1, rij.length - 1].filter((i) => i >= 0 && i < rij.length));
  for (let i = 0; kies.size < max; i++) kies.add(i);
  return [...kies].slice(0, max).sort((a, b) => a - b).map((i) => rij[i]);
}

// ---- het bestand voor een vriend ----
export const nieuwId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, '0')).join('');
const netNaam = (x) => (typeof x === 'string' ? x.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, VRIEND.naam).trim() : '');
export const naamSchoon = netNaam;
export const mijnLoopjes = (staat, dag) => staat.runs.filter((r) => r.datum <= dag && r.datum >= plus(dag, -VRIEND.dagen)).map(kortLoop).sort((a, b) => a.d.localeCompare(b.d));
export const alsVriend = (staat, dag) => JSON.stringify({ app: VRIEND.soort, versie: 1, op: dag, id: staat.ik.id, naam: staat.ik.naam, man: wezen(staat), loopjes: mijnLoopjes(staat, dag) });

const geheel = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
function loopSchoon(l) {
  if (l === null || typeof l !== 'object' || !isDag(l.d) || !geheel(l.m, 100, 500000) || !geheel(l.s, 10, 400000)) return null;
  const per = l.s / (l.m / 1000);
  if (per < 150 || per > 1500) return null;
  const t = Object.fromEntries(AFSTANDEN.filter((a) => l.t && typeof l.t === 'object' && geheel(l.t[a.id], (a.m / 1000) * 150, 400000) && l.m >= a.m * 0.98).map((a) => [a.id, l.t[a.id]]));
  return { d: l.d, m: l.m, s: l.s, ...(Object.keys(t).length ? { t } : {}), ...(l.b ? { b: 1 } : {}) };
}
/** Vertrouw nooit wat van iemand anders komt: alles wordt nagekeken. */
export function vriendSchoon(x) {
  if (x === null || typeof x !== 'object' || typeof x.id !== 'string' || !/^[0-9a-f]{16}$/.test(x.id) || !Array.isArray(x.loopjes)) return null;
  const naam = netNaam(x.naam);
  if (!naam || !isDag(x.op)) return null;
  return { id: x.id, naam, op: x.op, man: manSchoon(x.man), loopjes: x.loopjes.slice(0, 1500).map(loopSchoon).filter((l) => l && l.d <= x.op) };
}
/** De vriend uit een bestand, of null. */
export function leesVriend(tekst, dag) {
  if (typeof tekst !== 'string' || tekst.length > VRIEND.tekens) return null;
  try { const x = JSON.parse(tekst); if (x?.app !== VRIEND.soort || x.versie !== 1) return null;
    // staat de datum op die gsm te ver, dan tellen we tot vandaag. Anders lijkt elk later bestand ouder.
    return vriendSchoon(isDag(x.op) && x.op > dag ? { ...x, op: dag } : x); } catch { return null; }
}
export const ikSchoon = (x) => { const naam = netNaam(x?.naam); return naam && typeof x.id === 'string' && /^[0-9a-f]{16}$/.test(x.id) ? { id: x.id, naam } : null; };
/** Zet een vriend erbij of werk hem bij. Geeft 'nieuw', 'bij', 'oud', 'zelf' of 'vol'. */
export function voegToe(staat, v) {
  if (staat.ik?.id === v.id) return 'zelf';
  const er = staat.vrienden.find((x) => x.id === v.id);
  if (er && er.op > v.op) return 'oud';
  if (!er && staat.vrienden.length >= VRIEND.vrienden) return 'vol';
  staat.gewist = (staat.gewist ?? []).filter((x) => x !== v.id);
  staat.vrienden = er ? staat.vrienden.map((x) => (x.id === v.id ? v : x)) : [...staat.vrienden, v];
  return er ? 'bij' : 'nieuw';
}
