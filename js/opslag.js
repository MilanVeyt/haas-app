// Alles blijft op het toestel van de loper, in localStorage. Er gaat niets naar een server.
import { isDag } from './datum.js';
import { DOELEN, OPBOUW, ZELF } from './schema.js';
import { SOORT, ZONE } from './training.js';
import { VRIEND, ikSchoon, vriendSchoon } from './klassement.js';
import { wedstrijdSchoon } from './wedstrijd.js';
import { STANDAARD, VORMEN, manSchoon } from './mannetje.js';

const PLEK = 'haas-loopapp';
export const leeg = () => ({ versie: 1, profiel: null, vorm: null, geschat: true, schema: null, runs: [], checks: {}, kracht: {}, nee: {}, vlag: null, pauzes: [], ik: null, vrienden: [], wedstrijd: null, herplandOp: null, vormVan: null, actief: null, geluid: true, gps: false, laatsteBackup: null, gewist: [], man: { ...STANDAARD }, prestige: [], gezien: 0 });

export function laad() {
  try { const t = localStorage.getItem(PLEK); laatste = t; return t ? schoon(JSON.parse(t)) ?? leeg() : leeg(); } catch { return leeg(); }
}
/** Voegt samen wat in een ander tabblad werd ingegeven, zodat er geen loop verdwijnt. */
export function voegSamen(mijn, ander) {
  const ken = new Set([...mijn.runs.map((r) => r.id), ...(mijn.gewist ?? [])]);
  const weg = new Set(ander.gewist ?? []);
  mijn.runs = [...mijn.runs.filter((r) => !weg.has(r.id)), ...ander.runs.filter((r) => !ken.has(r.id))];
  mijn.gewist = [...new Set([...(mijn.gewist ?? []), ...(ander.gewist ?? [])])].slice(-200);
  mijn.checks = { ...ander.checks, ...mijn.checks };
  mijn.kracht = { ...ander.kracht, ...mijn.kracht };
  // ook je pauzes en je vrienden blijven staan
  mijn.pauzes = [...(mijn.pauzes ?? []), ...(ander.pauzes ?? []).filter((p) => !(mijn.pauzes ?? []).some((q) => q.van === p.van && q.tot === p.tot))];
  const vrienden = new Set([...(mijn.vrienden ?? []).map((v) => v.id), ...mijn.gewist]);
  mijn.vrienden = [...(mijn.vrienden ?? []).filter((v) => !weg.has(v.id)), ...(ander.vrienden ?? []).filter((v) => !vrienden.has(v.id))];
}
let laatste = null; // zo stond het toen dit tabblad het laatst las of schreef
/** true als het gelukt is */
export function bewaar(staat) {
  try {
    const nu = localStorage.getItem(PLEK);
    if (nu !== null && nu !== laatste) { const ander = schoon(JSON.parse(nu)); if (ander) voegSamen(staat, ander); }
    const inhoud = JSON.stringify(staat);
    localStorage.setItem(PLEK, inhoud);
    laatste = inhoud;
    return true;
  } catch { return false; }
}
export function wis() { laatste = null; try { localStorage.removeItem(PLEK); localStorage.removeItem('haas-portret'); } catch { /* al leeg */ } }

export const alsBackup = (staat) => JSON.stringify({ app: 'haas', gemaakt: new Date().toISOString(), staat: { ...staat, actief: null } });
export function uitBackup(tekst) {
  try { const x = JSON.parse(tekst); return x?.app === 'haas' ? schoon(x.staat) : null; } catch { return null; }
}

// ---- nakijken wat binnenkomt ----
const getal = (x, a, b) => (typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b ? x : null);
const tekst = (x, n = 200) => (typeof x === 'string' ? x.slice(0, n) : '');
const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
/** staat k echt in o, en niet enkel in elk object (zoals 'constructor')? */
const kent = (o, k) => (typeof k === 'string' || typeof k === 'number') && Object.hasOwn(o, k);
const lijst = (x) => (Array.isArray(x) ? x : []);

