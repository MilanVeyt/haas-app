// Kijkt naar wat je echt liep en stelt voor om je schema aan te passen. De loper beslist: er verandert niets zonder een tik.
import { dagenTussen, kort, maandag, plus } from './datum.js';
import { DOELEN, LANGSTE, OPBOUW, alleSessies, grensLangste, maakSchema, minstensWeken } from './schema.js';
import { vormUitRace, tijdVoor } from './tempo.js';
import { SOORT, schat } from './training.js';
import { km } from './formaat.js';

const som = (l) => l.reduce((a, b) => a + b, 0);
export const runsTussen = (runs, van, tot) => runs.filter((r) => r.datum >= van && r.datum <= tot);

/** Je langste loop van de voorbije dagen, met de dag erbij. Wat je bij de start opgaf, telt mee zolang het recent is. */
export function langsteNu(staat, dag, dagen = LANGSTE.dagen) {
  const p = staat.profiel;
  const lijst = runsTussen(staat.runs, plus(dag, -dagen), dag).map((r) => ({ km: r.m / 1000, op: r.datum }));
  if (dagenTussen(p.sinds, dag) <= dagen) lijst.push({ km: p.langste, op: p.sinds > dag ? dag : p.sinds });
  return lijst.reduce((a, b) => (b.km > a.km ? b : a), { km: 0, op: null });
}
/** Zo ver mag je vandaag hoogstens lopen, in meter. Heel korte loopjes laten we altijd toe. */
export const grensNu = (staat, dag) => Math.max(4000, grensLangste(langsteNu(staat, dag).km * 1000));

/** Wat je nu aankan: km per week en je langste loop. */
export function basisNu(staat, dag) {
  const p = staat.profiel;
  const langste = langsteNu(staat, dag).km;
  const weken = [1, 2, 3].map((n) => {
    const ma = plus(maandag(dag), -7 * n);
    return ma < maandag(p.sinds) ? p.km : som(runsTussen(staat.runs, ma, plus(ma, 6)).map((r) => r.m)) / 1000;
  });
  return { langste, km: som(weken) / 3 };
}

/** Je langste loop (km) die in elk van de volgende 4 weken nog binnen de 30 dagen valt op de dag van je lange loop. */
export function langstePerWeek(staat, dag) {
  const p = staat.profiel;
  return [0, 1, 2, 3].map((i) => {
    const lang = plus(maandag(dag), 7 * i + p.langeDag);
    const op = lang < dag ? dag : lang;
    return Math.max(0, ...runsTussen(staat.runs, plus(op, -LANGSTE.dagen), dag).map((r) => r.m / 1000), dagenTussen(p.sinds, op) <= LANGSTE.dagen ? p.langste : 0);
  });
}

