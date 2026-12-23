// Maakt een schema: van vandaag tot je doel, week per week. Alles hier is gewone rekenkunde:
// dezelfde invoer geeft altijd hetzelfde schema. Welke keuzes op onderzoek steunen en welke
// van coaches of van onszelf komen, staat bij elk getal en in js/weten.js.
import { dagenTussen, maandag, plus, weekdag } from './datum.js';
import { tempos, midden } from './tempo.js';
import * as T from './training.js';

/**
 * m: afstand, weken: gewone lengte, minWeken: korter maken we niet,
 * lang: [km, minuten] hoe ver of hoe lang je langste loop hoogstens wordt (het kleinste telt),
 * genoeg: [km, minuten] vanaf waar we een schema "haalbaar" noemen,
 * week: km per week in de zwaarste week bij 2, 3, 4, 5 en 6 loopdagen, uren: meer tijd per week plannen we niet,
 * afbouw: volume van de laatste weken tegenover de zwaarste week.
 * Lengtes, uren en km zijn wat coaches vaak gebruiken. Afbouwen tot ongeveer de helft komt uit onderzoek (Wang, 2023).
 */
export const DOELEN = {
  start: { naam: 'Beginnen met lopen', uitleg: '30 minuten lopen zonder stoppen', m: 0, weken: 10, minWeken: 10 },
  5: { naam: '5 km', m: 5000, weken: 8, minWeken: 4, lang: [12, 80], genoeg: [5, 40], week: [16, 25, 32, 42, 50], uren: 4.5, afbouw: [0.55] },
  10: { naam: '10 km', m: 10000, weken: 10, minWeken: 5, lang: [16, 105], genoeg: [8, 60], week: [22, 32, 40, 50, 60], uren: 5.5, afbouw: [0.55] },
  21: { naam: 'Halve marathon', m: 21097, weken: 12, minWeken: 7, lang: [21, 140], genoeg: [16, 110], week: [30, 40, 50, 62, 72], uren: 7, afbouw: [0.75, 0.5] },
  42: { naam: 'Marathon', m: 42195, weken: 16, minWeken: 10, lang: [33, 195], genoeg: [28, 170], week: [40, 50, 62, 75, 88], uren: 9, afbouw: [0.8, 0.6, 0.45] },
  50: { naam: '50 km', m: 50000, weken: 18, minWeken: 12, lang: [38, 270], genoeg: [30, 200], week: [42, 54, 66, 80, 92], uren: 10, afbouw: [0.8, 0.6, 0.45] },
  100: { naam: '100 km', m: 100000, weken: 26, minWeken: 16, lang: [52, 390], genoeg: [42, 290], week: [55, 68, 82, 98, 112], uren: 13, afbouw: [0.8, 0.6, 0.45] },
  fit: { naam: 'Fit blijven', uitleg: 'blijven lopen, zonder wedstrijd', m: 0, weken: 12, minWeken: 4, lang: [16, 100], genoeg: [0, 0], week: [20, 30, 40, 50, 60], uren: 5, afbouw: [] },
};

/** Hoe snel je week groeit, en om de hoeveel weken er een lichte komt. Keuze van coaches, geen bewezen grens. */
export const OPBOUW = {
  rustig: { naam: 'Rustig', ritme: '2+1', groei: 0.05, blok: 3, snelPerWeek: 1, uitleg: '2+1: twee weken groeit je week zo’n 5%, de derde is lichter.' },
  gewoon: { naam: 'Gewoon', ritme: '3+1', groei: 0.08, blok: 4, snelPerWeek: 2, uitleg: '3+1: drie weken groeit je week zo’n 8%, de vierde is lichter.' },
  stevig: { naam: 'Stevig', ritme: '3+1', groei: 0.1, blok: 4, snelPerWeek: 2, uitleg: '3+1: drie weken groeit je week zo’n 10%, de vierde is lichter.' },
  zelf: { naam: 'Zelf kiezen', uitleg: 'Kies hoeveel je week groeit en om de hoeveel weken er een lichte komt.' },
};
export const ZELF = { groei: [5, 10], weken: [2, 4], standaard: { groei: 8, weken: 3 } };
/** Hoe je opbouwt, ook als je het zelf instelde. zelf: { groei in %, weken groeien voor een lichte week } */
export function opbouwVan(p) {
  if (p.opbouw !== 'zelf') return OPBOUW[p.opbouw] ?? OPBOUW.gewoon;
  const { groei, weken } = p.zelf ?? ZELF.standaard;
  return { naam: OPBOUW.zelf.naam, ritme: `${weken}+1`, groei: groei / 100, blok: weken + 1, snelPerWeek: groei > 5 ? 2 : 1, uitleg: `${weken}+1: ${weken} weken groeit je week zo’n ${groei}%, daarna is er een lichter.` };
}

