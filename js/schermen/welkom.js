import { h, ruw } from '../html.js';
import { K, dag, acties, maakScherm, wijzig, teken, meld, verlaatVoorbeeld } from '../kern.js';
import { keuzes } from '../delen.js';
import { podium, woordmerk } from '../figuur.js';
import { DOELEN, OPBOUW, opbouwVan, aanbevolenWeken, minstensWeken, maakSchema } from '../schema.js';
import { herplan } from '../bijsturen.js';
import { vormUitRace, vormUitRustig } from '../tempo.js';
import { DAGEN, DAGEN_KORT, dagenTussen, isDag, maandag, mooi, plus, voluit } from '../datum.js';
import { km, klok, leesTijd } from '../formaat.js';
import { pasAan } from './jij.js';
import { weekstaven } from './schema.js';
import { maakVoorbeeld } from '../voorbeeld.js';

const V = () => K.ui.vragen;
const STAPPEN = ['doel', 'nu', 'tempo', 'wanneer', 'dagen', 'man', 'klaar'];
/** wie begint met lopen, slaat de vragen over km en tempo over */
const route = () => STAPPEN.filter((s) => !(V().doel === 'start' && ['nu', 'tempo'].includes(s)) && !(s === 'man' && K.staat.schema));

/** liep je vandaag al, dan begint een nieuw schema morgen */
const eersteDag = () => (K.staat.runs.some((r) => r.datum === dag()) ? plus(dag(), 1) : dag());
const start0 = () => ({ stap: 'doel', doel: null, km: 15, langste: 6, tempoSoort: 'rustig', m: 5000, tijd: '', rustig: 420, ervaren: null, datum: '', wedstrijd: false, start: eersteDag(), dagen: [1, 3, 6], langeDag: 6, kracht: 1, opbouw: 'gewoon', fout: '' });
acties.begin = () => { K.ui.vragen = start0(); teken(); };
acties.wijzigDoel = () => {
  // bij de verzonnen loper: terug naar je eigen gegevens, of begin met je eigen schema
  if (K.voorbeeld) { verlaatVoorbeeld(); K.blad = null; if (!K.staat.schema) { K.ui = { vragen: start0() }; teken(); return; } }
  const p = K.staat.profiel;
  K.blad = null;
  K.ui.vragen = { ...start0(), doel: p.doel, km: Math.round(p.km), langste: Math.round(p.langste), tempoSoort: 'houd', ervaren: p.ervaren, datum: K.staat.schema.race && K.staat.schema.race > dag() ? K.staat.schema.race : '', wedstrijd: Boolean(p.vast && K.staat.schema.race > dag()), dagen: [...p.dagen], langeDag: p.langeDag, kracht: p.kracht, opbouw: p.opbouw, zelf: p.zelf };
  // wat je echt liep, telt zwaarder dan wat je ooit invulde
  const runs = K.staat.runs.filter((r) => dagenTussen(r.datum, dag()) <= 28);
  if (runs.length >= 3) { K.ui.vragen.km = Math.max(4, Math.round(runs.reduce((a, r) => a + r.m, 0) / 4000)); K.ui.vragen.langste = Math.max(2, Math.floor(Math.max(...runs.map((r) => r.m)) / 1000)); }
  teken();
};
acties.nieuwDoel = () => { acties.wijzigDoel(); V().stap = 'doel'; V().doel = null; V().datum = ''; V().wedstrijd = false; teken(); };

const vormVan = (v) => (v.doel === 'start' ? 24 : v.tempoSoort === 'houd' ? K.staat.vorm : v.tempoSoort === 'race' ? vormUitRace(v.m, leesTijd(v.tijd) ?? 1800) : vormUitRustig(v.tempoSoort === 'weetniet' ? 435 : v.rustig));
const invoer = (v) => ({ doel: v.doel, km: v.doel === 'start' ? 0 : v.km, langste: v.doel === 'start' ? 0 : v.langste, vorm: vormVan(v), geschat: v.tempoSoort === 'houd' ? K.staat.geschat : v.tempoSoort !== 'race', dagen: v.dagen, langeDag: v.langeDag, kracht: v.kracht, opbouw: v.opbouw, ...(v.opbouw === 'zelf' ? { zelf: v.zelf } : {}), ervaren: Boolean(v.ervaren), start: v.start });
const einde = (v, weken) => plus(maandag(v.start), weken * 7 - 7 + v.langeDag);

