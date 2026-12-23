// Getallen en tijden zoals je ze op het scherm leest.
export const komma = (x, n = 1) => { const r = Number(x).toFixed(n); return (n ? r.replace(/\.?0+$/, '') : r).replace('.', ','); };
export const km = (m, n = 1) => komma(m / 1000, n);
const twee = (x) => String(x).padStart(2, '0');
/** 5:42 */
export const klok = (sec) => { const s = Math.max(0, Math.round(sec)); const u = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return u ? `${u}:${twee(m)}:${twee(s % 60)}` : `${m}:${twee(s % 60)}`; };
/** tempo per km, zonder eenheid */
export const tempo = (sec) => klok(sec);
/** "1 u 25" of "45 min" */
export const duur = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} u${m % 60 ? ` ${twee(m % 60)}` : ''}` : `${m} min`; };
/** "57 min tot 1 u 06" of "25:40 tot 27:10" */
export const bereik = ([a, b]) => { const f = (x) => (b >= 3600 ? duur(x) : klok(Math.round(x / 5) * 5)); return `${f(a)} tot ${f(b)}`; };
/** tijd uit tekst: "25:30", "1:52:10", "52" (minuten), "1u45". Geeft seconden of null. */
export function leesTijd(t) {
  const s = String(t).trim().toLowerCase().replace(/\s+/g, '');
  let r = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(s);
  if (r) return +r[2] < 60 && +r[3] < 60 ? +r[1] * 3600 + +r[2] * 60 + +r[3] : null;
  r = /^(\d{1,3}):(\d{2})$/.exec(s);
  if (r) return +r[2] < 60 ? +r[1] * 60 + +r[2] : null;
  r = /^(\d{1,2})u(\d{1,2})?(?:min|m)?$/.exec(s);
  if (r) return +r[1] * 3600 + (+r[2] || 0) * 60;
  r = /^(\d{1,3})(?:min|m)?$/.exec(s);
  return r ? +r[1] * 60 : null;
}
/** afstand uit tekst: "7,25" of "7.25 km". Geeft meter of null. */
export function leesKm(t) {
  const s = String(t).trim().toLowerCase().replace(/km$/, '').trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(s)) return null;
  return Math.round(Number(s) * 1000);
}
export const veilig = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
