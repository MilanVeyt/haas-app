// Maakt een tekst die je zelf in een AI plakt, met je cijfers en vaste veiligheidsregels erin.
// Haas stuurt niets door. Dezelfde invoer geeft altijd dezelfde tekst.
import { dagenTussen, DAGEN, maandag, mooi, plus, weekdag } from './datum.js';
import { km, klok, duur, komma } from './formaat.js';
import { DOELEN, alleSessies, opbouwVan } from './schema.js';
import { basisNu, runsTussen } from './bijsturen.js';
import { tempos } from './tempo.js';
import { kortOm } from './training.js';

export const VRAGEN = {
  nakijken: ['Kijk mijn schema na', 'Kijk mijn schema hieronder na. Zeg wat goed is, wat beter kan en waarom. Verander enkel wat echt beter kan.'],
  plan: ['Maak een nieuw plan', 'Maak een plan voor de komende 4 weken, week per week, met voor elke loop de afstand of tijd en hoe hard het moet voelen.'],
  week: ['Help met mijn week', 'Help me met mijn komende week. Ik kan misschien niet alles doen: zeg wat het belangrijkste is en wat ik kan laten vallen.'],
};
/** De regels zijn dezelfde als in Haas zelf, zie js/weten.js. */
const REGELS = [
  'Geen enkele loop is meer dan 10% langer dan mijn langste loop van de voorbije 30 dagen. Bij korte loopjes mag een halve kilometer erbij.',
  'Hou rekening met mijn opbouw en zet om de paar weken een lichtere week.',
  'Zet nooit twee zware dagen na elkaar, en hoogstens één lange loop per week. De meeste kilometers zijn rustig.',
  'Vraag me eerst of ik ergens pijn heb of ziek ben. Heb ik koorts, pijn op mijn borst of pijn op één vaste plek in een bot, maak dan geen plan en stuur me naar een arts.',
  'Stel geen diagnose en beloof niet dat een plan blessures voorkomt.',
  'Weet je iets niet zeker, zeg dat dan. Verzin geen cijfers of bronnen.',
];

/** Dit vragen we aan de AI. leesPlan leest dezelfde vorm. */
export const VORM = [
  'Zet het hele plan onderaan ook in deze vorm, dan kan ik het in mijn app plakken. Eén loop per regel, ook de loopjes die niet veranderen, zonder rustdagen en zonder uitleg erbij:',
  'HAAS-PLAN', 'JJJJ-MM-DD rustig 6 km', 'JJJJ-MM-DD interval 7 km 6 x 3 min', 'JJJJ-MM-DD lang 12 km', 'EINDE',
  'Kies uit: rustig, strides, lang, drempel, interval, heuvel. Zet bij drempel, interval en heuvel altijd de blokken erbij, in min of sec. Een wedstrijd zet je er niet in.',
];

/** null, of waarom er nu geen plan komt */
export function planStop(staat, dag) {
  if (staat.vlag) return 'Je moet eerst iets laten nakijken door een arts. Daarna kan je hier weer een plan maken.';
  if ([dag, plus(dag, -1)].some((d) => staat.checks[d]?.ziek === 'koorts')) return 'Met koorts maak je geen plan. Rust eerst uit, tot je een hele dag koortsvrij bent.';
  return null;
}

const komende = (staat, dag) => alleSessies(staat.schema).filter((s) => s.datum >= dag && dagenTussen(dag, s.datum) < 28 && !s.over);
/** Is je schema afgelopen, dan valt er niets na te kijken. */
export const vragenVoor = (staat, dag) => Object.keys(VRAGEN).filter((k) => k === 'plan' || komende(staat, dag).length);

