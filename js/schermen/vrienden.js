// Hoe ver je staat tegenover je vrienden, per categorie. En alles om elkaar toe te voegen.
import { NAAM } from '../naam.js';
import { h } from '../html.js';
import { K, dag, acties, maakScherm, maakBlad, wijzig, meld, sluit, teken, geefBestand, inKader } from '../kern.js';
import { tabs } from '../delen.js';
import { podium, avatar } from '../figuur.js';
import { groei, vormVan, wezen, VLEK, VORMEN } from '../mannetje.js';
import { SOORTEN, VRIEND, alsVriend, inBeeld, leesVriend, mijnLoopjes, naamSchoon, nieuwId, strepen, vergelijk, voegToe, waarde } from '../klassement.js';
import { AFSTANDEN } from '../reeks.js';
import { kort, mooi, plus } from '../datum.js';
import { km, klok } from '../formaat.js';

const ikZelf = () => ({ id: 'ik', naam: 'Jij', man: wezen(K.staat), loopjes: mijnLoopjes(K.staat, dag()) });
/** Een ouder bestand zegt niet hoe ver zijn haas is, dan rekenen we dat uit zijn kilometers. */
const uiterlijk = (l) => ({ vorm: vormVan(kilometers(l)), ...l.man });
const vlekken = (l) => (l.id === 'ik' || l.id === 'toen' ? groei(K.staat.runs, K.staat.prestige).vlekken : kilometers(l) / VLEK);
const kilometers = (l) => l.loopjes.reduce((a, x) => a + x.m, 0) / 1000;
/** '5 km', maar 'een halve marathon' */
const zeg = (soort) => { const n = AFSTANDEN.find((a) => a.id === soort).naam.toLowerCase(); return n.endsWith('marathon') ? `een ${n}` : n; };
const isTijd = (soort) => AFSTANDEN.some((a) => a.id === soort);
const maandTerug = (d) => { const [j, m, x] = d.split('-').map(Number); const v = new Date(Date.UTC(j, m - 2, 1)); const laatste = new Date(Date.UTC(j, m - 1, 0)).getUTCDate(); return `${v.toISOString().slice(0, 8)}${String(Math.min(x, laatste)).padStart(2, '0')}`; };
/** Heb je nog geen vrienden, dan loop je tegen jezelf van vroeger. */
const vroeger = (soort) => ({ ...ikZelf(), id: 'toen', naam: { week: 'Jij vorige week', maand: 'Jij vorige maand' }[soort] ?? 'Jij een maand geleden', schim: true, dag: soort === 'week' ? plus(dag(), -7) : soort === 'maand' ? maandTerug(dag()) : plus(dag(), -30) });
const afstand = (m) => (m < 995 ? `${Math.max(5, Math.round(m / 5) * 5)} m` : `${km(m)} km`);
const toon = (soort, getal) => (isTijd(soort) ? klok(getal) : `${km(getal)} km`);

