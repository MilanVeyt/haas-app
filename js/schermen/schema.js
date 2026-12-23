import { NAAM } from '../naam.js';
import { h, ruw } from '../html.js';
import { K, dag, acties, maakScherm, maakBlad, wijzig, meld, open, sluit, teken, geefBestand, kopieer } from '../kern.js';
import { tabs, stappenlijst, runVan, zoekSessie } from '../delen.js';
import { rij, adviesNu } from './vandaag.js';
import { DOELEN, OPBOUW, ZELF, alleSessies, opbouwVan, weekPad, weekVan } from '../schema.js';
import { basisNu, herplan, langstePerWeek } from '../bijsturen.js';
import { DAGEN, dagenTussen, kort, mooi, plus, voluit, weekdag } from '../datum.js';
import { km, duur, klok, bereik } from '../formaat.js';
import { STAND } from '../advies.js';
import { SOORT, isSnel } from '../training.js';
import { voorspelling } from '../tempo.js';
import { maakFit, trainingAlsTekst } from '../horloge.js';

const FASE = { opbouw: '', licht: 'lichte week', afbouw: 'afbouwen', wedstrijd: 'wedstrijdweek' };

export const weekstaven = (weken, klas = '') => {
  const top = Math.max(...weken.map((w) => Math.max(w.m, w.gedaan ?? 0)), 1);
  return h`<div class="weken ${klas}">${weken.map((w) => { const hg = (Math.max(w.m, w.gedaan ?? 0) / top) * 88; return h`<button class="${w.hier ? 'hier' : ''}" data-doe="naarWeek" data-w="${w.ma}" aria-label="week van ${mooi(w.ma)}: ${km(w.gedaan ?? 0)} van ${km(w.m)} km"><i style="height:${Math.max(3, hg)}%"><b style="height:${w.gedaan ? Math.min(100, (w.gedaan / Math.max(w.m, w.gedaan)) * 100) : 0}%"></b></i></button>`; })}</div>`;
};
export const metGedaan = (weken) => weken.map((w) => ({ ma: w.ma, m: w.m, hier: dagenTussen(w.ma, dag()) >= 0 && dagenTussen(w.ma, dag()) < 7, gedaan: K.staat.runs.filter((r) => { const n = dagenTussen(w.ma, r.datum); return n >= 0 && n < 7; }).reduce((a, r) => a + r.m, 0) }));

function oordeel(s) {
  if (s.haalbaar === 'goed' || s.doel === 'start' || s.doel === 'fit' || dag() > s.eind) return '';
  return h`<section class="voorstel"><h3>${s.haalbaar === 'krap' ? 'Dit is krap' : 'Dit is te vroeg'}</h3><p>Je langste loop komt tot ${km(s.topLang)} km. Voor ${DOELEN[s.doel].naam.toLowerCase()} raden we minstens ${km(s.genoeg, 0)} km aan. ${s.haalbaar === 'krap' ? 'Het kan, maar reken op een zwaar einde.' : 'Kies een latere datum of een kortere afstand, of wandel stukken.'}</p><button class="tekstknop" data-doe="wijzigDoel">Pas je doel aan</button></section>`;
}

/** staat je schema stil door botpijn, borstpijn of koorts, dan zeggen we dat ook hier */
function pauze() {
  const { advies } = adviesNu();
  if (!K.staat.vlag && STAND[advies.stand] < STAND.rust) return '';
  return h`<section class="voorstel zwart"><h3>${K.staat.vlag ? 'Je schema staat op pauze' : advies.kop}</h3><p>${K.staat.vlag ? 'Loop pas weer als het is nagekeken. Daarna bouwen we rustig op.' : 'Vandaag loop je niet. Wat je mist, hoef je niet in te halen.'}</p>${K.staat.vlag ? h`<button class="tekstknop" data-doe="open" data-naam="nagekeken">Het is nagekeken</button>` : ''}</section>`;
}

