import { NAAM } from '../naam.js';
import { h, ruw } from '../html.js';
import { K, dag, acties, maakScherm, maakBlad, wijzig, meld, open, sluit, teken, geefBestand, kopieer, inKader, verlaatVoorbeeld } from '../kern.js';
import { tabs, icoon, runVan, keuzes, tempoTekst } from '../delen.js';
import { WETEN } from '../weten.js';
import { OEFENINGEN, REEKSEN } from '../kracht.js';
import { podium } from '../figuur.js';
import { alleSessies } from '../schema.js';
import { maakAgenda } from '../horloge.js';
import { alsBackup, uitBackup, wis, leeg } from '../opslag.js';
import { hertempo } from '../bijsturen.js';
import { vormUitRace, vormUitRustig } from '../tempo.js';
import { ZONE } from '../training.js';
import { klok, leesTijd } from '../formaat.js';
import { mooi } from '../datum.js';

const rij = (doe, naam, uitleg, data = {}) => h`<li><button class="rij" data-doe="${doe}" ${ruw(Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' '))}><span class="n">${naam}<small>${uitleg}</small></span>${icoon('pijl', 22)}</button></li>`;
const link = (naar, naam, uitleg) => h`<li><a class="rij" style="text-decoration:none" href="#${naar}"><span class="n">${naam}<small>${uitleg}</small></span>${icoon('pijl', 22)}</a></li>`;

maakScherm('meer', () => h`${tabs()}<main><header class="kop"><h1>Meer</h1></header><div class="deel" style="padding-top:6px"><ul class="rijen">
  ${link('kracht', 'Kracht en rekken', '4 reeksen met bewegende uitleg')}
  ${link('weten', 'Wat we weten over lopen', `${WETEN.length} vragen, met de bron en hoe zeker het is`)}
  ${rij('open', 'Mijn tempo’s', `Rustig: ${tempoTekst('rustig')} per km`, { naam: 'tempos' })}
  ${rij('open', 'Een plan met AI', 'Laat je schema nakijken of maak er een nieuw', { naam: 'plan' })}
  ${rij('wijzigDoel', 'Doel, dagen en opbouw', 'Loop de vragen opnieuw door')}
  ${rij('agenda', 'Zet alles in je agenda', 'Een bestand voor de agenda op je gsm of computer')}
  ${rij('open', 'Back-up', K.staat.laatsteBackup ? `Laatste keer op ${mooi(K.staat.laatsteBackup)}` : 'Neem je gegevens mee of zet ze terug', { naam: 'backup' })}
  ${rij('open', `Over ${NAAM} en je gegevens`, 'Wat de app wel en niet doet', { naam: 'over' })}</ul></div></main>`);

// ---------- tempo's ----------
maakBlad('tempos', () => {
  const f = K.ui.tempo ?? { soort: 'race', m: 5000, tijd: '', fout: '' };
  return h`<div><h2>Mijn tempo’s</h2><p>${K.staat.geschat ? 'Nog een ruwe schatting.' : 'Uit een loop die je voluit liep.'}</p></div><table class="tabel"><tbody>${['rustig', 'marathon', 'drempel', 'interval'].map((z) => h`<tr><th>${ZONE[z].naam}<div class="klein zacht">${ZONE[z].gevoel}</div></th><td>${tempoTekst(z)}</td></tr>`)}</tbody></table><p class="klein zacht">In minuten per km.</p>
    <h3>Reken ze opnieuw uit</h3>${keuzes('tempoSoort', f.soort, [['race', 'Uit een tijd voluit'], ['rustig', 'Uit mijn rustige tempo']])}
    ${f.soort === 'race' ? keuzes('tempoM', f.m, [[3000, '3 km'], [5000, '5 km'], [10000, '10 km'], [21097, 'Halve']]) : ''}
    <label class="invoer"><span>${f.soort === 'race' ? 'Je tijd' : 'Je rustige tempo per km'}</span><input type="text" id="t-tijd" data-input="tempoTijd" value="${f.tijd}" placeholder="${f.soort === 'race' ? '27:30' : '7:00'}" autocomplete="off"></label><p class="fout" role="alert">${f.fout}</p><button class="knop" data-doe="tempoBewaar">Pas toe</button>`;
});
const tf = () => (K.ui.tempo ??= { soort: 'race', m: 5000, tijd: '', fout: '' });
acties.tempoSoort = ({ w }) => { tf().soort = w; tf().tijd = ''; tf().fout = ''; teken(); };
acties.tempoM = ({ w }) => { tf().m = Number(w); teken(); };
acties.tempoTijd = (d, el) => { tf().tijd = el.value; };
acties.tempoBewaar = () => {
  const f = tf();
  const sec = leesTijd(f.tijd);
  const per = sec ? (f.soort === 'race' ? sec / (f.m / 1000) : sec) : 0;
  if (per < 150 || per > 900) { f.fout = f.soort === 'race' ? 'Vul je tijd in, bijvoorbeeld 27:30.' : 'Vul een tempo in tussen 2:30 en 15:00.'; teken(); return; }
  const oud = { vorm: K.staat.vorm, geschat: K.staat.geschat, schema: K.staat.schema };
  wijzig((s) => { s.vorm = f.soort === 'race' ? vormUitRace(f.m, sec) : vormUitRustig(sec); s.geschat = f.soort !== 'race'; s.schema = hertempo(s.schema, s.vorm, dag()); });
  K.ui.tempo = null;
  sluit();
  meld('Je tempo’s zijn aangepast', 'Zet terug', () => wijzig((s) => Object.assign(s, oud)));
};

