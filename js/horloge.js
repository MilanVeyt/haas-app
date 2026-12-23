// Een training als FIT-bestand voor een horloge, en je schema als agenda-bestand.
// Opbouw van het FIT-formaat: developer.garmin.com/fit/protocol
import { NAAM } from './naam.js';
import { tempos } from './tempo.js';
import { klok, duur, km } from './formaat.js';
import { plus } from './datum.js';
import { ZONE } from './training.js';

const NULPUNT = 631065600;
const ENUM = 0x00, U16 = 0x84, U32 = 0x86, U32Z = 0x8c, TEKST = 0x07;

function crc(bytes) {
  const T = [0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400];
  let c = 0;
  for (const b of bytes) for (const n of [b & 15, (b >> 4) & 15]) { const t = T[c & 15]; c = ((c >> 4) & 0x0fff) ^ t ^ T[n]; }
  return c;
}
const u16 = (x) => [x & 255, (x >> 8) & 255];
const u32 = (x) => [x & 255, (x >>> 8) & 255, (x >>> 16) & 255, (x >>> 24) & 255];
/** tekst zonder accenten, want niet elk horloge toont die */
const tekst = (s, n) => { const b = [...new TextEncoder().encode(s.normalize('NFD').replace(/[^\x20-\x7e]/g, ''))].slice(0, n - 1); return [...b, ...Array(n - b.length).fill(0)]; };

/** stappen zoals een horloge ze wil: een herhaling is een aparte stap die terugspringt */
export function vlakVoorHorloge(stappen) {
  const uit = [];
  for (const s of stappen) {
    if (!s.keer) { uit.push(s); continue; }
    const van = uit.length;
    uit.push(...s.stappen);
    uit.push({ terug: van, keer: s.keer });
  }
  return uit;
}

export function maakFit(sessie, vorm, nu = Date.now()) {
  const t = tempos(vorm);
  const stappen = vlakVoorHorloge(sessie.stappen);
  const N = 20;
  const data = [];
  const vorm_ = (lokaal, bericht, velden) => data.push(0x40 | lokaal, 0, 0, ...u16(bericht), velden.length, ...velden.flat());
  const rij = (lokaal, ...delen) => data.push(lokaal, ...delen.flat());

  vorm_(0, 0, [[0, 1, ENUM], [1, 2, U16], [2, 2, U16], [3, 4, U32Z], [4, 4, U32]]);
  const tijd = Math.round(nu / 1000) - NULPUNT;
  rij(0, [5], u16(255), u16(0), u32((tijd % 0x7ffffffe) + 1), u32(tijd)); // 5 = training, 255 = zelfgemaakt
  vorm_(1, 26, [[4, 1, ENUM], [6, 2, U16], [8, 30, TEKST]]);
  rij(1, [1], u16(stappen.length), tekst(sessie.titel, 30));
  vorm_(2, 27, [[254, 2, U16], [0, N, TEKST], [1, 1, ENUM], [2, 4, U32], [3, 1, ENUM], [4, 4, U32], [5, 4, U32], [6, 4, U32], [7, 1, ENUM]]);
  stappen.forEach((s, i) => {
    if (s.keer) return rij(2, u16(i), tekst('', N), [6], u32(s.terug), [2], u32(s.keer), u32(0xffffffff), u32(0xffffffff), [0]);
    const [duurSoort, waarde] = s.m ? [1, s.m * 100] : [0, s.sec * 1000];
    // een tempo als doel, behalve waar je beter op gevoel loopt
    const zone = ['rustig', 'marathon', 'drempel', 'interval'].includes(s.zone) && !/^(Dribbel|Inlopen|Uitlopen)$/.test(s.wat) ? t[s.zone] : null;
    const snelheid = (perKm) => Math.round(1e6 / perKm); // mm per seconde
    const soort = s.wat === 'Inlopen' || s.wat === 'Stevig wandelen' ? 2 : /^Uit/.test(s.wat) ? 3 : /^(Dribbel|Wandel)$/.test(s.wat) ? 4 : 0;
    return rij(2, u16(i), tekst(s.wat, N), [duurSoort], u32(waarde), [zone ? 0 : 2], u32(0), u32(zone ? snelheid(zone[0]) : 0xffffffff), u32(zone ? snelheid(zone[1]) : 0xffffffff), [soort]);
  });

  const kop = [14, 0x20, ...u16(2132), ...u32(data.length), 0x2e, 0x46, 0x49, 0x54];
  const alles = [...kop, ...u16(crc(kop)), ...data];
  return new Uint8Array([...alles, ...u16(crc(alles))]);
}

/** een stap in woorden: "3 min Hard, 4:03 tot 3:53 per km" */
export function stapTekst(s, vorm) {
  const t = tempos(vorm)[s.zone];
  const lengte = s.m ? `${km(s.m)} km` : s.sec < 100 ? `${s.sec} sec` : s.sec % 60 ? `${klok(s.sec)} min` : duur(s.sec);
  const tempo = t && ['rustig', 'marathon', 'drempel', 'interval'].includes(s.zone) ? `, ${klok(t[1])} tot ${klok(t[0])} per km` : '';
  return `${lengte} ${s.wat.toLowerCase()}${tempo}`;
}
export const trainingAlsTekst = (sessie, vorm) => [`${sessie.titel}, ongeveer ${km(sessie.m)} km en ${duur(sessie.sec)}`,
  ...sessie.stappen.flatMap((s) => (s.keer ? [`${s.keer} keer:`, ...s.stappen.map((x) => `  - ${stapTekst(x, vorm)}`)] : [`- ${stapTekst(s, vorm)}`]))].join('\n');

/** Agenda-bestand (ICS) met een hele-dag-afspraak per training. */
export function maakAgenda(sessies, vorm, nu = new Date()) {
  const veilig = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const vouw = (r) => { const uit = []; let deel = ''; let n = 0; for (const c of r) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { uit.push(deel); deel = ' '; n = 1; } deel += c; n += b; } return [...uit, deel].join('\r\n'); };
  const dag = (d) => d.replace(/-/g, '');
  const stempel = nu.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const regels = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${NAAM}//Loopschema//NL`, 'CALSCALE:GREGORIAN',
    ...sessies.flatMap((s) => ['BEGIN:VEVENT', `UID:${s.id}@haas`, `DTSTAMP:${stempel}`, `DTSTART;VALUE=DATE:${dag(s.datum)}`, `DTEND;VALUE=DATE:${dag(plus(s.datum, 1))}`,
      `SUMMARY:${veilig(`${s.titel}, ${km(s.m)} km`)}`, `DESCRIPTION:${veilig(trainingAlsTekst(s, vorm))}`, 'TRANSP:TRANSPARENT', 'END:VEVENT']), 'END:VCALENDAR'];
  return regels.map(vouw).join('\r\n') + '\r\n';
}
export const gevoelVan = (zone) => ZONE[zone]?.gevoel ?? '';