const VAN = { week: 'vorige week', maand: 'vorige maand' };
/** In gewone taal: hoe ver sta je? */
function oordeel(v, soort, naam, dagen) {
  const i = v.rij.findIndex((x) => x.id === 'ik');
  const ik = v.rij[i];
  if (!ik) return isTijd(soort) ? ['Jij staat hier nog niet', `Loop eens ${zeg(soort)}, dan doe je mee.`] : ['Jij staat hier nog niet', 'Na je eerste loop doe je mee.'];
  if (v.rij.length === 1) return [toon(soort, ik.getal), dagen ? 'Hier is nog niemand om mee te vergelijken.' : 'Van vroeger hebben we hier nog niets om mee te vergelijken.'];
  const [voor, na] = [v.rij[i - 1], v.rij[i + 1]];
  if (!dagen && v.rij[0].getal === v.rij[1].getal) return [ik.getal ? `Even ${isTijd(soort) ? 'snel' : 'ver'} als ${VAN[soort] ?? 'een maand geleden'}` : 'Nog niets gelopen', ik.getal ? `${toon(soort, ik.getal)}. Je volgende loop kan het verschil maken.` : 'Je volgende loop telt.'];
  if (v.rij.every((x) => x.getal === ik.getal)) return ['Jullie staan gelijk', ik.getal ? toon(soort, ik.getal) : 'Nog niemand liep.'];
  if (!i) {
    if (na.id === 'toen') return [isTijd(soort) ? `${klok(na.getal - ik.getal)} sneller dan een maand geleden` : `${afstand(ik.ver - na.ver)} verder dan ${VAN[soort] ?? 'een maand geleden'}`, isTijd(soort) || soort === 'langste' ? `Toen was dat ${toon(soort, na.getal)}.` : `Op dezelfde dag stond je toen op ${toon(soort, na.getal)}.`];
    if (na.getal === ik.getal) return ['Gelijk aan kop', `Samen met ${naam(na.id)}.`];
    return [`${afstand(ik.ver - na.ver)} voorsprong`, isTijd(soort) ? `Als jij finisht, moet ${naam(na.id)} nog ${afstand(ik.ver - na.ver)}.` : `${naam(na.id)} staat het dichtst achter jou.`];
  }
  if (voor.id === 'toen') return [`Nog ${afstand(voor.ver - ik.ver)} tot ${VAN[soort] ?? 'een maand geleden'}`, isTijd(soort) ? `Toen liep je ${klok(voor.getal)}.` : `Op dezelfde dag stond je toen op ${toon(soort, voor.getal)}.`];
  const v0 = voor.getal === ik.getal ? v.rij.find((x) => x.ver > ik.ver) : voor;
  if (!v0) return ['Gelijk aan kop', `Samen met ${naam(voor.id)}.`];
  return [`Nog ${afstand(v0.ver - ik.ver)} tot ${naam(v0.id)}`, isTijd(soort) ? `Zo ver loop je achter als de snelste ${zeg(soort)} gelopen heeft.` : v.rij.length > 2 ? `Je staat ${ik.plaats}e van ${v.rij.length}.` : v0.ver - ik.ver <= 5000 ? 'Dat haal je zo in.' : `${naam(v0.id)} staat op ${toon(soort, v0.getal)}.`];
}

