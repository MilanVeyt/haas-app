// Oefeningen: wat, hoeveel en hoe. De bewegingen staan in js/oefeningen.js.
export const OEFENINGEN = {
  squat: { naam: 'Squat', hoe: ['Voeten op heupbreedte, tenen licht naar buiten.', 'Zak alsof je op een stoel gaat zitten, borst hoog.', 'Duw je knieën licht naar buiten, ze volgen je tenen.'], zwaarder: 'Neem een rugzak met waterflessen op je rug.' },
  lunge: { naam: 'Uitvalspas naar achter', hoe: ['Stap met één been ver naar achter.', 'Zak tot je achterste knie bijna de grond raakt.', 'Duw je met je voorste voet terug recht.'], zwaarder: 'Met een rugzak, of zak trager.' },
  rdl: { naam: 'Heupscharnier', hoe: ['Knieën licht gebogen, rug lang.', 'Duw je heup naar achter alsof je een deur dichtduwt.', 'Kom recht door je billen aan te spannen.'], zwaarder: 'Hou een gevulde rugzak in je handen.' },
  calf: { naam: 'Kuitheffen op één been', hoe: ['Bal van je voet op een trede, hou je vast.', 'Kom traag omhoog, wacht boven een tel.', 'Zak tot je hiel onder de trede is.'], zwaarder: 'Met een rugzak op je rug.' },
  soleus: { naam: 'Kuitheffen met gebogen knie', hoe: ['Zelfde als kuitheffen, maar met beide knieën licht gebogen.', 'Hou die buiging de hele tijd.', 'Traag naar beneden.'], zwaarder: 'Doe het op één been.' },
  bridge: { naam: 'Bilbrug op één been', hoe: ['Lig op je rug, één voet plat, het andere been in de lucht.', 'Duw je heup omhoog tot je lichaam recht is.', 'Hou je heupen waterpas.'], zwaarder: 'Hou boven 3 tellen vast.' },
  sideplank: { naam: 'Zijplank', hoe: ['Steun op je onderarm, elleboog onder je schouder.', 'Heup omhoog, lichaam in één lijn.', 'Blijf rustig ademen.'], zwaarder: 'Laat je heup zakken en duw ze weer op.' },
  deadbug: { naam: 'Dead bug', hoe: ['Op je rug, armen recht omhoog, knieën boven je heupen.', 'Strek één been en de andere arm.', 'Je onderrug blijft tegen de grond.'], zwaarder: 'Doe het trager.' },
  balance: { naam: 'Op één been staan', hoe: ['Sta op één been, knie licht gebogen.', 'Kijk naar een vast punt.', 'Hou je voet actief.'], zwaarder: 'Sluit je ogen.' },
  r_kuit: { naam: 'Kuit tegen de muur', hoe: ['Achterste been gestrekt, hiel op de grond.', 'Leun naar voor tot je rek voelt.'] },
  r_soleus: { naam: 'Diepe kuit', hoe: ['Zelfde houding, maar achterste knie gebogen.', 'Je voelt het lager, bij je achillespees.'] },
  r_hamstring: { naam: 'Achterkant bovenbeen', hoe: ['Hiel op een trede, been bijna gestrekt.', 'Buig voorover vanuit je heup, rug lang.'] },
  r_quad: { naam: 'Voorkant bovenbeen', hoe: ['Trek je hiel naar je bil, knieën naast elkaar.', 'Duw je heup licht naar voor. Hou je vast als dat nodig is.'] },
  r_heup: { naam: 'Heupbuiger', hoe: ['Halve kniezit, bekken licht gekanteld.', 'Schuif je heup naar voor, romp recht.'] },
  r_knie: { naam: 'Knie naar je borst', hoe: ['Op je rug, trek één knie rustig naar je borst.', 'Het andere been blijft liggen.'] },
  w_zwaai: { naam: 'Beenzwaaien', hoe: ['Hou je vast, zwaai losjes voor en achter.', 'Niet forceren.'] },
  w_knie: { naam: 'Knieheffen op de plaats', hoe: ['Til je knieën vlot om de beurt op.', 'Blijf licht op je voeten.'] },
};
/** [oefening, sets, keer of seconden, per been?] */
export const REEKSEN = {
  kracht: { naam: 'Kracht', uitleg: 'Ongeveer 25 minuten, zonder toestellen', rust: 60, lijst: [['squat', 3, '10 keer'], ['calf', 3, '10 keer', true], ['lunge', 2, '8 keer', true], ['bridge', 2, '8 keer', true], ['soleus', 2, '15 keer'], ['sideplank', 2, 25, true]] },
  kort: { naam: 'Kort', uitleg: 'Ongeveer 10 minuten', rust: 30, lijst: [['rdl', 2, '10 keer'], ['calf', 2, '8 keer', true], ['deadbug', 2, '8 keer', true], ['balance', 1, 30, true]] },
  rekken: { naam: 'Rekken', uitleg: 'Ongeveer 8 minuten, enkel als het goed voelt', rust: 0, lijst: [['r_kuit', 1, 30, true], ['r_soleus', 1, 30, true], ['r_hamstring', 1, 30, true], ['r_quad', 1, 30, true], ['r_heup', 1, 30, true], ['r_knie', 1, 30, true]] },
  opwarmen: { naam: 'Opwarmen', uitleg: 'Ongeveer 2 minuten, voor je vertrekt', rust: 0, lijst: [['w_zwaai', 1, 20, true], ['w_knie', 1, 30]] },
};
