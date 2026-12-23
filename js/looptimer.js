// De klok van een training. Alleen rekenen: het scherm en het geluid staan in schermen/lopen.js.
import { plat, richt } from './training.js';

export function nieuweLoop(sessie, vorm, dag, nu) {
  const stappen = plat(sessie.stappen).map((s) => ({ ...s, verwacht: s.sec ?? Math.round((s.m / 1000) * richt(s.zone === 'race' ? 'drempel' : s.zone, vorm)) }));
  return { sessie: sessie.id ?? null, soort: sessie.soort, titel: sessie.titel, datum: dag, stappen, i: 0, inStap: 0, mInStap: 0, totaal: 0, m: 0, haas: 0, loopt: true, klaar: false, laatst: nu, spoor: [] };
}

const volgende = (a) => { a.i++; a.inStap = 0; a.mInStap = 0; if (a.i >= a.stappen.length) { a.i = a.stappen.length - 1; a.inStap = a.stappen[a.i].verwacht; a.klaar = true; a.loopt = false; } };

/**
 * Zet de klok verder. erbij: meters sinds vorige keer, of null zonder gps.
 * Stond de gsm even op zwart, dan halen we alle stappen in die intussen voorbij zijn.
 * Geeft wat er gebeurde: 'stap', 'tel' (laatste 3 seconden), 'rond' (afstand volgens schatting bereikt), 'klaar'.
 */
export function tik(a, nu, erbij = null) {
  const uit = [];
  if (!a.loopt || a.klaar) { a.laatst = nu; return uit; }
  let dt = Math.max(0, (nu - a.laatst) / 1000);
  a.laatst = nu;
  if (erbij) { a.m += erbij; a.mInStap += erbij; }
  let nog = 500;
  while (dt > 0 && !a.klaar && nog-- > 0) {
    const s = a.stappen[a.i];
    const haasTempo = s.m ? s.m / s.verwacht : null;
    if (s.sec) {
      const rest = s.sec - a.inStap;
      const d = Math.min(dt, rest);
      if (rest > 3 && rest - d <= 3 && s.sec > 10) uit.push('tel');
      a.inStap += d; a.totaal += d; dt -= d;
      if (a.inStap >= s.sec - 1e-6) { volgende(a); uit.push(a.klaar ? 'klaar' : 'stap'); }
    } else {
      const voor = a.inStap;
      a.inStap += dt; a.totaal += dt; a.haas += dt * haasTempo; dt = 0;
      if (erbij !== null && a.mInStap >= s.m) { volgende(a); uit.push(a.klaar ? 'klaar' : 'stap'); }
      else if (erbij === null && voor < s.verwacht && a.inStap >= s.verwacht) uit.push('rond');
    }
  }
  const laatste = a.spoor.at(-1);
  if (erbij !== null && (!laatste || a.totaal - laatste[0] >= 10)) a.spoor.push([Math.round(a.totaal), Math.round(a.m)]);
  return uit;
}
export function slaOver(a) { if (!a.klaar) volgende(a); return a.klaar ? 'klaar' : 'stap'; }
/** hoe ver je in de hele training zit, van 0 tot 1, met elke stap even breed als op de tekening */
export const deelKlaar = (a) => { const s = a.stappen[a.i]; return a.klaar ? 1 : Math.min(1, s.sec ? a.inStap / s.sec : Math.max(a.mInStap / s.m, a.m ? 0 : a.inStap / s.verwacht)); };

/** Afstand tussen twee plekken in meter. */
export function meter(a, b) {
  const r = Math.PI / 180;
  const [x, y] = [(b[0] - a[0]) * r, (b[1] - a[1]) * r];
  const q = Math.sin(x / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(y / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(q)));
}
/** Zeeft gps-punten: onnauwkeurige punten en sprongen tellen niet mee. */
export function maakGps() {
  let vorig = null;
  return {
    /** geeft de meters die erbij komen */
    punt(lat, lon, juist, nu) {
      if (!(juist <= 35)) return 0;
      if (!vorig) { vorig = { p: [lat, lon], nu }; return 0; }
      const d = meter(vorig.p, [lat, lon]);
      const dt = (nu - vorig.nu) / 1000;
      if (d < Math.max(4, juist * 0.25)) return 0;
      if (dt <= 0 || d / dt > 9) { if (dt > 15) vorig = { p: [lat, lon], nu }; return 0; }
      vorig = { p: [lat, lon], nu };
      return d;
    },
    pauze() { vorig = null; },
  };
}
/** tempo van de laatste ruwweg 30 seconden, in seconden per km */
export function tempoNu(spoor) {
  const eind = spoor.at(-1);
  const begin = eind && [...spoor].reverse().find((p) => eind[0] - p[0] >= 25);
  return begin && eind[1] - begin[1] > 20 ? ((eind[0] - begin[0]) / (eind[1] - begin[1])) * 1000 : null;
}