const teller = (veld, waarde, tekst, stap, min, max) => h`<div class="teller"><button type="button" data-doe="tel" data-veld="${veld}" data-w="${-stap}" data-min="${min}" data-max="${max}" aria-label="Minder">&#8722;</button><p class="cijfer" aria-live="polite">${tekst}</p><button type="button" data-doe="tel" data-veld="${veld}" data-w="${stap}" data-min="${min}" data-max="${max}" aria-label="Meer">+</button></div>`;

const INHOUD = {
  doel: (v) => h`<h1>Waar wil je naartoe?</h1><div class="doelen">${['start', '5', '10', '21', '42', '50', '100', 'fit'].map((k) => h`<button type="button" class="doel" data-doe="v" data-veld="doel" data-w="${k}" aria-pressed="${String(v.doel === k)}"><span style="color:inherit;font-size:inherit"><b>${DOELEN[k].naam}</b>${DOELEN[k].uitleg ? h`<span>${DOELEN[k].uitleg}</span>` : ''}</span></button>`)}</div>`,
  nu: (v) => h`<h1>Wat loop je nu?</h1><div class="invoer"><span>Kilometers per week, gemiddeld over de laatste maand</span>${teller('km', v.km, v.km, v.km >= 30 ? 5 : 1, 0, 150)}</div><div class="invoer"><span>Je langste loop van de laatste maand, in km</span>${teller('langste', v.langste, v.langste, 1, 0, 60)}</div>
    ${v.langste < 3 ? h`<div class="advies"><h3>Begin eerst met lopen</h3><p class="klein">Met minder dan 3 km in je benen is het rustiger om eerst naar 30 minuten zonder stoppen te gaan. Daarna kies je je doel.</p><button type="button" class="tekstknop" data-doe="v" data-veld="doel" data-w="start">Doe dat eerst</button></div>` : h`<p class="klein zacht">Wees eerlijk. Je schema begint hier, niet waar je zou willen staan.</p>`}`,
  tempo: (v) => h`<h1>Hoe snel ben je?</h1>${keuzes('vTempo', v.tempoSoort, [...(K.staat.vorm ? [['houd', 'Hou mijn tempo’s']] : []), ['rustig', 'Ik ken mijn rustige tempo'], ['race', 'Ik liep onlangs voluit'], ['weetniet', 'Geen idee']])}
    ${v.tempoSoort === 'rustig' ? h`<div class="invoer"><span>Tempo waarop je nog vlot kan praten, per km</span>${teller('rustig', v.rustig, klok(v.rustig), 10, 210, 780)}</div>` : ''}
    ${v.tempoSoort === 'race' ? h`<div class="invoer"><span>Afstand</span>${keuzes('vM', v.m, [[3000, '3 km'], [5000, '5 km'], [10000, '10 km'], [21097, 'Halve']])}</div><label class="invoer"><span>Je tijd</span><input type="text" id="v-tijd" data-input="vTijd" value="${v.tijd}" placeholder="27:30" autocomplete="off"></label>` : ''}
    ${v.tempoSoort === 'weetniet' ? h`<p>Geen probleem. We beginnen voorzichtig, en na een loop voluit kloppen je tempo’s beter.</p>` : ''}
    <div class="invoer"><span>Doe je nu al snelle trainingen, zoals intervallen?</span>${keuzes('vErvaren', v.ervaren, [['true', 'Ja'], ['false', 'Nee']])}</div>`,
  wanneer: (v) => {
    if (v.doel === 'start' || v.doel === 'fit') return h`<h1>Wanneer begin je?</h1>${beginKeuze(v)}<p class="zacht">${v.doel === 'start' ? 'Met 3 loopjes per week ben je ongeveer 10 weken bezig. Met 2 wordt het langer.' : 'We maken 12 weken. Daarna kies je opnieuw.'}</p>`;
    const p = invoer(v);
    const [goed, min] = [aanbevolenWeken(p), minstensWeken(p)];
    const D = DOELEN[v.doel];
    const n = isDag(v.datum) ? dagenTussen(maandag(v.start), maandag(v.datum)) / 7 + 1 : 0;
    return h`<h1>Wanneer is het zover?</h1>${keuzes('vWedstrijd', v.wedstrijd, [['false', 'Nog geen datum'], ['true', 'Ik heb een datum']])}
      ${v.wedstrijd ? h`<label class="invoer"><span>Datum van je ${D.naam.toLowerCase()}</span><input type="date" id="v-datum" data-change="vDatum" value="${v.datum}" min="${plus(dag(), 7)}" max="${plus(dag(), 370)}"></label>${n > 0 ? h`<div class="advies"><h3>${n >= min ? `${Math.round(n)} weken, dat kan` : n >= D.minWeken ? 'Dat is krap' : 'Dat is te vroeg'}</h3><p class="klein">${n >= min ? 'Je hebt genoeg tijd om rustig op te bouwen.' : `Met wat je nu loopt, heb je ongeveer ${min > 51 ? 'een jaar of meer' : `${min} weken`} nodig om je langste loop veilig genoeg lang te maken. Dat is rond ${mooi(einde(v, min), true)}.`}</p></div>` : ''}`
        : h`<div class="advies"><h3>We raden ${goed} weken aan</h3><p class="klein">Dan ben je klaar rond ${mooi(einde(v, goed), true)}. Zo groeit je langste loop nooit meer dan 10% per keer, of een halve kilometer bij korte loopjes.</p></div>`}
      ${beginKeuze(v)}`;
  },
  dagen: (v) => h`<h1>Welke dagen loop je?</h1><div class="invoer"><span>${v.dagen.length} dagen per week</span><div class="keuzes gelijk" role="group">${DAGEN_KORT.map((n, i) => h`<button type="button" class="keuze" data-doe="vDag" data-w="${i}" aria-pressed="${String(v.dagen.includes(i))}" aria-label="${DAGEN[i]}">${n}</button>`)}</div></div>
    ${v.doel === 'start' ? '' : h`<div class="invoer"><span>Op welke dag doe je je lange loop?</span>${keuzes('vLang', v.langeDag, v.dagen.map((d) => [d, DAGEN[d]]))}</div><div class="invoer"><span>Hoe snel bouw je op?</span>${keuzes('vOpbouw', v.opbouw, Object.entries(OPBOUW).filter(([k]) => k !== 'zelf' || v.opbouw === 'zelf').map(([k, o]) => [k, `${o.naam} (${opbouwVan({ opbouw: k, zelf: v.zelf }).ritme})`]))}<p class="klein zacht">${opbouwVan(v).uitleg}</p></div>`}
    <div class="invoer"><span>Krachttraining per week</span>${keuzes('vKracht', v.kracht, [[0, 'Geen'], [1, '1 keer'], [2, '2 keer']])}</div>`,
  man: () => h`<h1>Dit is je haas</h1><p>${K.staat.runs.length ? 'Hij groeit mee met je kilometers.' : 'Nu is hij nog een ei. Hij groeit mee met je kilometers.'} Aanpassen kan later altijd nog.</p><div class="proefjij">${pasAan({ eerste: true })}</div>`,
  klaar: (v) => {
    const s = proef(v);
    const lopen = s.weken.flatMap((w) => w.sessies);
    return h`<h1>Je schema is klaar</h1><p>${DOELEN[v.doel].naam}${s.race ? `, op ${voluit(s.race)}` : ''}. ${s.weken.length} weken, ${lopen.length} loopjes, samen ${km(s.weken.reduce((a, w) => a + w.m, 0), 0)} km.</p>
      ${weekstaven(s.weken.map((w) => ({ ma: w.ma, m: w.m })), 'wit vol')}<p class="klein zacht">Kilometers per week. De lagere staven zijn lichtere weken.</p>
      ${s.haalbaar === 'goed' ? '' : h`<div class="advies zwaar"><h3>${s.haalbaar === 'krap' ? 'Dit is krap' : 'Dit is te vroeg'}</h3><p class="klein">Je langste loop komt tot ${km(s.topLang)} km, minstens ${km(s.genoeg, 0)} km is beter. Ga terug en kies een latere datum of een kortere afstand.</p></div>`}
      <div class="advies"><h3>Eerst even dit</h3><p class="klein">Heb je een aandoening, neem je medicatie, ben je zwanger of liep je lang niet? Vraag eerst raad aan je huisarts. Deze app geeft geen medisch advies.</p></div>`;
  },
};
const beginKeuze = (v) => { const ma = plus(maandag(dag()), 7); return h`<div class="invoer"><span>Eerste dag</span>${keuzes('vStart', v.start, [...(eersteDag() === dag() ? [[dag(), 'Vandaag']] : []), [plus(dag(), 1), 'Morgen'], ...(ma > plus(dag(), 1) ? [[ma, `Maandag ${mooi(ma)}`]] : [])])}</div>`; };
function proef(v) {
  const p = invoer(v);
  if (DOELEN[v.doel].m) p.datum = v.wedstrijd && isDag(v.datum) ? v.datum : einde(v, aanbevolenWeken(p));
  return maakSchema(p);
}