const zelfSchoon = (z) => (object(z) && Number.isInteger(z.groei) && getal(z.groei, ...ZELF.groei) && Number.isInteger(z.weken) && getal(z.weken, ...ZELF.weken) ? { groei: z.groei, weken: z.weken } : { ...ZELF.standaard });
function profielSchoon(p) {
  if (!object(p) || !kent(DOELEN, p.doel)) return null;
  const dagen = [...new Set(lijst(p.dagen).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  if (dagen.length < 2 || dagen.length > 6) return null;
  return {
    doel: String(p.doel), dagen, langeDag: dagen.includes(p.langeDag) ? p.langeDag : dagen.at(-1), km: getal(p.km, 0, 300) ?? 0, langste: getal(p.langste, 0, 200) ?? 0,
    kracht: getal(p.kracht, 0, 2) ?? 0, opbouw: kent(OPBOUW, p.opbouw) ? p.opbouw : 'gewoon', ...(p.opbouw === 'zelf' ? { zelf: zelfSchoon(p.zelf) } : {}), ervaren: Boolean(p.ervaren), vast: Boolean(p.vast), sinds: isDag(p.sinds) ? p.sinds : '2027-01-01', ...(isDag(p.datum) ? { datum: p.datum } : {}),
  };
}
function stapSchoon(s) {
  if (!object(s)) return null;
  if (s.keer !== undefined) { const st = lijst(s.stappen).map(stapSchoon); return Number.isInteger(s.keer) && s.keer > 0 && s.keer <= 60 && st.length && st.every(Boolean) ? { keer: s.keer, stappen: st } : null; }
  if (!kent(ZONE, s.zone)) return null;
  const [m, sec] = [getal(s.m, 1, 200000), getal(s.sec, 1, 100000)];
  if (!m && !sec) return null;
  return { wat: tekst(s.wat, 60), zone: s.zone, ...(m ? { m } : { sec }), ...(s.test ? { test: true } : {}) };
}
function sessieSchoon(s) {
  if (!object(s) || !kent(SOORT, s.soort) || !isDag(s.datum) || !s.id) return null;
  const stappen = lijst(s.stappen).map(stapSchoon);
  if (!stappen.length || !stappen.every(Boolean)) return null;
  return { id: tekst(s.id, 80), datum: s.datum, soort: s.soort, titel: tekst(s.titel, 60), stappen, m: getal(s.m, 1, 200000) ?? 1000, sec: getal(s.sec, 1, 200000) ?? 600, waarom: tekst(s.waarom, 300), ...(Number.isInteger(s.stap) ? { stap: s.stap } : {}), ...(s.over ? { over: true } : {}), ...(s.verplaatst ? { verplaatst: true } : {}) };
}
function schemaSchoon(s) {
  if (!object(s) || !isDag(s.start) || !isDag(s.eind) || !kent(DOELEN, s.doel)) return null;
  const weken = lijst(s.weken).map((w) => {
    if (!object(w) || !isDag(w.ma)) return null;
    const sessies = lijst(w.sessies).map(sessieSchoon);
    return sessies.every(Boolean) ? { nr: getal(w.nr, 1, 999) ?? 1, ma: w.ma, fase: ['opbouw', 'licht', 'afbouw', 'wedstrijd'].includes(w.fase) ? w.fase : 'opbouw', m: getal(w.m, 0, 1e6) ?? 0, sessies, kracht: lijst(w.kracht).filter(isDag) } : null;
  });
  if (!weken.length || !weken.every(Boolean)) return null;
  return { doel: String(s.doel), start: s.start, eind: s.eind, race: isDag(s.race) ? s.race : null, weken, haalbaar: ['goed', 'krap', 'te vroeg'].includes(s.haalbaar) ? s.haalbaar : 'goed', topLang: getal(s.topLang, 0, 200000) ?? 0, genoeg: getal(s.genoeg, 0, 200000) ?? 0 };
}
function runSchoon(r) {
  if (!object(r) || !isDag(r.datum)) return null;
  const [m, sec] = [getal(r.m, 1, 500000), getal(r.sec, 1, 400000)];
  if (!m || !sec) return null;
  const reeks = lijst(r.reeks).filter((p) => Array.isArray(p) && p.length === 3 && getal(p[0], 0, 1e6) !== null && (p[1] === null || getal(p[1], 30, 3000) !== null) && (p[2] === null || getal(p[2], 20, 260) !== null)).slice(0, 200);
  return { id: tekst(r.id, 80) || `r${r.datum}${m}`, datum: r.datum, m, sec, soort: kent(SOORT, r.soort) ? r.soort : 'rustig', rpe: getal(r.rpe, 1, 10), sessie: r.sessie ? tekst(r.sessie, 80) : null, voluit: Boolean(r.voluit), notitie: tekst(r.notitie, 500), ...(r.band ? { band: true } : {}), hart: getal(r.hart, 25, 250), ...(reeks.length > 2 ? { reeks } : {}), ...(lijst(r.km).length ? { km: lijst(r.km).filter((x) => getal(x, 60, 3000) !== null).slice(0, 200) } : {}) };
}
const GEVOEL = ['goed', 'stijf', 'moe', 'pijn', 'ziek'];
function checkSchoon(c) {
  if (!object(c) || !GEVOEL.includes(c.gevoel)) return null;
  return { gevoel: c.gevoel, ...(getal(c.pijn, 0, 10) !== null ? { pijn: c.pijn } : {}), ...(c.plek ? { plek: tekst(c.plek, 30) } : {}), ...(c.bot !== undefined ? { bot: Boolean(c.bot) } : {}), ...(c.mank !== undefined ? { mank: Boolean(c.mank) } : {}), ...(['verkouden', 'hoest', 'koorts', 'buik'].includes(c.ziek) ? { ziek: c.ziek } : {}) };
}
const perDag = (o, f) => Object.fromEntries(Object.entries(object(o) ? o : {}).filter(([d]) => isDag(d)).map(([d, x]) => [d, f(x)]).filter(([, x]) => x));

/** Maakt van onbekende gegevens een geldige staat, of null als het niets bruikbaars is. */
export function schoon(x) {
  if (!object(x) || x.versie !== 1) return null;
  const profiel = profielSchoon(x.profiel);
  const schema = profiel ? schemaSchoon(x.schema) : null;
  const vorm = getal(x.vorm, 10, 90);
  const compleet = profiel && schema && vorm;
  return {
    ...leeg(), profiel: compleet ? profiel : null, schema: compleet ? schema : null, vorm: compleet ? vorm : null, geschat: x.geschat !== false,
    runs: lijst(x.runs).map(runSchoon).filter(Boolean), checks: perDag(x.checks, checkSchoon), kracht: perDag(x.kracht, Boolean),
    nee: Object.fromEntries(Object.entries(object(x.nee) ? x.nee : {}).filter(([, d]) => isDag(d)).slice(-60)),
    vlag: object(x.vlag) && ['bot', 'borst'].includes(x.vlag.soort) && isDag(x.vlag.sinds) ? { soort: x.vlag.soort, sinds: x.vlag.sinds } : null,
    pauzes: lijst(x.pauzes).filter((p) => object(p) && isDag(p.van) && isDag(p.tot) && p.van <= p.tot).map((p) => ({ van: p.van, tot: p.tot })).slice(-50),
    wedstrijd: wedstrijdSchoon(x.wedstrijd ?? null), ik: ikSchoon(x.ik), vrienden: lijst(x.vrienden).map(vriendSchoon).filter(Boolean).slice(0, VRIEND.vrienden),
    herplandOp: isDag(x.herplandOp) ? x.herplandOp : null, vormVan: x.vormVan ? tekst(x.vormVan, 80) : null, actief: actiefSchoon(x.actief), man: eigenMan(x.man), prestige: lijst(x.prestige).filter((n) => getal(n, 0, 1e6) !== null).slice(0, 99).sort((a, b) => a - b), gezien: Number.isInteger(x.gezien) && x.gezien >= 0 && x.gezien < 1000 && x.gezien % 10 < VORMEN.length ? x.gezien : 0, gewist: lijst(x.gewist).filter((i) => typeof i === 'string').slice(-200), geluid: x.geluid !== false, gps: x.gps === true, laatsteBackup: isDag(x.laatsteBackup) ? x.laatsteBackup : null,
  };
}
/** hoe ver hij gegroeid is, rekenen we altijd uit je loopjes */
const eigenMan = (m) => { const { vorm, ster, ...rest } = manSchoon(m); return rest; };
function actiefSchoon(a) {
  if (!object(a) || !isDag(a.datum)) return null;
  const stappen = lijst(a.stappen).map((s) => { const k = stapSchoon(s); return k && getal(s.verwacht, 1, 1e6) ? { ...k, verwacht: s.verwacht } : null; });
  if (!stappen.length || !stappen.every(Boolean)) return null;
  const g = (k, max) => getal(a[k], 0, max) ?? 0;
  return { sessie: tekst(a.sessie, 80) || null, soort: kent(SOORT, a.soort) ? a.soort : 'rustig', titel: tekst(a.titel, 60), datum: a.datum, stappen, i: Math.min(stappen.length - 1, Math.floor(g('i', 1000))), inStap: g('inStap', 1e6), mInStap: g('mInStap', 1e6), totaal: g('totaal', 1e6), m: g('m', 1e6), haas: g('haas', 1e6), loopt: false, klaar: Boolean(a.klaar), laatst: g('laatst', 1e14), spoor: lijst(a.spoor).filter((p) => Array.isArray(p) && p.length === 2 && p.every((n) => getal(n, 0, 1e6) !== null)).slice(-4000) };
}
