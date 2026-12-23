// Lezers voor TCX en GPX. Dat is XML met een vaste, eenvoudige opbouw: we halen er alleen de getallen uit die we kennen
// en voeren niets uit. Daarom geen volledige XML-lezer. Namen kunnen een voorvoegsel hebben, bv. ns3:RunCadence.
const stukken = (tekst, naam) => [...tekst.matchAll(new RegExp(`<(?:\\w+:)?${naam}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${naam}>`, 'gi'))].map((m) => m[1]);
const inhoud = (tekst, naam) => new RegExp(`<(?:\\w+:)?${naam}(?:\\s[^>]*)?>\\s*([^<]*?)\\s*</`, 'i').exec(tekst)?.[1];
function getal(tekst) {
  if (tekst === undefined || tekst === '')
    return undefined;
  const n = Number(tekst);
  return Number.isFinite(n) ? n : undefined;
}
function zet(p, veld, n) {
  if (n !== undefined)
    p[veld] = n;
}
function sportVan(naam) {
  if (!naam)
    return undefined;
  if (/run|loop/i.test(naam))
    return 'lopen';
  if (/walk|hik|wandel/i.test(naam))
    return 'wandelen';
  // "Other" zegt niets: dan kiest de loper zelf
  return /other|^\d+$/i.test(naam) ? undefined : 'anders';
}
export const isTcx = (tekst) => /<(?:\w+:)?TrainingCenterDatabase[\s>]/i.test(tekst);
export const isGpx = (tekst) => /<(?:\w+:)?gpx[\s>]/i.test(tekst);
/** Zet de punten van elk stuk achter elkaar. Tussen twee stukken stond de klok stil. */
function samen(delen) {
  return delen.filter((d) => d.length > 0).flatMap((d, i) => (i === 0 ? d : [{ ...d[0], naPauze: true }, ...d.slice(1)]));
}
export function leesTcx(tekst) {
  const rondes = stukken(tekst, 'Lap');
  // De klok stopt tussen twee stukken (Track) binnen een ronde, niet tussen twee rondes.
  const delen = [];
  for (const ronde of rondes) {
    stukken(ronde, 'Track').forEach((spoor, i) => {
      const punten = stukken(spoor, 'Trackpoint').flatMap((x) => {
        const t = Date.parse(inhoud(x, 'Time') ?? '') / 1000;
        if (!Number.isFinite(t))
          return [];
        const p = { t };
        zet(p, 'afstand', getal(inhoud(x, 'DistanceMeters')));
        zet(p, 'hoogte', getal(inhoud(x, 'AltitudeMeters')));
        const hart = stukken(x, 'HeartRateBpm')[0];
        zet(p, 'hartslag', hart === undefined ? undefined : getal(inhoud(hart, 'Value')));
        zet(p, 'cadans', getal(inhoud(x, 'RunCadence')) ?? getal(inhoud(x, 'Cadence')));
        const [breedte, lengte] = [getal(inhoud(x, 'LatitudeDegrees')), getal(inhoud(x, 'LongitudeDegrees'))];
        if (breedte !== undefined && lengte !== undefined)
          p.plek = [breedte, lengte];
        return [p];
      });
      const vorige = delen.at(-1);
      if (i === 0 && vorige)
        vorige.push(...punten);
      else
        delen.push(punten);
    });
  }
  const run = { bron: 'tcx', punten: samen(delen) };
  const sport = sportVan(/<(?:\w+:)?Activity\s[^>]*Sport="([^"]*)"/i.exec(tekst)?.[1]);
  if (sport)
    run.sport = sport;
  // Alles voor het eerste Track-element is de samenvatting van de ronde.
  const koppen = rondes.map((r) => r.split(/<(?:\w+:)?Track[\s>]/i)[0]);
  const duren = koppen.map((k) => getal(inhoud(k, 'TotalTimeSeconds')));
  const afstanden = koppen.map((k) => getal(inhoud(k, 'DistanceMeters')));
  const som = (l) => (l.length > 0 && l.every((x) => x !== undefined) ? l.reduce((a, b) => a + b, 0) : undefined);
  const [duur, afstand] = [som(duren), som(afstanden)];
  if (duur !== undefined)
    run.duur = duur;
  if (afstand !== undefined)
    run.afstand = afstand;
  return run;
}
export function leesGpx(tekst) {
  const delen = stukken(tekst, 'trkseg').map((stuk) => [...stuk.matchAll(/<(?:\w+:)?trkpt\s([^>]*)>([\s\S]*?)<\/(?:\w+:)?trkpt>/gi)].flatMap((m) => {
    const [kop, x] = [m[1], m[2]];
    const t = Date.parse(inhoud(x, 'time') ?? '') / 1000;
    if (!Number.isFinite(t))
      return [];
    const p = { t };
    const [breedte, lengte] = [getal(/\blat="([^"]*)"/i.exec(kop)?.[1]), getal(/\blon="([^"]*)"/i.exec(kop)?.[1])];
    if (breedte !== undefined && lengte !== undefined)
      p.plek = [breedte, lengte];
    zet(p, 'hoogte', getal(inhoud(x, 'ele')));
    zet(p, 'hartslag', getal(inhoud(x, 'hr')));
    zet(p, 'cadans', getal(inhoud(x, 'cad')));
    return [p];
  }));
  const run = { bron: 'gpx', punten: samen(delen) };
  const spoor = stukken(tekst, 'trk')[0];
  const sport = sportVan(spoor === undefined ? undefined : inhoud(spoor, 'type'));
  if (sport)
    run.sport = sport;
  return run;
}