// ---------- agenda en back-up ----------
acties.agenda = async () => {
  const l = alleSessies(K.staat.schema).filter((s) => s.datum >= dag() && !s.over && !runVan(s));
  if (!l.length) { meld('Er staan geen trainingen meer in je schema'); return; }
  if (await geefBestand(`${NAAM} loopschema.ics`, maakAgenda(l, K.staat.vorm), 'text/calendar')) meld(`${l.length} trainingen klaar. Open het bestand om ze toe te voegen.`);
};
maakBlad('backup', () => h`<h2>Back-up</h2>${K.voorbeeld || !K.staat.schema ? h`<p>Heb je een back-up van een ander toestel, zet ze dan hier terug.</p>` : h`<p>Je gegevens staan enkel op dit toestel. Wis je je browser of verlies je je gsm, dan zijn ze weg. Bewaar dus af en toe een back-up.</p>
  <button class="knop" data-doe="backupUit">Bewaar een back-up</button>`}${inKader && !K.voorbeeld && K.staat.schema ? h`<button class="knop stil" data-doe="backupKopie">Kopieer mijn back-up</button>` : ''}
  <label class="knop stil bestand">Zet een back-up terug<input class="sr" type="file" accept=".json,application/json" data-change="backupIn"></label><p class="fout" role="alert">${K.ui.backupFout ?? ''}</p>${K.voorbeeld || !K.staat.schema ? '' : h`<p class="klein zacht">In het bestand staan je loopjes en wat je invulde over pijn en ziek zijn. Deel het niet met anderen.</p>
  <button class="tekstknop" data-doe="open" data-naam="wissen">Wis alles op dit toestel</button>`}`);
acties.backupUit = async () => { if (await geefBestand(`${NAAM} back-up ${dag()}.json`, alsBackup(K.staat), 'application/json')) { wijzig((s) => { s.laatsteBackup = dag(); }); meld('Back-up bewaard'); } };
acties.backupKopie = () => kopieer(alsBackup(K.staat));
acties.backupIn = async (d, el) => {
  const b = el.files?.[0];
  if (!b) return;
  const staat = b.size < 2e7 ? uitBackup(await b.text()) : null;
  if (!staat?.schema) { K.ui.backupFout = `Dit is geen back-up van ${NAAM}.`; teken(); return; }
  K.ui.backupFout = '';
  verlaatVoorbeeld();
  K.ui.vragen = null;
  const oud = K.staat;
  K.staat = staat;
  wijzig(() => {});
  sluit();
  meld('Je back-up staat terug', 'Ongedaan maken', () => { K.staat = oud; wijzig(() => {}); });
};
maakBlad('wissen', () => h`<h2>Alles wissen?</h2><p>Je schema, je loopjes en je haas verdwijnen van dit toestel. Dit kan je niet terugdraaien.</p><button class="knop" data-doe="wisAlles">Ja, wis alles</button><button class="knop stil" data-doe="sluit">Nee, laat staan</button>`);
acties.wisAlles = () => { wis(); K.staat = leeg(); K.ui = {}; K.blad = null; K.scherm = 'vandaag'; location.hash = 'vandaag'; teken(); };

