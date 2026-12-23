// Een training is een lijst stappen. Een stap duurt een tijd (sec) of een afstand (m).
// Een blok { keer, stappen } herhaalt zijn stappen.
import { midden, tempos } from './tempo.js';

export const ZONE = {
  wandel: { naam: 'Wandelen', kracht: 0, gevoel: 'stevig doorstappen' },
  rustig: { naam: 'Rustig', kracht: 1, gevoel: 'je kan vlot in volle zinnen praten' },
  marathon: { naam: 'Marathontempo', kracht: 2, gevoel: 'je kan nog korte zinnen zeggen' },
  drempel: { naam: 'Tempo', kracht: 3, gevoel: 'hard maar beheerst, een paar woorden lukt nog' },
  interval: { naam: 'Interval', kracht: 4, gevoel: 'zwaar, praten lukt niet meer' },
  sprint: { naam: 'Versnelling', kracht: 5, gevoel: 'snel en soepel, niet sprinten' },
  heuvel: { naam: 'Bergop', kracht: 4, gevoel: 'zwaar, maar met een rustige pas' },
  race: { naam: 'Wedstrijd', kracht: 4, gevoel: 'gelijkmatig, begin niet te snel' },
};

/** alle soorten trainingen, met wat je er ongeveer van voelt op 10 */
export const SOORT = {
  rustig: { naam: 'Rustige loop', rpe: 3, zwaar: false },
  strides: { naam: 'Rustig met versnellingen', rpe: 4, zwaar: false },
  loopwandel: { naam: 'Lopen en wandelen', rpe: 4, zwaar: false },
  lang: { naam: 'Lange loop', rpe: 4, zwaar: true },
  heuvel: { naam: 'Heuvels', rpe: 6, zwaar: true },
  drempel: { naam: 'Tempoloop', rpe: 6, zwaar: true },
  marathon: { naam: 'Marathontempo', rpe: 6, zwaar: true },
  interval: { naam: 'Intervallen', rpe: 8, zwaar: true },
  test: { naam: 'Test', rpe: 9, zwaar: true },
  wedstrijd: { naam: 'Wedstrijd', rpe: 9, zwaar: true },
};
/** zit er iets snels in, ook als het een lange loop met een sneller slot is? */
export const heeftSnel = (sessie) => plat(sessie.stappen).some((s) => ['marathon', 'drempel', 'interval', 'sprint', 'heuvel', 'race'].includes(s.zone));
export const isSnel = (soort) => ['heuvel', 'drempel', 'marathon', 'interval', 'test'].includes(soort);

export const plat = (stappen) => stappen.flatMap((s) => (s.keer ? Array.from({ length: s.keer }, () => plat(s.stappen)).flat() : [s]));

const tempoVan = (zone, t) => (zone === 'heuvel' ? t.drempel : t[zone] ?? t.rustig);
/** gemiddeld tempo (sec per km) dat we voor een zone verwachten */
export const richt = (zone, vorm) => midden(tempoVan(zone, tempos(vorm)));

/** Schat afstand (m) en tijd (sec) van een lijst stappen. */
export function schat(stappen, vorm) {
  const t = tempos(vorm);
  let [m, sec] = [0, 0];
  for (const s of plat(stappen)) {
    const p = s.tempo ?? midden(tempoVan(s.zone, t));
    if (s.m) { m += s.m; sec += (s.m / 1000) * p; } else { sec += s.sec; m += (s.sec / p) * 1000; }
  }
  return { m: Math.round(m), sec: Math.round(sec) };
}

// ---- bouwstenen ----
const min = (x) => Math.round(x * 60);
const loop = (wat, x, zone = 'rustig', extra) => ({ wat, zone, ...x, ...extra });
const inlopen = (m = 10) => loop('Inlopen', { sec: min(m) });
const uitlopen = (m = 8) => loop('Uitlopen', { sec: min(m) });
const herstel = (sec, wandel) => loop(wandel ? 'Wandel' : 'Dribbel', { sec }, wandel ? 'wandel' : 'rustig');

