// Lopen met de app, een loop ingeven, een bestand inlezen en een loop bekijken.
import { h, ruw } from '../html.js';
import { K, dag, acties, maakBlad, wijzig, meld, open, sluit, teken, inKader } from '../kern.js';
import { keuzes, runVan, zoekSessie, tempoTekst, heeftTempo, rpeTekst, lengte } from '../delen.js';
import { blokjes } from '../figuur.js';
import { adviesNu } from './vandaag.js';
import { alleSessies, weekVan } from '../schema.js';
import { dagenTussen, isDag, plus, voluit, weekdag, DAGEN } from '../datum.js';
import { km, klok, duur, leesKm, leesTijd } from '../formaat.js';
import { SOORT, ZONE, plat, schat } from '../training.js';
import { STAND } from '../advies.js';
import { nieuweLoop, tik, slaOver, maakGps, tempoNu } from '../looptimer.js';
import { nieuws } from '../reeks.js';
import { leesBestand } from '../lezen/lees.js';

// ---------- lopen ----------
const L = { klok: 0, gps: null, wacht: 0, wakker: null, audio: null, gpsStatus: '', bewaard: 0 };
const $ = (s) => document.querySelector(s);

function piep(hoog = 880, sec = 0.14, na = 0) {
  if (!K.staat.geluid || !L.audio) return;
  const o = L.audio.createOscillator();
  const g = L.audio.createGain();
  const t = L.audio.currentTime + na;
  o.frequency.value = hoog;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  o.connect(g).connect(L.audio.destination);
  o.start(t);
  o.stop(t + sec + 0.02);
}
function zeg(tekst) {
  if (!K.staat.geluid || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(tekst);
    const stemmen = speechSynthesis.getVoices();
    u.voice = stemmen.find((v) => v.lang === 'nl-BE') ?? stemmen.find((v) => v.lang.startsWith('nl')) ?? null;
    u.lang = u.voice?.lang ?? 'nl-BE';
    speechSynthesis.speak(u);
  } catch { /* zonder stem gaat het ook */ }
}
const zin = (s) => `${s.wat}, ${s.m ? `${km(s.m)} kilometer` : s.sec < 100 ? `${s.sec} seconden` : duur(s.sec).replace(' min', ' minuten').replace(' u', ' uur')}${heeftTempo(s.zone) && !['Dribbel', 'Inlopen', 'Uitlopen'].includes(s.wat) ? `, ${ZONE[s.zone].gevoel}` : ''}`;