maakScherm('schema', () => {
  const s = K.staat.schema;
  const d = dag();
  const nu = weekVan(s, d);
  const voorbij = s.weken.filter((w) => plus(w.ma, 6) < d);
  const komt = s.weken.filter((w) => plus(w.ma, 6) >= d);
  const nog = s.race ? dagenTussen(d, s.race) : null;
  const blok = (w) => h`<section class="deel" id="week-${w.ma}" data-key="${w.ma}"><div><div class="weekkop"><h2>${w === nu ? 'Deze week' : `Week ${w.nr}`}</h2><span class="zacht klein">${km(w.m)} km</span></div><p class="klein zacht">${kort(w.ma)} tot ${kort(plus(w.ma, 6))}${FASE[w.fase] ? `, ${FASE[w.fase]}` : ''}</p></div>
    <ul class="rijen">${w.sessies.map(rij)}</ul>${w.kracht.length ? h`<p class="klein zacht">Kracht op ${w.kracht.map((x) => DAGEN[weekdag(x)]).join(' en ')}</p>` : ''}</section>`;
  return h`${tabs()}<main><header class="kop rood"><h1>${DOELEN[s.doel].naam}</h1><p>${s.race ? `${voluit(s.race)}${nog > 0 ? `, nog ${nog < 14 ? `${nog} ${nog === 1 ? 'dag' : 'dagen'}` : `${Math.round(nog / 7)} weken`}` : ''}` : s.doel === 'start' ? 'Naar 30 minuten lopen zonder stoppen' : `Tot ${mooi(s.eind)}`}</p>${weekstaven(metGedaan(s.weken))}<p class="klein">Kilometers per week. Vol is wat je al liep.</p></header>
    ${pauze()}${oordeel(s)}<div class="deel"><button class="knop stil" data-doe="open" data-naam="aanpassen">Pas mijn schema aan</button>${s.race && nog >= 0 ? h`<button class="tekstknop" data-doe="open" data-naam="wedstrijd">Je wedstrijdplan</button>` : ''}</div>
    ${komt.map(blok)}
    ${voorbij.length ? h`<div class="deel"><button class="tekstknop" data-doe="toonVoorbij">${K.ui.voorbij ? 'Verberg de vorige weken' : `Toon de vorige ${voorbij.length === 1 ? 'week' : `${voorbij.length} weken`}`}</button></div>${K.ui.voorbij ? voorbij.map(blok) : ''}` : ''}</main>`;
});
acties.toonVoorbij = () => { K.ui.voorbij = !K.ui.voorbij; teken2(); };
acties.naarWeek = ({ w }) => {
  if (K.scherm !== 'schema') { location.hash = 'schema'; }
  if (plus(w, 6) < dag()) K.ui.voorbij = true;
  teken2();
  requestAnimationFrame(() => document.getElementById(`week-${w}`)?.scrollIntoView({ behavior: 'smooth' }));
};
const teken2 = () => wijzig(() => {});

// ---- een training ----
maakBlad('sessie', ({ id }) => {
  const s = zoekSessie(id);
  if (!s) return h`<h2>Deze training is weg</h2><p>Je schema is intussen aangepast.</p>`;
  const r = runVan(s);
  const { sessie, advies } = adviesNu();
  const vandaag = s.datum === dag();
  const toon = vandaag && sessie?.id === s.id && advies.sessie ? advies.sessie : s;
  const niet = !r && (K.staat.vlag || (vandaag && STAND[advies.stand] >= STAND.rust)); // vandaag of voorlopig niet lopen
  const mag = !r && s.datum >= dag() && s.soort !== 'wedstrijd';
  const race = s.soort === 'wedstrijd';
  const v = race ? voorspelling(K.staat.vorm, s.m, K.staat.geschat) : null;
  return h`<div><p class="zacht">${voluit(s.datum)}</p><h2>${toon.titel}</h2><p>${km(toon.m)} km${race ? '' : `, ongeveer ${duur(toon.sec)}`}</p></div>
    ${niet ? h`<div class="advies zwaar"><h3>${K.staat.vlag ? 'Eerst laten nakijken' : advies.kop}</h3><p class="klein">${K.staat.vlag ? 'Loop pas weer als een arts of kinesist zegt dat het mag.' : advies.teksten[0]}</p></div>` : ''}
    ${toon !== s && advies.was ? h`<div class="advies"><p class="klein">In je schema stond ${s.titel.toLowerCase()} van ${km(s.m)} km. ${advies.teksten[0]}</p></div>` : ''}
    ${race ? h`<div class="stappen"><p>${v ? `We verwachten ${bereik(v)}. Begin aan ${klok(v[1] / (s.m / 1000))} per km, versnellen kan later nog.` : 'Voor deze afstand schatten we geen tijd: het parcours, het weer en je maag spelen te veel mee. Begin traag en wandel de bergjes op.'}</p><ul class="klein"><li>Probeer niets nieuws: zelfde schoenen, zelfde ontbijt.</li><li>Heb je koorts of pijn op je borst, start dan niet.</li></ul>${r ? '' : h`<button class="knop" data-doe="open" data-naam="wedstrijd">Maak je wedstrijdplan</button>`}</div>` : stappenlijst(toon.stappen)}
    ${toon.soort === 'heuvel' ? h`<p class="klein">Geen heuvel in de buurt? Neem een brug of trap, of loop dezelfde stukken vlot op het vlakke.</p>` : ''}
    <p class="klein"><b>Waarom?</b> ${s.waarom}</p>
    ${r ? h`<button class="knop" data-doe="open" data-naam="loop" data-id="${r.id}">Bekijk je loop</button>` : h`<div class="stappen">${vandaag && advies.sessie && advies.stand !== 'vraag' && !K.staat.vlag ? h`<button class="knop" data-doe="startLoop">Start</button>` : ''}${s.datum <= dag() ? h`<button class="knop stil" data-doe="nieuweLoop" data-sessie="${s.id}">Al gelopen, geef het in</button>` : ''}</div>`}
    ${mag ? h`<div class="naast"><button class="tekstknop" data-doe="open" data-naam="verplaats" data-id="${s.id}">Verplaats</button><button class="tekstknop" data-doe="slaOver" data-id="${s.id}">${s.over ? 'Toch doen' : 'Sla over'}</button>${niet || (vandaag && advies.stand === 'vraag') ? '' : h`<button class="tekstknop" data-doe="open" data-naam="horloge" data-id="${s.id}">Naar je horloge</button>`}</div>` : ''}`;
});
acties.slaOver = ({ id }) => { const s = zoekSessie(id); const over = !s.over; wijzig(() => { if (over) s.over = true; else delete s.over; }); sluit(); if (over) meld('Overgeslagen. Je hoeft niets in te halen.', 'Toch doen', () => wijzig(() => { const x = zoekSessie(id); if (x) delete x.over; })); };