maakBlad('over', () => h`<h2>Over ${NAAM}</h2><p>De haas is de loper die in een wedstrijd voorop loopt om het tempo te zetten. Deze app doet dat voor je training.</p>
  <h3>Je gegevens</h3><p>Alles blijft op dit toestel, tot je zelf iets kopieert of deelt. Er is geen account, geen server en geen teller die bijhoudt wat je doet. Lees je een bestand van je horloge in, dan bewaren we de plaats waar je liep niet. Stuur je je loopjes naar een vriend, dan staat er nooit iets in over pijn, ziek zijn of je hartslag.</p>
  <h3>Geen medisch advies</h3><p>De app rekent met vuistregels en onderzoek, en die kennen jou niet. Heb je een aandoening, ben je zwanger, neem je medicatie of liep je lang niet, vraag dan eerst raad aan je huisarts. Bij pijn op je borst, flauwvallen of plotse kortademigheid stop je en bel je 112.</p>
  <h3>Hoe komt het schema tot stand?</h3><p>Je week groeit elke keer een beetje en na 2 tot 4 weken is er een lichtere. Je lange loop wordt nooit meer dan 10% langer dan je langste van de voorbije 30 dagen, of een halve kilometer bij korte loopjes. Bij Wat we weten lees je waar dat vandaan komt.</p>
  <h3>Van anderen</h3><p>Letters: Anybody en Onest (SIL Open Font License). 3D: three.js (MIT).</p>`);

// ---------- weten ----------
const ZEKER = { 3: 'Sterk onderbouwd', 2: 'Redelijk onderbouwd', 1: 'Ervaring van coaches of experts' };
maakScherm('weten', () => {
  const q = (K.ui.zoek ?? '').toLowerCase().trim();
  const lijst = WETEN.filter((w) => !q || q.split(/\s+/).every((x) => `${w.vraag} ${w.antwoord} ${w.app} ${w.groep}`.toLowerCase().includes(x)));
  const groepen = [...new Set(lijst.map((w) => w.groep))];
  return h`${tabs()}<main><header class="kop"><a class="tekstknop" href="#meer">Terug</a><h1>Wat we weten</h1><p>De bolletjes tonen hoe zeker het is. Drie is sterk onderzoek, een is ervaring van coaches of experts.</p><label class="invoer"><span class="sr">Zoek</span><input type="text" id="zoek" data-input="zoek" value="${K.ui.zoek ?? ''}" placeholder="Zoek, bv. pijn of eten" autocomplete="off"></label></header>
    ${lijst.length ? groepen.map((g) => h`<section class="deel" data-key="${g}"><h2>${g}</h2><ul class="rijen">${lijst.filter((w) => w.groep === g).map((w) => h`<li data-key="${w.id}"><details class="weet" id="w-${w.id}"><summary>${w.vraag}<span class="zeker" role="img" aria-label="${ZEKER[w.zeker]}">${[1, 2, 3].map((n) => h`<i class="${n <= w.zeker ? 'aan' : ''}"></i>`)}</span></summary><div><p>${w.antwoord}</p><p><b>In de app:</b> ${w.app}</p><p class="klein"><b>Maar:</b> ${w.maar}</p><ul class="klein zacht">${w.bronnen.map((b) => h`<li><a href="${b.url}" target="_blank" rel="noopener noreferrer">${b.titel}</a>, ${b.wie}, ${b.waar}${b.jaar ? `, ${b.jaar}` : ''}</li>`)}</ul><p class="klein zacht">${ZEKER[w.zeker]}</p></div></details></li>`)}</ul></section>`) : h`<div class="deel"><p>Niets gevonden over "${K.ui.zoek}". Probeer een ander woord.</p></div>`}</main>`;
});
acties.zoek = (d, el) => { K.ui.zoek = el.value; teken(); };

