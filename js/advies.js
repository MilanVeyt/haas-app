// Het advies van vandaag. Elke regel die past, komt in een lijst. De strengste wint, de redenen blijven allemaal staan.
// De grenzen zijn voorzichtige keuzes. Waar onderzoek achter zit, staat in js/weten.js. Dit is geen medisch advies.
import { dagenTussen } from './datum.js';
import * as T from './training.js';
import { km } from './formaat.js';

export const STAND = { gewoon: 0, rustiger: 1, korter: 2, vraag: 3, rust: 4, stop: 5 };

export const PLEKKEN = ['voet', 'enkel', 'achillespees', 'kuit', 'scheenbeen', 'knie', 'bovenbeen', 'hamstring', 'heup of lies', 'rug', 'borst'];
/** plekken waar botpijn extra ernstig kan zijn */
const BOTPLEK = ['voet', 'scheenbeen', 'heup of lies'];

/**
 * check: { gevoel, pijn, plek, bot, mank, ziek } van vandaag, of null
 * vorige: [{ dag, ...check }] van de voorbije weken
 * vlag: { soort: 'bot' | 'borst', sinds } tot je zegt dat het is nagekeken
 * grens: zo ver mag je hoogstens, in meter, volgens je langste loop van 30 dagen
 */
export function regels({ sessie, check, vorige = [], vandaag, laatsteLoop, vlag, grens }) {
  const uit = [];
  const zeg = (stand, kop, tekst, max) => uit.push({ stand, streng: STAND[stand], kop, tekst, max });
  const voor = vorige.filter((c) => c.dag < vandaag).map((c) => ({ ...c, terug: dagenTussen(c.dag, vandaag) })).sort((a, b) => a.terug - b.terug);
  const c = check ?? {};

  if (vlag?.soort === 'borst' || (c.gevoel === 'pijn' && c.plek === 'borst')) zeg('stop', 'Niet lopen', 'Pijn op je borst, flauwvallen of hartkloppingen moet een arts nakijken voor je weer loopt. Is het nu bezig of hevig, bel dan 112.');
  if (vlag?.soort === 'bot' || (c.gevoel === 'pijn' && c.bot)) zeg('stop', 'Niet lopen', `Pijn op één vaste plek in een bot kan een stressfractuur zijn. Laat het nakijken door een arts en loop niet om het te testen.${BOTPLEK.includes(c.plek) ? ' Wacht hier niet mee, zeker op deze plek.' : ''}`);

  if (c.gevoel === 'pijn' && !c.bot && c.plek !== 'borst') {
    if (c.mank) zeg('rust', 'Niet lopen vandaag', 'Loop je mank of anders dan normaal, dan rust je. Is het over 2 of 3 dagen niet beter, ga dan naar een kinesist of arts.');
    else if (c.pijn > 5) zeg('rust', 'Niet lopen vandaag', 'Boven 5 op 10 loop je niet. Is het over 2 of 3 dagen niet gezakt, ga dan naar een kinesist of arts.');
    else if (c.pijn == null || !c.plek) zeg('vraag', 'Hoe erg is de pijn?', 'Vul hieronder in hoe erg het is en waar, dan weet je of je kan lopen.');
    else if (c.bot === undefined || c.mank === undefined) zeg('vraag', 'Nog twee vragen', 'Beantwoord hieronder nog of het in een bot zit en of je mank loopt.');
    else if (c.pijn >= 3) zeg('korter', 'Kort en rustig', 'Hoogstens een half uur, en geen snel werk. Wordt de pijn erger, dan stop je. Is ze morgenvroeg niet gezakt, dan was het te veel.', 30);
    else zeg('rustiger', 'Rustig lopen', 'Een beetje pijn mag, zolang ze niet erger wordt. Sla snel werk vandaag over.');
    const zelfde = voor.filter((v) => v.gevoel === 'pijn' && v.plek === c.plek && v.terug <= 14);
    if (c.plek && zelfde.length >= 2) zeg('rustiger', 'Rustig lopen', `Je gaf de voorbije 2 weken al ${zelfde.length + 1} keer pijn aan op dezelfde plek (${c.plek}). Laat er een kinesist naar kijken.`);
  }

  if (c.gevoel === 'ziek') {
    if (!c.ziek) zeg('vraag', 'Wat heb je?', 'Duid hieronder aan wat je hebt, dan weet je of je kan lopen.');
    if (c.ziek === 'koorts') zeg('stop', 'Rust, met koorts loop je niet', 'Wacht tot je minstens een hele dag geen koorts meer had, zonder koortsremmers. Begin daarna kort en rustig.');
    if (c.ziek === 'hoest') zeg('rust', 'Rust vandaag', 'Zit het op je borst of heb je spierpijn over je hele lijf, dan rust je tot het weg is.');
    if (c.ziek === 'buik') zeg('rust', 'Rust vandaag', 'Drink genoeg en loop pas weer als je een dag geen klachten meer had. Duurt het langer dan 3 dagen, bel dan je huisarts.');
    if (c.ziek === 'verkouden') zeg('korter', 'Kort en rustig', 'Met enkel een snotneus kan je rustig lopen, hoogstens een half uur. Voel je je na 10 minuten slechter, ga dan naar huis.', 30);
  }

  // wat je de voorbije dagen invulde, telt nog mee
  const koorts = voor.find((v) => v.gevoel === 'ziek' && v.ziek === 'koorts');
  const laatst = voor[0];
  if (check && koorts && c.ziek !== 'koorts') {
    if (koorts.terug <= 1) zeg('rust', 'Nog een dag rust', 'Je had gisteren koorts. Wacht tot je een hele dag koortsvrij bent.');
    else if (koorts.terug <= 7) zeg('korter', 'Kort en rustig herbeginnen', 'Je had deze week koorts. Hoogstens een half uur, en stop bij hartkloppingen, pijn op je borst of ongewone moeheid.', 30);
  }
  if (!check) {
    // iets ernstigs blijft staan tot je zegt dat het beter is, iets kleins een paar dagen
    const ernstig = laatst && ((laatst.gevoel === 'pijn' && (laatst.pijn > 5 || laatst.mank)) || (laatst.gevoel === 'ziek' && ['koorts', 'hoest'].includes(laatst.ziek)));
    const klein = laatst && laatst.terug <= 3 && (laatst.gevoel === 'ziek' || (laatst.gevoel === 'pijn' && !(laatst.pijn < 3)));
    if (koorts && koorts.terug <= 7) zeg('vraag', 'Is je koorts weg?', `Je had ${koorts.terug === 1 ? 'gisteren' : `${koorts.terug} dagen geleden`} koorts. Vul eerst in hoe je je nu voelt.`);
    else if (ernstig || klein) zeg('vraag', 'Hoe is het vandaag?', laatst.gevoel === 'ziek' ? 'Je was ziek. Vul eerst in hoe je je nu voelt.' : `Je had last van je ${laatst.plek ?? 'benen'}. Vul eerst in hoe het nu voelt.`);
  }

  // nooit veel verder dan je langste loop van de voorbije 30 dagen
  if (grens && sessie && sessie.soort !== 'wedstrijd' && sessie.soort !== 'loopwandel' && sessie.m > grens * 1.05) zeg('korter', 'Iets korter dan gepland', `Je langste loop van de voorbije 30 dagen is korter dan gepland was. Daarom blijft deze op ${km(grens)} km. Liep je wel verder, geef die loop dan nog in.`);

  if (c.gevoel === 'moe') zeg(sessie?.soort === 'lang' ? 'korter' : 'rustiger', 'Rustiger vandaag', sessie?.soort === 'lang' ? 'Je bent moe. Loop je lange loop een kwart korter.' : 'Je bent moe. Laat het snelle werk en loop gewoon rustig.', sessie?.soort === 'lang' ? -0.25 : undefined);
  if (c.gevoel === 'stijf' && sessie && T.isSnel(sessie.soort)) zeg('rustiger', 'Maak er een rustige loop van', 'Met stijve benen loop je beter rustig. Je snelle training verplaats je naar later deze week, of je laat ze vallen.');
  if (laatsteLoop && sessie && T.isSnel(sessie.soort) && dagenTussen(laatsteLoop, vandaag) >= 7) zeg('rustiger', 'Eerst rustig', `Je liep ${dagenTussen(laatsteLoop, vandaag)} dagen niet. Begin met een rustige loop en doe volgende keer weer iets snels.`);
  return uit;
}

