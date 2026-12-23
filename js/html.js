// Klein sjabloon-hulpje. Alles wat je invult, wordt veilig gemaakt, behalve wat zelf uit h`` of ruw() komt.
import { veilig } from './formaat.js';

class Ruw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const ruw = (s) => new Ruw(s);
const naar = (x) => (x == null || x === false || x === true ? '' : x instanceof Ruw ? x.s : Array.isArray(x) ? x.map(naar).join('') : veilig(x));
export const h = (d, ...w) => new Ruw(d.reduce((a, s, i) => a + s + (i < w.length ? naar(w[i]) : ''), ''));

// Past enkel aan wat veranderd is. Zo verspringt er niets en blijft waar je typt gewoon staan.
export function zet(el, inhoud) {
  const t = document.createElement('template');
  t.innerHTML = naar(inhoud);
  kinderen(el, t.content);
}
const sleutel = (n) => n.id || n.getAttribute?.('data-key') || '';
function kinderen(a, b) {
  const [oud, nieuw] = [[...a.childNodes], [...b.childNodes]];
  nieuw.forEach((n, i) => {
    const o = oud[i];
    if (!o) a.append(n);
    else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && sleutel(o) !== sleutel(n))) o.replaceWith(n);
    else if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else if (o.nodeType === 1) {
      // data-houd: zelfde tekening, dus laat de animatie gewoon lopen
      const houd = o.getAttribute('data-houd');
      const zelfde = houd !== null && houd === n.getAttribute('data-houd');
      if (zelfde) return;
      kenmerken(o, n);
      kinderen(o, n);
    }
  });
  for (let i = nieuw.length; i < oud.length; i++) oud[i].remove();
}
function kenmerken(o, n) {
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && name !== 'open') o.removeAttribute(name);
  for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  if (o.nodeName === 'INPUT' || o.nodeName === 'TEXTAREA' || o.nodeName === 'SELECT') {
    if (o.type === 'checkbox' || o.type === 'radio') o.checked = n.hasAttribute('checked');
    else if (o !== document.activeElement && o.nodeName !== 'SELECT' && o.value !== (n.getAttribute('value') ?? n.textContent)) o.value = n.getAttribute('value') ?? n.textContent;
  }
}
