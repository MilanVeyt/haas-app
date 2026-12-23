// Een verzonnen loper, zodat je kan rondkijken zonder iets in te vullen. Niets hiervan wordt bewaard.
import { leeg } from './opslag.js';
import { maakSchema, alleSessies } from './schema.js';
import { maandag, plus } from './datum.js';
import { vormUitRace } from './tempo.js';
import { kortLoop } from './klassement.js';
import { groei, manSchoon } from './mannetje.js';
import { SOORT } from './training.js';

/** altijd hetzelfde "toeval", zodat het voorbeeld niet verandert als je herlaadt */
function toeval(zaad) { let x = zaad; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; }

/** Een verzonnen vriend: elke 3 dagen een loop van ongeveer ver km. */
function maakVriend(nr, naam, man, ver, per, dag) {
  const r = toeval(97 * nr + 11);
  const loopjes = [];
  for (let n = 90; n >= 0; n -= 3) {
    const m = Math.round(1000 * ver * (0.75 + r() * 0.6));
    const p = per * (1 + n / 1200) * (0.97 + r() * 0.08);
    loopjes.push(kortLoop({ datum: plus(dag, -n - (nr % 2)), m, sec: Math.round((m / 1000) * p), soort: 'rustig' }));
  }
  return { id: String(nr).repeat(16), naam, op: dag, man: manSchoon(man), loopjes };
}

export function maakVoorbeeld(dag) {
  const r = toeval(4211);
  const start = plus(maandag(dag), -6 * 7);
  const profiel = { doel: '21', km: 22, langste: 9, dagen: [0, 1, 2, 3, 4, 5, 6].filter((d) => [1, 3, 6].includes(d)), langeDag: 6, kracht: 1, opbouw: 'gewoon', ervaren: true, sinds: start };
  // zorg dat er vandaag iets te doen is
  const vandaag = (new Date(`${dag}T12:00:00Z`).getUTCDay() + 6) % 7;
  if (!profiel.dagen.includes(vandaag)) profiel.dagen = [vandaag, (vandaag + 2) % 7, (vandaag + 4) % 7].sort((a, b) => a - b);
  profiel.langeDag = profiel.dagen.filter((d) => d !== vandaag).at(-1);
  const vorm = vormUitRace(5000, 1605);
  profiel.datum = plus(start, 13 * 7 + profiel.langeDag);
  const schema = maakSchema({ ...profiel, vorm, geschat: false, start });
  const runs = [];
  alleSessies(schema).filter((s) => s.datum < dag).forEach((s, i) => {
    if (i === 7) return; // eentje gemist, dat mag
    const m = Math.round(s.m * (0.98 + r() * 0.05));
    const per = (s.sec / (s.m / 1000)) * (0.98 + r() * 0.04);
    const n = 48;
    const golf = r() * 6;
    const reeks = Array.from({ length: n }, (_, k) => { const f = (k + 1) / n; const hard = SOORT[s.soort].zwaar && s.soort !== 'lang' && f > 0.28 && f < 0.82 && Math.floor(f * 16) % 2 === 0; return [Math.round(m * f), Math.round(per * (hard ? 0.8 : 1.03) + Math.sin(f * 9 + golf) * 9 + (r() - 0.5) * 12), Math.round(132 + (hard ? 32 : 6) + f * 8 + (r() - 0.5) * 5)]; });
    runs.push({ id: `v${i}`, datum: s.datum, m, sec: Math.round((m / 1000) * per), soort: s.soort, rpe: Math.max(2, SOORT[s.soort].rpe + (i % 5 === 0 ? 1 : 0)), sessie: s.id, voluit: false, notitie: '', reeks, hart: 146, km: Array.from({ length: Math.floor(m / 1000) }, () => Math.round(per + (r() - 0.5) * 24)) });
  });
  return { ...leeg(), profiel, vorm, geschat: false, schema, runs, man: { ...manSchoon({}) }, gezien: groei(runs).vorm, vrienden: [
    maakVriend(1, 'Noor', { lijf: 6, oren: 'haas', veter: 0, schoen: 7, extra: ['bril'], vorm: 3 }, 5.6, 372, dag),
    maakVriend(2, 'Sam', { lijf: 3, oren: 'blad', veter: 4, schoen: 2, extra: [], vorm: 3 }, 8.4, 330, dag),
    maakVriend(3, 'Lotte', { lijf: 4, oren: 'vlam', veter: 2, rug: 'streep', schoen: 3, extra: ['band'], vorm: 1, ster: 1 }, 6.8, 415, dag)] };
}
