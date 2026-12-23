// Stukjes die op meer schermen terugkomen.
import { h, ruw } from './html.js';
import { K, dag } from './kern.js';
import { klok, km, duur } from './formaat.js';
import { tempos } from './tempo.js';
import { ZONE } from './training.js';
import { alleSessies } from './schema.js';

const I = {
  vandaag: '<path d="M4 21h4v-6H4zM11 21h4V9h-4zM18 21h4V4h-4z"/>',
  schema: '<path d="M4 6.500h18M4 13h18M4 19.500h11"/>',
  cijfers: '<path d="M3.500 19.500l6.500-7 4.500 4 8-10"/><path d="M17.500 6.500h5v5"/>',
  jij: '<circle cx="13" cy="8.500" r="4.500"/><path d="M4.500 22.500c.8-4.600 4.200-7 8.500-7s7.700 2.400 8.500 7"/>',
  meer: '<circle cx="5" cy="13" r="1.600"/><circle cx="13" cy="13" r="1.600"/><circle cx="21" cy="13" r="1.600"/>',
  vink: '<path d="M6 13.500l4.500 4.500L20 8"/>',
  pijl: '<path d="M10 6l7 7-7 7"/>',
};
export const icoon = (n, maat = 26) => h`<svg viewBox="0 0 26 26" width="${maat}" height="${maat}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ruw(I[n])}</svg>`;

export const tabs = () => h`${K.voorbeeld ? h`<div class="voorbeeldbalk"><span>Dit is een verzonnen loper</span><button data-doe="stopVoorbeeld">Maak je eigen schema</button></div>` : ''}
<nav class="tabs" aria-label="Menu">${[['vandaag', 'Vandaag'], ['schema', 'Schema'], ['cijfers', 'Cijfers'], ['jij', 'Jij'], ['meer', 'Meer']].map(([id, n]) => h`<a href="#${id}" ${K.scherm === id || (id === 'meer' && ['kracht', 'weten'].includes(K.scherm)) || (id === 'jij' && K.scherm === 'vrienden') ? ruw('aria-current="page"') : ''}>${icoon(id)}${n}</a>`)}</nav>`;

export const keuzes = (naam, waarde, opties, klas = '') => h`<div class="keuzes ${klas}" role="group">${opties.map(([v, t]) => h`<button type="button" class="keuze" data-doe="${naam}" data-w="${v}" aria-pressed="${String(String(waarde) === String(v))}">${t}</button>`)}</div>`;

export const lengte = (s) => (s.m ? `${km(s.m)} km` : s.sec < 100 ? `${s.sec} sec` : s.sec % 60 ? `${klok(s.sec)} min` : duur(s.sec));
export const heeftTempo = (zone) => ['rustig', 'marathon', 'drempel', 'interval'].includes(zone);
export const tempoTekst = (zone) => { const t = tempos(K.staat.vorm)[zone]; return `${klok(t[1])} tot ${klok(t[0])}`; };
const stap = (s) => h`<li class="stap sz-${s.zone}"><div><b>${s.wat}</b><div class="klein zacht">${ZONE[s.zone].gevoel}</div></div><div class="t"><b>${lengte(s)}</b>${heeftTempo(s.zone) ? h`<div class="klein zacht">${tempoTekst(s.zone)}</div>` : ''}</div></li>`;
export const stappenlijst = (stappen) => h`<ol class="stappen">${stappen.map((s) => (s.keer ? h`<li class="keer"><p>${s.keer} keer</p><ol class="stappen">${s.stappen.map(stap)}</ol></li>` : stap(s)))}</ol>
<p class="klein zacht">Tempo in minuten per km. Hoe het voelt, gaat voor op het tempo.</p>`;

export const runVan = (s) => K.staat.runs.find((r) => r.sessie === s.id) ?? null;
export const zoekSessie = (id) => alleSessies(K.staat.schema).find((s) => s.id === id) ?? null;
export const isVoorbij = (s) => s.datum < dag();
export const rpeTekst = (n) => ['', 'heel licht', 'licht', 'rustig', 'vlot', 'stevig', 'pittig', 'zwaar', 'heel zwaar', 'bijna alles', 'alles gegeven'][n] ?? '';