maakBlad('verplaats', ({ id }) => {
  const s = zoekSessie(id);
  const w = K.staat.schema.weken.find((x) => x.sessies.includes(s));
  const zwaar = (x) => SOORT[x.soort].zwaar;
  return h`<div><h2>Verplaats</h2><p>${s.titel}, nu op ${DAGEN[weekdag(s.datum)]}</p></div><ul class="rijen">${DAGEN.map((n, i) => {
    const x = plus(w.ma, i);
    if (x < dag() || x === s.datum || (K.staat.schema.race && x >= K.staat.schema.race)) return '';
    const daar = w.sessies.find((q) => q.datum === x && q !== s);
    if (daar && runVan(daar)) return '';
    const buur = zwaar(s) && alleSessies(K.staat.schema).some((q) => q !== s && q !== daar && zwaar(q) && !q.over && Math.abs(dagenTussen(q.datum, x)) === 1);
    return h`<li><button class="rij" data-doe="verplaatsNaar" data-id="${id}" data-w="${x}"><span class="n">${n}<small>${daar ? `wisselt met ${daar.titel.toLowerCase()}` : 'rustdag'}${buur ? ', naast een andere zware training' : ''}</small></span></button></li>`;
  })}</ul><p class="klein zacht">Zet liefst een rustige dag tussen twee zware trainingen.</p>`;
});
acties.verplaatsNaar = ({ id, w: x }) => {
  const s = zoekSessie(id);
  const van = s.datum;
  const w = K.staat.schema.weken.find((q) => q.sessies.includes(s));
  const ruil = (a, b) => wijzig(() => { const daar = w.sessies.find((q) => q.datum === b && q !== s); if (daar) daar.datum = a; s.datum = b; s.verplaatst = true; w.sessies.sort((p, q) => p.datum.localeCompare(q.datum)); });
  ruil(van, x);
  sluit();
  meld(`Verplaatst naar ${DAGEN[weekdag(x)]}`, 'Zet terug', () => ruil(x, van));
};

maakBlad('horloge', ({ id }) => {
  const s = zoekSessie(id);
  return h`<div><h2>Naar je horloge</h2><p>${s.titel}, ${voluit(s.datum)}</p></div><button class="knop" data-doe="fit" data-id="${id}">Bewaar het Garmin-bestand</button>
    <div class="klein stappen"><p>Zo zet je het op een Garmin:</p><ol><li>1. Open ${NAAM} op je computer en bewaar dit bestand daar.</li><li>2. Steek je horloge in met de kabel.</li><li>3. Zet het bestand in de map GARMIN en daarin NewFiles.</li><li>4. Trek de kabel uit. De training staat bij Trainingen op je horloge.</li></ol><p class="zacht">Rechtstreeks doorsturen zonder kabel kan niet: daarvoor vraagt Garmin een server en een contract.</p></div>
    <button class="knop stil" data-doe="kopieerSessie" data-id="${id}">Kopieer als tekst</button>`;
});
acties.fit = async ({ id }) => { const s = zoekSessie(id); if (await geefBestand(`${s.datum} ${s.titel}.fit`, maakFit(s, K.staat.vorm), 'application/octet-stream')) meld('Bestand bewaard'); };
acties.kopieerSessie = ({ id }) => kopieer(trainingAlsTekst(zoekSessie(id), K.staat.vorm));

