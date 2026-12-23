// Alles wat je al liep, in cijfers: weken, records, tempo en je lijst met loopjes.
import { h } from '../html.js';
import { K, dag, acties, maakScherm, wijzig } from '../kern.js';
import { tabs } from '../delen.js';
import { weekstaven, metGedaan } from './schema.js';
import { DOELEN } from '../schema.js';
import { dagenTussen, maandag, plus, kort, mooi } from '../datum.js';
import { km, klok, bereik } from '../formaat.js';
import { voorspelling, tijdVoor } from '../tempo.js';
import { SOORT } from '../training.js';
import { MEDAILLES, medailles, records, weekreeks } from '../reeks.js';

const runs = () => [...K.staat.runs].sort((a, b) => b.datum.localeCompare(a.datum) || b.id.localeCompare(a.id));

/** weken tot nu, ook als je zonder schema liep */
function laatsteWeken(n) {
  const ma = maandag(dag());
  return metGedaan(Array.from({ length: n }, (_, i) => { const x = plus(ma, (i - n + 1) * 7); return { ma: x, m: K.staat.schema.weken.find((w) => w.ma === x)?.m ?? 0 }; }));
}

// ---- weken op rij en records ----
const weken = (n) => `${n} ${n === 1 ? 'week' : 'weken'}`;
const medaille = (n, aan) => h`<li class="${aan ? 'aan' : ''}"><svg viewBox="0 0 60 78" aria-hidden="true"><path d="M14 0h13l7 26H21zM46 0H33l-7 26h13z" class="lint"/><circle cx="30" cy="50" r="26" class="schijf"/><text x="30" y="59" text-anchor="middle">${n}</text></svg><span class="sr">${weken(n)}, ${aan ? 'behaald' : 'nog niet behaald'}</span></li>`;
function reeksDeel(d) {
  const r = weekreeks(K.staat, d);
  const m = medailles(r);
  const zin = r.pauze ? (r.nu ? 'Je reeks staat op pauze. Rust eerst uit, ze loopt daarna gewoon door.' : 'Rust eerst uit. Je reeks begint bij je volgende loop.')
    : !r.nu ? 'Loop deze week één keer, dan begint je reeks.'
    : !r.dezeWeek ? 'Deze week liep je nog niet. Eén loop is genoeg, hoe kort ook.'
    : m.volgende ? `Nog ${weken(m.nog)} tot je volgende medaille.` : 'Je hebt alle medailles. Een heel jaar lang, straf.';
  return h`<section class="deel" id="reeks"><h2>${r.nu ? `${weken(r.nu)} op rij` : 'Weken op rij'}</h2><p>${zin}${r.langste > r.nu ? ` Je langste reeks was ${weken(r.langste)}.` : ''}</p>
    <ul class="medailles">${MEDAILLES.map((n) => medaille(n, m.behaald.includes(n)))}</ul><p class="klein zacht">Eén loop per week telt, van maandag tot zondag. Ben je ziek of moet je eerst naar een arts, dan breekt je reeks niet. Een medaille hou je altijd.</p></section>`;
}
function recordsDeel(d) {
  const r = records(K.staat.runs, d);
  if (!r.langste) return '';
  const loop = (naam, waarde, datum, run) => h`<li><button class="rij" data-doe="open" data-naam="loop" data-id="${run}"><span class="n">${naam}<small>${mooi(datum, true)}</small></span><b class="cijfer record">${waarde}</b></button></li>`;
  const som = (naam, waarde, wanneer) => h`<li><div class="rij"><span class="n">${naam}<small>${wanneer}</small></span><b class="cijfer record">${waarde}</b></div></li>`;
  return h`<section class="deel" id="records"><h2>Je records</h2><ul class="rijen">${r.tijden.map((t) => loop(t.naam, klok(t.sec), t.datum, t.run))}${loop('Langste loop', `${km(r.langste.m)} km`, r.langste.datum, r.langste.run)}${som('Meeste km in een week', `${km(r.week.m)} km`, `week van ${mooi(r.week.van, true)}`)}${som('Meeste km in een maand', `${km(r.maand.m)} km`, mooi(r.maand.van, true).replace(/^1 /, ''))}</ul>
    <p class="klein zacht">Lees je een bestand van je horloge in, dan telt ook je snelste stuk binnen een langere loop.</p></section>`;
}

