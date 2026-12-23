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
      text: "Pátrač nenechal len kľúč. Nechal aj tieňové dosky. Každá nesie siluetu niečoho, čo z mesta zmizlo alebo sa zmenilo. Prvú ti odovzdávam. Zatiaľ je tmavá a nič nehovorí. Ostatné ti mesto dá samo, keď sa naučíš čítať jeho tiene.",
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
     * Mini hra „Svetlá na javisku“ (krok 2b, poradie zmenené krokom 2c) je po
     * vyriešení úlohy, pred históriou miesta. Odpoveď je iba v acceptedAnswers,
     * v 3. nápovede a v histórii; kresba priečelia (s medailónmi) sa ukáže až po
     * vyriešení. Video a hlas scény pribudnú neskôr.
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
      // Mini hra: po vyriešení úlohy štítky k pásmam priečelia, potom história.
      // Preskočenie bez pokuty (odpoveď hráč už pozná). Mená pásiem pre čítačku
      // sú bez čísel (rozhodnutie Miloša, 22. 12. 2026).
      minigame: {
        id: "kap2-divadlo-svetla",
        eyebrow: "Historická budova SND",
        title: "Svetlá na javisku",
        doneFlagId: "kap2_divadlo_svetla_hotove",
        spec: {
          type: "stageLights",
          freeSkip: true,
          intro:
            "Priraď každý štítok k časti priečelia. Potiahni ho, alebo ťukni na štítok a potom na pásmo.",
          hints: [
            "Začni tým, čo poznáš z pohľadu zdola: vchody sú úplne dole.",
            "Súsošie stojí na samom vrchu budovy, balkón je tesne nad vchodmi.",
            "Zhora nadol: súsošie, nápis, medailóny, balkón, vchody.",
          ],
          accessibleFreeSkip: true,
          labels: [
            { zone: "napis", text: "Nápis" },
            { zone: "sudosie", text: "Súsošie na streche" },
            { zone: "medailony", text: "Medailóny s bustami" },
            { zone: "balkon", text: "Balkón" },
            { zone: "vchody", text: "Vchody" },
          ],
          zoneNames: [
            "Najvyššie pásmo",
            "Druhé pásmo zhora",
            "Prostredné pásmo",
            "Druhé pásmo zdola",
            "Najnižšie pásmo",
          ],
          artLabel: "Tmavá silueta priečelia divadla, pásma zhora nadol.",
          wrongText: "Sem to nepatrí. Skús iné pásmo.",
          solvedText:
            "Priečelie svieti. Každá jeho časť má svoje miesto.",
          continueLabel: "Pokračovať",
          skipText: "Pokračuješ rovno k histórii miesta.",
        },
      },
      investigation: {
        objective: "Koľko medailónov s bustami zdobí priečelie?",
        observationType: "counting",
      },
      puzzle: {
        id: "kap2-divadlo-medailony",
        question: "Koľko medailónov s bustami zdobí priečelie?",
        // Číslom aj slovom; diakritiku a veľké písmená porovnanie ignoruje.
        acceptedAnswers: ["5", "päť"],
        hints: [
          "Pozri sa nad balkón, nie dole k vchodom.",
          "Zrátaj aj tie na zaoblených bokoch priečelia.",
          "Odpoveď: 5 (päť).",
        ],
        wrongText: "Pozri sa na priečelie ešte raz.",
        fieldNote: "Ak ti niečo zakrýva pohľad, postav sa bližšie k fontáne.",
      },
      history: {
        id: "kap2-divadlo-historia",
        title: "História miesta",
        shortText: "",
        fullText:
          "Nové mestské divadlo v Prešporku otvorili 22. septembra 1886. Navrhli ho architekti Fellner a Helmer, súsošie na streche je dielo Teodora Friedla. Na priečelí stálo päť búst z rúk sochára Wilhelma Marhenkeho: Liszt, Shakespeare, Goethe a dvaja maďarskí spisovatelia, Katona a Vörösmarty. Počas opravy fasády v roku 1936 ich zložili a Vörösmartyho busta sa stratila. Namiesto nej vznikla nová busta Mozarta od Ivana Herényiho a v roku 2003 sa busty vrátili do výklenkov.",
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

    /*
     * Scéna 2 – Ganymedova fontána (krok 3a, 23. 12. 2026): fontána stojí priamo
     * pred historickou budovou SND, preto karta miesta bez máp a navigácie
     * („Som pri fontáne“), potom pátračova poznámka, úloha a História miesta so
     * stmavenou fontánou. Za úlohu Tieňová doska II do Inventára (nie artefakt,
     * bez bodov). Mini hra „Oživ fontánu“ a minca s číslicou pribudnú v kroku 3b.
     * Odpoveď je iba v acceptedAnswers, v 3. nápovede a v histórii.
     */
    {
      id: "ganymedova-fontana",
      location: "Ganymedova fontána",
      mapPoint: null,
      title: "Ganymedova fontána",
      cinematicText:
        "Dar nesie meno darcu. Darca písal po maďarsky, lebo tak sa písalo v meste, ktoré sa vtedy volalo inak. Obíď podstavec a prečítaj, čo sa na ňom skrýva.",
      voiceLine: "",
      arrival: {
        cardTitle: "Ďalšie miesto",
        name: "Ganymedova fontána",
        note: "Stojí priamo pred historickou budovou divadla.",
        arriveLabel: "Som pri fontáne",
        seenFlagId: "kap2_fontana_prichod",
      },
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_fontana_poznamka_precitana",
      },
      investigation: {
        objective:
          "Aká inštitúcia daruje mestu túto fontánu? Napíš jej druh jedným slovom po slovensky.",
        observationType: "observation",
      },
      puzzle: {
        id: "kap2-fontana-darca",
        question:
          "Aká inštitúcia daruje mestu túto fontánu? Napíš jej druh jedným slovom po slovensky.",
        // Diakritiku, veľké písmená a drobné preklepy porovnanie odpúšťa.
        acceptedAnswers: ["sporiteľňa", "sporiteľne", "sporiteľňu", "sporiteľňou"],
        allowTypos: true,
        hints: [
          "Telefón vie preložiť text z fotky. Skús fotoaparát s prekladačom.",
          "Prvá časť slova znamená šetriť, druhá pokladnicu.",
          "Odpoveď: sporiteľňa.",
        ],
      },
      history: {
        id: "kap2-fontana-historia",
        title: "História miesta",
        shortText: "",
        fullText:
          "Fontánu v roku 1888 mestu darovala Prvá bratislavská sporiteľňa, autorom je bratislavský rodák Viktor Tilgner. Na vrchole orol unáša Ganymeda, na podstavci deti s dunajskými rybami. Pôvodný prúd vody z misky v Ganymedovej ruke sa po poslednej rekonštrukcii nezachoval.",
      },
      // Odmena za úlohu: druhá tieňová doska (zástupná kresba, silueta fontány
      // vo výreze a ryba na okraji). V kroku 3b sa presunie na koniec mini hry.
      events: [
        {
          trigger: "puzzleSolved",
          actions: [
            {
              type: "addInventoryItem",
              item: {
                id: "tienova-doska-2",
                title: "Tieňová doska II",
                icon: "▣",
                description:
                  "Druhá doska. Výrez ukazuje fontánu. Na okraji je vyrytá ryba.",
                view: {
                  art: "shadowPlate",
                  numeral: "II",
                  cutout: "fountain",
                  rimSymbol: "fish",
                  alt: "Mosadzná tieňová doska so siluetou fontány vo výreze a rybou na okraji",
                },
              },
            },
          ],
        },
      ],
      itemNotices: [
        {
          itemId: "tienova-doska-2",
          text: "Pribudlo do Inventára: Tieňová doska II",
        },
      ],
      solvedImage: {
        art: "fountain",
        alt: "Ganymedova fontána pred historickou budovou divadla",
      },
      nextReflection: "",
    },
  ],

  // Scéna 3 (Rybné námestie) ešte nie je: po scéne 2 dočasná karta.
  upcoming: {
    title: "Ďalšia zastávka: Rybné námestie – pripravujeme",
    backLabel: "Späť do menu",
  },

  // Rovnaké nápisy navigácie ako v kapitole I.
  guidance: chapterOne.guidance,
};