async function wakker() {
  try { if (!L.wakker && 'wakeLock' in navigator && document.visibilityState === 'visible') { L.wakker = await navigator.wakeLock.request('screen'); L.wakker.addEventListener('release', () => { L.wakker = null; }); } } catch { /* niet overal */ }
}
function startGps() {
  if (!K.staat.gps || !navigator.geolocation) return;
  L.gps = maakGps();
  L.gpsStatus = 'zoekt';
  L.meters = 0;
  L.volg = navigator.geolocation.watchPosition((p) => {
    L.gpsStatus = p.coords.accuracy <= 35 ? 'ok' : 'zwak';
    if (K.staat.actief?.loopt) L.meters += L.gps.punt(p.coords.latitude, p.coords.longitude, p.coords.accuracy, p.timestamp);
    else L.gps.pauze();
  }, (e) => { L.gpsStatus = e.code === 1 ? 'nee' : 'zwak'; if (e.code === 1) { K.staat.gps = false; stopGps(); toon(); } }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
}
function stopGps() { if (L.volg !== undefined) navigator.geolocation.clearWatch(L.volg); L.volg = undefined; L.gps = null; }

function lus() {
  clearInterval(L.klok);
  L.klok = setInterval(slag, 250);
  slag();
}
function slag() {
  const a = K.staat.actief;
  if (!a) return;
  const metGps = Boolean(L.gps) && L.gpsStatus !== 'zoekt';
  const erbij = metGps ? L.meters : null;
  if (metGps) L.meters = 0;
  for (const wat of tik(a, Date.now(), erbij)) {
    if (wat === 'tel') { piep(660, 0.1); piep(660, 0.1, 1); piep(660, 0.1, 2); }
    if (wat === 'stap') { piep(1040, 0.35); navigator.vibrate?.([200, 80, 200]); zeg(zin(a.stappen[a.i])); }
    if (wat === 'rond') { piep(1040, 0.35); navigator.vibrate?.(300); zeg(`Je zit rond ${km(a.stappen[a.i].m)} kilometer. Tik op volgende als je er bent.`); }
    if (wat === 'klaar') { piep(1040, 0.2); piep(1320, 0.5, 0.22); zeg('Klaar. Goed gelopen.'); klaar(); return; }
  }
  if (Date.now() - L.bewaard > 5000) { L.bewaard = Date.now(); stilBewaren(); }
  toon();
}
/** bewaren zonder de hele app opnieuw te tekenen */
const stilBewaren = () => { if (!K.voorbeeld) import('../opslag.js').then((o) => o.bewaar(K.staat)); };

function toon() {
  const el = $('#lopen');
  const a = K.staat.actief;
  if (!a || el.hidden) return;
  const s = a.stappen[a.i];
  const volgende = a.stappen[a.i + 1];
  const metGps = Boolean(L.gps) && L.gpsStatus !== 'zoekt';
  const rest = s.sec ? Math.max(0, Math.ceil(s.sec - a.inStap)) : null;
  const totaalVerwacht = a.stappen.reduce((t, x) => t + x.verwacht, 0);
  const gedaan = a.stappen.slice(0, a.i).reduce((t, x) => t + x.verwacht, 0) + Math.min(s.verwacht, s.m && metGps ? (a.mInStap / s.m) * s.verwacht : a.inStap);
  const nu = metGps ? tempoNu(a.spoor) : null;
  const deel = gedaan / totaalVerwacht;
  el.querySelector('[data-t=stap]').textContent = s.wat;
  el.querySelector('[data-t=groot]').textContent = rest !== null ? klok(rest) : metGps ? km(Math.max(0, s.m - a.mInStap), 2) : klok(a.inStap);
  el.querySelector('[data-t=onder]').textContent = rest !== null ? ZONE[s.zone].gevoel : metGps ? `km te gaan, ${ZONE[s.zone].gevoel}` : `van ongeveer ${duur(s.verwacht)} voor ${km(s.m)} km, ${ZONE[s.zone].gevoel}`;
  el.querySelector('[data-t=tempo]').textContent = heeftTempo(s.zone) ? `Richttempo ${tempoTekst(s.zone)} per km` : '';
  el.querySelector('[data-t=volgende]').textContent = volgende ? `Hierna: ${volgende.wat.toLowerCase()}, ${lengte(volgende)}` : 'Dit is je laatste stuk';
  el.querySelector('[data-t=totaal]').textContent = klok(a.totaal);
  el.querySelector('[data-t=km]').textContent = metGps ? km(a.m, 2) : '-';
  el.querySelector('[data-t=nu]').textContent = nu ? klok(nu) : '-';
  el.querySelector('[data-t=gps]').textContent = !K.staat.gps ? '' : { zoekt: 'Gps zoekt je plek', zwak: 'Gps is zwak', ok: '', nee: 'Geen toegang tot je locatie' }[L.gpsStatus] ?? '';
  el.querySelector('.hier')?.setAttribute('x', (deel * 350).toFixed(1));
  const p = el.querySelector('[data-doe=pauze]');
  p.textContent = a.loopt ? 'Pauze' : 'Verder';
}
function openLoop() {
  const a = K.staat.actief;
  const el = $('#lopen');
  el.hidden = false;
  $('#app').inert = true; // de rest van de app is even niet te bedienen, ook niet met het toetsenbord
  document.body.style.overflow = 'hidden';
  el.innerHTML = h`<div class="balk"><button class="tekstknop" data-doe="stopVraag">Stop</button><span class="klein" data-t="gps"></span><button class="tekstknop" data-doe="geluid">${K.staat.geluid ? 'Geluid aan' : 'Geluid uit'}</button></div>
    <div class="midden"><h1 data-t="stap" aria-live="polite"></h1><p class="grote cijfer" data-t="groot"></p><p data-t="onder"></p><p data-t="tempo"></p></div>
    <div class="onderweg"><p class="klein" data-t="volgende"></p>${blokjes(a.stappen, { breed: 350, hoog: 44, groot: true, deel: 0 })}</div>
    <dl><div><dt>Tijd</dt><dd data-t="totaal"></dd></div><div><dt>Km</dt><dd data-t="km"></dd></div><div><dt>Tempo</dt><dd data-t="nu"></dd></div></dl>
    <div class="actie knoppen"><button class="knop stil" data-doe="volgende">Volgende</button><button class="knop" data-doe="pauze">Pauze</button></div>`.s;
  el.querySelector('[data-doe=pauze]').focus({ preventScroll: true });
  lus();
}
function dicht() {
  clearInterval(L.klok);
  stopGps();
  L.wakker?.release().catch(() => {});
  $('#lopen').hidden = true;
  $('#app').inert = false;
  $('#lopen').replaceChildren();
  document.body.style.overflow = '';
}

acties.startLoop = () => {
  // er staat nog een loop op pauze: eerst beslissen wat daarmee moet
  if (K.staat.actief) { open('stoppen'); return; }
  const { sessie, advies } = adviesNu();
  if (!sessie || !advies.sessie) return;
  K.blad = { naam: 'klaarmaken' };
  teken();
};
maakBlad('klaarmaken', () => {
  const { advies } = adviesNu();
  const s = advies.sessie;
  if (!s) return h`<h2>Vandaag niet</h2>`;
  const kanGps = !inKader && 'geolocation' in navigator;
  return h`<div><h2>${s.titel}</h2><p>${km(s.m)} km, ongeveer ${duur(s.sec)}</p></div>
    <div class="invoer"><span>Afstand meten</span>${kanGps ? keuzes('zetGps', K.staat.gps, [['true', 'Met gps'], ['false', 'Zonder gps']]) : h`<p class="klein">Gps werkt enkel in de online versie. Hier loop je op tijd.</p>`}</div>
    <p class="klein">${K.staat.gps && kanGps ? 'Hou je scherm aan en de app open. Gaat je gsm op slot, dan stopt de gps. Neem voor lange loopjes liever je horloge.' : 'De app telt je stappen af en zegt wat komt. Hou je scherm aan, dan hoor je alles op tijd.'}</p>
    <button class="knop" data-doe="gaLopen">Start</button><button class="tekstknop" data-doe="kracht" data-reeks="opwarmen">Eerst 2 minuten opwarmen</button>`;
});
acties.zetGps = ({ w }) => wijzig((s) => { s.gps = w === 'true'; });
acties.gaLopen = () => {
  const { sessie, advies } = adviesNu();
  if (K.staat.actief || !advies.sessie || STAND[advies.stand] >= STAND.vraag) { K.blad = null; teken(); return; }
  try { L.audio ??= new AudioContext(); L.audio.resume(); } catch { L.audio = null; }
  K.staat.actief = nieuweLoop({ ...advies.sessie, id: sessie.id }, K.staat.vorm, dag(), Date.now());
  K.blad = null;
  teken();
  if (!inKader) startGps();
  wakker();
  piep(1040, 0.3);
  zeg(zin(K.staat.actief.stappen[0]));
  openLoop();
};
/** met koorts, botpijn of een open vraag loop je niet verder */
const magVerder = () => STAND[adviesNu().advies.stand] < STAND.vraag;
acties.hervat = () => {
  if (!magVerder() || K.staat.actief?.klaar) { teken(); return; }
  try { L.audio ??= new AudioContext(); L.audio.resume(); } catch { L.audio = null; }
  const a = K.staat.actief;
  a.laatst = Date.now();
  a.loopt = true;
  if (!inKader) startGps();
  wakker();
  openLoop();
};
acties.pauze = () => { const a = K.staat.actief; slag(); a.loopt = !a.loopt; a.laatst = Date.now(); if (!a.loopt) L.gps?.pauze(); else wakker(); stilBewaren(); toon(); };
acties.volgende = () => { const a = K.staat.actief; if (a.i === a.stappen.length - 1) { acties.stopVraag(); return; } slaOver(a); piep(1040, 0.3); zeg(zin(a.stappen[a.i])); toon(); };
acties.geluid = (d, el) => { K.staat.geluid = !K.staat.geluid; if (!K.staat.geluid) speechSynthesis?.cancel?.(); el.textContent = K.staat.geluid ? 'Geluid aan' : 'Geluid uit'; stilBewaren(); };
acties.stopVraag = () => { const a = K.staat.actief; slag(); a.loopt = false; stilBewaren(); dicht(); open('stoppen'); };
maakBlad('stoppen', () => h`<h2>Stoppen?</h2><p>Je bent ${klok(K.staat.actief?.totaal ?? 0)} bezig.</p><button class="knop" data-doe="stopActief">Stop en bewaar</button>${magVerder() && !K.staat.actief?.klaar ? h`<button class="knop stil" data-doe="hervatBlad">Loop verder</button>` : ''}<button class="tekstknop" data-doe="open" data-naam="weggooien">Gooi deze loop weg</button>`);
maakBlad('weggooien', () => h`<h2>Weggooien?</h2><p>Je loop van ${klok(K.staat.actief?.totaal ?? 0)} wordt dan niet bewaard.</p><button class="knop" data-doe="weggooien">Ja, gooi weg</button><button class="knop stil" data-doe="sluit">Nee, hou hem</button>`);
acties.hervatBlad = () => { sluit(); acties.hervat(); };
acties.weggooien = () => { wijzig((s) => { s.actief = null; }); sluit(); };
acties.stopActief = () => klaar();
function klaar() {
  const a = K.staat.actief;
  dicht();
  const verwacht = a.stappen.reduce((t, x) => t + x.verwacht, 0);
  // zonder gps: schat de afstand uit de tijd en de training zoals je ze liep, de loper kan ze nog aanpassen
  const m = a.m > 200 ? a.m : Math.round((schat(a.stappen, K.staat.vorm).m * Math.min(1, a.totaal / verwacht)) / 100) * 100;
  const race = a.stappen.find((x) => x.zone === 'race');
  // de loop blijft bewaard tot het formulier echt bewaard is
  wijzig(() => { a.loopt = false; });
  formulier({ vanActief: true, sessie: a.sessie, datum: a.datum, km: m ? km(m, 2) : '', tijd: klok(a.totaal), soort: a.soort, voluit: a.soort === 'wedstrijd', geschatKm: a.m <= 200, reeks: a.m > 200 ? uitSpoor(a.spoor) : null, test: Boolean(race?.test) });
}
const uitSpoor = (spoor) => { const n = Math.max(1, Math.ceil(spoor.length / 100)); const p = spoor.filter((_, i) => i % n === 0); return p.slice(1).map((x, i) => { const dm = x[1] - p[i][1]; const t = dm > 5 ? ((x[0] - p[i][0]) / dm) * 1000 : null; return [x[1], t && t >= 120 && t <= 1500 ? Math.round(t) : null, null]; }); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && K.staat.actief?.loopt && !$('#lopen').hidden) { wakker(); slag(); } else if (K.staat.actief) stilBewaren(); });

