// Tempo's rekenen we met de formules van Daniels en Gilbert (1979): je zuurstofverbruik bij een snelheid,
// en het deel van je maximum dat je een bepaalde tijd volhoudt. "Vorm" is hun VDOT.

const zuurstof = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v; // v in meter per minuut
const volhoudbaar = (min) => 0.8 + 0.1894393 * Math.exp(-0.012778 * min) + 0.2989558 * Math.exp(-0.1932605 * min);
const snelheid = (vo2) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (4.6 + vo2))) / (2 * 0.000104);

export const VORM = { min: 14, max: 85 };
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

/** vorm uit een loop voluit: meter en seconden */
export const vormUitRace = (m, sec) => klem(zuurstof(m / (sec / 60)) / volhoudbaar(sec / 60), VORM.min, VORM.max);

/** Vorm uit je rustige tempo (seconden per km). Veel mensen lopen hun rustige loopjes op ongeveer 75% van hun maximum. Ruwe schatting. */
export const vormUitRustig = (perKm) => klem(zuurstof(60000 / perKm) / 0.75, VORM.min, VORM.max);

/** verwachte tijd in seconden voor een afstand voluit */
export function tijdVoor(vorm, m) {
  let [a, b] = [m / 8, m * 1.6];
  for (let i = 0; i < 60; i++) {
    const mid = (a + b) / 2;
    if (zuurstof(m / (mid / 60)) / volhoudbaar(mid / 60) > vorm) a = mid; else b = mid;
  }
  return (a + b) / 2;
}

const perKm = (vorm, deel) => 60000 / snelheid(vorm * deel);

// deel van je vorm per zone: [traagste, snelste]
const ZONES = { rustig: [0.62, 0.74], drempel: [0.85, 0.89], interval: [0.94, 0.99] };
export const WANDELTEMPO = 660; // 11:00 per km, om afstanden te schatten

/** Tempo's per zone in seconden per km: { rustig: [traag, snel], ... } */
const onthoud = new Map();
export function tempos(vorm) {
  if (onthoud.has(vorm)) return onthoud.get(vorm);
  const uit = {};
  for (const [z, [a, b]] of Object.entries(ZONES)) uit[z] = [perKm(vorm, a), perKm(vorm, b)];
  const m = tijdVoor(vorm, 42195) / 42.195;
  uit.marathon = [m * 1.05, m * 1.0];
  uit.sprint = [perKm(vorm, 1.12), perKm(vorm, 1.05)];
  uit.sprint.sort((x, y) => y - x);
  uit.wandel = [WANDELTEMPO + 60, WANDELTEMPO - 60];
  if (onthoud.size > 200) onthoud.clear();
  onthoud.set(vorm, uit);
  return uit;
}
export const midden = ([a, b]) => (a + b) / 2;

/**
 * Verwachte wedstrijdtijd als bereik in seconden, of null als we er niets zinnigs over kunnen zeggen.
 * Tot de halve marathon klopt zo'n formule redelijk. Op de marathon is ze voor de helft van de recreatieve lopers
 * minstens 10 minuten te snel (Vickers en Vertosick, 2016), daarom rekken we die uit. Voor ultra's schatten we niets.
 */
export function voorspelling(vorm, m, geschat) {
  if (m > 42195) return null;
  const t = tijdVoor(vorm, m);
  const [onder, boven] = m > 21098 ? [1.02, 1.12] : [0.98, 1.04];
  const extra = geschat ? 0.05 : 0;
  return [t * (onder - extra), t * (boven + extra)];
}