/** Een loop hoogstens 10% langer dan je langste van de voorbije 30 dagen (Frandsen, 2025). Bij korte loopjes mag een halve kilometer. */
export const LANGSTE = { deel: 0.1, minStap: 500, dagen: 30 };
export const grensLangste = (langste) => Math.max(langste * (1 + LANGSTE.deel), langste + LANGSTE.minStap);

/** Lopen en wandelen voor wie begint: [keer, minuten lopen, minuten wandelen] per training van de week. */
const START = [
  [[8, 1, 1.5], [8, 1, 1.5], [9, 1, 1.5]],
  [[7, 1.5, 1.5], [7, 1.5, 1.5], [8, 1.5, 1.5]],
  [[7, 2, 1.5], [7, 2, 1.5], [8, 2, 1.5]],
  [[6, 3, 1.5], [6, 3, 1.5], [6, 3, 1]],
  [[5, 4, 1.5], [4, 5, 2], [5, 4, 1]],
  [[4, 5, 1.5], [3, 7, 2], [4, 6, 1.5]],
  [[3, 8, 2], [3, 8, 1.5], [3, 9, 2]],
  [[2, 11, 2], [3, 9, 1.5], [2, 13, 2]],
  [[2, 13, 1.5], [2, 14, 1.5], [1, 20, 0]],
  [[2, 14, 1], [1, 24, 0], [1, 30, 0]],
];

const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const half = (m) => Math.round(m / 500) * 500; // op een halve km
const tiende = (m) => Math.floor(m / 100 + 1e-6) * 100; // op 100 m, altijd naar beneden zodat we onder de grens blijven
const afstand = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 7 - d); }; // dagen tussen twee weekdagen, de week loopt rond

/** Kiest de dagen voor zware trainingen: zo ver mogelijk van de lange loop en van elkaar. */
export function kiesZwareDagen(dagen, langeDag, aantal) {
  const vrij = dagen.filter((d) => d !== langeDag);
  if (aantal <= 0 || vrij.length === 0) return [];
  const score = (set) => { const alle = [...set, langeDag]; let laagste = 7; for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) laagste = Math.min(laagste, afstand(alle[i], alle[j])); return laagste; };
  let best = null;
  const opties = aantal === 1 ? vrij.map((d) => [d]) : vrij.flatMap((a, i) => vrij.slice(i + 1).map((b) => [a, b]));
  for (const o of opties) { const s = score(o) * 10 - Math.abs(o[0] - 1); if (!best || s > best.s) best = { s, o }; }
  // twee zware dagen naast elkaar of naast de lange loop: dan liever één
  if (aantal === 2 && (!best || best.s < 15)) return kiesZwareDagen(dagen, langeDag, 1);
  return best.o;
}

/** Dagen voor kracht: liefst een dag zonder lopen waarna geen zware loop komt, anders na een rustige loop. */
export function kiesKracht(loopdagen, zwaar, aantal, langeDag) {
  const waarde = (d) => (loopdagen.includes(d) ? (zwaar.includes(d) ? 2 : 1) : 3) - (zwaar.includes((d + 1) % 7) ? 2.5 : 0) - (d === (langeDag + 1) % 7 ? 0.5 : 0);
  const uit = [];
  for (let n = 0; n < aantal; n++) {
    const kandidaten = [0, 1, 2, 3, 4, 5, 6].filter((d) => uit.every((u) => afstand(u, d) >= 2));
    if (!kandidaten.length) break;
    uit.push(kandidaten.sort((a, b) => waarde(b) - waarde(a) || a - b)[0]);
  }
  return uit.sort((a, b) => a - b);
}