maakScherm('vrienden', () => {
  const soort = K.ui.soort ?? 'week';
  const { vrienden } = K.staat;
  const alle = [ikZelf(), ...(vrienden.length ? vrienden : [vroeger(soort)])];
  const v = vergelijk(alle, soort, dag());
  const wie = (id) => alle.find((l) => l.id === id);
  const naam = (id) => wie(id).naam;
  const beeld = inBeeld(v.rij);
  const lat = v.rij.length ? strepen(v.begin, v.eind) : [];
  const [groot, klein] = v.rij.length ? oordeel(v, soort, naam, vrienden.length) : ['Hier staat nog niemand', isTijd(soort) ? 'Loop deze afstand eens, dan sta jij er als eerste.' : 'Na je eerste loop sta je hier.'];
  // van links naar rechts blijft iedereen op zijn plaats, enkel de afstand verandert per categorie
  const lopers = [...beeld].sort((a, b) => alle.findIndex((l) => l.id === a.id) - alle.findIndex((l) => l.id === b.id)).map((x) => { const l = wie(x.id); return { id: x.id, ver: x.ver, man: uiterlijk(l), vlekken: vlekken(l), schim: Boolean(l.schim), pas: x.id === 'ik' ? groei(K.staat.runs).pas : 1 - Math.exp(-kilometers(l) / 260), km: x.id === 'ik' ? groei(K.staat.runs).km : kilometers(l) }; });
  // jij in het midden
  const mij = lopers.findIndex((l) => l.id === 'ik');
  if (mij >= 0) lopers.splice(Math.floor((lopers.length - 1) / 2), 0, lopers.splice(mij, 1)[0]);
  const eenheid = (m) => (v.eind - v.begin < 2000 && v.eind < 100000 && lat.some((q) => q % 1000) ? `${km(m, 2)} km` : `${km(m, lat.some((q) => q % 1000) ? 1 : 0)} km`);
  return h`${tabs()}<main class="vrienden"><header class="veldkop"><div class="bovenrij"><a class="tekstknop" href="#jij">Terug</a></div><h1>${groot}</h1><p>${klein}</p>
    <div class="rolrij soorten" role="group" aria-label="Waarin vergelijken?" data-key="soorten">${SOORTEN.map(([w, n]) => h`<button type="button" class="keuze" data-doe="soort" data-w="${w}" aria-pressed="${String(w === soort)}">${n}</button>`)}</div>
    ${lopers.length ? podium('vrienden', { soort3d: 'vrienden', soort, lopers, begin: v.begin, eind: v.eind, strepen: lat.map((q) => ({ ver: q })) }, { klas: 'veldje', label: `${groot}. ${v.rij.map((x) => `${naam(x.id)} ${toon(soort, x.getal)}`).join(', ')}`, binnen: h`<div class="namen" aria-hidden="true">${lat.map((q, i) => h`<span class="streep" data-key="s${i}" data-streep="${i}"><b>${eenheid(q)}</b></span>`)}${lopers.map((l) => h`<span class="naam ${l.id === 'ik' ? 'ik' : ''}" data-key="n${l.id}" data-wie="${l.id}"><b>${naam(l.id)}</b></span>`)}</div>` }) : ''}</header>
    ${v.rij.length ? h`<section class="deel"><ol class="rijen">${v.rij.map((x) => { const l = wie(x.id); return h`<li data-key="${x.id}"><button class="rij loper ${x.id === 'ik' ? 'ik' : ''}" data-doe="open" data-naam="loper" data-id="${x.id}" ${''}>${avatar(x.id, uiterlijk(l))}<span class="n">${l.naam}<small>${x.loop ? `${isTijd(soort) ? `${km(x.loop.m)} km ` : ''}op ${kort(x.loop.d)}` : x.ver === v.eind || v.rij[0].getal === x.getal ? 'Vooraan' : `${afstand(v.eind - x.ver)} achter`}</small></span><b class="cijfer record">${toon(soort, x.getal)}</b></button></li>`; })}</ol>${v.zonder.length && vrienden.length ? h`<p class="klein zacht">${['week', 'maand'].includes(soort) ? `Nog geen nieuw bestand van ${v.zonder.map(naam).join(', ')}.` : `Nog geen loop die hier past van ${v.zonder.map((id) => (id === 'ik' ? 'jou' : naam(id))).join(', ')}.`}</p>` : ''}${isTijd(soort) ? h`<p class="klein zacht">Je snelste tijd van het laatste jaar. Met een bestand van je horloge telt ook een snel stuk binnen een langere loop. De loopband telt niet.</p>` : ''}</section>` : ''}
    <section class="deel"><h2>${vrienden.length ? 'Bijwerken' : 'Loop met je vrienden'}</h2><p>${vrienden.length ? 'Dit werkt niet vanzelf bij. Stuur elkaar af en toe een nieuw bestand, bijvoorbeeld op zondag.' : 'Stuur elkaar een klein bestand, bijvoorbeeld in jullie groepschat. Er is geen account nodig. Tot dan loop je tegen jezelf van vroeger.'}</p>
      <button class="knop" data-doe="open" data-naam="deelmij">Stuur mijn loopjes</button><label class="knop stil bestand">Voeg een vriend toe of werk bij<input class="sr" type="file" multiple accept=".txt,.json,text/plain,application/json" data-change="vriendIn"></label></section></main>`;
});
acties.soort = ({ w }, el) => { K.ui.soort = w; teken(); el?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' }); };

maakBlad('loper', ({ id }) => {
  const l = [ikZelf(), ...K.staat.vrienden].find((x) => x.id === id);
  if (!l) return h`<h2>Jij van vroeger</h2><p>Voeg een vriend toe, dan loop je tegen elkaar.</p>`;
  const d = dag();
  // van een ouder bestand weten we niet wat er deze maand bij kwam
  const maand = waarde(l, 'maand', d);
  const aantal = l.loopjes.filter((x) => x.d.slice(0, 7) === d.slice(0, 7) && x.d <= d).length;
  return h`<h2>${l.naam}</h2>${podium('loper', { soort3d: 'bekijk', uiterlijk: uiterlijk(l), km: kilometers(l), vlekken: vlekken(l), pas: 1 - Math.exp(-kilometers(l) / 260), kijk: 'heel' }, { klas: 'inblad', label: `De haas van ${l.naam === 'Jij' ? 'jou' : l.naam} in 3D` })}
    <p class="klein zacht">${VORMEN[uiterlijk(l).vorm].naam}${l.man.ster ? `, prestige ${l.man.ster}` : ''}</p>
    <div class="drie"><div><b>${maand ? km(maand.getal) : '-'}</b><span class="zacht">km deze maand</span></div><div><b>${maand ? aantal : '-'}</b><span class="zacht">${aantal === 1 ? 'loop' : 'loopjes'} deze maand</span></div><div><b>${km(waarde(l, 'langste', d)?.getal ?? 0)}</b><span class="zacht">langste van het jaar</span></div></div>
    ${l.id === 'ik' ? '' : h`<p class="klein zacht">Bijgewerkt op ${mooi(l.op)}.</p><button class="tekstknop" data-doe="vriendWeg" data-id="${l.id}">Haal ${l.naam} weg</button>`}`;
});
acties.vriendWeg = ({ id }) => {
  const oud = K.staat.vrienden;
  const v = oud.find((x) => x.id === id);
  wijzig((s) => { s.vrienden = s.vrienden.filter((x) => x.id !== id); s.gewist = [...s.gewist, id]; });
  sluit();
  meld(`${v.naam} is weg`, 'Zet terug', () => wijzig((s) => { s.gewist = s.gewist.filter((x) => x !== id); s.vrienden = [...s.vrienden, v]; }));
};

// ---- delen ----
maakBlad('deelmij', () => {
  const n = mijnLoopjes(K.staat, dag()).length;
  return h`<div><h2>Stuur mijn loopjes</h2><p>Je vriend opent dit bestand in ${NAAM}, dan ziet die hoe ver jullie staan.</p></div>
    <label class="invoer"><span>Welke naam zien je vrienden?</span><input type="text" id="d-naam" data-input="deelNaam" maxlength="${VRIEND.naam}" value="${K.blad.tikt ?? K.staat.ik?.naam ?? ''}" placeholder="Je voornaam of een bijnaam" autocomplete="off"></label><p class="fout" role="alert">${K.blad.fout ?? ''}</p>
    <div class="naast-lijst klein"><div><b>Dit staat erin</b><ul><li>Je naam en je haas</li><li>${n === 1 ? '1 loop' : `${n} loopjes`} van het laatste jaar: de dag, de afstand, de tijd, je snelste 5 km en verder, en of het op de loopband was</li></ul></div><div><b>Dit nooit</b><ul><li>Pijn of ziek zijn</li><li>Je hartslag, je route en je notities</li><li>Je schema en je reeks weken</li></ul></div></div>
    <button class="knop" data-doe="deelMij">${kanDelen() ? 'Deel het bestand' : 'Bewaar het bestand'}</button>`;
});
const bestandVan = () => new File([alsVriend(K.staat, dag())], `${NAAM} ${K.staat.ik.naam.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'loper'}.txt`, { type: 'text/plain' });
const kanDelen = () => { try { return !inKader && Boolean(navigator.canShare?.({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] })); } catch { return false; } };
acties.deelNaam = (d, el) => { K.blad.tikt = el.value; };
acties.deelMij = async () => {
  const naam = naamSchoon(K.blad.tikt ?? K.staat.ik?.naam ?? '');
  if (!naam) { K.blad.fout = 'Vul een naam in, anders weten ze niet wie je bent.'; teken(); return; }
  wijzig((s) => { s.ik = { id: s.ik?.id ?? nieuwId(), naam }; });
  const f = bestandVan();
  if (kanDelen()) {
    try { await navigator.share({ files: [f] }); sluit(); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  if (await geefBestand(f.name, f, 'text/plain')) { sluit(); meld('Bestand bewaard. Stuur het naar je vrienden.'); }
};
acties.vriendIn = async (d, el) => {
  const tel = { nieuw: [], bij: [], oud: [], zelf: [], vol: [], fout: [] };
  const lijst = await Promise.all([...el.files].slice(0, VRIEND.vrienden).map(async (b) => { try { return b.size <= VRIEND.tekens * 2 ? leesVriend(await b.text(), dag()) : null; } catch { return null; } }));
  el.value = '';
  if (!lijst.length) return;
  wijzig((s) => { for (const v of lijst) tel[v ? voegToe(s, v) : 'fout'].push(v?.naam); });
  const zin = [
    tel.nieuw.length && `${tel.nieuw.join(', ')} ${tel.nieuw.length > 1 ? 'staan' : 'staat'} bij je vrienden.`,
    tel.bij.length && `${tel.bij.join(', ')} ${tel.bij.length > 1 ? 'zijn' : 'is'} bijgewerkt.`,
    tel.oud.length && `Je had al een nieuwer bestand van ${tel.oud.join(', ')}.`,
    tel.zelf.length && 'Dat is je eigen bestand.',
    tel.vol.length && `Je zit aan ${VRIEND.vrienden} vrienden, meer kan niet.`,
    tel.fout.length && `Dit is geen bestand van een ${NAAM}-loper.`,
  ].filter(Boolean).join(' ');
  meld(zin);
};
