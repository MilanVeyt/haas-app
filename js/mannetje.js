// Je haas: wat je kan kiezen, en hoe hij groeit door jouw kilometers. Het tekenen in 3D gebeurt in js/drie/.
/** onder, boven: het verloop van zijn vel. buik, vlek, iris: de rest hoort erbij. */
export const LIJF = [
  { naam: 'Zee', onder: '#2478e8', boven: '#37cdbd', buik: '#a5f0e6', vlek: '#1546b8', iris: '#0b7fa8' },
  { naam: 'Koraal', onder: '#ff4f45', boven: '#ff9f3d', buik: '#ffdcb0', vlek: '#b3202f', iris: '#8a3b12' },
  { naam: 'Zon', onder: '#ff9a12', boven: '#ffd02a', buik: '#fff1b0', vlek: '#d65a00', iris: '#8a4a08' },
  { naam: 'Gras', onder: '#1f9d5b', boven: '#a4dc3e', buik: '#e7f8b4', vlek: '#0d6640', iris: '#2f7a1c' },
  { naam: 'Druif', onder: '#6a48ea', boven: '#e478d8', buik: '#f2d6ff', vlek: '#3c22a8', iris: '#5b2bb0' },
  { naam: 'Nacht', onder: '#20263f', boven: '#4b5fd0', buik: '#93a4f2', vlek: '#0b0e1c', iris: '#3f6bd8' },
  { naam: 'Roos', onder: '#ff6f9f', boven: '#ffb59a', buik: '#ffe9ec', vlek: '#cf2f6d', iris: '#a3306a' },
  { naam: 'Sneeuw', onder: '#cfd9e6', boven: '#f3f6fa', buik: '#ffffff', vlek: '#8ba3c4', iris: '#3a76b8' },
];
export const KLEUR = ['#f7f5f1', '#0b0b0b', '#ffd21f', '#1f49ff', '#14a96a', '#ff4b2e', '#ff9dba', '#7857f0'];
export const OREN = { veter: 'Veters', haas: 'Hazenoren', blad: 'Blaadjes', vlam: 'Vlam' };
export const RUG = { vlek: 'Vlekken', streep: 'Strepen', geen: 'Effen' };
export const EXTRA = { bril: 'Sportbril', band: 'Hoofdband', nummer: 'Startnummer', broek: 'Broekje', horloge: 'Horloge' };
export const STANDAARD = { lijf: 0, oren: 'veter', veter: 2, rug: 'vlek', schoen: 5, extra: [] };

// ---- groeien ----
/** Van deze kilometers af heeft hij een nieuwe vorm. Na een prestige begint de telling opnieuw. */
export const VORMEN = [{ naam: 'Ei', km: 0 }, { naam: 'Kleintje', km: 25 }, { naam: 'Loper', km: 100 }, { naam: 'Sterk', km: 250 }, { naam: 'Haas', km: 500 }];
export const VOL = VORMEN.at(-1).km;
/** Zoveel km voor een nieuwe vlek op zijn rug. */
export const VLEK = 40;
/** Wat hij er per prestige voorgoed bij krijgt. Daarna wordt hij enkel nog sterker. */
export const STERKER = ['Gloeiende vlekken en sproeten', 'Goud aan zijn veters en zolen', 'Een vel als parelmoer'];
export const vormVan = (km) => VORMEN.findLastIndex((v) => km >= v.km);
/**
 * Enkel kilometers tellen, geen tempo en geen dagen: rust kost je niets.
 * prestige: bij hoeveel kilometer in totaal je telkens opnieuw begon.
 */
export function groei(runs, prestige = []) {
  const km = runs.reduce((a, r) => a + r.m, 0) / 1000;
  const ronde = Math.max(0, km - (prestige.at(-1) ?? 0));
  const vorm = vormVan(ronde);
  const straks = VORMEN[vorm + 1] ?? null;
  return { km, ronde, vorm, ster: prestige.length, straks, nog: straks ? straks.km - ronde : 0, vol: !straks, vlekken: ronde / VLEK, pas: 1 - Math.exp(-km / 260) };
}
/** Je haas zoals hij er nu uitziet: jouw keuzes en hoe ver hij gegroeid is. */
export const wezen = (staat) => { const g = groei(staat.runs, staat.prestige); return { ...staat.man, vorm: g.vorm, ster: g.ster }; };

export function draag(man, w) { return { ...man, extra: man.extra.includes(w) ? man.extra.filter((x) => x !== w) : [...man.extra, w] }; }
/** Vroeger was het figuur een mens. Wat blijft: de schoenen, de bril, de hoofdband, het horloge, en de kleur van het shirt wordt zijn kleur. */
const VROEGER = [0, 5, 2, 0, 3, 1, 6, 4];
/** Vertrouw nooit wat er binnenkomt, ook niet van een vriend: elke keuze die we niet kennen, wordt de gewone. */
export const manSchoon = (m) => {
  const o = m !== null && typeof m === 'object' ? m : {};
  const D = STANDAARD;
  const heel = (x, tot) => Number.isInteger(x) && x >= 0 && x < tot;
  const nr = (k, l) => (heel(o[k], l.length) ? o[k] : D[k]);
  const naam = (k, l) => (typeof o[k] === 'string' && Object.hasOwn(l, o[k]) ? o[k] : D[k]);
  const mens = !('lijf' in o) && 'huid' in o;
  const extra = [...new Set((Array.isArray(o.extra) ? o.extra : D.extra).filter((x) => typeof x === 'string' && Object.hasOwn(EXTRA, x)))];
  if (mens && o.shirt === 'nummer' && !extra.includes('nummer')) extra.push('nummer');
  const uit = { lijf: mens && heel(o.shirtkleur, KLEUR.length) ? VROEGER[o.shirtkleur] : nr('lijf', LIJF), oren: naam('oren', OREN), veter: nr('veter', KLEUR), rug: naam('rug', RUG), schoen: nr('schoen', KLEUR), extra };
  // enkel in een bestand van een vriend: hoe ver zijn haas gegroeid is
  if (heel(o.vorm, VORMEN.length)) uit.vorm = o.vorm;
  if (heel(o.ster, 100)) uit.ster = o.ster;
  return uit;
};