/** Welke snelle training past bij je doel en hoe ver je bent (p van 0 tot 1). n telt de snelle trainingen. */
function snelleSoort(doel, p, n) {
  if (p < 0.3) return ['heuvel', 'drempel'][n % 2];
  const lijst = {
    5: p < 0.7 ? ['interval', 'drempel'] : ['interval', 'interval', 'drempel'],
    10: ['drempel', 'interval'],
    21: p < 0.7 ? ['drempel', 'interval'] : ['drempel', 'drempel', 'interval'],
    42: p < 0.6 ? ['drempel', 'interval'] : ['marathon', 'drempel'],
    50: ['drempel', 'heuvel'], 100: ['heuvel', 'drempel'], fit: ['interval', 'drempel', 'heuvel'],
  }[doel];
  return lijst[n % lijst.length];
}

/** Hoeveel minuten hard: een klein deel van je week, met een bodem en een dak (vuistregels van Jack Daniels). */
function maakSnel(soort, p, weekMin) {
  const hard = (deel, van, tot) => klem(weekMin * deel * (0.75 + 0.35 * p), van, tot);
  if (soort === 'heuvel') return T.heuvels(klem(Math.round(hard(0.04, 4.5, 10) / 0.75), 6, 12), 45);
  if (soort === 'interval') { const sec = p < 0.35 ? 60 : p < 0.55 ? 120 : p < 0.8 ? 180 : 240; const tot = hard(0.07, 8, 24); return T.intervallen(klem(Math.round((tot * 60) / sec), sec === 60 ? 8 : 3, 12), sec); }
  if (soort === 'marathon') { const tot = hard(0.14, 20, 60); return T.tempoBlokken(tot > 45 ? 3 : 2, Math.round((tot * 60) / (tot > 45 ? 3 : 2) / 300) * 300, 'marathon'); }
  const tot = hard(0.09, 10, 32); // drempel
  if (p > 0.75 && tot >= 18) return T.tempoBlokken(1, Math.round(Math.min(tot, 25) / 5) * 300);
  const stuk = p < 0.4 ? 5 : p < 0.65 ? 8 : 10;
  return T.tempoBlokken(Math.max(2, Math.round(tot / stuk)), stuk * 60);
}

export const WAAROM = {
  rustig: 'Rustige kilometers zijn de basis. Je wordt fitter zonder dat je er dagen van moet bekomen.',
  strides: 'Korte versnellingen leren je soepel en snel lopen, met weinig extra belasting.',
  loopwandel: 'Door te wandelen tussendoor hou je het langer vol en wennen je benen rustig aan het lopen.',
  lang: 'Je lange loop leert je lichaam lang doorgaan. Het tempo is bijzaak, de tijd op je benen telt.',
  heuvel: 'Bergop word je sterker, met minder klappen dan bij snel lopen op het vlakke.',
  drempel: 'Je leert een stevig tempo langer volhouden.',
  marathon: 'Je went aan het tempo van je marathon.',
  interval: 'Korte harde stukken maken je motor groter.',
  test: 'Hiermee weten we hoe snel je nu bent. Daarna kloppen je tempo’s beter.',
  wedstrijd: 'Hier deed je het voor. Begin rustiger dan je wil.',
};

let teller = 0;
let zout = ''; // zodat een nieuw schema nooit dezelfde id's heeft als een oud
function sessie(datum, soort, stappen, vorm, extra = {}) {
  const s = T.schat(stappen, vorm);
  return { id: `${datum}-${soort}-${(teller++).toString(36)}${zout}`, datum, soort, titel: T.SOORT[soort].naam, stappen, m: Math.round(s.m / 100) * 100, sec: s.sec, waarom: WAAROM[soort], ...extra };
}

