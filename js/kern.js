// De staat van de app en alles wat elk scherm nodig heeft.
import { zet, h } from './html.js';
import { laad, bewaar, leeg } from './opslag.js';
import { vandaag } from './datum.js';
import { beweeg } from './figuur.js';

export const K = { staat: laad(), voorbeeld: false, scherm: 'vandaag', blad: null, ui: {} };
/** in een kader (bv. een voorvertoning) kan je niets downloaden via een link en is er geen gps */
export const inKader = (() => { try { return window.top !== window.self; } catch { return true; } })();
export const dag = () => K.dag ?? vandaag();

/** elke knop met data-doe="naam" voert acties[naam](data, element) uit */
export const acties = {};
const schermen = {};
const bladen = {};
export const maakScherm = (naam, f) => { schermen[naam] = f; };
export const maakBlad = (naam, f) => { bladen[naam] = f; };

const $ = (s) => document.querySelector(s);
export function teken() {
  const naam = !K.staat.schema || K.ui.vragen ? 'welkom' : K.scherm;
  const app = $('#app');
  const nieuw = app.dataset.scherm !== naam;
  if (nieuw) { app.dataset.scherm = naam; app.replaceChildren(); }
  app.classList.toggle('metnav', naam !== 'welkom');
  zet(app, (schermen[naam] ?? schermen.vandaag)());
  if (nieuw) window.scrollTo(0, 0);
  tekenBlad();
  beweeg();
}
function tekenBlad() {
  const d = $('#blad');
  const binnen = $('#blad-in');
  if (!K.blad) { if (d.open) { document.body.append($('#melding')); d.close(); binnen.replaceChildren(); d.dataset.naam = ''; } return; }
  const naam = K.blad.naam + (K.blad.id ?? '');
  if (d.dataset.naam !== naam) { binnen.replaceChildren(); d.dataset.naam = naam; d.scrollTop = 0; }
  zet(binnen, h`<div class="blad"><button class="sluit" data-doe="sluit" aria-label="Sluit">&#215;</button>${bladen[K.blad.naam](K.blad)}</div>`);
  if (!d.open) d.showModal();
}
export const open = (naam, data = {}) => { K.blad = { naam, ...data }; teken(); };
export const sluit = () => { K.blad = null; teken(); };
acties.sluit = sluit;
acties.open = (d) => open(d.naam, { id: d.id });

/** Verandert de staat, bewaart en tekent opnieuw. */
export function wijzig(f) {
  f(K.staat);
  K.volle = !K.voorbeeld && !bewaar(K.staat);
  if (K.volle) meld('');
  teken();
}
/** Terug van de verzonnen loper naar je eigen gegevens. */
export function verlaatVoorbeeld() { if (!K.voorbeeld) return; K.voorbeeld = false; K.staat = K.echt; K.echt = null; }
export function begin(staat) { K.staat = staat ?? leeg(); }

let klok = 0;
export function meld(tekst, knop, doe) {
  // lukte bewaren niet, dan mag niets anders zeggen dat het wel bewaard is
  if (K.volle) { tekst = 'Bewaren lukt niet. Je opslag is vol of staat uit. Bewaar een back-up bij Meer.'; knop = null; }
  const el = $('#melding');
  clearTimeout(klok);
  zet(el, h`<div class="melding"><span>${tekst}</span>${knop ? h`<button type="button">${knop}</button>` : ''}</div>`);
  if (knop) el.querySelector('button').onclick = () => { el.replaceChildren(); doe(); };
  // een melding moet ook boven een open blad staan
  const doelplek = $('#blad').open ? $('#blad') : document.body;
  if (el.parentNode !== doelplek) doelplek.append(el);
  klok = setTimeout(() => el.replaceChildren(), knop || K.volle ? 7000 : 4000);
}

/** Geeft de loper een bestand. */
export async function geefBestand(naam, inhoud, soort) {
  const blob = new Blob([inhoud], { type: soort });
  if (inKader) {
    try {
      const d = await window.claude?.use?.('downloads');
      if (d) { await d.save({ filename: naam, data: blob }); return true; }
    } catch { return false; }
    meld('Een bestand bewaren kan enkel in de online versie van de app.');
    return false;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = naam;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  return true;
}
export async function kopieer(tekst) {
  try { await navigator.clipboard.writeText(tekst); meld('Gekopieerd'); } catch { meld('Kopiëren lukt hier niet'); }
}

// ---- luisteren ----
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-doe]');
  if (!el || el.disabled) { if (e.target.id === 'blad') sluit(); return; }
  if (el.tagName !== 'INPUT') { e.preventDefault(); acties[el.dataset.doe]?.(el.dataset, el); }
});
for (const soort of ['input', 'change']) document.addEventListener(soort, (e) => {
  const el = e.target.closest(`[data-${soort}]`);
  if (el) acties[el.dataset[soort]]?.(el.dataset, el);
});