/** Past de training aan aan het advies. max: minuten (of een deel eraf als het negatief is), grens: meter. */
function pasAan(sessie, stand, max, vorm, grens) {
  if (sessie.soort === 'loopwandel') return stand === 'korter' && max > 0 && sessie.sec > max * 60 ? { ...sessie, stappen: T.loopWandel(5, 2, 2), ...T.schat(T.loopWandel(5, 2, 2), vorm) } : sessie;
  let { m } = sessie;
  const snel = T.heeftSnel(sessie);
  if (max < 0) m *= 1 + max;
  if (max > 0) m = Math.min(m, (max * 60 * 1000) / T.richt('rustig', vorm));
  if (snel && sessie.soort !== 'lang') m = Math.min(m, 8000);
  if (grens) m = Math.min(m, grens);
  m = Math.max(1500, Math.floor(m / 100) * 100);
  if (m >= sessie.m && !(snel && stand !== 'gewoon')) return sessie;
  const wandelt = sessie.soort === 'lang' && sessie.stappen.some((s) => s.keer && s.stappen.some((x) => x.zone === 'wandel'));
  const stappen = wandelt && m >= 5000 ? T.langeUltra(m, vorm) : T.rustigeLoop(m);
  const lang = sessie.soort === 'lang';
  return { ...sessie, soort: lang ? 'lang' : 'rustig', titel: lang ? (m < sessie.m ? 'Lange loop, ingekort' : 'Lange loop') : 'Rustige loop', stappen, ...T.schat(stappen, vorm), waarom: 'Aangepast aan hoe het nu met je gaat.' };
}