/** Hoe zwaar elke week wordt, nog zonder trainingen. Meters. */
export function weekPad(p, N) {
  const D = DOELEN[p.doel];
  const stijl = opbouwVan(p);
  const dagen = p.dagen.length;
  const rustig = midden(tempos(p.vorm).rustig); // sec per km
  const inTijd = (min) => (min * 60 * 1000) / rustig;
  let maxLang = Math.min(D.lang[0] * 1000, inTijd(D.lang[1]));
  const genoeg = Math.min(D.genoeg[0] * 1000, inTijd(D.genoeg[1]));
  const W0 = Math.max(p.km * 1000, 4000);
  const L0 = Math.max(Math.min(p.langste * 1000, W0), 2000);
  // je eigen langste loop zolang die nog binnen de 30 dagen valt. Bij een nieuw schema weten we niet welke dag dat was.
  const eigen = (i) => (p.perWeek ? Math.min((p.perWeek[i] ?? 0) * 1000, W0) : i < 4 ? L0 : 0);
  // loop je nu al verder dan dit doel vraagt, dan hoef je niet plots veel korter
  maxLang = Math.max(maxLang, Math.min(L0, maxLang * 1.25));
  const deel = Math.max({ 2: 0.62, 3: 0.5, 4: 0.42, 5: 0.38, 6: 0.35 }[dagen] + (D.m > 30000 ? 0.08 : 0), L0 / W0);
  // loop je nu al meer dan onze zwaarste week, dan blijf je daar ongeveer
  let maxWeek = Math.min(D.week[dagen - 2] * 1000, inTijd(D.uren * 60));
  maxWeek = Math.max(maxWeek, W0 * (p.doel === 'fit' ? 1 : 1.05));
  if (p.doel === 'fit') maxWeek = Math.min(maxWeek, W0 * 1.3);
  const A = Math.min(D.afbouw.length, N); // de laatste week is altijd de wedstrijdweek
  const B = N - A;
  const g = p.gedaan ?? 0; // weken die je al trainde voor dit schema herrekend werd
  const uit = [];
  let [W, langsteOoit] = [W0, L0];
  for (let i = 0; i < B; i++) {
    const licht = i === 0 ? Boolean(p.eersteLicht) : (i + 1 + g) % stijl.blok === 0 && i < B - 1 && uit[i - 1].fase !== 'licht';
    if (licht) { uit.push({ fase: 'licht', m: W * 0.75, lang: tiende((uit.at(-1)?.lang ?? L0) * 0.7) }); continue; }
    if (uit.some((w) => w.fase === 'opbouw')) W = Math.min(maxWeek, W * (1 + stijl.groei));
    // de langste van de voorbije 30 dagen: de vorige 4 weken, en je eigen langste zolang die nog telt
    const vorige = Math.max(...uit.slice(-4).map((w) => w.lang), eigen(i), 2000);
    let lang = i === 0 ? Math.min(L0, maxLang) : Math.min(maxLang, grensLangste(vorige), Math.max(W * deel, langsteOoit * 0.9));
    // groeit je lange loop niet meer, dan om de week een kortere
    const vorigeWeek = uit.at(-1);
    if (i > 0 && lang > 14000 && vorigeWeek.fase === 'opbouw' && lang <= vorigeWeek.lang * 1.02) lang *= 0.75;
    langsteOoit = Math.max(langsteOoit, lang);
    uit.push({ fase: 'opbouw', m: Math.max(W, lang * 1.25), lang: tiende(lang) });
  }
  const top = Math.max(W0, ...uit.map((w) => w.m));
  const topLang = Math.max(L0, ...uit.map((w) => w.lang));
  D.afbouw.slice(D.afbouw.length - A).forEach((f, i) => uit.push({ fase: i === A - 1 ? 'wedstrijd' : 'afbouw', m: top * f, lang: tiende(Math.min(topLang, maxLang) * (f - 0.1)) }));
  return { weken: uit, genoeg, topLang, haalbaar: p.doel === 'fit' ? 'goed' : topLang >= genoeg * 0.97 ? 'goed' : topLang >= genoeg * 0.75 ? 'krap' : 'te vroeg' };
}

/** Het kortste schema waarin je langste loop lang genoeg wordt. */
export function aanbevolenWeken(p) {
  const D = DOELEN[p.doel];
  if (p.doel === 'start' || p.doel === 'fit') return D.weken;
  for (let n = D.minWeken; n <= 52; n++) if (weekPad(p, n).haalbaar === 'goed') return Math.max(n, D.weken);
  return 52;
}
/** Zonder lange opbouw: vanaf hoeveel weken het haalbaar is. */
export function minstensWeken(p) {
  const D = DOELEN[p.doel];
  if (p.doel === 'start' || p.doel === 'fit') return D.minWeken;
  for (let n = D.minWeken; n <= 52; n++) if (weekPad(p, n).haalbaar === 'goed') return n;
  return 52;
}