// ---- schema aanpassen ----
maakBlad('aanpassen', () => h`<div><h2>Pas je schema aan</h2><p>We rekenen vanaf vandaag opnieuw. Wat voorbij is, blijft staan. Trainingen die je verplaatste, staan daarna weer op hun gewone dag.</p></div><ul class="rijen">
  ${[...(K.staat.schema.doel === 'start' ? [['zwaar', 'Het is te zwaar', 'Een week terug, en vandaar weer verder'], ['licht', 'Het is te licht', 'Een week vooruit']] : [['zwaar', 'Het is te zwaar', 'Een lichte week, daarna rustiger opbouwen'], ['licht', 'Het is te licht', 'Je week groeit sneller. Je langste loop blijft hoogstens 10% per keer groeien']]), ['pauze', 'Ik liep een tijd niet', 'Ziek, geblesseerd of op reis: lager herbeginnen']].map(([w, n, t]) => h`<li><button class="rij" data-doe="pasAan" data-w="${w}"><span class="n">${n}<small>${t}</small></span></button></li>`)}
  ${K.staat.profiel.doel === 'start' ? '' : h`<li><button class="rij" data-doe="open" data-naam="opbouw"><span class="n">Hoe je opbouwt<small>Nu ${opbouwVan(K.staat.profiel).naam.toLowerCase()}, ${opbouwVan(K.staat.profiel).ritme}</small></span></button></li>`}
  <li><button class="rij" data-doe="wijzigDoel"><span class="n">Ander doel, andere dagen of datum<small>Loop de vragen opnieuw door</small></span></button></li></ul>`);
