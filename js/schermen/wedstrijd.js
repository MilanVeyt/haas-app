import { h } from '../html.js';
import { K, acties, maakBlad, wijzig, teken } from '../kern.js';
import { icoon, keuzes } from '../delen.js';
import { DOELEN } from '../schema.js';
import { ETEN, doorkomsten, isUltra, paklijst, voorzet, wedstrijdSchoon } from '../wedstrijd.js';
import { duur, klok, km, leesTijd } from '../formaat.js';

const plan = () => { const w = wedstrijdSchoon(K.staat.wedstrijd ?? {}); return { ...w, tijd: w.tijd ?? voorzet(K.staat, K.staat.schema.doel) }; };
const zet = (x) => wijzig((s) => { s.wedstrijd = { ...wedstrijdSchoon(s.wedstrijd ?? {}), ...x }; });
maakBlad('wedstrijd', () => {
  const { doel } = K.staat.schema;
  const p = plan();
  const ver = ['42', '50', '100'].includes(doel);
  const d = p.tijd && doorkomsten(doel, p);
  const pak = paklijst(doel);
  return h`<div><h2>Je wedstrijdplan</h2><p>${DOELEN[doel].naam}</p></div>
    <div class="naast twee-velden"><label class="invoer"><span>Start om</span><input type="time" id="w-start" data-change="wStart" value="${p.start}"></label><label class="invoer"><span>In welke tijd?</span><input type="text" id="w-tijd" data-change="wTijd" value="${K.blad.tikt ?? (p.tijd ? klok(p.tijd) : '')}" placeholder="${ver ? '4:30:00' : '55:00'}" autocomplete="off"></label></div>
    <p class="fout" role="alert">${K.blad.fout ?? ''}</p>${p.tijd ? h`<p class="klein zacht">${K.staat.wedstrijd?.tijd ? 'Je vulde deze tijd zelf in.' : 'Deze tijd komt uit je tempo’s van nu. Pas ze gerust aan.'}</p>` : h`<p class="klein">Voor deze afstand schatten we geen tijd. Vul zelf in waar je op mikt, dan rekenen wij de rest uit.</p>`}
    ${ver ? h`<div class="invoer"><span>Hoeveel trager gaat je tweede helft?</span>${keuzes('wTrager', p.trager, [[0, 'Niet'], [5, '5%'], [10, '10%'], [20, '20%']])}</div>` : ''}
    ${isUltra(doel) ? h`<div class="invoer"><span>Hoelang sta je in totaal stil?</span>${keuzes('wPauze', p.pauze, [[0, 'Niet'], [20, '20 min'], [45, '45 min'], [90, '1 u 30']])}</div>` : ''}
    ${d ? h`<div class="invoer"><span>Wanneer ben je waar?</span><p>Loop ${klok(d.tempo[0])} per km${p.trager ? ` tot halfweg, daarna ${klok(d.tempo[1])}` : ''}.</p><table class="tabel"><tbody>${d.rij.map((r) => h`<tr><th>${r.aankomst ? 'Aankomst' : `${km(r.m, 0)} km`}</th><td>${klok(r.sec)}</td><td>${r.uur}</td></tr>`)}</tbody></table></div>` : ''}
    ${isUltra(doel) && p.tijd ? h`<div class="invoer"><span>Eten onderweg</span>${keuzes('wEten', p.eten, ETEN.map((g) => [g, `${g} g per uur`]))}<p>In ${duur(p.tijd)} is dat ongeveer ${Math.round((p.eten * p.tijd) / 3600 / 10) * 10} gram koolhydraten.</p><p class="klein zacht">30 tot 50 gram per uur is een richtpunt voor heel lange loopjes. Oefen het in je training. Drink als je dorst hebt.</p></div>` : ''}
    <div class="invoer"><span>Wat neem je mee?</span><ul class="rijen">${Object.entries(pak).map(([k, n]) => h`<li><button type="button" class="rij" data-doe="wPak" data-w="${k}" role="checkbox" aria-checked="${String(p.pak.includes(k))}"><span class="n">${n}</span>${p.pak.includes(k) ? h`<span class="vink">${icoon('vink', 18)}</span>` : h`<span class="vink leeg"></span>`}</button></li>`)}</ul></div>
    <button class="knop" data-doe="sluit">Klaar</button>`;
});
acties.wStart = (d, el) => { if (el.value) zet({ start: el.value }); };
acties.wTijd = (d, el) => {
  const sec = leesTijd(el.value);
  const { m } = DOELEN[K.staat.schema.doel];
  const per = sec ? sec / (m / 1000) : 0;
  // "4:30" bij een marathon is 4 uur 30, niet 4 minuten
  const uren = sec && per < 150 && /^\d{1,2}:\d{2}$/.test(el.value.trim()) ? sec * 60 : sec;
  const goed = uren && uren / (m / 1000) >= 150 && uren / (m / 1000) <= 1500;
  if (!goed) { K.blad.tikt = el.value; K.blad.fout = 'Vul een tijd in als min:sec of u:min:sec.'; teken(); return; }
  K.blad.tikt = undefined; K.blad.fout = '';
  el.value = klok(uren);
  zet({ tijd: uren });
};
acties.wTrager = ({ w }) => zet({ trager: Number(w) });
acties.wPauze = ({ w }) => zet({ pauze: Number(w) });
acties.wEten = ({ w }) => zet({ eten: Number(w) });
acties.wPak = ({ w }) => { const { pak } = plan(); zet({ pak: pak.includes(w) ? pak.filter((x) => x !== w) : [...pak, w] }); };