/**
 * p: { doel, vorm, geschat, km, langste, dagen: [0-6], langeDag, kracht: 0-2, opbouw, ervaren, start, datum? }
 * Geeft { start, eind, weken, haalbaar, ... }
 */
export function maakSchema(p) {
  teller = 0;
  zout = p.start.slice(5).replace('-', '');
  if (p.doel === 'start') return startSchema(p);
  const D = DOELEN[p.doel];
  const ma0 = maandag(p.start);
  const heeftRace = Boolean(p.datum) && D.m > 0;
  const N = heeftRace ? Math.max(1, dagenTussen(ma0, maandag(p.datum)) / 7 + 1) : p.weken ?? aanbevolenWeken(p);
  const race = D.m > 0 ? p.datum ?? plus(ma0, N * 7 - 7 + Math.max(...p.dagen, p.langeDag)) : null;
  // een wedstrijd op maandag of dinsdag: dan is de week ervoor al de wedstrijdweek
  const vroeg = race && weekdag(race) <= 1 && N > 1 ? 1 : 0;
  const pad = weekPad(p, N - vroeg);
  if (vroeg) pad.weken.push({ ...pad.weken.at(-1) });
  const g = p.gedaan ?? 0;
  const rustig = midden(tempos(p.vorm).rustig);
  const B = pad.weken.filter((w) => w.fase === 'opbouw' || w.fase === 'licht').length;
  const stijl = opbouwVan(p);
  let nSnel = 0;
  let getest = !p.geschat || N < 8 || D.m > 42195 || p.doel === 'fit';
  const gemaakt = []; // meters per week, om grote sprongen te vermijden
  const weken = pad.weken.map((w, i) => {
    const ma = plus(ma0, i * 7);
    const prog = B + g > 1 ? klem((i + g) / (B + g - 1), 0, 1) : 1;
    const weekMin = (w.m / 1000) * rustig / 60;
    // te weinig kilometers voor al je dagen: dan eerst minder dagen, zodat een loop de moeite blijft
    const maxDagen = klem(Math.floor(w.m / 2600), 2, p.dagen.length);
    let dagen = p.dagen;
    if (maxDagen < p.dagen.length) dagen = spreid(p.dagen, p.langeDag, maxDagen);
    // nieuw met snel werk: eerst 4 weken rustig, en geen eerste keer vlak voor je wedstrijd
    const wennen = p.ervaren || (i + g >= 4 && (nSnel > 0 || g > 6 || i <= B - 3));
    const magSnel = w.fase !== 'licht' && wennen && w.m >= 14000 && (dagen.length >= 3 || w.m >= 20000);
    let aantalSnel = !magSnel ? 0 : dagen.length >= 5 && stijl.snelPerWeek > 1 && w.m >= 38000 && prog > 0.3 ? 2 : 1;
    if (w.fase === 'wedstrijd') aantalSnel = 0;
    if (w.fase === 'afbouw') aantalSnel = Math.min(aantalSnel, 1);
    const doeTest = !getest && w.fase === 'licht' && i + g >= (p.ervaren ? 2 : 6) && w.m >= 12000;
    if (doeTest) getest = true;
    const zwaar = kiesZwareDagen(dagen, p.langeDag, doeTest ? 1 : aantalSnel);
    const week = (z, m = w.m) => gewoneWeek(p, { ...w, m }, { ma, dagen, zwaar: z, prog, weekMin, doeTest, i, volgendeSnel: () => nSnel++ });
    const som = (l) => l.reduce((a, s) => a + s.m, 0);
    let sessies = w.fase === 'wedstrijd' ? raceWeek(p, w, ma, race) : week(zwaar);
    // springt je week door een snelle training te ver omhoog, dan wordt het een rustige week
    const eerder = Math.max(p.km * 1000, ...gemaakt.slice(-4));
    if (w.fase === 'opbouw' && som(sessies) > Math.max(eerder * 1.22, eerder + 3400, 9000)) sessies = week([], Math.min(w.m, Math.max(eerder * 1.18, eerder + 2000)));
    gemaakt.push(w.fase === 'wedstrijd' ? 0 : som(sessies));
    const krachtOp = w.fase === 'wedstrijd' ? [] : kiesKracht(dagen, [...zwaar, p.langeDag], w.fase === 'afbouw' ? Math.min(1, p.kracht) : p.kracht, p.langeDag);
    // de laatste 4 dagen voor je wedstrijd: niets zwaars meer
    if (race) sessies = sessies.map((s) => { const n = dagenTussen(s.datum, race); return n >= 1 && n <= 4 && (s.soort === 'lang' || T.isSnel(s.soort) || s.m > 8000) ? sessie(s.datum, 'rustig', T.rustigeLoop(klem(half(s.m * 0.55), 2500, 8000)), p.vorm) : s; });
    const lopen = sessies.filter((s) => s.datum >= p.start && (!race || s.datum <= race) && !(race && s.soort !== 'wedstrijd' && dagenTussen(s.datum, race) === 1)).sort((a, b) => a.datum.localeCompare(b.datum));
    return {
      nr: i + 1, ma, fase: w.fase, m: lopen.filter((s) => s.soort !== 'wedstrijd').reduce((a, s) => a + s.m, 0), sessies: lopen,
      kracht: krachtOp.map((d) => plus(ma, d)).filter((d) => d >= p.start && (!race || dagenTussen(d, race) >= 2)),
    };
  });
  return { doel: p.doel, start: p.start, eind: race ?? plus(ma0, N * 7 - 1), race, weken, haalbaar: pad.haalbaar, topLang: tiende(pad.topLang), genoeg: Math.round(pad.genoeg / 1000) * 1000 };
}

