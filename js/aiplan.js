// Leest het plan dat een AI teruggaf en kijkt het na met de regels van Haas. Verandert zelf niets:
// je krijgt een voorstel, en pas na een tik van de loper wordt dat het schema.
import { NAAM } from './naam.js';
import { dagenTussen, isDag, maandag, plus, voluit } from './datum.js';
import { km } from './formaat.js';
import { LANGSTE, WAAROM, alleSessies, grensLangste, opbouwVan } from './schema.js';
import { langsteNu } from './bijsturen.js';
import { planStop } from './plan.js';
import * as T from './training.js';

const SNEL = { drempel: T.tempoBlokken, interval: T.intervallen, heuvel: T.heuvels };
const REGEL = /^[-*\s]*(\d{4}-\d{2}-\d{2})[\s,:]+([a-z]+)[\s,:]+(\d{1,3}(?:[.,]\d+)?)\s*km(?:[\s,:]+(\d{1,2})\s*x\s*(\d{1,3}(?:[.,]\d+)?)\s*(min|sec)\w*)?\.?\s*$/i;
const getal = (x) => Number(x.replace(',', '.'));

function sessieUit(r, nr, vorm) {
  const [, datum, naam, afstand, keer, lengte, eenheid] = r;
  const soort = naam.toLowerCase();
  const m = Math.round(getal(afstand) * 10) * 100;
  if (!isDag(datum) || m < 1000 || m > 100000) return null;
  let stappen;
  if (Object.hasOwn(SNEL, soort)) {
    const sec = keer ? Math.round(getal(lengte) * (eenheid.toLowerCase() === 'min' ? 60 : 1)) : 0;
    if (!Number(keer) || sec < 10 || sec > 3600) return null;
    stappen = SNEL[soort](Number(keer), sec);
  } else if (soort === 'rustig') stappen = T.rustigeLoop(m);
  else if (soort === 'lang') stappen = T.langeLoop(m);
  else if (soort === 'strides') stappen = T.metVersnellingen(Math.max(1000, m - 1000), 4);
  else return null;
  // bij snel werk tellen de blokken, dus rekenen we zelf uit hoe ver dat is
  const s = T.schat(stappen, vorm);
  return { id: `${datum}-${soort}-ai${nr}`, datum, soort, titel: T.SOORT[soort].naam, stappen, m: Math.round(s.m / 100) * 100, sec: s.sec, waarom: WAAROM[soort] };
}