maakScherm('cijfers', () => {
  const { staat } = K;
  const d = dag();
  const lijst = runs();
  const alles = lijst.reduce((a, r) => a + r.m, 0);
  const som = (van) => lijst.filter((r) => r.datum >= van).reduce((a, r) => a + r.m, 0);
  const langste = Math.max(0, ...lijst.filter((r) => dagenTussen(r.datum, d) <= 30).map((r) => r.m));
  const meters = DOELEN[staat.profiel.doel].m;
  const v = meters ? voorspelling(staat.vorm, meters, staat.geschat) : null;
  const toon = K.ui.alleRuns ? lijst : lijst.slice(0, 6);
  return h`${tabs()}<main><header class="kop rood"><h1>Cijfers</h1><p>${lijst.length ? `${km(alles, 0)} km in ${lijst.length} ${lijst.length === 1 ? 'loop' : 'loopjes'}` : 'Na je eerste loop staat hier iets.'}</p>${weekstaven(laatsteWeken(10))}<p class="klein">Kilometers per week, de laatste 10 weken. Vol is wat je liep.</p></header>
  <section class="deel"><div class="drie"><div><b>${km(som(maandag(d)))}</b><span class="zacht">deze week</span></div><div><b>${km(som(plus(d, -27)))}</b><span class="zacht">laatste 4 weken</span></div><div><b>${km(langste)}</b><span class="zacht">langste loop in 30 dagen</span></div></div></section>
  ${recordsDeel(d)}
  <section class="deel"><h2>Je tempo nu</h2>${v ? h`<p>${DOELEN[staat.profiel.doel].naam}: ongeveer <b>${bereik(v)}</b></p>` : meters ? h`<p>Voor ${DOELEN[staat.profiel.doel].naam} schatten we geen tijd. Daar spelen het parcours en je maag te veel mee.</p>` : ''}<table class="tabel"><tbody>${[[5000, '5 km'], [10000, '10 km']].map(([m, n]) => h`<tr><th>${n} voluit</th><td>${klok(tijdVoor(staat.vorm, m))}</td></tr>`)}</tbody></table>
    <p class="klein zacht">${staat.geschat ? 'Dit is nog een ruwe schatting uit je rustige tempo. Loop eens 3 of 5 km voluit en geef dat in, dan klopt het beter.' : 'Uitgerekend uit je laatste loop voluit.'}</p></section>
  ${reeksDeel(d)}
  <section class="deel"><h2>Je loopjes</h2>${lijst.length ? h`<ul class="rijen">${toon.map((r) => h`<li data-key="${r.id}"><button class="rij" data-doe="open" data-naam="loop" data-id="${r.id}"><span class="n">${km(r.m, 2)} km<small>${kort(r.datum)}, ${SOORT[r.soort].naam.toLowerCase()}</small></span><span class="n">${klok(r.sec)}<small>${klok(r.sec / (r.m / 1000))} per km</small></span></button></li>`)}</ul>${lijst.length > 6 ? h`<button class="tekstknop" data-doe="alleRuns">${K.ui.alleRuns ? 'Toon minder' : `Toon alle ${lijst.length}`}</button>` : ''}` : h`<p>Nog niets. Je eerste loop verschijnt hier.</p>`}
    <button class="knop stil" data-doe="nieuweLoop">Geef een loop in</button></section></main>`;
});
acties.alleRuns = () => { K.ui.alleRuns = !K.ui.alleRuns; wijzig(() => {}); };