/** Houdt n dagen over, met de lange dag erbij en zo goed mogelijk verspreid. */
function spreid(dagen, langeDag, n) {
  let best = null;
  const kies = (rest, set) => {
    if (set.length === n) { let laagste = 7; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) laagste = Math.min(laagste, afstand(set[i], set[j])); if (!best || laagste > best.s) best = { s: laagste, set }; return; }
    rest.forEach((d, i) => kies(rest.slice(i + 1), [...set, d]));
  };
  kies(dagen.filter((d) => d !== langeDag), [langeDag]);
  return best.set.sort((a, b) => a - b);
}

function gewoneWeek(p, w, { ma, dagen, zwaar, prog, weekMin, doeTest, i, volgendeSnel }) {
  const uit = [];
  let over = w.m;
  const zet = (d, soort, stappen) => { const s = sessie(plus(ma, d), soort, stappen, p.vorm); uit.push(s); over -= s.m; };
  // lange loop
  const lang = Math.max(2000, w.lang);
  const ultra = p.doel === '50' || p.doel === '100';
  let stappen = T.langeLoop(lang);
  if (ultra && lang >= 12000) stappen = T.langeUltra(lang, p.vorm);
  else if (w.fase === 'opbouw' && p.ervaren && prog > 0.55 && i % 2 === 1) {
    if (p.doel === '42' && lang >= 18000) stappen = T.langeLoop(lang, { m: half(lang * 0.3), zone: 'marathon', wat: 'Marathontempo' });
    if (p.doel === '21' && lang >= 12000) stappen = T.langeLoop(lang, { m: 3000, zone: 'marathon', wat: 'Iets sneller' });
  }
  zet(p.langeDag, 'lang', stappen);
  // snel werk, nooit meer dan ongeveer een derde van de week
  for (const d of zwaar) {
    if (doeTest) { zet(d, 'test', T.test(w.lang >= 6000 ? 5000 : 3000)); continue; }
    const n = volgendeSnel();
    const soort = snelleSoort(p.doel, prog, n);
    const st = maakSnel(soort, w.fase === 'afbouw' ? 0.5 : prog, w.fase === 'afbouw' ? weekMin * 0.8 : weekMin);
    // te groot voor deze week: dan een rustige loop met versnellingen
    if (T.schat(st, p.vorm).m > Math.min(w.m * 0.38, Math.max(6000, lang * 0.9))) zet(d, 'strides', T.metVersnellingen(klem(half(over / (dagen.length - 1)) - 1000, 2500, 9000), 6));
    else zet(d, soort, st);
  }
  // de rest rustig verdelen
  let rest = dagen.filter((d) => d !== p.langeDag && !zwaar.includes(d));
  // blijft er te weinig over voor al die dagen, dan liever een dag rust dan te veel kilometers
  const plaats = klem(Math.floor(over / 2200), Math.max(0, Math.min(3, dagen.length) - 1 - zwaar.length), rest.length);
  if (plaats < rest.length) rest = rest.sort((a, b) => afstand(b, p.langeDag) - afstand(a, p.langeDag) || a - b).slice(0, plaats);
  const elk = rest.length ? klem(half(over / rest.length), Math.min(2500, lang), Math.max(Math.min(2500, lang), half(lang * 0.85))) : 0;
  const strideDag = w.fase !== 'licht' && !uit.some((s) => s.soort === 'strides') && elk >= 3000 && (p.ervaren || i + (p.gedaan ?? 0) >= 2) && (zwaar.length === 0 || (zwaar.length === 1 && dagen.length >= 4))
    ? rest.filter((d) => afstand(d, p.langeDag) >= 2 || dagen.length < 3).sort((a, b) => (afstand(b, p.langeDag) - afstand(a, p.langeDag)) || a - b)[0] ?? null : null;
  for (const d of rest) d === strideDag ? zet(d, 'strides', T.metVersnellingen(Math.max(2500, elk - 1000), prog < 0.4 ? 4 : 6)) : zet(d, 'rustig', T.rustigeLoop(elk));
  return uit;
}