export const rustigeLoop = (m) => [loop('Rustig lopen', { m })];
export const metVersnellingen = (m, keer) => [
  loop('Rustig lopen', { m }),
  { keer, stappen: [loop('Versnel', { sec: 20 }, 'sprint'), herstel(60, true)] },
];
export const langeLoop = (m, slot) => (slot ? [loop('Rustig lopen', { m: m - slot.m }), loop(slot.wat, { m: slot.m }, slot.zone)] : [loop('Rustig lopen', { m })]);
/** lange loop voor ultra's: lopen en wandelen afwisselen */
export const langeUltra = (m, vorm) => {
  const eenBlok = schat([{ sec: 540, zone: 'rustig' }, { sec: 60, zone: 'wandel' }], vorm).m;
  let keer = Math.max(1, Math.floor(m / eenBlok));
  if (keer > 1 && m - keer * eenBlok < 600) keer--; // het laatste stuk loop je door
  return [{ keer, stappen: [loop('Rustig lopen', { sec: 540 }), loop('Wandel', { sec: 60 }, 'wandel')] }, loop('Rustig lopen', { m: Math.max(100, Math.round(m - keer * eenBlok)) })];
};
export const heuvels = (keer, sec) => [inlopen(12), { keer, stappen: [loop('Bergop', { sec }, 'heuvel'), herstel(Math.round((sec * 2) / 15) * 15, true)] }, uitlopen(8)];
export const intervallen = (keer, sec) => [inlopen(12), { keer, stappen: [loop('Hard', { sec }, 'interval'), herstel(Math.max(60, Math.round((sec * 0.65) / 15) * 15))] }, uitlopen(8)];
export const tempoBlokken = (keer, sec, zone = 'drempel') => [inlopen(12), keer > 1 ? { keer, stappen: [loop('Tempo', { sec }, zone), herstel(zone === 'marathon' ? 120 : 90)] } : loop('Tempo', { sec }, zone), uitlopen(8)];
export const test = (m) => [inlopen(12), { keer: 3, stappen: [loop('Versnel', { sec: 20 }, 'sprint'), herstel(60, true)] }, loop('Zo hard als je gelijkmatig volhoudt', { m }, 'race', { test: true }), uitlopen(8)];
export const loopWandel = (keer, lopen, wandelen) => [loop('Stevig wandelen', { sec: 300 }, 'wandel'),
  ...(keer > 1 ? [{ keer: keer - 1, stappen: [loop('Loop', { sec: min(lopen) }), loop('Wandel', { sec: min(wandelen) }, 'wandel')] }] : []),
  loop('Loop', { sec: min(lopen) }), loop('Uitwandelen', { sec: 300 }, 'wandel')];

/** "6 x 3 min" en dergelijke, voor in een lijst */
export function kortOm(sessie) {
  const blok = sessie.stappen.find((s) => s.keer && s.stappen.some((x) => x.zone !== 'sprint') && s.stappen[0].zone !== 'sprint');
  const tijd = (s) => (s < 100 ? `${s} sec` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s / 60} min`);
  if (sessie.soort === 'strides') return `met ${sessie.stappen.find((s) => s.keer).keer} versnellingen`;
  if (sessie.soort === 'loopwandel') { const s = plat(sessie.stappen).filter((x) => x.wat === 'Loop'); return s.length > 1 ? `${s.length} x ${tijd(s[0].sec)} lopen` : `${tijd(s[0].sec)} aan een stuk`; }
  if (sessie.soort === 'lang') { const s = sessie.stappen.at(-1); return ['marathon', 'drempel'].includes(s.zone) ? `laatste ${String(s.m / 1000).replace('.', ',')} km sneller` : blok ? '9 min lopen, 1 min wandelen' : ''; }
  if (blok) return `${blok.keer} x ${tijd(blok.stappen[0].sec)}`;
  const een = sessie.stappen.find((s) => s.zone === 'drempel' || s.zone === 'marathon');
  return een?.sec ? `${tijd(een.sec)} aan een stuk` : '';
}
