// Alle getallen voor het lezen en tonen van metingen, op één plek. Alles is Ontwerpkeuze.
export const METEN = {
  /** groter lezen we niet, ook niet na het uitpakken */
  maxBytes: 40_000_000,
  /** één meetpunt per zoveel seconden. Bij heel lange runs wordt de stap groter, zodat er nooit meer dan maxPunten zijn. */
  stap: 5,
  maxPunten: 4_000,
  /** een gat van meer dan zoveel seconden waarin je trager ging dan dit (m/s) is een pauze */
  pauze: { seconden: 20, snelheid: 0.5 },
  /** wat het horloge zelf als tijd of afstand opgaf, nemen we over als het hoogstens zoveel afwijkt van de meetpunten */
  afwijking: 0.05,
  /** waarden daarbuiten zijn meetfouten */
  hartslag: [25, 250],
  /** stappen per minuut */
  cadans: [40, 260],
  hoogte: [-500, 9_000],
  /** horloges tellen vaak maar één been: ligt het gemiddelde hieronder, dan verdubbelen we */
  eenBeenOnder: 120,
  /** tempo: gemiddelde over zoveel seconden, anders springt de lijn te veel */
  tempoVenster: 30,
  /** trager dan dit (seconden per km) tekenen we niet: dan sta je zo goed als stil */
  traagsteTempo: 1_500,
  punten: 120,
  /** een laatste stuk korter dan dit (meter) krijgt geen eigen rij bij de tussentijden */
  kleinsteStuk: 50,
  /** zelfde run: start zoveel minuten uit elkaar, of dezelfde dag en zoveel verschil in afstand en tijd */
  dubbel: { minuten: 5, deel: 0.05 },
  /** meer dan zoveel bestanden tegelijk openen we niet */
  maxBestanden: 100,
  /** en samen niet groter dan zoveel, na het uitpakken */
  maxSamen: 150_000_000,
  /** geplakte tekst: een tijd telt als ze zo dicht bij tempo x afstand ligt */
  tekstSpeling: 0.03,
  opvallend: { minKm: 3, helft: 0.02, gelijk: 0.04 },
};
