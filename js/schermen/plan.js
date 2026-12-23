// Een plan met AI: je ziet eerst precies wat erin staat, en je plakt het zelf in een AI.
import { NAAM } from '../naam.js';
import { h } from '../html.js';
import { K, dag, acties, maakBlad, kopieer, teken, wijzig, sluit, meld } from '../kern.js';
import { keuzes } from '../delen.js';
import { VORM, VRAGEN, planStop, planTekst, vragenVoor } from '../plan.js';
import { leesPlan } from '../aiplan.js';
import { kortOm } from '../training.js';
import { km } from '../formaat.js';
import { DAGEN_KORT, kort, weekdag } from '../datum.js';

const P = () => (K.ui.plan ??= { vraag: 'nakijken', eigen: '', gevoel: false });
maakBlad('plan', () => {
  const stop = planStop(K.staat, dag());
  if (stop) return h`<h2>Nu geen plan</h2><p>${stop}</p><button class="knop" data-doe="sluit">Sluit</button>`;
  const p = P();
  const kan = vragenVoor(K.staat, dag());
  if (!kan.includes(p.vraag)) p.vraag = 'plan';
  return h`<div><h2>Een plan met AI</h2><p>${NAAM} schrijft de vraag, met je cijfers en veilige regels erin. Jij plakt ze in een AI zoals Claude of ChatGPT.</p></div>
    <div class="invoer"><span>Wat wil je?</span>${keuzes('planVraag', p.vraag, kan.map((k) => [k, VRAGEN[k][0]]))}</div>
    <label class="invoer"><span>Wil je er iets bij zeggen?</span><textarea id="p-eigen" data-input="planEigen" maxlength="500" placeholder="Bv. ik ben volgende week op reis">${p.eigen}</textarea></label>
    <div class="invoer"><span>Zeg je erbij waar je pijn had of dat je ziek was?</span>${keuzes('planGevoel', p.gevoel, [['false', 'Nee'], ['true', 'Ja']])}<p class="klein zacht">${p.gevoel ? 'Dat staat nu in de tekst. Kijk na of je dat met die AI wil delen.' : 'Dan staat er niets over je gezondheid in.'}</p></div>
    <div class="invoer"><span>Dit kopieer je</span><pre class="tekstvak" tabindex="0" id="p-tekst">${planTekst(K.staat, dag(), p)}</pre></div>
    <button class="knop" data-doe="planKopie">Kopieer de tekst</button>${K.staat.profiel.doel === 'start' ? '' : h`<button class="knop stil" data-doe="open" data-naam="planterug">Plak het antwoord</button>`}<p class="klein zacht">${NAAM} stuurt zelf niets door. Een AI kan fouten maken: volg je gevoel, en neem enkel over wat logisch klinkt. Je schema in ${NAAM} verandert pas als jij dat zegt.</p>`;
});
acties.planVraag = ({ w }) => { P().vraag = w; teken(); };
acties.planGevoel = ({ w }) => { P().gevoel = w === 'true'; teken(); };
acties.planEigen = (d, el) => { P().eigen = el.value; teken(); };
acties.planKopie = () => kopieer(planTekst(K.staat, dag(), P()));

// ---- het antwoord terug in Haas ----
const T = () => (K.ui.terug ??= { tekst: '', uit: null });
const wat = (s) => `${s.titel}, ${km(s.m)} km${kortOm(s) ? ` (${kortOm(s)})` : ''}`;
maakBlad('planterug', () => {
  const stop = planStop(K.staat, dag());
  if (stop) return h`<h2>Nu geen plan</h2><p>${stop}</p><button class="knop" data-doe="sluit">Sluit</button>`;
  const { tekst, uit } = T();
  const vorig = K.ui.voorPlan && K.ui.voorPlan.nieuw === K.staat.schema;
  return h`<div><h2>Plak het antwoord</h2><p>Kopieer het hele antwoord van je AI. ${NAAM} kijkt het na en toont eerst wat er verandert.</p></div>
    ${vorig ? h`<button class="knop stil" data-doe="planVorig">Zet mijn vorige schema terug</button>` : ''}
    <label class="invoer"><span>Het antwoord van je AI</span><textarea id="p-terug" data-input="planTerug" rows="4">${tekst}</textarea></label>
    ${uit ? '' : h`<button class="knop" data-doe="planNakijken">Kijk het na</button>`}
    <div class="stappen" role="status" id="p-uit">${!uit ? '' : uit.fouten.length ? h`<h3>Dit plan neemt ${NAAM} niet over</h3><ul class="rijen">${uit.fouten.map((f) => h`<li><p style="padding:11px 0">${f}</p></li>`)}</ul>`
    : !uit.anders.length ? h`<h3>Er verandert niets</h3><p>Dit plan is hetzelfde als je schema.</p>`
    : h`<h3>${uit.anders.length === 1 ? 'Er verandert 1 dag' : `Er veranderen ${uit.anders.length} dagen`}</h3><ul class="rijen">${uit.anders.map((a) => h`<li><div class="rij" style="grid-template-columns:62px 1fr"><span class="d"><b>${DAGEN_KORT[weekdag(a.datum)]}</b>${kort(a.datum)}</span><span class="n">${a.nieuw ? wat(a.nieuw) : 'Rust'}<small>${a.oud ? `Nu: ${wat(a.oud)}` : 'Nu: rust'}</small></span></div></li>`)}</ul>`}</div>
    ${uit?.fouten.length ? h`<button class="knop" data-doe="planFouten">Kopieer dit voor je AI</button>` : ''}
    ${uit?.schema && uit.anders.length ? h`<button class="knop" data-doe="planNeem">Maak dit mijn schema</button><p class="klein zacht">Bij snelle trainingen rekent ${NAAM} zelf uit hoe ver de blokken je brengen. De andere dagen blijven zoals ze zijn. Pas je later je schema aan, dan rekent ${NAAM} het opnieuw uit en verdwijnt dit plan.</p>` : ''}`;
});
acties.planTerug = (d, el) => { K.ui.terug = { tekst: el.value, uit: null }; teken(); };
acties.planNakijken = () => { T().uit = leesPlan(T().tekst, K.staat, dag()); teken(); };
acties.planFouten = () => kopieer(['Mijn app neemt je plan niet over. Pas het aan en geef me het hele plan opnieuw, in dezelfde vorm.', ...T().uit.fouten.map((f) => `- ${f}`), '', ...VORM].join('\n'));
acties.planNeem = () => {
  // opnieuw nakijken: misschien liep je intussen, of is het een dag later
  const uit = leesPlan(T().tekst, K.staat, dag());
  if (!uit.schema) { T().uit = uit; teken(); return; }
  K.ui.voorPlan = { schema: K.staat.schema, herplandOp: K.staat.herplandOp, nieuw: uit.schema };
  K.ui.terug = null;
  wijzig((s) => { s.schema = uit.schema; s.herplandOp = dag(); });
  sluit();
  meld('Je nieuwe schema staat klaar', 'Zet terug', acties.planVorig);
};
acties.planVorig = () => {
  const v = K.ui.voorPlan;
  if (!v || v.nieuw !== K.staat.schema) return;
  K.ui.voorPlan = null;
  wijzig((s) => { s.schema = v.schema; s.herplandOp = v.herplandOp; });
  sluit();
  meld('Je vorige schema staat terug');
};