acties.pasAan = ({ w }) => {
  const p = K.staat.profiel;
  const p0 = p.opbouw;
  const lager = { stevig: 'gewoon', gewoon: 'rustig', rustig: 'rustig' }[p.opbouw];
  const hoger = { rustig: 'gewoon', gewoon: 'stevig', stevig: 'stevig' }[p.opbouw];
  const laatste = K.staat.runs.map((r) => r.datum).sort().at(-1);
  const begint = K.staat.schema.doel === 'start';
  const keuze = begint ? { stap: { zwaar: -3, licht: 3, pauze: -3 }[w] } : { zwaar: { factor: 0.92, eersteLicht: true, opbouw: lager }, licht: { opbouw: hoger }, pauze: { factor: 0.75, ...(laatste && laatste >= p.sinds ? { basisOp: laatste } : {}) } }[w];
  if (!begint && w === 'licht' && p.opbouw === 'zelf') { open('opbouw'); return; }
  if (dag() > K.staat.schema.eind) { sluit(); meld('Je schema zit erop. Kies een nieuw doel.'); return; }
  if (!begint && w === 'licht' && p.opbouw === 'stevig') { sluit(); meld('Je zit al op de snelste opbouw. Loop een test voluit om je tempo’s aan te scherpen.'); return; }
  const oud = structuredClone(K.staat);
  wijzig((s) => { if (keuze.opbouw) s.profiel.opbouw = keuze.opbouw; s.schema = herplan(s, dag(), keuze); s.herplandOp = dag(); });
  sluit();
  const race = K.staat.schema.race;
  meld(race && race !== oud.schema.race ? `Aangepast. Je einddatum is nu ${mooi(race)}.` : keuze.opbouw && keuze.opbouw !== p0 ? `Aangepast, opbouw: ${OPBOUW[keuze.opbouw].naam.toLowerCase()}` : 'Je schema is aangepast', 'Zet terug', () => wijzig((s) => Object.assign(s, oud)));
};
// ---- 2+1, 3+1 of zelf kiezen ----
const gekozen = () => K.blad.keuze ?? { opbouw: K.staat.profiel.opbouw, zelf: K.staat.profiel.zelf ?? { ...ZELF.standaard } };
/** km per week voor de eerste 8 weken van zo'n opbouw, vanaf wat je nu loopt */
export function voorproef(staat, keuze, d) {
  const nu = basisNu(staat, d);
  const perWeek = langstePerWeek(staat, d);
  return weekPad({ ...staat.profiel, ...keuze, vorm: staat.vorm, km: Math.max(4, nu.km), langste: Math.max(2, perWeek[0]), perWeek }, 12).weken.slice(0, 8);
}
maakBlad('opbouw', () => {
  const k = gekozen();
  const weken = voorproef(K.staat, k, dag());
  const top = Math.max(...weken.map((w) => w.m));
  const teller = (veld, naam, [min, max], eenheid) => h`<div class="invoer"><span>${naam}</span><div class="teller"><button type="button" data-doe="opZelf" data-veld="${veld}" data-w="-1" aria-label="Minder" ${k.zelf[veld] <= min ? ruw('disabled') : ''}>&minus;</button><div><span class="cijfer">${k.zelf[veld]}${eenheid}</span></div><button type="button" data-doe="opZelf" data-veld="${veld}" data-w="1" aria-label="Meer" ${k.zelf[veld] >= max ? ruw('disabled') : ''}>+</button></div></div>`;
  return h`<div><h2>Hoe bouw je op?</h2><p>Een paar weken meer, dan een week minder.</p></div><div class="doelen">${Object.entries(OPBOUW).map(([id, o]) => { const s = opbouwVan({ opbouw: id, zelf: k.zelf }); return h`<button class="doel" data-doe="opKies" data-w="${id}" aria-pressed="${String(k.opbouw === id)}"><span><b>${o.naam}</b><span>${id === 'zelf' ? o.uitleg : s.uitleg.replace(/^.*?: /, '').replace(/^./, (x) => x.toUpperCase())}</span></span><b>${s.ritme}</b></button>`; })}</div>
    ${k.opbouw === 'zelf' ? h`${teller('groei', 'Zoveel groeit je week', ZELF.groei, '%')}${teller('weken', 'Weken groeien voor een lichte week', ZELF.weken, '')}` : ''}
    <div class="invoer"><span>Zo groeit je week dan ongeveer</span><ol class="proef">${weken.map((w) => h`<li class="${w.fase === 'licht' ? 'licht' : ''}"><i style="height:${Math.round((w.m / top) * 70)}px"></i><b>${km(w.m, 0)}</b></li>`)}</ol><p class="klein zacht">Kilometers per week, de lichte weken in het grijs. In je schema kan het iets verschillen door je trainingen en je einddatum.</p></div>
    <p class="klein zacht">Zo werken veel coaches. Dat een van deze ritmes beter is, is niet bewezen. Je lange loop groeit bij elke keuze hoogstens 10% per keer.</p><button class="knop" data-doe="opBewaar">Pas mijn schema aan</button>`;
});
acties.opKies = ({ w }) => { K.blad.keuze = { ...gekozen(), opbouw: w }; teken(); };
acties.opZelf = ({ veld, w }) => { const k = gekozen(); const [min, max] = ZELF[veld]; K.blad.keuze = { ...k, zelf: { ...k.zelf, [veld]: Math.min(max, Math.max(min, k.zelf[veld] + Number(w))) } }; teken(); };
acties.opBewaar = () => {
  const k = gekozen();
  const oud = structuredClone(K.staat);
  wijzig((s) => {
    s.profiel.opbouw = k.opbouw;
    if (k.opbouw === 'zelf') s.profiel.zelf = k.zelf; else delete s.profiel.zelf;
    s.schema = herplan(s, dag());
    s.herplandOp = dag();
  });
  sluit();
  meld(`Aangepast, opbouw: ${opbouwVan(K.staat.profiel).naam.toLowerCase()} (${opbouwVan(K.staat.profiel).ritme})`, 'Zet terug', () => wijzig((s) => Object.assign(s, oud)));
};
maakBlad('nagekeken', () => h`<h2>Is het nagekeken?</h2><p>Loop pas weer als een arts of kinesist zegt dat het mag. Kreeg je een eigen opbouw mee, volg dan die en niet dit schema.</p><button class="knop" data-doe="vlagWeg" data-w="ja">Ja, ik mag weer lopen</button><button class="knop stil" data-doe="sluit">Nog niet</button><button class="tekstknop" data-doe="vlagWeg" data-w="fout">Ik tikte verkeerd</button>`);
acties.vlagWeg = ({ w }) => {
  wijzig((s) => {
    const s0 = s.vlag.sinds;
    const weg = dagenTussen(s0, dag());
    // je reeks weken loopt gewoon door na een verplichte rust
    if (w === 'ja') s.pauzes = [...(s.pauzes ?? []), { van: s0, tot: dag() }];
    s.vlag = null;
    delete s.checks[dag()];
    if (w === 'ja' && weg >= 3) { s.schema = herplan(s, dag(), { factor: weg < 14 ? 0.8 : weg < 28 ? 0.65 : 0.5, basisOp: s0 }); s.herplandOp = dag(); }
  });
  sluit();
};
export { ruw, isSnel, open };
