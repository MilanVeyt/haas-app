// Wat we weten over lopen, met de bron en hoe zeker het is (3 = sterk, 2 = redelijk, 1 = ervaring van coaches of experts).
// De bronnen zijn nagelezen in december 2026. Pas je een regel in de app aan, pas dan ook de tekst hier aan.
import { NAAM } from './naam.js';
export const WETEN = [
 {
  "id": "opbouw-langste-loop",
  "groep": "Opbouwen",
  "vraag": "Hoeveel langer mag mijn lange loop worden?",
  "antwoord": "Ga liefst niet meer dan 10% boven je langste loop van de voorbije 30 dagen. Meer hing samen met 1,5 tot 2,3 keer zo veel overbelastingsblessures.",
  "app": `Geen enkele lange loop in je schema is meer dan 10% langer dan je langste van de voorbije 30 dagen. Bij korte loopjes mag een halve kilometer, en tot 4 km mag altijd. Een plan van een AI kijkt ${NAAM} met dezelfde grens na.`,
  "maar": "Dit is een verband, geen bewezen oorzaak. De lopers waren vooral mannen van gemiddeld 46 jaar met ervaring.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study",
    "wie": "Frandsen et al.",
    "jaar": 2025,
    "waar": "British Journal of Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110",
    "soort": "cohort (verband, geen experiment)",
    "score": 3
   }
  ]
 },
 {
  "id": "opbouw-weektotaal",
  "groep": "Opbouwen",
  "vraag": "Hoe snel mag mijn weektotaal stijgen?",
  "antwoord": "Er is geen harde grens. Meer dan 30% erbij op 2 weken was bij beginners misschien riskanter voor sommige blessures (o.a. aan de knie), maar dat is niet bewezen; voor blessures in het algemeen was er geen verschil.",
  "app": "Je week groeit 5 tot 10%, volgens wat je kiest. Dat is een keuze van coaches, geen bewezen grens.",
  "maar": "Een groot onderzoek uit 2025 vond geen verband tussen een stijging van week op week en blessures.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study",
    "wie": "Frandsen et al.",
    "jaar": 2025,
    "waar": "British Journal of Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110",
    "soort": "cohort (verband, geen experiment)",
    "score": 3
   },
   {
    "titel": "Excessive progression in weekly running distance and risk of running-related injuries",
    "wie": "Nielsen et al.",
    "jaar": 2014,
    "waar": "Journal of Orthopaedic & Sports Physical Therapy",
    "url": "https://vbn.aau.dk/da/publications/excessive-progression-in-weekly-running-distance-and-risk-of-runn",
    "soort": "cohort",
    "score": 2
   }
  ]
 },
 {
  "id": "herstel-rustweken",
  "groep": "Opbouwen",
  "vraag": "Moet ik rustdagen en rustige weken inplannen?",
  "antwoord": "Ja: onderzoekers raden minstens 1 rustdag per week aan en om de 3 maanden 1 tot 2 weken rust van het lopen.",
  "app": "Na 2 tot 4 weken groeien staat er een lichtere week. Je kiest zelf het ritme, bv. 2+1 of 3+1. Weten we je tempo nog niet goed, dan staat daar één keer een test in. Een plan van een AI moet hetzelfde ritme volgen. Lichter is daar minstens 10% minder dan de week ervoor, dat is een eigen keuze.",
  "maar": "Dit is expertadvies; een vast ritme voor herstelweken is niet met proeven bij lopers bewezen.",
  "zeker": 1,
  "bronnen": [
   {
    "titel": "Preventing bone stress injuries in runners with optimal workload",
    "wie": "Warden, Edwards, Willy",
    "jaar": 2021,
    "waar": "Current Osteoporosis Reports",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8316280",
    "soort": "expertmening",
    "score": 2
   }
  ]
 },
 {
  "id": "app-gemistedag",
  "groep": "Opbouwen",
  "vraag": "Is het erg als ik een dag mis?",
  "antwoord": "Nee: een keer overslaan maakte in onderzoek bijna niets uit voor het opbouwen van de gewoonte. Gewoon de volgende keer weer doen.",
  "app": "Een gemiste training wordt niet ingehaald. Mis je er veel, dan stelt de app een nieuwe opbouw voor.",
  "maar": "Het was een kleine studie over simpele dagelijkse gewoontes, niet over een loopschema.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "How are habits formed: Modelling habit formation in the real world",
    "wie": "Lally et al.",
    "jaar": 2010,
    "waar": "European Journal of Social Psychology",
    "url": "https://core.ac.uk/download/70653523.pdf",
    "soort": "cohort",
    "score": 2
   }
  ]
 },
 {
  "id": "pauze-2weken",
  "groep": "Opbouwen",
  "vraag": "Hoeveel conditie verlies ik na 2 of 3 weken niet lopen?",
  "antwoord": "Ongeveer 4 à 5% van je VO2max, dus niet alles.",
  "app": "Na een week of langer zonder lopen begint je schema lager en bouwt het weer op.",
  "maar": "Cijfers van ervaren duursporters. Pezen en spieren zijn hier niet gemeten.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "The effects of detraining on cardiorespiratory parameters and performance in endurance-trained athletes: systematic review (titel ingekort)",
    "wie": "Barbieri et al.",
    "jaar": 2024,
    "waar": "Frontiers in Physiology",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10853933/",
    "soort": "systematische review",
    "score": 3
   }
  ]
 },
 {
  "id": "loopdagen-beginner",
  "groep": "Opbouwen",
  "vraag": "Hoeveel dagen per week loop ik als beginner?",
  "antwoord": "Ongeveer 3 dagen per week is een redelijke start; in een oude, kleine proef met ongetrainde mannen raakte 12% geblesseerd bij 3 dagen en 39% bij 5 dagen.",
  "app": "Begin je met lopen, dan krijg je hoogstens 3 trainingen per week. Kies dagen met een rustdag ertussen.",
  "maar": "Die proef is van 1977 en klein, ander onderzoek over loopdagen spreekt elkaar tegen, en rustdagen ertussen is vooral gezond verstand.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "The Association Between Running Injuries and Training Parameters: A Systematic Review",
    "wie": "Fredette et al.",
    "jaar": 2022,
    "waar": "Journal of Athletic Training 57(7)",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9528699",
    "soort": "systematische review",
    "score": 3
   }
  ]
 },
 {
  "id": "tempo-berekend",
  "groep": "Tempo",
  "vraag": "Hoe berekent de app mijn tempo’s?",
  "antwoord": "Uit een tijd die je voluit liep, met de formules van Jack Daniels en Jimmy Gilbert. Geef je enkel je rustige tempo, dan is het een ruwe schatting.",
  "app": "Loop je een test of wedstrijd, dan rekent de app je tempo’s opnieuw uit. Bij Meer kan je ze zelf aanpassen.",
  "maar": "Zulke formules kloppen redelijk tot de halve marathon. Voor de marathon waren ze bij de helft van de recreatieve lopers minstens 10 minuten te snel, daarom toont de app daar een ruimer bereik.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "An empirical study of race times in recreational endurance runners",
    "wie": "Vickers en Vertosick",
    "jaar": 2016,
    "waar": "BMC Sports Science, Medicine and Rehabilitation",
    "url": "https://link.springer.com/article/10.1186/s13102-016-0052-y",
    "soort": "enquête bij 2303 lopers",
    "score": 3
   }
  ]
 },
 {
  "id": "intensiteit-rustig",
  "groep": "Tempo",
  "vraag": "Moet ik vooral rustig lopen (80/20)?",
  "antwoord": "Veel rustig lopen is een goede basis, maar de exacte verdeling maakt waarschijnlijk weinig uit.",
  "app": "De meeste kilometers in je schema zijn rustig. Je krijgt hoogstens 2 snelle trainingen per week.",
  "maar": "Een analyse van 17 studies vond geen verschil in wedstrijdtijd tussen de verdelingen. In een andere studie deden minder ervaren lopers het beter met wat meer matig werk. De 80% zelf is niet getest bij beginners.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Comparison of polarized versus other types of endurance training intensity distribution: a systematic review with meta-analysis",
    "wie": "Silva Oliveira, Boppre, Fonseca",
    "jaar": 2024,
    "waar": "Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11329428",
    "soort": "meta-analyse",
    "score": 3
   },
   {
    "titel": "Machine learning-based personalized training models for optimizing marathon performance through pyramidal and polarized training intensity distributions",
    "wie": "Qin, Lee, Kim",
    "jaar": 2025,
    "waar": "Scientific Reports",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12644540",
    "soort": "RCT",
    "score": 2
   }
  ]
 },
 {
  "id": "praattest",
  "groep": "Tempo",
  "vraag": "Hoe weet ik zonder horloge of ik rustig genoeg loop?",
  "antwoord": "Praat je vlot in volle zinnen, dan loop je rustig. Begin je te twijfelen of praten nog gaat, dan zit je aan de bovengrens. Lukt praten niet meer, dan is het hard.",
  "app": "Bij elke stap staat ook hoe het moet voelen. Voelt het zwaarder dan dat, vertraag dan, ook als je tempo klopt.",
  "maar": "Het is een schatting die per persoon verschilt. Bij pijn op de borst, flauwte of vreemde kortademigheid stop je en ga je naar de arts. Is het hevig, bel 112.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "An Examination and Critique of Subjective Methods to Determine Exercise Intensity: The Talk Test, Feeling Scale, and Rating of Perceived Exertion",
    "wie": "Bok, Rakovac & Foster",
    "jaar": 2022,
    "waar": "Sports Medicine",
    "url": "https://link.springer.com/article/10.1007/s40279-022-01690-3",
    "soort": "expertmening",
    "score": 3
   }
  ]
 },
 {
  "id": "intensiteit-eerst-volume",
  "groep": "Tempo",
  "vraag": "Wanneer mag ik intervallen of snel werk toevoegen?",
  "antwoord": "Bouw eerst je afstand op en pas daarna snelheid: snel lopen belast je botten sneller zwaarder dan extra rustige kilometers.",
  "app": "Doe je nog geen snelle trainingen, dan krijg je de eerste 4 weken geen heuvels, tempo of intervallen. Wel rustige loopjes, soms met korte versnellingen.",
  "maar": "Dit is advies van experts, geen proef bij beginners.",
  "zeker": 1,
  "bronnen": [
   {
    "titel": "Preventing bone stress injuries in runners with optimal workload",
    "wie": "Warden, Edwards, Willy",
    "jaar": 2021,
    "waar": "Current Osteoporosis Reports",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8316280",
    "soort": "expertmening",
    "score": 2
   }
  ]
 },
 {
  "id": "strides-heuvels",
  "groep": "Tempo",
  "vraag": "Zijn strides en heuvels goed voor een beginner?",
  "antwoord": "Er is geen onderzoek dat dit rechtstreeks toont bij beginners. Coaches gebruiken strides om soepel te leren lopen, met weinig extra belasting.",
  "app": "Versnellingen duren 20 seconden, met telkens een minuut wandelen ertussen. Heb je pijn, sla ze over.",
  "maar": "Bij getrainde lopers verbeterde kracht- en sprongtraining wel hoe zuinig ze lopen.",
  "zeker": 1,
  "bronnen": [
   {
    "titel": "Effect of strength training programs in middle- and long-distance runners' economy at different running speeds",
    "wie": "Llanos-Lagos, Ramirez-Campillo, Moran, Sáez de Villarreal",
    "jaar": 2024,
    "waar": "Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11052887",
    "soort": "meta-analyse",
    "score": 3
   },
   {
    "titel": "Preventing bone stress injuries in runners with optimal workload",
    "wie": "Warden, Edwards, Willy",
    "jaar": 2021,
    "waar": "Current Osteoporosis Reports",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8316280",
    "soort": "expertmening",
    "score": 2
   }
  ]
 },
 {
  "id": "run-walk",
  "groep": "Tempo",
  "vraag": "Is lopen en wandelen afwisselen slim?",
  "antwoord": "Ja, het is een goede optie: op de marathon gaf het ongeveer dezelfde tijd (4u14 tegen 4u08) met minder spierpijn en vermoeidheid.",
  "app": "Begin je met lopen of train je voor 50 of 100 km, dan staat wandelen gewoon in je training.",
  "maar": "Een klein onderzoek op de marathon.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "Does a run/walk strategy decrease cardiac stress during a marathon in non-elite runners?",
    "wie": "Hottenrott et al.",
    "jaar": 2016,
    "waar": "Journal of Science and Medicine in Sport",
    "url": "https://edoc.unibas.ch/57171",
    "soort": "RCT",
    "score": 3
   }
  ]
 },
 {
  "id": "taper-lengte",
  "groep": "Wedstrijd",
  "vraag": "Hoeveel weken bouw ik af voor een wedstrijd?",
  "antwoord": "Reken voor een lange wedstrijd op 2 à 3 weken waarin je volume ongeveer halveert, terwijl je even vaak blijft lopen.",
  "app": "De laatste 1 tot 3 weken loop je minder, afhankelijk van je afstand. Je blijft wel ongeveer even vaak lopen.",
  "maar": "De ene studie vond 8 tot 14 dagen het best, de andere 3 weken.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Effects of tapering on performance in endurance athletes: A systematic review and meta-analysis",
    "wie": "Wang et al.",
    "jaar": 2023,
    "waar": "PLOS ONE",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10171681/",
    "soort": "meta-analyse",
    "score": 3
   },
   {
    "titel": "Longer disciplined tapers improve marathon performance for recreational runners",
    "wie": "Smyth, Lawlor",
    "jaar": 2021,
    "waar": "Frontiers in Sports and Active Living",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8506252",
    "soort": "cohort",
    "score": 3
   }
  ]
 },
 {
  "id": "eet-voor",
  "groep": "Eten en drinken",
  "vraag": "Wat eet ik voor een lange loop?",
  "antwoord": "1 tot 4 uur vooraf 1-4 g koolhydraten per kilo, met weinig vet en vezels.",
  "app": "Kies een vaste maaltijd en oefen die voor je lange loopjes.",
  "maar": "De marge is breed; wat je maag verdraagt is persoonlijk.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Position of the Academy of Nutrition and Dietetics, Dietitians of Canada, and the American College of Sports Medicine: Nutrition and Athletic Performance",
    "wie": "Academy of Nutrition and Dietetics, Dietitians of Canada & ACSM",
    "jaar": 2016,
    "waar": "Journal of the Academy of Nutrition and Dietetics (gelezen via kopie op cdn.shopify.com)",
    "url": "https://cdn.shopify.com/s/files/1/0025/9365/2780/files/NutrAthleticPerf_AND_position_paper_2016.pdf",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "eet-kh-uur",
  "groep": "Eten en drinken",
  "vraag": "Hoeveel moet ik eten per uur op een heel lange loop?",
  "antwoord": "Een goed richtpunt voor ultralopen is 30 tot 50 g koolhydraten per uur. In totaal (ook eiwit en vet) is dat volgens dezelfde bron ongeveer 150 tot 400 kcal per uur.",
  "app": "Bij een wedstrijd van 50 of 100 km staat in je wedstrijdplan hoeveel dat samen is. Oefen op lange loopjes en begin met weinig.",
  "maar": "In sommige studies namen lopers tot 90 g per uur of meer; dat vraagt een getrainde maag, en heb je een darmziekte, overleg dan eerst met je arts.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "The effect of gut-training and feeding-challenge on markers of gastrointestinal status in response to endurance exercise: a systematic literature review",
    "wie": "Martinez et al.",
    "jaar": 2023,
    "waar": "Sports Medicine",
    "url": "https://link.springer.com/article/10.1007/s40279-023-01841-0",
    "soort": "systematische review",
    "score": 3
   },
   {
    "titel": "ISSN position stand: nutritional considerations for single-stage ultra-marathon training and racing",
    "wie": "Tiller et al.",
    "jaar": 2019,
    "waar": "Journal of the International Society of Sports Nutrition",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6839090/",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "drink-dorst",
  "groep": "Eten en drinken",
  "vraag": "Moet ik drinken op dorst of volgens een schema?",
  "antwoord": "Drinken als je dorst hebt is volgens de consensus voor de meeste mensen het veiligst; drink niet meer dan je verliest.",
  "app": "Er staat geen drinkschema in de app.",
  "maar": "Een ander vakstandpunt geeft wel een schema van 450 tot 750 ml per uur. Bij hitte is er discussie.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Exercise-associated hyponatremia: updated guidelines from the Wilderness Medical Society",
    "wie": "Jonas & Arnold (samenvatting van de WMS-richtlijn)",
    "jaar": 2021,
    "waar": "American Family Physician",
    "url": "https://www.aafp.org/pubs/afp/issues/2021/0215/p252.html",
    "soort": "consensus",
    "score": 3
   },
   {
    "titel": "Statement of the Third International Exercise-Associated Hyponatremia Consensus Development Conference",
    "wie": "Hew-Butler et al.",
    "jaar": 2015,
    "waar": "British Journal of Sports Medicine",
    "url": "https://bjsm.bmj.com/content/49/22/1432.long",
    "soort": "consensus",
    "score": 3
   },
   {
    "titel": "ISSN position stand: nutritional considerations for single-stage ultra-marathon training and racing",
    "wie": "Tiller et al.",
    "jaar": 2019,
    "waar": "Journal of the International Society of Sports Nutrition",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6839090/",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "nsaid-nier",
  "groep": "Eten en drinken",
  "vraag": "Mag ik ibuprofen nemen op een lange loop?",
  "antwoord": "Beter niet: in een proef op een ultraloop kreeg 52% van de lopers met ibuprofen acute nierschade tegen 34% met een nepmiddel, en een vakstandpunt raadt ontstekingsremmers tijdens ultra's af voor nieren, maag-darm en hart.",
  "app": "Neem onderweg niet op eigen houtje ontstekingsremmers. Bespreek pijnstillers met je arts.",
  "maar": "Met 89 lopers was het verschil niet statistisch zeker, maar het wijst in de verkeerde richting.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "Ibuprofen versus placebo effect on acute kidney injury in ultramarathons: a randomised controlled trial",
    "wie": "Lipman et al.",
    "jaar": 2017,
    "waar": "Emergency Medicine Journal",
    "url": "https://pubmed.ncbi.nlm.nih.gov/28679502/",
    "soort": "RCT",
    "score": 3
   },
   {
    "titel": "ISSN position stand: nutritional considerations for single-stage ultra-marathon training and racing",
    "wie": "Tiller et al.",
    "jaar": 2019,
    "waar": "Journal of the International Society of Sports Nutrition",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6839090/",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "pijn-model",
  "groep": "Pijn en ziek",
  "vraag": "Mag ik lopen met pijn?",
  "antwoord": "In één onderzoek bij mensen met een pijnlijke achillespees mocht het, tot 5 op 10, als de pijn de volgende ochtend gezakt was en niet week na week erger werd. Voor andere pijn is dit niet getest.",
  "app": "Tot 2 op 10 loop je rustig. Van 3 tot 5 hoogstens een half uur. Boven 5 niet. Dat is een voorzichtige vuistregel.",
  "maar": "Getest bij 38 mensen met begeleiding en oefeningen. Botpijn valt hier niet onder.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "Continued sports activity, using a pain-monitoring model, during rehabilitation in patients with Achilles tendinopathy",
    "wie": "Silbernagel, Thomee, Eriksson, Karlsson",
    "jaar": 2007,
    "waar": "American Journal of Sports Medicine",
    "url": "https://www.slideshare.net/slideshow/silbernagel-kg-continued-2007-ajsm2-3/50981616",
    "soort": "RCT",
    "score": 2
   }
  ]
 },
 {
  "id": "bot-signalen",
  "groep": "Pijn en ziek",
  "vraag": "Hoe herken ik een mogelijke stressfractuur?",
  "antwoord": "Let op pijn op 1 vaste plek in een bot die erger wordt als je erop steunt of loopt, zeker na een verandering in je training.",
  "app": "Duid je botpijn aan, dan staat je schema op pauze tot je zegt dat het is nagekeken.",
  "maar": "Alleen een arts kan dit vaststellen, vaak met een scan.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "International Delphi consensus on bone stress injuries in athletes",
    "wie": "Hoenig et al.",
    "jaar": 2025,
    "waar": "British Journal of Sports Medicine",
    "url": "https://www.physiotutors.com/research/bone-stress-injury-consensus/",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "bot-risicoplekken",
  "groep": "Pijn en ziek",
  "vraag": "Welke plekken zijn het gevaarlijkst voor een stressfractuur?",
  "antwoord": "De heup of lies, de voorkant van je scheenbeen, bovenaan de binnenkant van je middenvoet, en de buitenkant van je voet.",
  "app": "Bij botpijn op een van die plekken zegt de app dat je niet moet wachten.",
  "maar": "Ook pijn op een andere plek in een bot moet je laten nakijken.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "International Delphi consensus on bone stress injuries in athletes",
    "wie": "Hoenig et al.",
    "jaar": 2025,
    "waar": "British Journal of Sports Medicine",
    "url": "https://www.physiotutors.com/research/bone-stress-injury-consensus/",
    "soort": "consensus",
    "score": 3
   },
   {
    "titel": "Not all bone overuse injuries are stress fractures: it is time for updated terminology",
    "wie": "Warden, Hoenig, Sventeckis, Ackerman, Tenforde",
    "jaar": 2022,
    "waar": "British Journal of Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9812969",
    "soort": "expertmening",
    "score": 2
   }
  ]
 },
 {
  "id": "ziek-koorts",
  "groep": "Pijn en ziek",
  "vraag": "Mag ik lopen als ik ziek ben of koorts heb?",
  "antwoord": "Met koorts (boven 38 graden) loop je niet; na een ernstige infectie rust je en laat je je eerst door een arts nakijken voor je weer loopt.",
  "app": "Met koorts haalt de app je training weg. De week erna loop je hoogstens een half uur.",
  "maar": "Het advies komt van topsport. Neem je medicatie die je afweer beïnvloedt, bel dan sneller je arts.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "IOC consensus statement on acute respiratory illness in athletes part 1: acute respiratory infections",
    "wie": "Schwellnus et al.",
    "jaar": 2022,
    "waar": "British Journal of Sports Medicine",
    "url": "https://www.casem-acmse.org/wp-content/uploads/2024/11/1066.full_.pdf",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "ziek-hervatten",
  "groep": "Pijn en ziek",
  "vraag": "Hoe begin ik weer na een verkoudheid of griep?",
  "antwoord": "Stap voor stap, na een lichte infectie: begin rustig en doe pas meer als je tijdens en tot 24 uur erna geen klachten hebt.",
  "app": "De eerste dagen vraagt de app eerst hoe het is. Daarna begin je kort en rustig.",
  "maar": "Dit geldt na een lichte infectie. Was je erg ziek, of neem je medicatie die je afweer beïnvloedt, ga dan eerst langs je arts. Het precieze aantal dagen is niet goed onderzocht.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "IOC consensus statement on acute respiratory illness in athletes part 1: acute respiratory infections",
    "wie": "Schwellnus et al.",
    "jaar": 2022,
    "waar": "British Journal of Sports Medicine",
    "url": "https://www.casem-acmse.org/wp-content/uploads/2024/11/1066.full_.pdf",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "app-gevoel",
  "groep": "Pijn en ziek",
  "vraag": "Is mijn eigen gevoel even goed als mijn horloge?",
  "antwoord": "Voor het volgen van trainingsbelasting reageerden korte vragenlijsten over hoe je je voelt gevoeliger en consequenter dan metingen zoals bloed en hartslag.",
  "app": "Daarom vraagt Vandaag hoe je je voelt, en past je training zich daaraan aan.",
  "maar": "Vooral onderzocht met langere vragenlijsten bij andere sporters.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures: a systematic review",
    "wie": "Saw, Main & Gastin",
    "jaar": 2016,
    "waar": "British Journal of Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708",
    "soort": "systematische review",
    "score": 3
   }
  ]
 },
 {
  "id": "slaap-kwaliteit",
  "groep": "Pijn en ziek",
  "vraag": "Krijg ik sneller blessures als ik slecht slaap?",
  "antwoord": "Waarschijnlijk wel een beetje: lopers die minder goed sliepen, kregen in een studie van 26 weken vaker een blessure.",
  "app": "Tik op Moe na een slechte nacht. Snel werk wordt dan een rustige loop.",
  "maar": "Een verband, geen bewezen oorzaak. Slaap je weken slecht, ga dan naar je huisarts.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "Cohortstudie (26 weken) over slaap, vermoeidheid, spierpijn en loopblessures",
    "wie": "niet nagekeken (namen niet zichtbaar op de geopende pagina's)",
    "jaar": 2025,
    "waar": "Scandinavian Journal of Medicine & Science in Sports",
    "url": "https://pubmed.ncbi.nlm.nih.gov/41239840/",
    "soort": "cohort",
    "score": 2
   }
  ]
 },
 {
  "id": "kracht-economie",
  "groep": "Kracht en rekken",
  "vraag": "Maakt krachttraining mij een zuinigere loper?",
  "antwoord": "Ja, een beetje: zwaar trainen of een mix van methodes verbeterde de loopeconomie.",
  "app": "Kracht staat 1 of 2 keer per week in je schema, liefst niet de dag voor een zware loop.",
  "maar": "Lichte oefeningen gaven geen duidelijk effect. Maak het zwaarder als het vlot gaat, bijvoorbeeld met een rugzak.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "The Effect of Strength Training Methods on Middle-Distance and Long-Distance Runners' Athletic Performance: systematic review with meta-analysis (titel ingekort)",
    "wie": "Llanos-Lagos et al.",
    "jaar": 2024,
    "waar": "Sports Medicine",
    "url": "https://repository.essex.ac.uk/37960/1/s40279-024-02018-z.pdf",
    "soort": "meta-analyse",
    "score": 3
   }
  ]
 },
 {
  "id": "kracht-blessure",
  "groep": "Kracht en rekken",
  "vraag": "Voorkomt krachttraining blessures bij lopers?",
  "antwoord": "Niet bewezen: in 9 studies met allerlei oefenprogramma's daalde het blessurerisico bij lopers niet duidelijk, behalve in 3 kleine studies met begeleiding.",
  "app": "Doe kracht om sterker en zuiniger te lopen, niet als garantie tegen blessures.",
  "maar": "De studies waren zwak en testten geen zuivere krachttraining; bij voetballers hielp kracht wel, maar dat zijn geen lopers.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Do Exercise-Based Prevention Programs Reduce Injury in Endurance Runners? A Systematic Review and Meta-Analysis",
    "wie": "Wu et al.",
    "jaar": 2024,
    "waar": "Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11127851/",
    "soort": "meta-analyse",
    "score": 3
   }
  ]
 },
 {
  "id": "rekken-blessure",
  "groep": "Kracht en rekken",
  "vraag": "Voorkomt rekken blessures?",
  "antwoord": "Niet op zich: experts zijn het eens dat rekken geen volwaardige blessurepreventie is.",
  "app": "Rek als het je goed doet. Het staat apart en je hoeft het niet te doen.",
  "maar": "Consensus is een mening van experts op basis van studies, niet specifiek voor lopers.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Practical recommendations on stretching exercise: A Delphi consensus statement of international research experts",
    "wie": "Warneke et al.",
    "jaar": 2025,
    "waar": "Journal of Sport and Health Science",
    "url": "https://pubmed.ncbi.nlm.nih.gov/40513717/",
    "soort": "consensus",
    "score": 3
   }
  ]
 },
 {
  "id": "schoen-km",
  "groep": "Schoenen en ondergrond",
  "vraag": "Na hoeveel kilometer moet ik mijn schoenen vervangen?",
  "antwoord": "Daar is geen bewezen getal voor. De bekende 800 tot 1000 km is een gewoonte, geen resultaat van onderzoek.",
  "app": "De app geeft geen waarschuwing op een vast aantal kilometers.",
  "maar": "Naar je zolen kijken is gezond verstand, geen bewezen regel. Slijtage is wel echt: na één trailwedstrijd van 38 km waren schoenen al stijver en dunner. Maar twee studies vonden geen verband tussen oude schoenen en blessures.",
  "zeker": 2,
  "bronnen": [
   {
    "titel": "Risk factors for overuse injuries in short- and long-distance running: A systematic review",
    "wie": "van Poppel et al.",
    "jaar": 2020,
    "waar": "Journal of Sport and Health Science 10(1)",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7856562/",
    "soort": "systematische review",
    "score": 3
   },
   {
    "titel": "Footwear technology and biomechanical adaptations in ultramarathon running: a PRISMA-Guided narrative review",
    "wie": "Waskiewicz et al.",
    "jaar": 2025,
    "waar": "Frontiers in Bioengineering and Biotechnology 13",
    "url": "https://www.frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2025.1642555/pdf",
    "soort": "expertmening",
    "score": 3
   },
   {
    "titel": "Can the \"Appropriate\" Footwear Prevent Injury in Leisure-Time Running? Evidence Versus Beliefs",
    "wie": "Malisoux & Theisen",
    "jaar": 2020,
    "waar": "Journal of Athletic Training 55(12)",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7740063",
    "soort": "expertmening",
    "score": 3
   }
  ]
 },
 {
  "id": "loopband",
  "groep": "Schoenen en ondergrond",
  "vraag": "Telt de loopband mee?",
  "antwoord": "Ja, lopen op de band lijkt grotendeels op buiten lopen.",
  "app": "Je mag elke training op de loopband doen. Kilometers op de band tellen gewoon mee, maar niet voor je recordtijden of de tijden tegenover je vrienden.",
  "maar": "Volgens een andere studie krijgt je achillespees op de band iets meer belasting per km. Heb je last van die pees, bouw de band dan rustig op.",
  "zeker": 3,
  "bronnen": [
   {
    "titel": "Is motorized treadmill running biomechanically comparable to overground running? A systematic review and meta-analysis of cross-over studies",
    "wie": "Van Hooren et al.",
    "jaar": 2020,
    "waar": "Sports Medicine",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7069922/",
    "soort": "meta-analyse",
    "score": 3
   }
  ]
 }
];
