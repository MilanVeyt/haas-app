// Alles wat getekend wordt: het woordmerk, de blokjes van een training en het podium voor je haas.
import { h, ruw } from './html.js';
import { NAAM } from './naam.js';
import { plat, ZONE } from './training.js';
import { WANDELTEMPO } from './tempo.js';

/** De training als blokjes: hoe hoger, hoe harder. klas 'groot' vult de breedte. */
export function blokjes(stappen, { breed = 72, hoog = 28, groot = false, deel = null } = {}) {
  const alle = plat(stappen);
  const tijd = (s) => s.sec ?? (s.m / 1000) * (s.zone === 'wandel' ? WANDELTEMPO : 400);
  const som = alle.reduce((a, s) => a + tijd(s), 0);
  const gat = alle.length > 14 ? 0.8 : 1.6;
  let x = 0;
  const blok = alle.map((s) => { const w = (tijd(s) / som) * breed; const hg = hoog * 0.18 + ZONE[s.zone].kracht * ((hoog * 0.82) / 5); const r = `<rect x="${x.toFixed(1)}" y="${(hoog - hg).toFixed(1)}" width="${Math.max(0.9, w - gat).toFixed(1)}" height="${hg.toFixed(1)}" class="z-${s.zone}"/>`; x += w; return r; }).join('');
  const hier = deel === null ? '' : `<rect x="${(deel * breed).toFixed(1)}" y="-4" width="2" height="${hoog + 8}" class="hier"/>`;
  return h`<svg class="blokjes ${groot ? 'groot' : ''}" viewBox="0 0 ${breed} ${hoog}" ${groot ? ruw('preserveAspectRatio="none"') : ruw(`width="${breed}" height="${hoog}"`)} aria-hidden="true">${ruw(blok + hier)}</svg>`;
}

/** Het woordmerk: vier letters uit lijnen. Die zijn getekend voor Haas, een andere naam staat er in gewone letters. */
export function woordmerk(hoog = 30, op = 'var(--rood)', lijn = 'currentColor', naam = NAAM) {
  if (naam !== 'Haas') { const b = naam.length * 34; return h`<svg class="woordmerk" viewBox="0 0 ${b} 68" height="${hoog}" role="img" aria-label="${naam}"><text x="0" y="52" textLength="${b}" lengthAdjust="spacingAndGlyphs" font-family="Anybody" font-weight="800" font-size="56" fill="${lijn}">${naam}</text></svg>`; }
  const d = 'M8 2V60M8 40C8 20 38 20 38 40V60M84 60V24M84 42C84 18 52 18 52 42S84 66 84 42M130 60V24M130 42C130 18 98 18 98 42S130 66 130 42M170 32C166 20 146 22 146 32S172 42 172 52S148 64 144 52';
  const lagen = [[13, 9.4], [5.4, 2.2]].map(([a, b]) => `<path d="${d}" stroke="${lijn}" stroke-width="${a}"/><path d="${d}" stroke="${op}" stroke-width="${b}"/>`).join('');
  return h`<svg class="woordmerk" viewBox="0 0 180 68" height="${hoog}" role="img" aria-label="${naam}" fill="none" stroke-linejoin="round">${ruw(lagen)}</svg>`;
}

// ---- je haas in 3D ----
/** wat er op elk podium te zien is. js/drie/podium.js leest dit bij elk beeld. */
export const PODIA = new Map();
/**
 * Een podium voor je haas in 3D. soort3d: 'bekijk' (draaien en van dichtbij zien), 'held', 'vrienden' of 'oefening'.
 * De rest van de gegevens mag bij elke keer tekenen veranderen, het podium zelf blijft staan.
 */
export function podium(id, gegevens, { klas = '', label = 'Je haas in 3D', binnen = '' } = {}) {
  PODIA.set(id, gegevens);
  const draai = gegevens.soort3d === 'bekijk';
  return h`<div class="podium3 ${klas}" data-key="p-${id}" data-podium="${id}" ${draai ? ruw('tabindex="0"') : ''} role="img" aria-label="${label}"><canvas data-key="c-${id}" data-houd="c"></canvas>${binnen}<p class="geen3d klein">Je toestel kan je haas niet in 3D tonen. De rest van de app werkt gewoon.</p></div>`;
}
const PORTRET = 'haas-portret';
const bewaard = () => { try { return JSON.parse(localStorage.getItem(PORTRET)); } catch { return null; } };
const AVATARS = new Map();
/** Een klein portret. Het eigen portret bewaren we, zodat het meteen in beeld staat. heel en schim: zie portret in js/drie/podium.js */
export function avatar(id, uiterlijk, { heel = false, schim = false } = {}) {
  const s = JSON.stringify([uiterlijk, heel, schim]);
  AVATARS.set(s, [uiterlijk, { heel, schim }]);
  return h`<span class="avatar ${heel ? 'heel' : ''}" data-avatar="${id}" data-key="a-${id}"><img alt="" width="44" height="44" data-houd="${s}"></span>`;
}
let drie = null;
let stuk = false;
/** Het 3D-deel is groot, dus we halen het pas op als er een podium op het scherm staat. */
export const laadDrie = () => (drie ??= import('./drie/podium.js').catch((e) => { drie = null; throw e; }));
export function beweeg() {
  const beelden = [...document.querySelectorAll('[data-avatar] img')].filter((i) => !i.getAttribute('src'));
  for (const i of beelden) { const p = bewaard(); if (p?.s === i.dataset.houd) i.src = p.u; }
  const mist = beelden.filter((i) => !i.getAttribute('src'));
  const alle = document.querySelectorAll('[data-podium]');
  if (!alle.length && !mist.length) return;
  // de toestand staat op het canvas, want dat laat html.js met rust als het scherm opnieuw getekend wordt
  const mis = () => { stuk = true; for (const c of document.querySelectorAll('[data-podium] canvas')) c.classList.add('mis'); };
  if (stuk) { mis(); return; }
  const doe = () => laadDrie().then((d) => {
    try {
      if (document.querySelector('[data-podium]')) d.begin();
      for (const i of document.querySelectorAll('[data-avatar] img:not([src])')) { const w = AVATARS.get(i.dataset.houd); if (!w) continue; i.src = d.portret(...w); if (i.closest('[data-avatar=ik]')) try { localStorage.setItem(PORTRET, JSON.stringify({ s: i.dataset.houd, u: i.src })); } catch { /* geen plaats, dan tekenen we het de volgende keer opnieuw */ } }
    } catch { mis(); }
  }, () => { /* niet binnengehaald, bv. zonder internet: de volgende keer proberen we opnieuw */ });
  // enkel een portret nodig? Dat kan wachten tot de app rustig is
  if (alle.length) doe(); else (window.requestIdleCallback ?? setTimeout)(doe, { timeout: 2500 });
}
