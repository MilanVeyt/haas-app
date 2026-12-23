import { BestandFout } from './ruw.js';
// Lezer voor FIT, het bestand dat een Garmin-horloge zelf maakt. We lezen alleen wat we nodig hebben:
// de meetpunten (record), de samenvatting (session) en het stoppen en starten van de klok (event).
// Opbouw van het formaat: developer.garmin.com/fit/protocol
/** FIT telt seconden vanaf 31/12/1989 00:00 UTC */
const NULPUNT = 631_065_600;
const SESSION = 18;
const RECORD = 20;
const EVENT = 21;
/** Leest één getal. Undefined als het veld leeg is: FIT vult dan de hoogste (of laagste) waarde in. */
function getal(d, plek, v, klein) {
  const is = (maat, waarde, leeg) => (v.maat === maat && waarde !== leeg ? waarde : undefined);
  switch (v.soort & 0x1f) {
    case 0: // enum
    case 2: // uint8
      return is(1, d.getUint8(plek), 0xff);
    case 1:
      return is(1, d.getInt8(plek), 0x7f);
    case 3:
      return v.maat === 2 ? is(2, d.getInt16(plek, klein), 0x7fff) : undefined;
    case 4:
      return v.maat === 2 ? is(2, d.getUint16(plek, klein), 0xffff) : undefined;
    case 5:
      return v.maat === 4 ? is(4, d.getInt32(plek, klein), 0x7fffffff) : undefined;
    case 6:
      return v.maat === 4 ? is(4, d.getUint32(plek, klein), 0xffffffff) : undefined;
    default:
      return undefined;
  }
}
const SPORTEN = { 1: 'lopen', 11: 'wandelen', 17: 'wandelen' };
const ONDERGRONDEN = { 1: 'loopband', 45: 'loopband', 2: 'weg', 3: 'trail', 4: 'piste' };
export function isFit(b) {
  return b.length > 12 && b[8] === 0x2e && b[9] === 0x46 && b[10] === 0x49 && b[11] === 0x54; // ".FIT"
}
export function leesFit(bytes) {
  try {
    return lees(bytes);
  }
  catch (e) {
    if (e instanceof BestandFout)
      throw e;
    throw new BestandFout('kapot'); // de DataView liep voorbij het einde
  }
}
function lees(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const kop = d.getUint8(0);
  const einde = kop + d.getUint32(4, true);
  if (einde > bytes.length)
    throw new BestandFout('kapot');
  const vormen = new Map();
  const punten = [];
  const sessies = [];
  let laatsteTijd = 0;
  let gestopt = false;
  let i = kop;
  while (i < einde) {
    const hoofd = d.getUint8(i++);
    const kort = (hoofd & 0x80) !== 0; // korte kop: de tijd zit in de kop zelf
    if (!kort && hoofd & 0x40) {
      const klein = d.getUint8(i + 1) === 0;
      const bericht = d.getUint16(i + 2, klein);
      const aantal = d.getUint8(i + 4);
      i += 5;
      const velden = [];
      for (let n = 0; n < aantal; n++, i += 3)
        velden.push({ nummer: d.getUint8(i), maat: d.getUint8(i + 1), soort: d.getUint8(i + 2) });
      let extra = 0;
      if (hoofd & 0x20) {
        const meer = d.getUint8(i++);
        for (let n = 0; n < meer; n++, i += 3)
          extra += d.getUint8(i + 1);
      }
      vormen.set(hoofd & 0x0f, { bericht, klein, velden, extra });
      continue;
    }
    const vorm = vormen.get(kort ? (hoofd >> 5) & 0x03 : hoofd & 0x0f);
    if (!vorm)
      throw new BestandFout('kapot');
    const w = new Map();
    for (const v of vorm.velden) {
      const x = getal(d, i, v, vorm.klein);
      if (x !== undefined)
        w.set(v.nummer, x);
      i += v.maat;
    }
    i += vorm.extra;
    if (kort) {
      const stap = hoofd & 0x1f;
      w.set(253, laatsteTijd + ((stap - (laatsteTijd & 0x1f) + 32) & 0x1f));
    }
    const tijd = w.get(253);
    if (tijd !== undefined)
      laatsteTijd = tijd;
    if (vorm.bericht === SESSION)
      sessies.push(w);
    else if (vorm.bericht === EVENT && w.get(0) === 0) {
      // de klok: 0 = start, 1 en 4 = stop
      const wat = w.get(1);
      if (wat === 1 || wat === 4)
        gestopt = true;
    }
    else if (vorm.bericht === RECORD && tijd !== undefined) {
      const p = punt(w, tijd);
      if (gestopt && punten.length > 0)
        p.naPauze = true;
      gestopt = false;
      punten.push(p);
    }
  }
  const run = { bron: 'fit', punten };
  // Meer sporten in één bestand (triatlon): dan rekenen we alles zelf uit de meetpunten.
  const s = sessies.length === 1 ? sessies[0] : undefined;
  if (s) {
    const [sport, onder, duur, afstand, daling] = [s.get(5), s.get(6), s.get(8), s.get(9), s.get(23)];
    if (sport !== undefined)
      run.sport = SPORTEN[sport] ?? 'anders';
    const grond = onder === undefined ? undefined : ONDERGRONDEN[onder];
    if (grond)
      run.ondergrond = grond;
    if (duur !== undefined)
      run.duur = duur / 1000;
    if (afstand !== undefined)
      run.afstand = afstand / 100;
    if (daling !== undefined)
      run.daling = daling;
  }
  return run;
}
function punt(w, tijd) {
  const p = { t: tijd + NULPUNT };
  const [breedte, lengte, hartslag, cadans, afstand] = [w.get(0), w.get(1), w.get(3), w.get(4), w.get(5)];
  const hoogte = w.get(78) ?? w.get(2);
  if (afstand !== undefined)
    p.afstand = afstand / 100;
  if (hartslag !== undefined)
    p.hartslag = hartslag;
  if (cadans !== undefined)
    p.cadans = cadans + (w.get(53) ?? 0) / 128;
  if (hoogte !== undefined)
    p.hoogte = hoogte / 5 - 500;
  if (breedte !== undefined && lengte !== undefined)
    p.plek = [(breedte * 180) / 2 ** 31, (lengte * 180) / 2 ** 31];
  return p;
}