maakScherm('welkom', () => {
  const v = V();
  if (!v) return h`<main class="welkom rood"><div class="boven">${woordmerk(80)}<h1>Een loopschema dat luistert naar je benen</h1><p>Kies je doel, van je eerste kilometer tot 100. Je schema past zich aan aan hoe je je voelt.</p></div>
    ${podium('held', { soort3d: 'held', uiterlijk: { ...K.staat.man, vorm: 2 }, vlekken: 7, pas: 0.92, kijk: 'held' }, { klas: 'held', label: 'Een blauw wezentje met loopschoenen loopt, de lussen van een veter zijn zijn oren' })}<div class="actie"><button class="knop" data-doe="begin">Maak mijn schema</button><button class="knop stil" data-doe="voorbeeld">Kijk eerst rond</button><div class="naast"><p class="klein">Gratis en zonder account.<br>Alles blijft op je toestel.</p><label class="tekstknop klein bestand">Zet een back-up terug<input class="sr" type="file" accept=".json,application/json" data-change="backupIn"></label></div>${K.ui.backupFout ? h`<p class="fout wit" role="alert">${K.ui.backupFout}</p>` : ''}</div></main>`;
  const r = route();
  const i = r.indexOf(v.stap);
  return h`<main class="vraag" data-key="${v.stap}"><header><div class="naast"><button class="tekstknop" data-doe="vTerug">Terug</button>${K.staat.schema ? h`<button class="tekstknop" data-doe="vStop">Annuleer</button>` : ''}</div><div class="voortgang" role="img" aria-label="Stap ${i + 1} van ${r.length}">${r.map((s, n) => h`<i class="${n <= i ? 'aan' : ''}"></i>`)}</div></header><div class="inhoud">${INHOUD[v.stap](v)}</div>
    <footer><p class="fout" role="alert">${v.fout}</p>${v.stap === 'doel' ? '' : h`<button class="knop" data-doe="vVerder">${v.stap === 'klaar' ? 'Start dit schema' : 'Verder'}</button>`}</footer></main>`;
});

