import { NAAM } from '../naam.js';
import { h, ruw } from '../html.js';
import { K, dag, acties, maakScherm, wijzig, meld, inKader, open } from '../kern.js';
import { avatar, woordmerk, blokjes } from '../figuur.js';
import { wezen } from '../mannetje.js';
import { gegroeid } from './jij.js';
import { tabs, keuzes, icoon, runVan } from '../delen.js';
import { adviesVoor, PLEKKEN, STAND } from '../advies.js';
import { voorstel, herplan, hertempo, grensNu } from '../bijsturen.js';
import { alleSessies, weekVan } from '../schema.js';
import { DAGEN, DAGEN_KORT, dagenTussen, mooi, plus, voluit, weekdag } from '../datum.js';
import { km, duur, klok } from '../formaat.js';
import { SOORT, kortOm } from '../training.js';
import { weekreeks } from '../reeks.js';
import { REEKSEN } from '../kracht.js';

export function adviesNu() {
  const { staat } = K;
  const d = dag();
  const sessie = alleSessies(staat.schema).find((s) => s.datum === d && !s.over) ?? null;
  const vorige = Object.entries(staat.checks).filter(([x]) => dagenTussen(x, d) <= 14 && x < d).map(([x, c]) => ({ dag: x, ...c }));
  const laatsteLoop = [...staat.runs].map((r) => r.datum).filter((x) => x < d).sort().at(-1);
  return { sessie, ...{ advies: adviesVoor({ sessie, check: staat.checks[d] ?? null, vorige, vandaag: d, laatsteLoop, vlag: staat.vlag, vorm: staat.vorm, grens: grensNu(staat, d) }) } };
}

const volgendeNa = (d) => alleSessies(K.staat.schema).find((s) => s.datum > d && !s.over && !runVan(s));
const wanneer = (d) => { const n = dagenTussen(dag(), d); return n === 1 ? 'morgen' : n < 7 ? DAGEN[weekdag(d)] : mooi(d); };

