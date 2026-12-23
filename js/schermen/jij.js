// Je haas: draaien, van dichtbij bekijken, aanpassen, en zien hoe hij groeit. Hoe ver je staat tegenover je vrienden, is één tik verder.
import { h, ruw } from '../html.js';
import { K, acties, maakBlad, maakScherm, meld, sluit, wijzig, teken } from '../kern.js';
import { tabs } from '../delen.js';
import { avatar, podium } from '../figuur.js';
import { groei, draag, wezen, EXTRA, KLEUR, LIJF, OREN, RUG, STERKER, VLEK, VOL, VORMEN } from '../mannetje.js';
import { km } from '../formaat.js';

/** wat je kan aanpassen, en waar de camera dan naar kijkt */
const DELEN = [['groei', 'Groei', 'heel'], ['lijf', 'Kleur', 'heel'], ['oren', 'Oren', 'oren'], ['rug', 'Rug', 'rug'], ['schoen', 'Schoenen', 'schoenen'], ['extra', 'Extra', 'heel']];
const DICHTBIJ = { bril: 'gezicht', band: 'gezicht' };

const kleuren = (veld, lijst, naam) => h`<div class="staaltjes" role="group" aria-label="${naam}">${lijst.map((k, i) => h`<button type="button" data-doe="man" data-veld="${veld}" data-w="${i}" aria-pressed="${String(K.staat.man[veld] === i)}" aria-label="${k.naam ?? `${naam} ${i + 1}`}" style="--k:${ruw(k.naam ? `linear-gradient(${k.boven}, ${k.onder})` : k)}"></button>`)}</div>`;
const soorten = (veld, lijst, naam) => h`<div class="rolrij" role="group" aria-label="${naam}" data-key="r-${veld}">${Object.entries(lijst).map(([w, n]) => h`<button type="button" class="keuze" data-doe="man" data-veld="${veld}" data-w="${w}" aria-pressed="${String(K.staat.man[veld] === w)}">${n}</button>`)}</div>`;

