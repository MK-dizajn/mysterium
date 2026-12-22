import type { Chapter } from "../types/game";
import { chapterOne } from "./chapter-one";

/*
 * Kapitola II – Tiene starého Prešporka (krok 1c, 22. 12. 2026).
 * Úvod (prológ): úvodná obrazovka, Strážca odovzdá prvú tieňovú dosku
 * a karta prvého miesta; „Som pri divadle“ začne scénu 1 (krok 2a).
 * Ďalšie scény pribudnú v ďalších krokoch. Texty schválil autor – nemeniť.
 */
export const chapterTwo: Chapter = {
  id: "bratislava-chapter-2",
  city: "Bratislava",
  title: "Stratený denník starého pátrača",
  subtitle: "Kapitola II: Tiene starého Prešporka",

  prologue: {
    intro: {
      eyebrow: "Kapitola II",
      title: "Tiene starého Prešporka",
      continueLabel: "Pokračovať",
    },
    guardian: {
      title: "Strážca sa vracia",
      text: "Pátrač nenechal len kľúč. Nechal aj päť tieňových dosiek. Každá nesie siluetu niečoho, čo z mesta zmizlo alebo sa zmenilo. Prvú ti odovzdávam. Zatiaľ je tmavá a nič nehovorí. Ostatné ti mesto dá samo, keď sa naučíš čítať jeho tiene.",
      continueLabel: "Prevziať dosku",
      // Video a hlas Strážcu pribudnú neskôr (videoSrc, posterSrc, captionsSrc, voiceSrc).
    },
    item: {
      id: "tienova-doska-1",
      title: "Tieňová doska I",
      icon: "▣",
      description: "Mosadz, studená na dotyk. Výrez ešte nič nehovorí.",
      view: {
        art: "shadowPlate",
        numeral: "I",
        alt: "Mosadzná tieňová doska s tmavým výrezom",
      },
    },
    itemNotice: "Pribudlo do Inventára: Tieňová doska I",
    goLabel: "Ísť k divadlu",
    place: {
      cardTitle: "Ďalšie miesto",
      addressLabel: "Adresa",
      name: "Slovenské národné divadlo",
      address: "Hviezdoslavovo námestie 1",
      mapsQuery: "Slovenské národné divadlo, Hviezdoslavovo námestie 1, Bratislava",
      mapsButtonLabel: "Otvoriť v mapách",
      // Bod pri vchode zatiaľ neodmeraný – mapy hľadajú podľa názvu a adresy.
      mapPoint: null,
    },
    // Krok 2a: karta vedie na scénu 1 (historická budova, nie nová budova pri Eurovei).
    arriveLabel: "Som pri divadle",
    backLabel: "Späť do menu",
  },

  quests: [],
  acts: [],
  scenes: [
    /*
     * Scéna 1 – Svetlá na javisku (krok 2a, 22. 12. 2026): pátračova poznámka,
     * úloha s nápovedami, história miesta až po správnej odpovedi, symbol
     * masky do Zápisníka symbolov a pokojný obrázok rozsvieteného priečelia.
     * Mini hra „Svetlá na javisku“ pribudne v kroku 2b (medzi poznámkou a úlohou).
     * Odpoveď je iba v acceptedAnswers, v 3. nápovede a v histórii (tá sa
     * ukáže až po vyriešení). Video a hlas scény pribudnú neskôr.
     */
    {
      id: "divadlo-svetla-na-javisku",
      location: "Historická budova SND",
      // Bod pri vchode zatiaľ neodmeraný (docs/KONTROLA-PRED-VYDANIM.md).
      mapPoint: null,
      title: "Svetlá na javisku",
      cinematicText:
        "Divadlo sa nezačína oponou, ale pohľadom. Predtým než rozsvietiš scénu, nauč sa pomenovať, čo na priečelí vidíš.",
      voiceLine: "",
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_divadlo_poznamka_precitana",
      },
      investigation: {
        objective: "Koľko medailónov s bustami zdobí priečelie?",
        observationType: "counting",
      },
      puzzle: {
        id: "kap2-divadlo-medailony",
        question: "Koľko medailónov s bustami zdobí priečelie?",
        // Číslom aj slovom; diakritiku a veľké písmená porovnanie ignoruje.
        acceptedAnswers: ["7", "sedem"],
        hints: [
          "Pozri sa nad balkón, nie dole k vchodom.",
          "Zrátaj aj tie na zaoblených bokoch priečelia.",
          "Odpoveď: 7 (sedem).",
        ],
        wrongText: "Pozri sa na priečelie ešte raz.",
        fieldNote: "Ak ti niečo zakrýva pohľad, postav sa bližšie k fontáne.",
      },
      history: {
        id: "kap2-divadlo-historia",
        title: "História miesta",
        shortText: "",
        fullText:
          "Nové mestské divadlo v Prešporku otvorili 22. septembra 1886. Navrhli ho architekti Fellner a Helmer, súsošie na streche je dielo Teodora Friedla. Na priečelí stálo sedem búst z rúk sochára Wilhelma Marhenkeho: Liszt, Shakespeare, Goethe a dvaja maďarskí spisovatelia, Katona a Vörösmarty. Počas opravy fasády v roku 1936 ich zložili a Vörösmartyho busta sa stratila. Namiesto nej vznikla nová busta Mozarta od Ivana Herényiho a v roku 2003 sa busty vrátili do výklenkov.",
      },
      symbolReward: {
        id: "divadelna-maska",
        title: "Divadelná maska",
        art: "theatreMask",
        alt: "Divadelná maska",
        notice: "Do Zápisníka symbolov pribudol symbol: divadelná maska",
      },
      solvedImage: {
        art: "stageLights",
        alt: "Rozsvietené priečelie divadla",
      },
      nextReflection: "",
    },
  ],

  // Scéna 2 (Ganymedova fontána) ešte nie je: po scéne 1 dočasná karta.
  upcoming: {
    title: "Ďalšia zastávka: Ganymedova fontána – pripravujeme",
    backLabel: "Späť do menu",
  },

  // Rovnaké nápisy navigácie ako v kapitole I.
  guidance: chapterOne.guidance,
};