function hoofd() {
  const { staat } = K;
  const d = dag();
  const week = weekVan(staat.schema, d);
  const { sessie, advies } = adviesNu();
  const gelopen = sessie ? runVan(sessie) : staat.runs.find((r) => r.datum === d);
  const nr = week ? `Week ${week.nr} van ${staat.schema.weken.length}` : '';
  const vlak = (klas, titel, inhoud, actie) => h`<section class="vandaag ${klas}"><div class="balk">${woordmerk(30, klas === 'stop' ? '#0b0b0b' : 'var(--rood)')}<span class="wie"><span class="klein">${nr}</span><a href="#jij" aria-label="Jij">${avatar('ik', wezen(staat))}</a></span></div>
    <div class="titel"><p>${voluit(d)}</p><h1>${titel}</h1></div><div class="inhoud">${inhoud}</div>${actie ? h`<div class="actie">${actie}</div>` : ''}</section>`;

  if (staat.actief) {
    const a = staat.actief;
    const mag = !a.klaar && STAND[advies.stand] < STAND.vraag;
    return vlak(mag || a.klaar ? 'rood' : 'stop', a.klaar ? 'Nog niet bewaard' : mag ? a.titel : 'Loop niet verder', h`<p>${a.klaar ? `Je liep ${klok(a.totaal)}. Vul nog in hoe het ging.` : `Je training staat op pauze op ${klok(a.totaal)}.`}</p>${mag || a.klaar ? '' : h`<p class="klein">${advies.teksten[0]}</p>`}`,
      h`${mag ? h`<button class="knop" data-doe="hervat">Ga verder</button>` : ''}<button class="${mag ? 'tekstknop' : 'knop'}" data-doe="stopActief">${a.klaar ? 'Vul verder in' : 'Stop en bewaar'}</button><button class="tekstknop" data-doe="open" data-naam="weggooien">Gooi deze loop weg</button>`);
  }
  if (advies.stand === 'stop' || (advies.stand === 'rust' && sessie)) return vlak('stop', advies.kop, h`${advies.teksten.map((t) => h`<p class="klein">${t}</p>`)}${advies.was ? h`<p class="klein">In je schema stond ${advies.was.titel.toLowerCase()}. Die hoef je niet in te halen.</p>` : ''}`, staat.vlag ? h`<button class="knop" data-doe="open" data-naam="nagekeken">Het is nagekeken</button>` : '');
  if (gelopen) {
    const v = volgendeNa(d);
    return vlak('rood', gelopen.soort === 'wedstrijd' ? 'Gehaald' : 'Gedaan', h`<p>${km(gelopen.m, 2)} km in ${klok(gelopen.sec)}</p><p class="klein">${klok(gelopen.sec / (gelopen.m / 1000))} per km</p>${v ? h`<p class="klein">Hierna: ${v.titel.toLowerCase()} van ${km(v.m)} km, ${wanneer(v.datum)}.</p>` : ''}`, h`<button class="knop" data-doe="open" data-naam="loop" data-id="${gelopen.id}">Bekijk je loop</button>`);
  }
  if (d > staat.schema.eind) return vlak('rood', 'Je schema zit erop', h`<p>Neem eerst rust. Na een halve of hele marathon zijn 1 tot 2 weken zonder schema heel gewoon.</p>`, h`<button class="knop" data-doe="nieuwDoel">Kies een nieuw doel</button>`);
  if (!sessie) {
    const v = volgendeNa(d);
    const start = d < staat.schema.start || (v && !alleSessies(staat.schema).some((s) => s.datum < d));
    return vlak('rood', start ? 'Bijna van start' : 'Rustdag', h`<p>${start ? '' : 'Vandaag word je sterker van wat je al deed.'}</p>${v ? h`<p class="klein">Hierna: ${v.titel.toLowerCase()} van ${km(v.m)} km, ${wanneer(v.datum)}.</p>` : ''}`, h`<button class="knop stil" data-doe="nieuweLoop">Toch gelopen? Geef het in</button>`);
  }
  const s = advies.sessie ?? sessie;
  const race = s.soort === 'wedstrijd';
  const meer = [race ? '' : `ongeveer ${duur(s.sec)}`, kortOm(s)].filter(Boolean);
  return vlak('rood', s.titel, h`${advies.was ? h`<p class="was">${advies.was.titel}, ${km(advies.was.m)} km</p>` : ''}<p class="groot getal">${km(s.m)}<small> km</small></p>${meer.map((t) => h`<p>${t}</p>`)}${s.stappen.length > 1 ? blokjes(s.stappen, { breed: 350, hoog: 56, groot: true }) : ''}`,
    advies.stand === 'vraag' ? h`<button class="knop" data-doe="naarGevoel">Vul in hoe je je voelt</button><p class="klein">${advies.teksten[0]}</p>`
      : h`<button class="knop" data-doe="startLoop">${race ? 'Start je wedstrijd' : 'Start'}</button><div class="naast"><button class="tekstknop" data-doe="open" data-naam="sessie" data-id="${sessie.id}">Bekijk de stappen</button><button class="tekstknop" data-doe="nieuweLoop" data-sessie="${sessie.id}">Al gelopen</button></div>`);
}

function gevoel() {
  const d = dag();
  const c = K.staat.checks[d];
  const { advies } = adviesNu();
  if (K.staat.vlag) return '';
  const pijn = c?.gevoel === 'pijn' ? h`<div class="uitklap">
      <label class="invoer"><span>Hoe erg? ${c.pijn == null ? 'Schuif' : `${c.pijn} op 10`}</span><input type="range" min="0" max="10" step="1" value="${c.pijn ?? 0}" id="pijn" data-change="pijn" aria-label="Pijn van 0 tot 10"></label>
      <div class="invoer"><span>Waar?</span>${keuzes('plek', c.plek, PLEKKEN.map((p) => [p, p]))}</div>
      ${c.plek && c.plek !== 'borst' ? h`<div class="invoer"><span>Zit het op één vaste plek in een bot, die pijn doet als je erop duwt?</span>${keuzes('bot', c.bot, [['true', 'Ja'], ['false', 'Nee']])}</div><div class="invoer"><span>Loop je mank?</span>${keuzes('mank', c.mank, [['true', 'Ja'], ['false', 'Nee']])}</div>` : ''}</div>` : '';
  const ziek = c?.gevoel === 'ziek' ? h`<div class="uitklap"><div class="invoer"><span>Wat heb je?</span>${keuzes('ziek', c.ziek, [['verkouden', 'Snotneus'], ['hoest', 'Diepe hoest of pijn over mijn hele lijf'], ['koorts', 'Koorts'], ['buik', 'Buikklachten']])}</div></div>` : '';
  return h`<section class="deel" id="gevoel"><h2>Hoe voel je je?</h2>${keuzes('gevoel', c?.gevoel, [['goed', 'Goed'], ['stijf', 'Stijf'], ['moe', 'Moe'], ['pijn', 'Pijn'], ['ziek', 'Ziek']], 'gelijk')}${pijn}${ziek}
    ${advies.teksten.length && (c || !['gewoon', 'vraag'].includes(advies.stand)) ? h`<div class="advies ${STAND[advies.stand] >= 4 ? 'zwaar' : ''}" role="status"><h3>${advies.kop}</h3>${advies.teksten.map((t) => h`<p class="klein">${t}</p>`)}</div>` : c?.gevoel === 'goed' ? h`<p class="zacht" role="status">Mooi. Je schema blijft zoals het is.</p>` : ''}</section>`;
}