/** zelfde lange loop, een beetje korter: het stuk rustig lopen wordt kleiner */
function inkorten(sessie, m, vorm) {
  const doel = Math.floor(m / 100) * 100;
  if (sessie.stappen.some((s) => s.keer)) return T.langeUltra(doel, vorm);
  const eraf = sessie.m - doel;
  return sessie.stappen.map((s, i) => (i === 0 ? { ...s, m: s.m - eraf } : s));
}

/** Geeft { stand, kop, teksten, sessie, was } */
export function adviesVoor(invoer) {
  const { vorm, grens } = invoer;
  let { sessie } = invoer;
  // een klein verschil met je grens passen we stil aan, daar hoef je niets over te lezen
  if (grens && sessie && sessie.soort === 'lang' && sessie.m > grens && sessie.m <= grens * 1.05) sessie = { ...sessie, stappen: inkorten(sessie, grens, vorm), ...T.schat(inkorten(sessie, grens, vorm), vorm) };
  const alle = regels({ ...invoer, sessie }).sort((a, b) => b.streng - a.streng);
  if (alle.length === 0) return { stand: 'gewoon', kop: '', teksten: [], sessie, was: null };
  const eerste = alle[0];
  const teksten = [...new Set(alle.filter((r) => r.streng >= Math.min(eerste.streng, 1) && !(eerste.streng >= 4 && r.streng < 3)).map((r) => r.tekst))];
  if (!sessie || eerste.streng >= STAND.vraag) return { stand: eerste.stand, kop: eerste.kop, teksten, sessie: eerste.streng >= STAND.rust ? null : sessie, was: eerste.streng >= STAND.rust ? sessie ?? null : null };
  if (sessie.soort === 'wedstrijd') return { stand: eerste.stand, kop: 'Twijfel je over je wedstrijd?', teksten: [...teksten, 'Een wedstrijd kan je niet inkorten. Start enkel als je klachten in de eerste kilometers niet erger worden, en stop als dat wel zo is.'], sessie, was: null };
  const maxen = alle.filter((r) => r.max !== undefined).map((r) => r.max);
  const min = Math.min(...maxen.filter((x) => x > 0));
  const nieuw = pasAan(sessie, eerste.stand, Number.isFinite(min) ? min : maxen[0] ?? 0, vorm, grens);
  return { stand: eerste.stand, kop: eerste.kop, teksten, sessie: nieuw, was: nieuw === sessie ? null : sessie };
}