// ---------- ingeven ----------
function formulier(f) { K.ui.f = { datum: dag(), km: '', tijd: '', rpe: null, soort: 'rustig', notitie: '', sessie: null, voluit: false, fout: '', ...f }; open('ingeven'); }
acties.nieuweLoop = ({ sessie }) => {
  const s = sessie ? zoekSessie(sessie) : alleSessies(K.staat.schema).find((x) => x.datum === dag() && !runVan(x));
  formulier(s ? { sessie: s.id, datum: s.datum, soort: s.soort, voluit: ['wedstrijd', 'test'].includes(s.soort), test: s.soort === 'test' } : {});
};
const mogelijk = (f) => { const w = weekVan(K.staat.schema, f.datum); return (w?.sessies ?? []).filter((s) => { const r = runVan(s); return !r || r.id === f.id; }); };
maakBlad('ingeven', () => {
  const f = K.ui.f;
  const m = leesKm(f.km);
  const t = leesTijd(f.tijd);
  const per = m && t ? t / (m / 1000) : null;
  return h`<h2>${f.id ? 'Pas je loop aan' : f.sessie && f.geschatKm !== undefined ? 'Hoe ging het?' : 'Geef je loop in'}</h2>
    ${f.id ? '' : h`<label class="knop stil bestand">Kies een bestand van je horloge<input class="sr" type="file" accept=".fit,.gpx,.tcx,.zip" data-change="bestand"></label>`}
    ${f.reeksBron ? h`<p class="klein zacht">Ingelezen uit je bestand. Waar je liep, bewaren we niet.</p>` : ''}
    <div class="naast twee-velden"><label class="invoer"><span>Afstand in km</span><input type="text" inputmode="decimal" id="f-km" data-input="veld" data-veld="km" value="${f.km}" placeholder="7,5" autocomplete="off"></label><label class="invoer"><span>Tijd</span><input type="text" inputmode="text" id="f-tijd" data-input="veld" data-veld="tijd" value="${f.tijd}" placeholder="45:30" autocomplete="off"></label></div>
    <p class="klein zacht" id="f-per">${per ? `${klok(per)} per km` : 'Tijd als min:sec of u:min:sec'}${f.geschatKm ? '. De afstand is geschat, pas ze aan als je ze weet.' : ''}</p>
    <div class="invoer"><span>Hoe zwaar was het? ${f.rpe ? `${f.rpe}, ${rpeTekst(f.rpe)}` : ''}</span>${keuzes('rpe', f.rpe, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, n]), 'gelijk')}<p class="klein zacht">1 is heel licht, 10 is alles gegeven</p></div>
    <label class="invoer"><span>Datum</span><input type="date" id="f-datum" data-change="veld" data-veld="datum" value="${f.datum}" max="${dag()}"></label>
    ${mogelijk(f).length ? h`<div class="invoer"><span>Welke training was dit?</span>${keuzes('hoort', f.sessie ?? '', [...mogelijk(f).map((s) => [s.id, `${s.titel} (${DAGEN[weekdag(s.datum)]})`]), ['', 'Een extra loop']])}</div>` : ''}
    <div class="invoer"><span>Liep je voluit, zoals in een wedstrijd of test?</span>${keuzes('voluit', f.voluit, [['true', 'Ja'], ['false', 'Nee']])}${f.voluit && f.test ? h`<p class="klein">Geef dan enkel de afstand en tijd van het stuk voluit in.</p>` : f.voluit ? h`<p class="klein zacht">Hiermee rekenen we je tempo’s opnieuw uit.</p>` : ''}</div>
    <div class="invoer"><span>Waar liep je?</span>${keuzes('band', Boolean(f.band), [['false', 'Buiten'], ['true', 'Loopband']])}${f.band ? h`<p class="klein zacht">Je kilometers tellen mee. Voor je recordtijden telt de band niet.</p>` : ''}</div>
    <label class="invoer"><span>Notitie</span><textarea id="f-notitie" data-input="veld" data-veld="notitie" maxlength="500" placeholder="Mag leeg blijven">${f.notitie}</textarea></label>
    <p class="fout" role="alert">${f.fout}</p><button class="knop" data-doe="bewaarLoop">Bewaar</button>`;
});
acties.veld = ({ veld }, el) => {
  K.ui.f[veld] = el.value;
  if (veld === 'datum') { K.ui.f.sessie = mogelijk(K.ui.f).find((s) => s.datum === el.value)?.id ?? null; teken(); return; }
  const [m, t] = [leesKm(K.ui.f.km), leesTijd(K.ui.f.tijd)];
  const p = $('#f-per');
  if (p && m && t) p.textContent = `${klok(t / (m / 1000))} per km`;
};
acties.rpe = ({ w }) => { K.ui.f.rpe = Number(w); teken(); };
acties.hoort = ({ w }) => { K.ui.f.sessie = w || null; const s = w && zoekSessie(w); if (s) { K.ui.f.soort = s.soort; K.ui.f.test = s.soort === 'test'; if (K.ui.f.test) K.ui.f.voluit = true; } teken(); };
acties.band = ({ w }) => { K.ui.f.band = w === 'true'; teken(); };
acties.voluit = ({ w }) => { K.ui.f.voluit = w === 'true'; teken(); };
acties.bewaarLoop = () => {
  const f = K.ui.f;
  const [m, sec] = [leesKm(f.km), leesTijd(f.tijd)];
  const per = m && sec ? sec / (m / 1000) : 0;
  f.fout = !m || m < 100 ? 'Vul een afstand in, bijvoorbeeld 7,5.' : !sec ? 'Vul je tijd in, bijvoorbeeld 45:30.' : per < 150 || per > 1500 ? `Dat is ${klok(per)} per km. Klopt je afstand of tijd wel?` : !isDag(f.datum) || f.datum > dag() ? 'Kies een datum tot en met vandaag.' : '';
  if (f.fout) { teken(); $('#blad .fout')?.scrollIntoView({ block: 'center' }); return; }
  const voor = { ...K.staat };
  const run = { id: f.id ?? `r${Date.now().toString(36)}`, datum: f.datum, m, sec, soort: f.sessie ? zoekSessie(f.sessie)?.soort ?? f.soort : f.id ? f.soort : 'rustig', rpe: f.rpe, sessie: f.sessie, voluit: f.voluit, notitie: f.notitie.trim(), ...(f.band ? { band: true } : {}), ...(f.reeks ? { reeks: f.reeks } : {}), ...(f.hart ? { hart: f.hart } : {}), ...(f.kms ? { km: f.kms } : {}) };
  wijzig((s) => { s.runs = [...s.runs.filter((r) => r.id !== run.id), run]; if (f.vanActief) s.actief = null; });
  sluit();
  naGroei(voor, K.voorbeeld ? 'Goed gelopen. Bij deze verzonnen loper wordt niets bewaard.' : 'Bewaard. Goed gelopen.');
};
function naGroei(voor, tekst) {
  const extra = nieuws(voor, K.staat, dag(), klok);
  if (extra) meld(`Bewaard. ${extra}`, 'Bekijk', () => { location.hash = 'cijfers'; });
  else meld(tekst);
}

