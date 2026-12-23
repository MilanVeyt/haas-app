import { METEN } from './drempels.js';
import { BestandFout } from './ruw.js';
// Garmin Connect geeft het originele bestand in een zip. Zitten er meer loopbestanden in, dan halen we ze er allemaal uit.
export const isZip = (b) => b.length > 22 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
/** Alle loopbestanden in de zip, in de volgorde van de inhoudstafel. */
export async function pakUit(bytes) {
  try {
    return await zoek(bytes);
  }
  catch (e) {
    if (e instanceof BestandFout)
      throw e;
    throw new BestandFout('kapot');
  }
}
async function zoek(bytes) {
  const gevonden = [];
  let samen = 0;
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // De inhoudstafel staat achteraan, en het einde daarvan zegt waar ze begint.
  let slot = bytes.length - 22;
  while (slot >= 0 && d.getUint32(slot, true) !== 0x06054b50)
    slot--;
  if (slot < 0)
    throw new BestandFout('kapot');
  const aantal = d.getUint16(slot + 10, true);
  let i = d.getUint32(slot + 16, true);
  for (let n = 0; n < aantal; n++) {
    if (d.getUint32(i, true) !== 0x02014b50)
      throw new BestandFout('kapot');
    const manier = d.getUint16(i + 10, true);
    const [klein, groot] = [d.getUint32(i + 20, true), d.getUint32(i + 24, true)];
    const [naamLang, extraLang, notitieLang] = [d.getUint16(i + 28, true), d.getUint16(i + 30, true), d.getUint16(i + 32, true)];
    const begin = d.getUint32(i + 42, true);
    const naam = new TextDecoder().decode(bytes.subarray(i + 46, i + 46 + naamLang));
    i += 46 + naamLang + extraLang + notitieLang;
    if (!/\.(fit|tcx|gpx)$/i.test(naam))
      continue;
    if (groot > METEN.maxBytes)
      throw new BestandFout('te-groot');
    const van = begin + 30 + d.getUint16(begin + 26, true) + d.getUint16(begin + 28, true);
    const stuk = bytes.slice(van, van + klein);
    if (manier !== 0 && manier !== 8)
      throw new BestandFout('kapot');
    const inhoud = manier === 0 ? stuk : await blaasOp(stuk);
    samen += inhoud.length;
    if (samen > METEN.maxSamen || gevonden.length >= METEN.maxBestanden)
      throw new BestandFout('te-groot');
    gevonden.push(inhoud);
  }
  if (gevonden.length === 0)
    throw new BestandFout('onbekend');
  return gevonden;
}
/** Pakt uit en stopt zodra het te groot wordt: wat in de zip staat over de grootte, hoeft niet te kloppen. */
async function blaasOp(stuk) {
  const lezer = new Blob([stuk]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const delen = [];
  let totaal = 0;
  for (;;) {
    const { done, value } = await lezer.read();
    if (done)
      break;
    totaal += value.length;
    if (totaal > METEN.maxBytes) {
      await lezer.cancel();
      throw new BestandFout('te-groot');
    }
    delen.push(value);
  }
  const uit = new Uint8Array(totaal);
  let plek = 0;
  for (const deel of delen) {
    uit.set(deel, plek);
    plek += deel.length;
  }
  return uit;
}
