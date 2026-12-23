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
     * („Som pri fontáne“), potom pátračova poznámka, úloha a História miesta s
     * fontánou. Po úlohe mini hra „Oživ fontánu“ (krok 3b), ktorá fontánu
     * rozsvieti; za ňu minca s číslicou a Tieňová doska II do Inventára (nie
     * artefakt). Odpoveď úlohy je iba v acceptedAnswers, v 3. nápovede, v
     * histórii a v úvode mini hry (tá je až po vyriešení).
     */
    {
      id: "ganymedova-fontana",
      location: "Ganymedova fontána",
      mapPoint: null,
      title: "Ganymedova fontána",
      cinematicText:
        "Najvyššia postava fontány niečo dvíha k oblohe. Postav sa tak, aby si ju dobre videl, a pozri sa jej do ruky.",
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
        objective: "Čo drží Ganymedes v zdvihnutej ruke? Napíš jedno slovo.",
        observationType: "observation",
      },
      puzzle: {
        id: "kap2-fontana-ganymedes",
        question: "Čo drží Ganymedes v zdvihnutej ruke? Napíš jedno slovo.",
        // Diakritiku, veľké písmená a drobné preklepy porovnanie odpúšťa; iné slová nie.
        acceptedAnswers: ["pohár", "čaša", "číša", "kalich", "miska", "šálka"],
        allowTypos: true,
        hints: [
          "Ganymedes sedí na orlovi úplne hore. Pozri sa, čo dvíha nad hlavu.",
          "Je to nádoba na pitie.",
          "Odpoveď: pohár.",
        ],
        wrongText: "Pozri sa na vrch fontány ešte raz.",
      },
      history: {
        id: "kap2-fontana-historia",
        title: "História miesta",
        shortText: "",
        fullText:
          "Fontánu v roku 1888 mestu darovala Prvá bratislavská sporiteľňa, autorom je bratislavský rodák Viktor Tilgner. Na vrchole orol unáša Ganymeda, na podstavci deti s dunajskými rybami. Pôvodný prúd vody z pohára v Ganymedovej ruke sa po poslednej rekonštrukcii nezachoval.",
      },
      // Mini hra „Oživ fontánu“ (krok 3b): po vyriešení úlohy, pred históriou
      // miesta. Rúry od bazéna k výtoku; preskočenie s pokutou (číslicu hráč
      // dostane aj tak), pre čítačku bez pokuty. Na konci minca s číslicou.
      minigame: {
        id: "kap2-fontana-oziv",
        eyebrow: "Ganymedova fontána",
        title: "Oživ fontánu",
        doneFlagId: "kap2_fontana_ozivena",
        codeItemId: "minca-z-fontany",
        spec: {
          type: "fountainPipes",
          intro:
            "Priveď vodu od bazéna až k poháru v Ganymedovej ruke. Ťukni na rúru a otočíš ju. Dielce z lišty polož do prázdnych polí.",
          hints: [
            "Voda začína dole pri bazéne. Sleduj ju odspodu nahor.",
            "Prasknutá ani zaslepená rúra vodu neprevedie. Tie nechaj v lište.",
            "Od bazéna: hore, doprava, hore, doľava, hore, doprava a rovno hore k výtoku. Do prázdnych polí patria dve kolená a jedna rovná rúra.",
          ],
          accessibleFreeSkip: true,
          cols: 4,
          rows: 5,
          source: { row: 4, col: 1 },
          outlet: { row: 0, col: 2 },
          pipes: [
            { row: 4, col: 1, kind: "straight", start: 1 },
            { row: 3, col: 2, kind: "elbow", start: 0 },
            { row: 2, col: 2, kind: "elbow", start: 0 },
            { row: 1, col: 1, kind: "elbow", start: 3 },
            { row: 1, col: 2, kind: "elbow", start: 1 },
            { row: 4, col: 2, kind: "elbow", start: 2 },
            { row: 1, col: 3, kind: "straight", start: 0 },
          ],
          slots: [
            { row: 3, col: 1 },
            { row: 2, col: 1 },
            { row: 0, col: 2 },
          ],
          tray: ["elbow", "cracked", "straight", "blind", "elbow"],
          boardLabel:
            "Mriežka s rúrami, päť riadkov a štyri stĺpce. Voda vteká zdola z bazéna pod druhým stĺpcom a má vytiecť hore nad tretím stĺpcom.",
          wrongText: "Táto rúra vodu neprevedie.",
          solvedText:
            "Fontána ožila. Z fontány vypadla minca s vyrytou číslicou.",
          continueLabel: "Pokračovať",
        },
      },
      // Obrad s mincou (23. 12. 2026): po mini hre sa na spodnej obruči fontány
      // objaví okrúhly výklenok, hráč doň vloží mincu (líce s fontánou), za
      // odsunutým kusom bočnej steny obruče nájde Tieňovú dosku II. Bez bodov, chýb a
      // pokuty; minca ostáva v Inventári (jej číslica je potrebná vo finále).
      // „Pokračovať“ v Histórii miesta je až po obrade.
      keyRitual: {
        keyItemId: "minca-z-fontany",
        rewardItemId: "tienova-doska-2",
        doneFlagId: "kap2_fontana_vyklenok_otvoreny",
        prompt: "Na obruči fontány sa objavil okrúhly výklenok. Ťukni naň.",
        buttonLabel: "Vložiť mincu",
        playingText: "Minca zapadla do výklenku. Kus kamennej steny sa odsúva.",
      },
      // Odmena za mini hru (aj pri preskočení): minca s číslicou (číslica iba
      // v okne mince, Zápisník kódov kapitoly II príde vo finále). Druhá
      // tieňová doska (zástupná kresba, silueta fontány vo výreze a ryba na
      // okraji) až po vložení mince do výklenku (udalosť keyUsed).
      events: [
        {
          trigger: "minigameDone",
          actions: [
            {
              type: "addInventoryItem",
              item: {
                id: "minca-z-fontany",
                title: "Minca z fontány",
                icon: "🪙",
                description: "Stará minca. Na líci je fontána, na rube priečelie divadla.",
                // 3D okno mince (líce s fontánou, rub s priečelím a číslicou).
                coinView: { alt: "Minca z fontány" },
                secretCode: "3",
              },
            },
          ],
        },
        {
          trigger: "keyUsed",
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
          itemId: "minca-z-fontany",
          text: "Minca z fontány sa vrátila do Inventára",
        },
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

    /*
     * Scéna 3 – Rybné námestie, pamätník holokaustu (23. 12. 2026): TICHÁ
     * ZASTÁVKA. Bez úlohy, nápovedí, mini hry, bodov, pokuty, zvukov a
     * predmetov. Karta miesta (mapy iba podľa názvu), pátračova poznámka,
     * História miesta, tichý okamih a symbol „prázdny rám“ do Zápisníka
     * symbolov. Nápis na pamätníku, mená autorov, počty ani presný názov
     * pamätníka sa nepoužívajú (nie sú overené).
     */
    {
      id: "rybne-namestie",
      location: "Rybné námestie",
      mapPoint: null,
      title: "Rybné námestie",
      cinematicText:
        "Niektoré miesta sa nepýtajú. Pýtajú si ticho. Postav sa pred pamätník a chvíľu sa len pozeraj.",
      voiceLine: "",
      arrival: {
        cardTitle: "Ďalšie miesto",
        name: "Rybné námestie",
        note: "Pár minút pešo od fontány.",
        arriveLabel: "Som pri pamätníku",
        seenFlagId: "kap2_ryby_prichod",
        mapsLabel: "Otvoriť v mapách",
        mapsQuery: "Rybné námestie, Bratislava",
      },
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_ryby_poznamka_precitana",
      },
      quietStop: {
        momentText: "Ak chceš, zostaň tu chvíľu ticho.",
        continueLabel: "Pokračovať",
        historyReadFlagId: "kap2_ryby_historia_precitana",
        scoreLabel: "Tichá zastávka",
      },
      history: {
        id: "kap2-ryby-historia",
        title: "História miesta",
        shortText: "",
        fullText:
          "Na tomto mieste stála neologická synagóga, postavená v rokoch 1893 až 1894 podľa návrhu Dezidera Milcha. V roku 1969 ju zbúrali, aby mohol vzniknúť Most SNP. Dnes tu stojí pamätník holokaustu.",
      },
      // Symbol bez náboženského znaku: obrys budovy bez budovy.
      symbolReward: {
        id: "prazdny-ram",
        title: "Prázdny rám",
        art: "emptyFrame",
        alt: "Prázdny rám",
        notice: "Do Zápisníka pribudol symbol: prázdny rám.",
      },
      nextReflection: "",
    },
  ],

  // Scéna 4 (Most SNP) ešte nie je: po scéne 3 dočasná karta.
  upcoming: {
    title: "Ďalšie miesto: Most SNP, pripravujeme",
    backLabel: "Späť do menu",
  },

  // Rovnaké nápisy navigácie ako v kapitole I.
  guidance: chapterOne.guidance,
};