// ---------- bestanden ----------
const REDEN = { onbekend: 'Dit bestand kennen we niet. Kies een .fit, .gpx of .tcx, of een zip met zulke bestanden.', kapot: 'Dit bestand is beschadigd. Haal het opnieuw van je horloge.', 'te-groot': 'Dit bestand is te groot.', 'geen-run': 'In dit bestand zit geen loop.', 'geen-metingen': 'In dit bestand staan geen metingen.', 'geen-afstand': 'In dit bestand staat geen afstand.' };
/** maakt van een ingelezen loop de korte versie die we bewaren: zonder plaats, met hoogstens 100 punten */
export function kortRun(g) {
  const { stap, afstand, hartslag, duur: sec } = g.metingen;
  const punten = afstand.map((m, i) => [Math.min(i * stap, sec), m, hartslag?.[i] ?? null]);
  const n = Math.max(1, Math.ceil(punten.length / 100));
  const dun = punten.filter((_, i) => i % n === 0 || i === punten.length - 1);
  const reeks = dun.slice(1).map((p, i) => { const dm = p[1] - dun[i][1]; const t = dm > 0 ? ((p[0] - dun[i][0]) / dm) * 1000 : null; return [p[1], t && t >= 120 && t <= 1500 ? Math.round(t) : null, p[2]]; });
  const kms = [];
  let vorig = 0;
  for (let k = 1000; k <= g.afstand; k += 1000) { const i = punten.findIndex((p) => p[1] >= k); if (i < 1) break; const [a, b] = [punten[i - 1], punten[i]]; const t = a[0] + ((k - a[1]) / Math.max(1, b[1] - a[1])) * (b[0] - a[0]); kms.push(Math.round(t - vorig)); vorig = t; }
  const hart = (hartslag ?? []).filter((x) => x !== null);
  return { datum: g.dag, m: g.afstand, sec: g.duur, reeks, kms, band: g.ondergrond === 'loopband', hart: hart.length ? Math.round(hart.reduce((a, b) => a + b, 0) / hart.length) : null };
}
acties.bestand = async (d, el) => {
  const bestand = el.files?.[0];
  if (!bestand) return;
  try {
    const { runs, overgeslagen } = await leesBestand(new Uint8Array(await bestand.arrayBuffer()));
    const lijst = runs.filter((r) => r.soort !== 'wandelen' && r.dag <= dag()).map(kortRun).filter((r) => { const p = r.sec / (r.m / 1000); return p >= 150 && p <= 1500; });
    if (!lijst.length) { K.ui.f.fout = REDEN['geen-run']; teken(); return; }
    if (lijst.length === 1) {
      const r = lijst[0];
      const s = mogelijk({ datum: r.datum }).find((x) => x.datum === r.datum) ?? null;
      Object.assign(K.ui.f, { km: km(r.m, 2), tijd: klok(r.sec), datum: r.datum, reeks: r.reeks, kms: r.kms, hart: r.hart, band: r.band, reeksBron: true, geschatKm: false, sessie: s?.id ?? (K.ui.f.datum === r.datum ? K.ui.f.sessie : null), fout: dubbel(r) ? 'Let op: op deze dag staat al een loop met dezelfde afstand.' : '' });
      if (s) K.ui.f.soort = s.soort;
      teken();
      return;
    }
    const voor = { ...K.staat, runs: [...K.staat.runs] };
    let n = 0;
    wijzig((st) => { for (const r of lijst) { if (dubbel(r)) continue; const s = mogelijk({ datum: r.datum }).find((x) => x.datum === r.datum); st.runs.push({ id: `r${Date.now().toString(36)}${n++}`, datum: r.datum, m: r.m, sec: r.sec, soort: s?.soort ?? 'rustig', rpe: null, sessie: s?.id ?? null, voluit: false, notitie: '', reeks: r.reeks, km: r.kms, hart: r.hart, ...(r.band ? { band: true } : {}) }); } });
    sluit();
    naGroei(voor, `${n} ${n === 1 ? 'loop' : 'loopjes'} toegevoegd${lijst.length - n ? `, ${lijst.length - n} stonden er al` : ''}${overgeslagen ? `, ${overgeslagen} overgeslagen` : ''}`);
  } catch (e) { K.ui.f.fout = REDEN[e?.reden] ?? 'Dit bestand lukt niet.'; teken(); }
};
const dubbel = (r) => K.staat.runs.some((x) => x.id !== K.ui.f?.id && x.datum === r.datum && Math.abs(x.m - r.m) < r.m * 0.05 && Math.abs(x.sec - r.sec) < r.sec * 0.05);