/** Geeft { fouten: [tekst], schema, anders: [{ datum, oud, nieuw }] }. Met een fout is schema altijd null. */
export function leesPlan(tekst, staat, dag) {
  const nee = (...fouten) => ({ fouten, schema: null, anders: [] });
  const stop = planStop(staat, dag);
  if (stop) return nee(stop);
  const { schema, runs } = staat;
  if (schema.doel === 'start') return nee(`Leer je nog 30 minuten lopen, volg dan het schema van ${NAAM}.`);
  // het laatste blok telt: de vraag zelf kan er ook in geplakt zijn
  const regels = String(tekst).slice(0, 50000).split(/\r?\n/).map((x) => x.replace(/[`*]/g, '').trim());
  const van = regels.findLastIndex((x) => /^HAAS-PLAN:?$/i.test(x));
  if (van < 0) return nee(`Hier staat geen plan in dat ${NAAM} kan lezen. Vraag je AI om het plan onderaan in de vorm van ${NAAM} te zetten.`);
  const einde = regels.findIndex((x, i) => i > van && /^EINDE\.?$/i.test(x));
  if (einde < 0) return nee('Het einde van het plan ontbreekt. Kopieer het hele antwoord.');
  const rijen = regels.slice(van + 1, einde).filter(Boolean);
  if (!rijen.length || rijen.length > 60) return nee('Er staan geen of te veel loopjes in dit plan.');
  const nieuw = [];
  for (const [i, x] of rijen.entries()) {
    const r = REGEL.exec(x);
    const s = r && sessieUit(r, i, staat.vorm);
    if (/^JJJJ/i.test(x)) return nee(`Dit is de vraag van ${NAAM} zelf. Plak hier het antwoord van je AI.`);
    if (!s) return nee(`Deze regel snapt ${NAAM} niet: ${x.slice(0, 80)}`);
    nieuw.push(s);
  }
  nieuw.sort((a, b) => a.datum.localeCompare(b.datum));

  const fouten = [];
  const eerste = nieuw[0].datum;
  const laatste = plus(maandag(nieuw.at(-1).datum), 6);
  const gelopen = new Set(runs.map((r) => r.sessie).filter(Boolean));
  const blijft = (s) => s.datum < eerste || s.datum > laatste || s.soort === 'wedstrijd' || gelopen.has(s.id);
  const oud = alleSessies(schema);
  const vast = oud.filter(blijft);
  nieuw.forEach((s, i) => {
    const op = voluit(s.datum);
    if (s.datum < dag) fouten.push(`${op} is al voorbij.`);
    else if (s.datum > schema.eind) fouten.push(`${op} valt na het einde van je schema.`);
    if (nieuw[i - 1]?.datum === s.datum || vast.some((x) => x.datum === s.datum) || runs.some((r) => r.datum === s.datum)) fouten.push(`Op ${op} staat er al een loop.`);
    const eerder = nieuw.filter((x) => x.datum < s.datum && dagenTussen(x.datum, s.datum) <= LANGSTE.dagen).map((x) => x.m);
    const grens = Math.max(4000, grensLangste(Math.max(langsteNu(staat, s.datum).km * 1000, ...eerder)));
    if (s.m > grens) fouten.push(`${op}: ${km(s.m)} km is te lang. Hoogstens ${km(Math.floor(grens / 100) * 100)} km, volgens je langste loop van de 30 dagen ervoor.`);
    const voor = schema.race ? dagenTussen(s.datum, schema.race) : 99;
    if (voor === 1) fouten.push(`${op}: de dag voor je wedstrijd is rust.`);
    else if (voor > 1 && voor <= 4 && (T.SOORT[s.soort].zwaar || s.m > 8000)) fouten.push(`${op}: de laatste 4 dagen voor je wedstrijd blijven rustig.`);
  });
  const alles = [...vast, ...nieuw].sort((a, b) => a.datum.localeCompare(b.datum));
  const zwaar = alles.filter((s) => T.SOORT[s.soort].zwaar && !s.over);
  zwaar.forEach((s, i) => { const v = zwaar[i - 1]; if (v && dagenTussen(v.datum, s.datum) === 1 && (nieuw.includes(s) || nieuw.includes(v))) fouten.push(`${voluit(v.datum)} en ${voluit(s.datum)} zijn twee zware dagen na elkaar.`); });

  const weken = schema.weken.map((w) => {
    const eind = plus(w.ma, 6);
    if (eind < eerste || w.ma > laatste) return w;
    const sessies = alles.filter((s) => s.datum >= w.ma && s.datum <= eind);
    return { ...w, sessies, m: sessies.filter((s) => s.soort !== 'wedstrijd').reduce((a, s) => a + s.m, 0) };
  });
  // even vaak een lichte week als in je eigen opbouw. Lichter is hier 10% minder dan de week ervoor: een eigen keuze.
  const inPlan = weken.filter((w) => w.ma >= maandag(eerste) && w.ma <= laatste);
  const { blok } = opbouwVan(staat.profiel);
  let zonder = 0;
  for (const [i, w] of inPlan.entries()) {
    zonder = i && w.m <= inPlan[i - 1].m * 0.9 ? 0 : zonder + 1;
    if (zonder === blok) { fouten.push(`Er ontbreekt een lichte week. Zet er minstens één om de ${blok} weken.`); break; }
  }
  if (fouten.length) return nee(...new Set(fouten.map((x) => x[0].toUpperCase() + x.slice(1))));
  const uit = oud.filter((s) => !blijft(s));
  const anders = [...new Set([...uit, ...nieuw].map((s) => s.datum))].sort()
    .map((datum) => ({ datum, oud: uit.find((s) => s.datum === datum) ?? null, nieuw: nieuw.find((s) => s.datum === datum) ?? null }))
    .filter(({ oud: a, nieuw: b }) => a?.soort !== b?.soort || a?.m !== b?.m || JSON.stringify(a?.stappen) !== JSON.stringify(b?.stappen));
  return { fouten: [], schema: { ...schema, weken }, anders };
}