/** Rekent het schema opnieuw vanaf een dag. Wat al voorbij is, blijft staan. */
export function herplan(staat, dag, { factor = 1, eersteLicht = false, opbouw, profiel, basisOp, stap = 0 } = {}) {
  const p = { ...staat.profiel, ...profiel, ...(opbouw ? { opbouw } : {}) };
  const oud = staat.schema;
  if (oud?.race && dag > oud.race) return oud; // je wedstrijd is voorbij, dan valt er niets meer te plannen
  const alGedaan = (s) => staat.runs.some((r) => r.sessie === s.id);
  // liep je vandaag al, dan begint het nieuwe schema morgen
  if (alleSessies(oud).some((s) => s.datum === dag && alGedaan(s))) dag = plus(dag, 1);
  if (oud?.race && dag > oud.race) return oud;
  // na een pauze kijken we naar de weken ervoor, anders tellen de lege weken dubbel mee
  const nu = basisNu({ ...staat, profiel: p }, basisOp ?? dag);
  const weekKm = Math.max(4, nu.km * factor);
  const perWeek = langstePerWeek({ ...staat, profiel: p }, dag).map((x) => x * factor);
  // liep je al weken niet, dan herbegin je met hoogstens 4 km
  const langste = Math.max(2, perWeek[0] || Math.min(4, langsteNu({ ...staat, profiel: p }, basisOp ?? dag, 60).km * factor));
  const gedaan = oud ? Math.max(0, Math.round(dagenTussen(oud.weken[0].ma, maandag(dag)) / 7)) : 0;
  const invoer = { ...p, km: weekKm, langste, ...(perWeek[0] ? { perWeek } : {}), vorm: staat.vorm, geschat: staat.geschat, start: dag, gedaan, eersteLicht };
  if (DOELEN[p.doel].m > 0) invoer.datum = oud?.race && oud.race >= dag ? oud.race : p.datum;
  if (p.doel === 'fit') invoer.weken = 12;
  if (p.doel === 'start') invoer.startBij = Math.max(0, stapBij(staat) + stap - (factor < 1 && !stap ? 3 : 0));
  let nieuw = maakSchema(invoer);
  // zonder vaste wedstrijd schuift het einde mee op, zodat je rustig kan blijven opbouwen
  if (DOELEN[p.doel].m > 0 && !p.vast && nieuw.haalbaar !== 'goed') {
    const later = plus(maandag(dag), minstensWeken(invoer) * 7 - 7 + p.langeDag);
    if (later > nieuw.race) nieuw = maakSchema({ ...invoer, datum: later });
  }
  if (!oud) return nieuw;
  const ma = maandag(dag);
  const klaar = oud.weken.filter((w) => w.ma < ma);
  const deze = oud.weken.find((w) => w.ma === ma);
  if (deze) {
    const voor = deze.sessies.filter((s) => s.datum < dag);
    const w = nieuw.weken.find((x) => x.ma === ma);
    if (w) { w.sessies = [...voor, ...w.sessies]; w.kracht = [...deze.kracht.filter((d) => d < dag), ...w.kracht]; w.m = som(w.sessies.filter((s) => s.soort !== 'wedstrijd').map((s) => s.m)); }
    else klaar.push({ ...deze, sessies: voor, kracht: deze.kracht.filter((d) => d < dag) });
  }
  // trainingen van later deze week die je al deed, hoef je niet nog eens te doen
  for (const s of alleSessies(oud).filter((x) => x.datum >= dag && alGedaan(x))) {
    const w = nieuw.weken.find((x) => { const n = dagenTussen(x.ma, s.datum); return n >= 0 && n < 7; });
    if (!w) continue;
    const weg = w.sessies.find((x) => x.datum >= dag && x.soort === s.soort) ?? w.sessies.find((x) => x.datum === s.datum);
    w.sessies = [...w.sessies.filter((x) => x !== weg && x.datum !== s.datum), s].sort((a, b) => a.datum.localeCompare(b.datum));
  }
  nieuw.weken = [...klaar, ...nieuw.weken].map((w, i) => ({ ...w, nr: i + 1 }));
  nieuw.start = oud.start;
  return nieuw;
}

/** Zelfde trainingen op dezelfde dagen, maar met een andere vorm: enkel de geschatte tijd en afstand veranderen. */
export function hertempo(schema, vorm, dag) {
  return { ...schema, weken: schema.weken.map((w) => {
    const sessies = w.sessies.map((s) => { if (s.datum < dag) return s; const n = schat(s.stappen, vorm); return { ...s, m: Math.round(n.m / 100) * 100, sec: n.sec }; });
    return { ...w, sessies, m: som(sessies.filter((s) => s.soort !== 'wedstrijd').map((s) => s.m)) };
  }) };
}

/** Bij "beginnen met lopen": de eerste training die je nog niet deed. */
function stapBij(staat) {
  const gedaan = new Set(staat.runs.map((r) => r.sessie).filter(Boolean));
  const s = alleSessies(staat.schema).filter((x) => x.stap !== undefined);
  const klaar = s.filter((x) => gedaan.has(x.id)).map((x) => x.stap);
  return klaar.length ? Math.max(...klaar) + 1 : s[0]?.stap ?? 0;
}