function weekstrook() {
  const d = dag();
  const w = weekVan(K.staat.schema, d);
  if (!w) return '';
  const runs = K.staat.runs.filter((r) => dagenTussen(w.ma, r.datum) >= 0 && dagenTussen(w.ma, r.datum) < 7);
  const gedaan = runs.reduce((a, r) => a + r.m, 0);
  return h`<section class="deel"><h2>Deze week</h2><div class="week">${DAGEN_KORT.map((n, i) => {
    const x = plus(w.ma, i);
    const s = w.sessies.find((q) => q.datum === x && !q.over);
    const r = (s && runVan(s)) ?? runs.find((q) => q.datum === x);
    const klas = r ? 'klaar' : !s ? 'rust' : x < d ? 'gemist' : SOORT[s.soort].zwaar ? 'zwaar' : '';
    const bol = h`<span class="bol ${klas}">${r ? km(r.m, 0) : s ? km(s.m, 0) : ''}</span>`;
    const label = `${DAGEN[i]}: ${r ? `${km(r.m)} km gelopen` : s ? `${s.titel}, ${km(s.m)} km${x < d ? ', niet gelopen' : ''}` : 'rust'}`;
    return r || s ? h`<button class="${x === d ? 'nu' : ''}" data-doe="open" data-naam="${r ? 'loop' : 'sessie'}" data-id="${r ? r.id : s.id}" aria-label="${label}">${n}${bol}</button>` : h`<span class="dag ${x === d ? 'nu' : ''}" aria-label="${label}">${n}${bol}</span>`;
  })}</div><div class="meter" aria-hidden="true"><i style="width:${Math.min(100, (gedaan / Math.max(1, w.m)) * 100)}%"></i></div><p class="klein zacht">${km(gedaan)} van ${km(w.m)} km gelopen${opRij(d)}</p></section>`;
}
const opRij = (d) => { const r = weekreeks(K.staat, d); return r.nu > 1 && !r.pauze ? h`. <a href="#cijfers">${r.nu} weken op rij</a>` : ''; };

function straks() {
  const d = dag();
  const { staat } = K;
  const lijst = alleSessies(staat.schema).filter((s) => s.datum > d && !s.over && !runVan(s)).slice(0, 3);
  const { advies } = adviesNu();
  // met koorts, botpijn of andere ernstige pijn ook geen kracht
  const kracht = STAND[advies.stand] < STAND.rust && weekVan(staat.schema, d)?.kracht.includes(d);
  return h`${kracht ? h`<section class="deel"><h2>Kracht vandaag</h2><ul class="rijen"><li><button class="rij" data-doe="kracht" data-reeks="kracht"><span class="n">${REEKSEN.kracht.naam}<small>${staat.kracht[d] ? 'Gedaan' : REEKSEN.kracht.uitleg}</small></span>${staat.kracht[d] ? h`<span class="vink">${icoon('vink', 18)}</span>` : icoon('pijl', 22)}</button></li></ul></section>` : ''}
  ${lijst.length ? h`<section class="deel"><h2>Hierna</h2><ul class="rijen">${lijst.map((s) => rij(s))}</ul></section>` : ''}`;
}
export const rij = (s) => {
  const r = runVan(s);
  const [, m, dg] = s.datum.split('-').map(Number);
  return h`<li data-key="${s.id}"><button class="rij dag ${r ? 'gedaan' : ''} ${s.datum === dag() ? 'nu' : ''}" data-doe="open" data-naam="sessie" data-id="${s.id}"><span class="d">${DAGEN_KORT[weekdag(s.datum)]}<b>${dg}</b></span><span class="n">${s.titel}<small>${s.over ? 'Overgeslagen' : r ? `${km(r.m)} km in ${klok(r.sec)}` : `${km(s.m)} km${kortOm(s) ? `, ${kortOm(s)}` : s.soort === 'wedstrijd' ? '' : `, ${duur(s.sec)}`}`}</small></span>${r ? h`<span class="vink">${icoon('vink', 18)}</span>` : blokjes(s.stappen)}</button></li>`;
};