// ---------- bekijken ----------
function grafiek(r) {
  if (!r.reeks || r.reeks.length < 5) return '';
  const [B, H] = [350, 150];
  const t = r.reeks.map((p) => p[1]).filter(Boolean).sort((a, b) => a - b);
  if (t.length < 5) return '';
  const [snel, traag] = [t[Math.floor(t.length * 0.03)] - 10, t[Math.floor(t.length * 0.97)] + 10];
  const x = (m) => 34 + (m / r.m) * (B - 38);
  const y = (p) => 12 + ((Math.min(traag, Math.max(snel, p)) - snel) / (traag - snel)) * (H - 40);
  // gemiddelde over 3 punten, anders springt de lijn te veel
  const glad = r.reeks.map((p, i, l) => { const q = l.slice(Math.max(0, i - 1), i + 2).map((z) => z[1]).filter(Boolean); return q.length ? [p[0], q.reduce((a, b) => a + b, 0) / q.length] : null; });
  let d = '';
  glad.forEach((p, i) => { if (p) d += `${d && glad[i - 1] ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`; });
  const mid = r.sec / (r.m / 1000);
  const stap = r.m > 24000 ? 10 : r.m > 12000 ? 5 : r.m > 6000 ? 2 : 1;
  const merk = Array.from({ length: Math.floor(r.m / 1000 / stap) }, (_, i) => (i + 1) * stap);
  return h`<figure class="grafiek"><svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Tempo tijdens je loop">${ruw(`<path d="M34 ${y(mid).toFixed(1)}H${B - 4}" stroke="var(--rand)" stroke-width="2" stroke-dasharray="2 5"/><text x="0" y="${y(snel) + 5}">${klok(snel)}</text><text x="0" y="${y(traag) + 4}">${klok(traag)}</text><path d="${d}" fill="none" stroke="var(--rood)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${merk.map((k) => `<text x="${x(k * 1000)}" y="${H - 6}" text-anchor="middle">${k}</text>`).join('')}`)}</svg><figcaption class="klein zacht">Tempo per km. Hoe hoger de lijn, hoe sneller. De stippellijn is je gemiddelde.</figcaption></figure>`;
}
maakBlad('loop', ({ id }) => {
  const r = K.staat.runs.find((x) => x.id === id);
  if (!r) return h`<h2>Deze loop is weg</h2>`;
  const s = r.sessie ? zoekSessie(r.sessie) : null;
  const top = r.km?.length ? Math.max(...r.km) : 0;
  const snelst = r.km?.length ? Math.min(...r.km) : 0;
  return h`<div><p class="zacht">${voluit(r.datum)}</p><h2>${r.sessie ? SOORT[r.soort].naam : r.voluit ? 'Voluit gelopen' : 'Loop'}</h2></div>
    <div class="drie"><div><b>${km(r.m, 2)}</b><span class="zacht">km</span></div><div><b>${klok(r.sec)}</b><span class="zacht">tijd</span></div><div><b>${klok(r.sec / (r.m / 1000))}</b><span class="zacht">per km</span></div></div>
    ${s ? h`<p class="klein">In je schema stond ${km(s.m)} km${s.soort === 'wedstrijd' ? '' : ` in ongeveer ${duur(s.sec)}`}.</p>` : ''}
    ${r.rpe || r.hart ? h`<p>${r.rpe ? `Zwaarte ${r.rpe} op 10, ${rpeTekst(r.rpe)}. ` : ''}${r.hart ? `Gemiddelde hartslag ${r.hart}.` : ''}</p>` : ''}${r.band ? h`<p class="klein zacht">Op de loopband</p>` : ''}
    ${grafiek(r)}
    ${r.km?.length > 1 ? h`<div class="invoer"><span>Per kilometer</span><ol class="kms">${r.km.map((t, i) => h`<li><span>${i + 1}</span><i style="width:${40 + 60 * (1 - (t - snelst) / Math.max(1, top - snelst))}%"></i><b>${klok(t)}</b></li>`)}</ol></div>` : ''}
    ${r.notitie ? h`<p>${r.notitie}</p>` : ''}
    <div class="naast"><button class="tekstknop" data-doe="bewerkLoop" data-id="${r.id}">Pas aan</button><button class="tekstknop" data-doe="wisLoop" data-id="${r.id}">Verwijder</button></div>`;
});
acties.bewerkLoop = ({ id }) => { const r = K.staat.runs.find((x) => x.id === id); formulier({ ...r, km: km(r.m, 2), kms: r.km, tijd: klok(r.sec) }); };
acties.wisLoop = ({ id }) => { const r = K.staat.runs.find((x) => x.id === id); wijzig((s) => { s.runs = s.runs.filter((x) => x.id !== id); s.gewist = [...s.gewist, id]; }); sluit(); meld('Verwijderd', 'Zet terug', () => wijzig((s) => { s.gewist = s.gewist.filter((x) => x !== id); s.runs = [...s.runs, r]; })); };
export { plat, plus, dagenTussen };
