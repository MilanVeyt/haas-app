// Datums zijn altijd een lokale dag als tekst, bv. '2027-03-14'. Zo speelt de tijdzone nergens mee.

const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };

export const dagVan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const vandaag = () => dagVan(new Date());
export const isDag = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s)) && new Date(utc(s)).toISOString().slice(0, 10) === s;
export const plus = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
/** aantal dagen van a naar b */
export const dagenTussen = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
/** 0 = maandag, 6 = zondag */
export const weekdag = (s) => (new Date(utc(s)).getUTCDay() + 6) % 7;
export const maandag = (s) => plus(s, -weekdag(s));

export const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
export const DAGEN_KORT = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const deel = (s) => s.split('-').map(Number);
/** "14 maart" of "14 maart 2027" */
export const mooi = (s, jaar = false) => { const [y, m, d] = deel(s); return `${d} ${MAANDEN[m - 1]}${jaar ? ` ${y}` : ''}`; };
/** "14 mrt" */
export const kort = (s) => { const [, m, d] = deel(s); return `${d} ${['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'][m - 1]}`; };
/** "zondag 14 maart" */
export const voluit = (s) => `${DAGEN[weekdag(s)]} ${mooi(s)}`;