function voorstelBlok() {
  const v = K.staat.actief ? null : voorstel(K.staat, dag(), adviesNu().advies.stand);
  K.ui.voorstel = v;
  return v ? h`<section class="voorstel"><h3>${v.kop}</h3><p>${v.tekst}</p><div class="naast"><button class="tekstknop" data-doe="voorstelJa">${v.ja}</button><button class="tekstknop zacht" data-doe="voorstelNee">Laat zo</button></div></section>` : '';
}
const opScherm = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installeer() {
  if (K.voorbeeld || inKader || opScherm() || K.staat.nee.installeer) return '';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return h`<section class="voorstel"><h3>Zet ${NAAM} op je beginscherm</h3><p>${ios ? 'Tik in Safari op de deelknop en kies "Zet op beginscherm". Dan blijven je gegevens beter bewaard en werkt de app ook zonder internet.' : 'Open het menu van je browser en kies "App installeren" of "Toevoegen aan startscherm". Dan werkt de app ook zonder internet.'}</p><button class="tekstknop" data-doe="weg" data-w="installeer">Begrepen</button></section>`;
}

maakScherm('vandaag', () => h`${tabs()}<main>${hoofd()}${gegroeid() ? h`<a class="gegroeid" href="#jij">${avatar('groei', { ...wezen(K.staat), vorm: gegroeid().vorm }, { heel: true, schim: true })}<span><b>Je haas is gegroeid</b><small>Bekijk hem</small></span></a>` : ''}${voorstelBlok()}<div class="twee">${gevoel()}${weekstrook()}</div>${straks()}${installeer()}</main>`);

// ---- acties ----
const check = (f) => wijzig((s) => {
  const d = dag();
  const c = { ...(s.checks[d] ?? {}) };
  f(c);
  s.checks[d] = c;
  if (c.gevoel === 'pijn' && c.plek === 'borst') s.vlag = { soort: 'borst', sinds: d };
  else if (c.gevoel === 'pijn' && c.bot) s.vlag = { soort: 'bot', sinds: d };
});
acties.gevoel = ({ w }) => { check((c) => { if (c.gevoel !== w) for (const k of Object.keys(c)) delete c[k]; c.gevoel = w; }); };
acties.pijn = (d, el) => check((c) => { c.pijn = Number(el.value); });
acties.plek = ({ w }) => check((c) => { c.plek = w; });
acties.bot = ({ w }) => check((c) => { c.bot = w === 'true'; });
acties.mank = ({ w }) => check((c) => { c.mank = w === 'true'; });
acties.ziek = ({ w }) => check((c) => { c.ziek = w; });
acties.naarGevoel = () => document.getElementById('gevoel')?.scrollIntoView({ behavior: 'smooth' });
acties.weg = ({ w }) => wijzig((s) => { s.nee[w] = dag(); });
acties.voorstelNee = () => wijzig((s) => { s.nee[K.ui.voorstel.sleutel] = dag(); });
acties.voorstelJa = () => {
  const v = K.ui.voorstel;
  const oud = structuredClone(K.staat);
  wijzig((s) => {
    if (v.soort === 'vorm') { s.vorm = v.vorm; s.geschat = false; s.vormVan = v.run; s.schema = hertempo(s.schema, s.vorm, dag()); } else {
      if (v.opbouw) s.profiel.opbouw = v.opbouw;
      s.schema = herplan(s, dag(), v);
      s.herplandOp = dag();
    }
  });
  const race = K.staat.schema.race;
  meld(race && race !== oud.schema.race ? `Aangepast. Je einddatum is nu ${mooi(race)}.` : 'Je schema is aangepast', 'Zet terug', () => wijzig((s) => { Object.assign(s, { ...oud, nee: { ...oud.nee, [v.sleutel]: dag() } }); }));
};
export { open };