function raceWeek(p, w, ma, race) {
  const D = DOELEN[p.doel];
  const elk = klem(half(Math.min(w.m / 4, w.lang * 1.2)), 2500, 8000);
  const uit = [];
  // de dag voor de wedstrijd rust je
  const voor = p.dagen.filter((d) => dagenTussen(plus(ma, d), race) >= 2).slice(-klem(Math.floor(w.m / 2000), 1, 3));
  voor.forEach((d, i) => uit.push(i === voor.length - 1 && elk >= 3000 ? sessie(plus(ma, d), 'strides', T.metVersnellingen(half(elk * 0.8), 4), p.vorm) : sessie(plus(ma, d), 'rustig', T.rustigeLoop(elk), p.vorm)));
  if (dagenTussen(ma, race) < 7) uit.push(sessie(race, 'wedstrijd', [{ wat: D.naam, zone: 'race', m: D.m }], p.vorm, { titel: D.naam }));
  return uit;
}

function startSchema(p) {
  // drie keer per week, liefst met een dag ertussen
  const drie = p.dagen.length > 3 ? spreid(p.dagen, p.langeDag, 3) : p.dagen;
  // begin je midden in de week, dan start je gewoon met de dagen die nog komen
  const ma0 = maandag(p.start);
  const eerste = drie.some((d) => plus(ma0, d) >= p.start) ? ma0 : plus(ma0, 7);
  const weken = [];
  const rij = START.flat();
  const van = klem(p.startBij ?? 0, 0, rij.length - 1);
  let k = van;
  for (let i = 0; k < rij.length; i++) {
    const ma = plus(eerste, i * 7);
    const sessies = [];
    for (const d of drie) if (k < rij.length && plus(ma, d) >= p.start) { const [keer, l, wa] = rij[k]; sessies.push(sessie(plus(ma, d), 'loopwandel', T.loopWandel(keer, l, wa), p.vorm, { stap: k })); k++; }
    const kr = kiesKracht(drie, [], Math.min(1, p.kracht)).map((d) => plus(ma, d)).filter((d) => d >= p.start);
    weken.push({ nr: i + 1, ma, fase: 'opbouw', m: sessies.reduce((a, s) => a + s.m, 0), sessies, kracht: kr });
  }
  return { doel: 'start', start: p.start, eind: weken.at(-1).sessies.at(-1).datum, race: null, weken, haalbaar: 'goed', topLang: 0, genoeg: 0 };
}

/** alle loopsessies op een rij */
export const alleSessies = (schema) => (schema ? schema.weken.flatMap((w) => w.sessies) : []);
export const weekVan = (schema, dag) => schema?.weken.find((w) => { const n = dagenTussen(w.ma, dag); return n >= 0 && n < 7; }) ?? null;