const meervoud = (n, een, veel) => `${n} ${n === 1 ? een : veel}`;
export function planTekst(staat, dag, { vraag = 'nakijken', eigen = '', gevoel = false } = {}) {
  if (planStop(staat, dag)) return null;
  if (!vragenVoor(staat, dag).includes(vraag)) vraag = 'plan';
  const { profiel: p, schema, runs } = staat;
  const D = DOELEN[p.doel];
  const nu = basisNu(staat, dag);
  const o = opbouwVan(p);
  const t = tempos(staat.vorm);
  const r = ([traag, snel]) => `${klok(snel)} tot ${klok(traag)}`;
  const uit = ['Je bent een voorzichtige loopcoach. Antwoord in het Nederlands, kort en in gewone woorden.', '', 'Mijn vraag', VRAGEN[vraag][1]];
  if (eigen.trim()) uit.push(eigen.trim().slice(0, 500));
  uit.push('', 'Over mij',
    `- Vandaag is het ${DAGEN[weekdag(dag)]} ${mooi(dag, true)}`,
    `- Mijn doel: ${D.naam}${schema.race && schema.race >= dag ? ` op ${mooi(schema.race, true)}` : ''}`,
    `- Ik kan lopen op ${p.dagen.map((d) => DAGEN[d]).join(', ')}, mijn lange loop is op ${DAGEN[p.langeDag]}`,
    ...(p.doel === 'start' ? [] : [`- Mijn opbouw: ${o.uitleg}`]),
    `- Snelle trainingen: ${p.ervaren ? 'deed ik al' : 'ben ik nog niet gewoon'}`,
    `- Kracht: ${p.kracht ? `${p.kracht} keer per week` : 'niet in mijn schema'}`,
    `- Mijn langste loop van de voorbije 30 dagen: ${nu.langste ? `${km(nu.langste * 1000)} km` : 'geen'}`,
    `- Mijn tempo per km${staat.geschat ? ' (ruwe schatting)' : ''}: rustig ${r(t.rustig)}, tempoloop ${r(t.drempel)}, interval ${r(t.interval)}`,
    '', 'Mijn laatste weken, van maandag tot zondag');
  for (let i = 0; i <= 6; i++) {
    const ma = plus(maandag(dag), -7 * i);
    const l = runsTussen(runs, ma, i ? plus(ma, 6) : dag);
    const zwaar = l.filter((x) => x.rpe);
    uit.push(`- ${i ? `Week van ${mooi(ma)}` : 'Deze week tot nu'}: ${l.length ? `${meervoud(l.length, 'loop', 'loopjes')}, ${km(l.reduce((a, x) => a + x.m, 0))} km, langste ${km(Math.max(...l.map((x) => x.m)))} km${zwaar.length ? `, gemiddeld ${komma(zwaar.reduce((a, x) => a + x.rpe, 0) / zwaar.length)} op 10 zwaar` : ''}` : 'niet gelopen'}`);
  }
  if (gevoel) {
    const l = Object.entries(staat.checks).filter(([d]) => d <= dag && dagenTussen(d, dag) < 28).map(([, c]) => c);
    const pijn = {};
    for (const c of l) if (c.gevoel === 'pijn') { const k = c.plek ?? 'plek niet ingevuld'; pijn[k] = { n: (pijn[k]?.n ?? 0) + 1, top: Math.max(pijn[k]?.top ?? 0, c.pijn ?? 0) }; }
    const ziek = l.filter((c) => c.gevoel === 'ziek').length;
    uit.push('', 'Hoe ik me voelde, de voorbije 4 weken', ...Object.entries(pijn).map(([k, x]) => `- Pijn, ${k}: ${meervoud(x.n, 'dag', 'dagen')}${x.top ? `, hoogstens ${x.top} op 10` : ''}`), ...(ziek ? [`- Ziek: ${meervoud(ziek, 'dag', 'dagen')}`] : []));
    if (!ziek && !Object.keys(pijn).length) uit.push('- Ik vulde geen pijn of ziekte in');
  }
  const komt = komende(staat, dag);
  if (vraag !== 'plan' && komt.length) uit.push('', 'Mijn schema, de komende 4 weken', ...komt.map((s) => `- ${DAGEN[weekdag(s.datum)]} ${mooi(s.datum)}: ${s.titel}, ${km(s.m)} km${kortOm(s) ? `, ${kortOm(s)}` : ''}${s.soort === 'wedstrijd' ? '' : `, ${duur(s.sec)}`}`));
  uit.push('', 'Hou je aan deze regels', ...REGELS.map((x, i) => `${i + 1}. ${x}`));
  if (schema.race && schema.race >= dag) uit.push(`${REGELS.length + 1}. De laatste 4 dagen voor mijn wedstrijd zijn rustig, en de dag ervoor is rust.`);
  if (p.doel !== 'start') uit.push('', ...VORM);
  return uit.join('\n');
}