/** De vijf vormen op een rij, met een lijn die volloopt. */
function groeien(g) {
  const kijk = K.ui.toonVorm ?? g.vorm;
  // tussen twee vormen loopt de lijn mee met je kilometers
  const van = VORMEN[g.vorm].km;
  const vol = (g.vorm + (g.straks ? (g.ronde - van) / (g.straks.km - van) : 0)) / (VORMEN.length - 1);
  const tekst = kijk !== g.vorm
    ? [kijk > g.vorm ? `${VORMEN[kijk].naam}, vanaf ${VORMEN[kijk].km} km` : VORMEN[kijk].naam, kijk > g.vorm ? `Nog ${km((VORMEN[kijk].km - g.ronde) * 1000, 0)} km en hij ziet er zo uit.` : 'Zo zag hij er vroeger uit.']
    : g.vol ? ['Volgroeid', `Je kan nu prestigen: hij wordt weer een ei, maar blijvend sterker.`]
      : [`Nog ${km(Math.max(100, g.nog * 1000), g.nog < 10 ? 1 : 0)} km tot ${g.straks.naam}`, g.vorm ? `Elke ${VLEK} km krijgt hij er een vlek bij op zijn rug.` : 'Rust telt niet tegen je. Enkel je kilometers tellen.'];
  return h`<ol class="vormen" style="--vol:${ruw(Math.min(1, vol).toFixed(3))}">${VORMEN.map((v, i) => h`<li data-key="v${i}"><button type="button" data-doe="vorm" data-w="${i}" aria-pressed="${String(i === kijk)}" class="${i <= g.vorm ? 'al' : ''}">${avatar(`vorm${i}`, { ...K.staat.man, vorm: i, ster: g.ster }, { heel: true, schim: i > g.vorm })}<span>${v.naam}</span></button></li>`)}</ol>
    <div class="groeitekst"><p><b>${tekst[0]}</b>${g.ster ? h`<span class="ster">Prestige ${g.ster}</span>` : ''}</p><p class="klein zacht">${tekst[1]}</p></div>${g.vol && kijk === g.vorm ? h`<button class="knop" data-doe="open" data-naam="prestige">Prestige</button>` : ''}`;
}
const VELDEN = {
  groei: (m, g) => groeien(g),
  lijf: () => kleuren('lijf', LIJF, 'Kleur'),
  oren: (m) => h`${soorten('oren', OREN, 'Oren')}${m.oren === 'haas' ? h`<p class="klein zacht">Hazenoren hebben de kleur van zijn vel.</p>` : kleuren('veter', KLEUR, m.oren === 'veter' ? 'Kleur van de veters' : 'Kleur')}`,
  rug: (m, g) => h`${soorten('rug', RUG, 'Rug')}<p class="klein zacht">${m.rug === 'geen' ? 'Zijn rug blijft effen.' : g.vorm ? `Er komt meer bij hoe meer je loopt, tot ${VOL} km.` : g.ster ? 'Van je prestige houdt hij er al een paar.' : `Een ei heeft nog geen ${m.rug === 'vlek' ? 'vlekken' : 'strepen'}. Die komen vanaf ${VORMEN[1].km} km.`}</p>`,
  schoen: () => h`${kleuren('schoen', KLEUR, 'Kleur van de schoenen')}<div class="invoer"><span>Veters</span>${kleuren('veter', KLEUR, 'Kleur van de veters')}</div>`,
  extra: (m, g) => h`<div class="keuzes" role="group" aria-label="Extra">${Object.entries(EXTRA).map(([k, n]) => h`<button type="button" class="keuze" data-doe="extra" data-w="${k}" aria-pressed="${String(m.extra.includes(k))}">${n}</button>`)}</div>${m.extra.includes('horloge') && !g.vorm ? h`<p class="klein zacht">Een ei heeft nog geen armen, dus zijn horloge draagt hij pas vanaf ${VORMEN[1].km} km.</p>` : ''}`,
};
/** Het podium met de keuzes eronder. Ook de eerste vragen gebruiken dit, daar zonder het deel over groeien. */
export function pasAan({ boven = null, op = '', eerste = false } = {}) {
  const delen = eerste ? DELEN.slice(1) : DELEN;
  const deel = delen.some(([d]) => d === K.ui.deel) ? K.ui.deel : delen[0][0];
  const m = K.staat.man;
  const g = groei(K.staat.runs, K.staat.prestige);
  const kijk0 = deel === 'extra' ? K.ui.dichtbij ?? 'heel' : DELEN.find(([d]) => d === deel)[2];
  // op het eigen scherm hangt er een knop onderaan, dus dan staat hij iets hoger
  const kijk = kijk0 === 'heel' && op ? 'jij' : kijk0;
  const nu = g.ster * 10 + g.vorm;
  // Sinds je hier laatst was is hij gegroeid: toon eerst hoe hij was, en laat het dan gebeuren.
  const oud = !eerste && K.staat.gezien !== nu ? K.staat.gezien : null;
  if (oud !== null) setTimeout(() => { if (K.staat.gezien === nu || !document.querySelector('[data-podium=jij]')) return; K.ui.groeit = true; K.ui.toonVorm = null; wijzig((s) => { s.gezien = nu; }); }, 900);
  const vorm = oud !== null ? oud % 10 : deel === 'groei' && K.ui.toonVorm != null ? K.ui.toonVorm : g.vorm;
  const ster = oud !== null ? Math.floor(oud / 10) : g.ster;
  return h`<div class="toneel ${kijk0 === 'heel' ? '' : 'dicht'}">${boven ?? ''}${podium('jij', { soort3d: 'bekijk', uiterlijk: { ...m, vorm, ster }, km: g.km, vlekken: g.vlekken, pas: g.pas, kijk, knop: Boolean(op), groeit: K.ui.groeit === true }, { label: `Je haas in 3D: ${VORMEN[vorm].naam}. Sleep om hem te draaien, tik en hij loopt even.` })}${op}</div>
  <div class="paneel"><div class="rolrij delen" role="tablist" aria-label="Wat wil je zien of aanpassen?" data-key="delen">${delen.map(([d, n]) => h`<button type="button" role="tab" data-doe="deel" data-w="${d}" aria-selected="${String(d === deel)}">${n}</button>`)}</div><div class="velden" data-key="v-${deel}">${VELDEN[deel](m, g)}</div></div>`;
}
acties.deel = ({ w }, el) => { K.ui.deel = w; K.ui.dichtbij = null; K.ui.toonVorm = null; K.ui.groeit = false; teken(); el?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' }); };
acties.vorm = ({ w }) => { const i = Number(w); K.ui.groeit = false; K.ui.toonVorm = i === groei(K.staat.runs, K.staat.prestige).vorm ? null : i; teken(); };
acties.man = ({ veld, w }) => { K.ui.groeit = false; wijzig((s) => { s.man = { ...s.man, [veld]: ['oren', 'rug'].includes(veld) ? w : Number(w) }; }); };
acties.extra = ({ w }) => { K.ui.dichtbij = DICHTBIJ[w] ?? 'heel'; K.ui.groeit = false; wijzig((s) => { s.man = draag(s.man, w); }); };

// ---- prestige ----
maakBlad('prestige', () => {
  const g = groei(K.staat.runs, K.staat.prestige);
  if (!g.vol) return h`<h2>Nog niet volgroeid</h2><p>Vanaf ${VOL} km kan je prestigen.</p><button class="knop" data-doe="sluit">Sluit</button>`;
  return h`<div><h2>Prestige ${g.ster + 1}</h2><p>Je haas begint opnieuw als ei en groeit weer mee met je kilometers.</p></div>
    <div class="naast-lijst klein"><div><b>Dit krijgt hij voorgoed</b><ul>${STERKER[g.ster] ? h`<li>${STERKER[g.ster]}</li>` : h`<li>Zijn vlekken gloeien nog feller</li>`}${g.ster < 4 ? h`<li>Dikkere armen</li>` : ''}<li>Hij loopt vanaf het ei even vlot als nu</li></ul></div><div><b>Dit blijft gewoon staan</b><ul><li>Je kilometers en records</li><li>Je plaats bij je vrienden</li><li>Je schema en je weken op rij</li></ul></div></div>
    <button class="knop" data-doe="prestige">Begin opnieuw als ei</button><button class="knop stil" data-doe="sluit">Nog niet</button>`;
});
acties.prestige = () => {
  const g = groei(K.staat.runs, K.staat.prestige);
  if (!g.vol) return;
  const oud = [K.staat.prestige, K.staat.gezien];
  sluit();
  K.ui.toonVorm = null; K.ui.deel = 'groei';
  wijzig((s) => { s.prestige = [...s.prestige, g.km]; });
  meld(`Prestige ${g.ster + 1}. Hij is weer klein, maar sterker.`, 'Zet terug', () => { K.ui.groeit = false; wijzig((s) => { [s.prestige, s.gezien] = oud; }); });
};

maakScherm('jij', () => {
  const g = groei(K.staat.runs, K.staat.prestige);
  const getal = km(g.km * 1000, 0);
  return h`${tabs()}<main class="jij">${pasAan({
    boven: h`<h1 class="reus" style="--n:${ruw(String(Math.max(2, getal.length)))}"><span class="sr">Jij, </span>${getal}<span class="sr"> km gelopen</span></h1><p class="eronder">km in de benen</p>`,
    op: h`<a class="pil" href="#vrienden">Jij tegenover je vrienden</a>`,
  })}</main>`;
});
/** Op andere schermen: is hij gegroeid sinds je laatst keek? */
export const gegroeid = () => { const g = groei(K.staat.runs, K.staat.prestige); return g.ster * 10 + g.vorm > K.staat.gezien ? g : null; };
export const ikNu = () => wezen(K.staat);
