// Weken op rij, medailles en records. Alles wordt telkens uitgerekend uit je loopjes en nergens apart bewaard:
// pas je een loop aan of wis je ze, dan klopt het vanzelf. Rust en ziek zijn kosten je niets.
import { maandag, plus } from './datum.js';
import { DOELEN } from './schema.js';

export const MEDAILLES = [1, 4, 8, 12, 26, 52];

/** Moest je volgens de app rusten? Bij enkel verkouden zijn niet. */
const rustte = (c) => (c.gevoel === 'ziek' && Boolean(c.ziek) && c.ziek !== 'verkouden') || (c.gevoel === 'pijn' && Boolean(c.bot || c.plek === 'borst'));

/** De maandagen van weken die je reeks niet breken: je was ziek of moest eerst naar een arts. */
export function pauzeWeken(staat, dag) {
  const uit = new Set(Object.entries(staat.checks).filter(([d, c]) => d <= dag && rustte(c)).map(([d]) => maandag(d)));
  const lang = [...(staat.pauzes ?? []), ...(staat.vlag ? [{ van: staat.vlag.sinds, tot: dag }] : [])];
  for (const p of lang) for (let w = maandag(p.van); w <= p.tot && w <= dag; w = plus(w, 7)) uit.add(w);
  return uit;
}

/** Weken op rij met minstens één loop, van maandag tot zondag. De week van vandaag breekt nog niets. */
export function weekreeks(staat, dag) {
  const nu = maandag(dag);
  const gelopen = new Set(staat.runs.filter((r) => r.datum <= dag).map((r) => maandag(r.datum)));
  const pauze = pauzeWeken(staat, dag);
  if (!gelopen.size) return { nu: 0, langste: 0, dezeWeek: false, pauze: pauze.has(nu) };
  let [n, langste] = [0, 0];
  for (let w = [...gelopen].sort()[0]; w <= nu; w = plus(w, 7)) {
    if (gelopen.has(w)) langste = Math.max(langste, ++n);
    else if (!pauze.has(w) && w !== nu) n = 0;
  }
  return { nu: n, langste, dezeWeek: gelopen.has(nu), pauze: pauze.has(nu) && !gelopen.has(nu) };
}
/** Medailles hangen aan je langste reeks: wat je haalde, hou je. nog: hoeveel weken tot de volgende. */
export function medailles(r) {
  const volgende = MEDAILLES.find((m) => m > r.langste) ?? null;
  return { behaald: MEDAILLES.filter((m) => m <= r.langste), volgende, nog: volgende === null ? null : volgende - r.nu };
}

// ---- records ----
export const AFSTANDEN = [['5', '5 km'], ['10', '10 km'], ['21', 'Halve marathon'], ['42', 'Marathon']].map(([id, naam]) => ({ id, naam, m: DOELEN[id].m }));
// Een horloge meet soms iets te kort. Een loop tot 5% langer rekenen we om naar de afstand zelf.
const [TEKORT, TELANG, SNELST] = [0.99, 1.05, 150];

/** Je snelste tijd over een afstand in deze loop, in seconden, of null. */
export function tijdOver(r, m) {
  if (r.band) return null; // een loopband meet anders, dus dat vergelijken we niet
  const tijden = [];
  if (r.m >= m * TEKORT && r.m <= m * TELANG) tijden.push((r.sec / r.m) * m);
  // Met een bestand van je horloge telt ook je snelste stuk binnen een langere loop. Bij intervallen niet:
  // daar staat je klok soms stil terwijl je rust, en dan zou je tijd te mooi zijn.
  if (r.km?.length && !['interval', 'heuvel', 'loopwandel'].includes(r.soort)) {
    const [heel, rest] = [Math.floor(m / 1000), (m % 1000) / 1000];
    for (let i = 0; i + heel + (rest ? 1 : 0) <= r.km.length; i++) tijden.push(r.km.slice(i, i + heel).reduce((a, b) => a + b, 0) + (rest ? r.km[i + heel] * rest : 0));
  }
  const goed = tijden.filter((t) => t / (m / 1000) >= SNELST);
  return goed.length ? Math.round(Math.min(...goed)) : null;
}

export function records(runs, dag) {
  const op = runs.filter((r) => r.datum <= dag).sort((a, b) => a.datum.localeCompare(b.datum));
  const tijden = AFSTANDEN.flatMap((a) => {
    let best = null;
    for (const r of op) { const sec = tijdOver(r, a.m); if (sec !== null && (!best || sec < best.sec)) best = { ...a, sec, datum: r.datum, run: r.id }; }
    return best ? [best] : [];
  });
  let langste = null;
  for (const r of op) if (!langste || r.m > langste.m) langste = { m: r.m, datum: r.datum, run: r.id };
  const meeste = (sleutel) => {
    const per = new Map();
    for (const r of op) per.set(sleutel(r.datum), (per.get(sleutel(r.datum)) ?? 0) + r.m);
    let best = null;
    for (const [van, m] of per) if (!best || m > best.m) best = { van, m };
    return best;
  };
  return { tijden, langste, week: meeste(maandag), maand: meeste((d) => `${d.slice(0, 7)}-01`) };
}

/** Wat deze loop je opleverde, in één zin, of null. Een eerste tijd op een afstand noemen we geen verbetering. */
export function nieuws(voor, na, dag, tijd) {
  const [a, b] = [weekreeks(voor, dag), weekreeks(na, dag)];
  const medaille = MEDAILLES.findLast((m) => m > a.langste && m <= b.langste);
  const [ra, rb] = [records(voor.runs, dag), records(na.runs, dag)];
  const sneller = rb.tijden.findLast((t) => { const o = ra.tijden.find((x) => x.id === t.id); return o && t.sec < o.sec; });
  if (sneller) return `Nieuw record: ${sneller.naam.toLowerCase()} in ${tijd(sneller.sec)}.`;
  if (medaille) return medaille === 1 ? 'Je eerste medaille: een week met een loop erin.' : `Medaille: ${medaille} weken op rij.`;
  if (ra.langste && rb.langste.m > ra.langste.m && voor.runs.length >= 3) return 'Dit is je langste loop tot nu.';
  return null;
}
