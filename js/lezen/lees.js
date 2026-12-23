import { dagVan } from '../datum.js';
import { METEN } from './drempels.js';
import { isFit, leesFit } from './fit.js';
import { BestandFout } from './ruw.js';
import { isGpx, isTcx, leesGpx, leesTcx } from './xml.js';
import { isZip, pakUit } from './zip.js';
/** Een bestand, of een zip met een of meer bestanden. Gooit een BestandFout als er niets bruikbaars in zit. */
export async function leesBestand(bytes) {
  if (bytes.length > METEN.maxBytes)
    throw new BestandFout('te-groot');
  const runs = [];
  const fouten = [];
  for (const stuk of isZip(bytes) ? await pakUit(bytes) : [bytes]) {
    try {
      runs.push(maakRun(leesRuw(stuk)));
    }
    catch (e) {
      fouten.push(e);
    }
  }
  if (runs.length === 0)
    throw fouten[0];
  return { runs, overgeslagen: fouten.length };
}
function leesRuw(bytes) {
  if (isFit(bytes))
    return leesFit(bytes);
  const tekst = new TextDecoder().decode(bytes);
  if (isTcx(tekst))
    return leesTcx(tekst);
  if (isGpx(tekst))
    return leesGpx(tekst);
  throw new BestandFout('onbekend');
}
/** Meter tussen twee plekken op de aarde. */
function hemelsbreed(a, b) {
  const rad = Math.PI / 180;
  const [x, y] = [(b[0] - a[0]) * rad, (b[1] - a[1]) * rad];
  const h = Math.sin(x / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(y / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Vult de afstand aan, zodat elk punt er een heeft en ze nooit daalt. */
function afstanden(punten) {
  const viaHorloge = punten.some((p) => p.afstand !== undefined && p.afstand > 0);
  const begin = punten.find((p) => p.afstand !== undefined)?.afstand ?? 0;
  let som = 0;
  let vorige;
  return punten.map((p) => {
    if (viaHorloge)
      som = Math.max(som, (p.afstand ?? 0) - begin);
    else if (p.plek) {
      // wat je tijdens een pauze verplaatste, telt niet mee
      if (vorige && !p.naPauze)
        som += hemelsbreed(vorige, p.plek);
      vorige = p.plek;
    }
    return som;
  });
}
const binnen = (x, [van, tot]) => (x !== undefined && x >= van && x <= tot ? x : null);
/** Neemt de opgave van het horloge over als die in de buurt ligt van wat we zelf rekenen. */
function kies(zelf, horloge) {
  return horloge !== undefined && horloge > 0 && Math.abs(horloge - zelf) <= zelf * METEN.afwijking ? horloge : zelf;
}
export function maakRun(ruw) {
  if (ruw.sport === 'anders')
    throw new BestandFout('geen-run');
  const punten = [...ruw.punten].sort((a, b) => a.t - b.t).filter((p, i, l) => i === 0 || p.t > l[i - 1].t);
  if (punten.length < 2)
    throw new BestandFout('geen-metingen');
  const meters = afstanden(punten);
  const gelopen = meters.at(-1);
  if (gelopen < 1)
    throw new BestandFout('geen-afstand');
  // De klok loopt niet door tijdens een pauze.
  const tijden = [0];
  for (let i = 1; i < punten.length; i++) {
    const dt = punten[i].t - punten[i - 1].t;
    const stil = dt > METEN.pauze.seconden && (meters[i] - meters[i - 1]) / dt < METEN.pauze.snelheid;
    tijden.push(tijden[i - 1] + (punten[i].naPauze || stil ? Math.min(1, dt) : dt));
  }
  const bezig = tijden.at(-1);
  const duur = Math.max(1, Math.round(kies(bezig, ruw.duur)));
  const afstand = Math.max(1, Math.round(kies(gelopen, ruw.afstand)));
  const [perTijd, perMeter] = [duur / bezig, afstand / gelopen];
  // Vaste stappen: klein om te bewaren, en overal even makkelijk mee te rekenen.
  const stap = Math.max(METEN.stap, Math.ceil(duur / (METEN.maxPunten - 1)));
  const aantal = Math.ceil(duur / stap) + 1;
  const reeks = { afstand: [], hartslag: [], cadans: [], hoogte: [] };
  let i = 1;
  let van = 0; // eerste punt dat nog niet in een gemiddelde zat
  for (let n = 0; n < aantal; n++) {
    const t = Math.min(n * stap, duur) / perTijd;
    while (i < punten.length - 1 && tijden[i] < t)
      i++;
    const [t0, t1] = [tijden[i - 1], tijden[i]];
    const deel = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    reeks.afstand.push(Math.round((meters[i - 1] + (meters[i] - meters[i - 1]) * deel) * perMeter));
    let tot = van;
    while (tot < punten.length && tijden[tot] <= t + 1e-6)
      tot++;
    const hier = punten.slice(van, tot);
    van = tot;
    reeks.hartslag.push(midden(hier.map((p) => binnen(p.hartslag, METEN.hartslag))));
    reeks.cadans.push(midden(hier.map((p) => p.cadans ?? null)));
    reeks.hoogte.push(midden(hier.map((p) => binnen(p.hoogte, METEN.hoogte))));
  }
  const cadans = stappen(reeks.cadans);
  const metingen = { bron: ruw.bron, stap, duur, verstreken: Math.max(duur, Math.round(punten.at(-1).t - punten[0].t)), afstand: reeks.afstand };
  if (heeftWaarden(reeks.hartslag))
    metingen.hartslag = reeks.hartslag;
  if (heeftWaarden(cadans))
    metingen.cadans = cadans;
  if (heeftWaarden(reeks.hoogte) && new Set(reeks.hoogte.filter((h) => h !== null)).size > 1)
    metingen.hoogte = reeks.hoogte;
  const start = new Date(punten[0].t * 1000);
  return {
    start: start.toISOString(),
    dag: dagVan(start),
    soort: ruw.sport,
    ondergrond: ruw.ondergrond,
    afstand,
    duur,
    dalendeHoogtemeters: ruw.daling === undefined ? undefined : Math.round(ruw.daling),
    metingen,
  };
}
const heeftWaarden = (rij) => rij.filter((x) => x !== null).length > 1;
function midden(rij) {
  const echt = rij.filter((x) => x !== null);
  return echt.length === 0 ? null : Math.round(echt.reduce((a, b) => a + b, 0) / echt.length);
}
/** Sommige horloges tellen de stappen van één been, andere van twee. */
function stappen(rij) {
  const bezig = rij.filter((x) => x !== null && x > 0);
  if (bezig.length === 0)
    return [];
  const gemiddeld = bezig.reduce((a, b) => a + b, 0) / bezig.length;
  const keer = gemiddeld < METEN.eenBeenOnder / 1.2 ? 2 : 1;
  return rij.map((x) => (x === null ? null : binnen(x * keer, METEN.cadans)));
}