const ga = (n) => { const r = route(); V().fout = ''; V().stap = r[r.indexOf(V().stap) + n]; teken(); window.scrollTo(0, 0); };
acties.v = ({ veld, w }) => { V()[veld] = w; if (veld === 'doel') { V().stap = 'doel'; ga(1); } else teken(); };
acties.vTerug = () => { if (V().stap === 'doel') { K.ui.vragen = null; teken(); } else ga(-1); };
acties.vStop = () => { K.ui.vragen = null; teken(); };
acties.tel = ({ veld, w, min, max }) => { const v = V(); v[veld] = Math.min(Number(max), Math.max(Number(min), v[veld] + Number(w))); if (veld === 'langste' && v.km < v.langste) v.km = v.langste; if (veld === 'km' && v.langste > v.km) v.langste = v.km; teken(); };
acties.vTempo = ({ w }) => { V().tempoSoort = w; V().fout = ''; teken(); };
acties.vM = ({ w }) => { V().m = Number(w); teken(); };
acties.vTijd = (d, el) => { V().tijd = el.value; };
acties.vErvaren = ({ w }) => { V().ervaren = w === 'true'; teken(); };
acties.vWedstrijd = ({ w }) => { V().wedstrijd = w === 'true'; V().fout = ''; teken(); };
acties.vDatum = (d, el) => { V().datum = el.value; V().fout = ''; teken(); };
acties.vStart = ({ w }) => { V().start = w; teken(); };
acties.vDag = ({ w }) => {
  const v = V();
  const d = Number(w);
  const aan = v.dagen.includes(d);
  if (aan && v.dagen.length <= 2) { v.fout = 'Kies minstens 2 dagen.'; teken(); return; }
  if (!aan && v.dagen.length >= 6) { v.fout = 'Hou minstens 1 rustdag.'; teken(); return; }
  v.fout = '';
  v.dagen = aan ? v.dagen.filter((x) => x !== d) : [...v.dagen, d].sort((a, b) => a - b);
  if (!v.dagen.includes(v.langeDag)) v.langeDag = v.dagen.at(-1);
  teken();
};
acties.vLang = ({ w }) => { V().langeDag = Number(w); teken(); };
acties.vOpbouw = ({ w }) => { V().opbouw = w; teken(); };
acties.vKracht = ({ w }) => { V().kracht = Number(w); teken(); };
acties.vVerder = () => {
  const v = V();
  v.fout = '';
  if (v.stap === 'tempo') {
    if (v.tempoSoort === 'race') { const per = (leesTijd(v.tijd) ?? 0) / (v.m / 1000); if (per < 150 || per > 900) v.fout = 'Vul je tijd in, bijvoorbeeld 27:30.'; }
    if (!v.fout && v.ervaren === null) v.fout = 'Duid nog aan of je al snelle trainingen doet.';
  }
  if (v.stap === 'wanneer' && v.wedstrijd && v.doel !== 'start' && v.doel !== 'fit' && (!isDag(v.datum) || v.datum < plus(v.start, 6) || v.datum > plus(dag(), 370))) v.fout = 'Kies een datum tussen volgende week en een jaar vanaf nu.';
  if (v.fout) { teken(); return; }
  if (v.stap !== 'klaar') { ga(1); return; }
  const p = invoer(v);
  const nieuw = proef(v);
  const profiel = { doel: v.doel, km: p.km, langste: p.langste, dagen: v.dagen, langeDag: v.langeDag, kracht: v.kracht, opbouw: v.opbouw, ...(p.zelf ? { zelf: p.zelf } : {}), ervaren: p.ervaren, vast: Boolean(v.wedstrijd && nieuw.race), sinds: v.start, ...(nieuw.race ? { datum: nieuw.race } : {}) };
  const oud = K.staat.schema ? structuredClone(K.staat) : null;
  K.ui.vragen = null;
  K.scherm = 'vandaag';
  if (location.hash !== '#vandaag') location.hash = 'vandaag';
  wijzig((s) => {
    if (s.profiel?.doel !== profiel.doel) s.wedstrijd = null;
    s.profiel = profiel; s.vorm = p.vorm; s.geschat = p.geschat; s.nee = {}; s.herplandOp = dag();
    s.schema = nieuw;
  });
  window.scrollTo(0, 0);
  if (oud) meld('Je nieuwe schema staat klaar', 'Zet terug', () => wijzig((s) => Object.assign(s, oud)));
};
acties.voorbeeld = () => { K.voorbeeld = true; K.echt = K.staat; K.staat = maakVoorbeeld(dag()); K.scherm = 'vandaag'; if (location.hash !== '#vandaag') history.replaceState(null, '', '#vandaag'); teken(); window.scrollTo(0, 0); };
acties.stopVoorbeeld = () => { verlaatVoorbeeld(); K.blad = null; K.ui = { vragen: K.staat.schema ? null : start0() }; teken(); };
export { ruw, herplan };