/** De eerste aanpassing die nu zinvol is, of null. staat.nee onthoudt wat je weigerde. */
export function voorstel(staat, dag, stand = 'gewoon') {
  const { runs, schema, profiel: p } = staat;
  // met pijn, koorts of een open vraag stellen we niets voor
  if (!schema || staat.vlag || !['gewoon', 'rustiger', 'korter'].includes(stand)) return null;
  const nee = staat.nee ?? {};
  const mag = (sleutel, dagen = 7) => !nee[sleutel] || dagenTussen(nee[sleutel], dag) >= dagen;
  const op = [...runs].sort((a, b) => a.datum.localeCompare(b.datum));

  // 1. je liep voluit: nieuwe tempo's
  const volle = op.filter((r) => r.voluit && r.m >= 1500 && r.m <= 42500 && dagenTussen(r.datum, dag) <= 21 && r.id !== staat.vormVan).at(-1);
  if (volle && mag(`vorm-${volle.id}`, 999)) {
    const vorm = vormUitRace(volle.m, volle.sec);
    const oud5 = tijdVoor(staat.vorm, 5000), nieuw5 = tijdVoor(vorm, 5000);
    if (Math.abs(oud5 - nieuw5) > 5) return { sleutel: `vorm-${volle.id}`, soort: 'vorm', vorm, run: volle.id, sneller: nieuw5 < oud5, kop: nieuw5 < oud5 ? 'Je bent sneller dan we dachten' : 'Je tempo’s mogen iets trager', tekst: `We rekenen je tempo’s opnieuw uit met je loop van ${kort(volle.datum)}.`, ja: 'Pas mijn tempo’s aan' };
  }
  if (schema.eind < dag) return null;

  // 2. een tijd niet gelopen
  const laatste = op.at(-1)?.datum;
  const sinds = laatste && laatste > schema.start ? laatste : schema.start;
  const stil = dagenTussen(sinds, dag);
  const gemist = alleSessies(schema).filter((s) => s.datum >= sinds && s.datum < dag && !runs.some((r) => r.sessie === s.id)).length;
  if (stil >= 7 && gemist >= 2 && (staat.herplandOp ?? '') < plus(dag, -6) && mag('stil', 4)) {
    const v = { factor: stil < 14 ? 0.85 : stil < 28 ? 0.7 : 0.55, basisOp: sinds };
    const eerste = herplan(staat, dag, v).weken.find((w) => w.ma > dag);
    return { sleutel: 'stil', soort: 'herplan', ...v, kop: `Je liep ${stil} dagen niet`, tekst: `Dat geeft niet. Haal niets in. ${p.doel === 'start' ? 'We gaan een week terug en bouwen vandaar weer op.' : eerste ? `Je begint opnieuw met ongeveer ${km(eerste.m, 0)} km per week en bouwt vandaar weer op.` : 'We beginnen lager.'}`, ja: 'Pas mijn schema aan' };
  }
  // 3. twee weken na elkaar weinig gedaan
  const week = (n) => schema.weken.find((w) => w.ma === plus(maandag(dag), -7 * n));
  const deel = (w) => (w && w.sessies.length ? w.sessies.filter((s) => runs.some((r) => r.sessie === s.id)).length / w.sessies.length : null);
  const [w1, w2] = [deel(week(1)), deel(week(2))];
  if (w1 !== null && w2 !== null && w1 < 0.6 && w2 < 0.6 && (staat.herplandOp ?? '') < plus(dag, -13) && mag('weinig', 14)) return { sleutel: 'weinig', soort: 'herplan', factor: 1, kop: 'De laatste 2 weken liep je minder dan gepland', tekst: 'We kunnen je schema herrekenen vanaf wat je echt liep. Lukt het niet met zoveel dagen, kies er dan minder bij Meer.', ja: 'Pas mijn schema aan' };

  // 4. zwaarder of lichter dan verwacht
  const cijfer = op.filter((r) => r.rpe && r.soort && r.soort !== 'wedstrijd' && dagenTussen(r.datum, dag) <= 14 && r.datum > (staat.herplandOp ?? ''));
  const drie = cijfer.slice(-3);
  if (drie.length === 3 && drie.filter((r) => r.rpe >= SOORT[r.soort].rpe + 2).length >= 2 && mag('zwaar')) return { sleutel: 'zwaar', soort: 'herplan', factor: 0.95, eersteLicht: true, kop: 'Je loopjes wegen zwaarder dan bedoeld', tekst: 'Neem een lichtere week. Daarna bouw je verder op vanaf wat je nu aankan.', ja: 'Geef me een lichte week' };
  const vier = cijfer.slice(-5);
  const omhoog = { rustig: 'gewoon', gewoon: 'stevig' }[p.opbouw]; // koos je zelf je opbouw, dan blijven we daaraf
  if (stand === 'gewoon' && p.doel !== 'start' && omhoog && vier.length === 5 && vier.every((r) => r.rpe <= SOORT[r.soort].rpe - 1) && w1 !== null && w1 >= 0.9 && mag('licht', 21)) return { sleutel: 'licht', soort: 'opbouw', opbouw: omhoog, kop: 'Dit gaat je makkelijk af', tekst: `Je week mag iets sneller groeien (${OPBOUW[omhoog].naam.toLowerCase()}). Je langste loop groeit nog altijd hoogstens 10% per keer.`, ja: 'Bouw iets sneller op' };
  return null;
}