// ---------- kracht ----------
const S = { klok: 0, beeld: 0 };
maakScherm('kracht', () => h`${tabs()}<main><header class="kop"><a class="tekstknop" href="#meer">Terug</a><h1>Kracht en rekken</h1><p>Een pop doet het voor. Je hebt niets nodig, behalve een trede en een muur.</p></header>${Object.entries(REEKSEN).map(([k, r]) => h`<section class="deel"><div class="weekkop"><h2>${r.naam}</h2><span class="klein zacht">${r.lijst.length} oefeningen</span></div><p>${r.uitleg}</p><p class="klein zacht">${r.lijst.map(([o]) => OEFENINGEN[o].naam).join(', ')}</p><button class="knop ${k === 'kracht' ? '' : 'stil'}" data-doe="kracht" data-reeks="${k}">Start</button></section>`)}</main>`);
acties.kracht = ({ reeks }) => { K.ui.kr = { reeks, i: 0, set: 0, kant: 1, fase: 'doe', rest: 0, klaar: false }; open('kracht'); };
maakBlad('kracht', () => {
  const t = K.ui.kr;
  const R = REEKSEN[t.reeks];
  if (t.klaar) return h`<h2>Klaar</h2><p>${t.reeks === 'kracht' || t.reeks === 'kort' ? 'Goed gewerkt. Het staat op gedaan voor vandaag.' : 'Goed bezig.'}</p><button class="knop" data-doe="sluit">Sluit</button>`;
  const [naam, sets, hoeveel, kanten] = R.lijst[t.i];
  const o = OEFENINGEN[naam];
  const tijd = typeof hoeveel === 'number';
  return h`<div><p class="zacht">Oefening ${t.i + 1} van ${R.lijst.length}</p><h2>${o.naam}</h2></div>${podium('oefening', { soort3d: 'oefening', oefening: naam }, { klas: 'oefening-beeld', label: `Zo doe je ${o.naam.toLowerCase()}` })}
    ${t.fase === 'rust' ? h`<div><p class="zacht">Rust</p><p class="cijfer" style="font-size:64px;line-height:1" id="kr-klok">${klok(t.rest)}</p></div><button class="knop" data-doe="krVerder">Verder</button>`
    : t.fase === 'tel' ? h`<div><p class="zacht">${kanten ? (t.kant === 1 ? 'Eerste kant' : 'Andere kant') : 'Hou vol'}</p><p class="cijfer" style="font-size:64px;line-height:1" id="kr-klok">${klok(t.rest)}</p></div><button class="knop stil" data-doe="krVerder">Klaar</button>`
    : h`<p><b>${sets > 1 ? `Set ${t.set + 1} van ${sets}: ` : ''}${tijd ? `${hoeveel} seconden` : hoeveel}${kanten ? ' per kant' : ''}</b></p><button class="knop" data-doe="${tijd ? 'krTel' : 'krKlaar'}">${tijd ? (kanten && t.kant === 2 ? 'Start de andere kant' : 'Start') : sets > 1 ? 'Set klaar' : 'Klaar'}</button>`}
    <ul class="klein">${o.hoe.map((x) => h`<li>${x}</li>`)}</ul>${o.zwaarder ? h`<p class="klein zacht">Te makkelijk? ${o.zwaarder}</p>` : ''}
    <div class="naast">${t.i > 0 ? h`<button class="tekstknop" data-doe="krNaar" data-w="-1">Vorige</button>` : h`<span></span>`}<button class="tekstknop" data-doe="krNaar" data-w="1">Sla over</button></div>`;
});
function aftellen(sec, fase, daarna) {
  clearInterval(S.klok);
  const eind = Date.now() + sec * 1000;
  Object.assign(K.ui.kr, { fase, rest: sec });
  teken();
  S.klok = setInterval(() => {
    if (K.blad?.naam !== 'kracht') { clearInterval(S.klok); return; }
    const r = Math.max(0, Math.ceil((eind - Date.now()) / 1000));
    K.ui.kr.rest = r;
    const el = document.getElementById('kr-klok');
    if (el) el.textContent = klok(r);
    if (r <= 0) { clearInterval(S.klok); navigator.vibrate?.(200); daarna(); }
  }, 200);
}
const terugNaarDoe = () => { clearInterval(S.klok); K.ui.kr.fase = 'doe'; teken(); };
function setKlaar() {
  const t = K.ui.kr;
  const R = REEKSEN[t.reeks];
  t.kant = 1;
  t.set++;
  if (t.set >= R.lijst[t.i][1]) {
    if (t.i === R.lijst.length - 1) { clearInterval(S.klok); t.klaar = true; if (['kracht', 'kort'].includes(t.reeks)) wijzig((s) => { s.kracht[dag()] = true; }); else teken(); return; }
    t.i++; t.set = 0;
  }
  if (R.rust) aftellen(R.rust, 'rust', terugNaarDoe); else terugNaarDoe();
}
acties.krKlaar = setKlaar;
acties.krTel = () => { const [, , sec, kanten] = REEKSEN[K.ui.kr.reeks].lijst[K.ui.kr.i]; aftellen(sec, 'tel', () => { if (kanten && K.ui.kr.kant === 1) { K.ui.kr.kant = 2; terugNaarDoe(); } else setKlaar(); }); };
acties.krVerder = () => { const t = K.ui.kr; clearInterval(S.klok); if (t.fase === 'rust') { terugNaarDoe(); return; } if (REEKSEN[t.reeks].lijst[t.i][3] && t.kant === 1) { t.kant = 2; terugNaarDoe(); } else setKlaar(); };
acties.krNaar = ({ w }) => { const t = K.ui.kr; const n = t.i + Number(w); clearInterval(S.klok); if (n >= REEKSEN[t.reeks].lijst.length) { t.klaar = true; teken(); return; } Object.assign(t, { i: Math.max(0, n), set: 0, kant: 1, fase: 'doe' }); teken(); };
