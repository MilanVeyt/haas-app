// Start van de app.
import { K, teken, dag, wijzig, inKader } from './kern.js';
import { laad, schoon, voegSamen } from './opslag.js';
import './schermen/vandaag.js';
import './schermen/schema.js';
import './schermen/jij.js';
import './schermen/lopen.js';
import './schermen/meer.js';
import './schermen/plan.js';
import './schermen/cijfers.js';
import './schermen/vrienden.js';
import './schermen/wedstrijd.js';
import './schermen/welkom.js';

const SCHERMEN = ['vandaag', 'schema', 'cijfers', 'jij', 'vrienden', 'meer', 'kracht', 'weten'];
function naarScherm() {
  const n = location.hash.slice(1) === 'klassement' ? 'vrienden' : location.hash.slice(1);
  const vorig = K.scherm;
  K.scherm = SCHERMEN.includes(n) ? n : 'vandaag';
  if (K.scherm !== vorig) K.blad = null;
  teken();
}
addEventListener('hashchange', naarScherm);
document.getElementById('blad').addEventListener('close', () => { if (K.blad) { K.blad = null; teken(); } });
document.getElementById('blad').addEventListener('cancel', (e) => { e.preventDefault(); K.blad = null; teken(); });

// Na middernacht is het een nieuwe dag, ook als de app open bleef staan.
let laatsteDag = dag();
const nieuweDag = () => { if (dag() !== laatsteDag) { laatsteDag = dag(); teken(); } };
setInterval(nieuweDag, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) nieuweDag(); });
// Staat de app in twee tabbladen open, dan volgt het ene het andere.
addEventListener('storage', (e) => {
  if (e.key !== 'haas-loopapp' || K.voorbeeld) return;
  const bezig = K.ui.vragen || K.blad || !document.getElementById('lopen').hidden;
  if (bezig) { if (e.newValue) { const ander = schoon(JSON.parse(e.newValue)); if (ander) voegSamen(K.staat, ander); } return; }
  K.staat = laad();
  teken();
});

naarScherm();
if (!inKader) {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}
// voor de tests
window.__haas = { K, teken, wijzig };
