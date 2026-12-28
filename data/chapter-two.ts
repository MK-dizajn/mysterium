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

    /*
     * Scéna 4 – Most SNP (24. 12. 2026): karta miesta (cesta od morového stĺpa
     * na Rybnom námestí, mapy iba podľa názvu), pátračova poznámka, úloha o
     * tvare pylónu, mini hra „Napni laná“, História miesta s obrázkom mosta
     * (Gemini; ukáže sa až po vyriešení úlohy, lebo je na ňom tvar pylónu) a
     * lanovka s Tieňovou doskou III. Odpoveď úlohy je iba v acceptedAnswers a v
     * 3. nápovede. V scéne nie je predmet s číslicou.
     */
    {
      id: "most-snp",
      location: "Most SNP",
      mapPoint: null,
      title: "Most SNP",
      cinematicText:
        "Tento most visí na jedinom pylóne. Pozri sa naňho. Jeho tvar ti niečo pripomenie.",
      voiceLine: "",
      arrival: {
        cardTitle: "Ďalšie miesto",
        name: "Most SNP",
        note: "Choď k morovému stĺpu so sochami na Rybnom námestí a pozri sa k rieke. Nad stromami uvidíš vežu mosta s UFO. Potom choď po schodoch hore k mostu a zastav sa na ich konci, pred vstupom na chodník mosta.",
        safetyNote: "Pozeraj bezpečne a drž sa chodníka.",
        arriveLabel: "Som pri moste",
        seenFlagId: "kap2_most_prichod",
        mapsLabel: "Otvoriť v mapách",
        mapsQuery: "Morový stĺp Rybné námestie, Bratislava",
      },
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_most_poznamka_precitana",
      },
      investigation: {
        objective: "Pozri sa na pylón s UFO na vrchole. Ktoré písmeno abecedy pripomína jeho tvar?",
        observationType: "observation",
      },
      puzzle: {
        id: "kap2-most-pylon",
        question: "Pozri sa na pylón s UFO na vrchole. Ktoré písmeno abecedy pripomína jeho tvar?",
        // Veľké písmená, diakritiku, pomlčku a medzery porovnanie odpúšťa.
        acceptedAnswers: ["A", "a", "písmeno A", "áčko", "A-čko", "písmeno a"],
        hints: [
          "Pozri sa na dve nohy pylónu: kde sa stretávajú?",
          "Je to prvé písmeno abecedy.",
          "Odpoveď: A (áčko).",
        ],
        wrongText: "Pozri sa na tvar pylónu ešte raz.",
      },
      // Mini hra „Napni laná“: po vyriešení úlohy, pred Históriou miesta.
      // Preskočenie s pokutou, pre čítačku bez pokuty. Bez číslice a predmetu.
      // Laná od brehu k pylónu; mená pre čítačku bez čísel. Napnutie je
      // cyklické (hra sa nezasekne), riešenie overuje test kap2s4.
      minigame: {
        id: "kap2-most-lana",
        eyebrow: "Most SNP",
        title: "Napni laná",
        doneFlagId: "kap2_most_lana_napnute",
        spec: {
          type: "bridgeCables",
          intro: "Mostovka sa prehýba. Napni laná tak, aby ležala rovno.",
          hints: [
            "Každé lano nadvihne svoje miesto a trochu aj susedné.",
            "Začni od lana najďalej od pylónu.",
            "Po „Znova“ ťukni: na lano pri brehu dvakrát, na lano bližšie k brehu raz, na stredné lano raz, na lano bližšie k pylónu dvakrát a na lano pri pylóne raz.",
          ],
          accessibleFreeSkip: true,
          cableNames: [
            "Lano pri brehu",
            "Lano bližšie k brehu",
            "Stredné lano",
            "Lano bližšie k pylónu",
            "Lano pri pylóne",
          ],
          solution: [2, 1, 1, 2, 1],
          tensionSteps: 4,
          boardLabel:
            "Schéma mosta: pylón s UFO stojí vpravo, laná vedú šikmo k mostovke. Pod každým lanom je úsek mostovky s kontrolkou.",
          stateLabels: { level: "rovno", sag: "prehnuté", tight: "príliš napnuté" },
          resetLabel: "Znova",
          solvedText: "Most je vyvážený.",
          continueLabel: "Pokračovať",
          skipText: "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov.",
        },
      },
      history: {
        id: "kap2-most-historia",
        title: "História miesta",
        shortText: "",
        fullText:
          "Most Slovenského národného povstania postavili v rokoch 1967 až 1972 a otvorili ho 26. augusta 1972. Je dlhý 430,8 metra a visí na jedinom pylóne vysokom 84,6 metra, ktorý stojí na dvoch šikmých nohách. V koryte Dunaja nestojí žiadna podpera. Navrhli ho architekti Jozef Lacko, Ladislav Kušnír a Ivan Slameň a statik Arpád Tesár. Do roku 2012 sa volal Nový most.",
      },
      // Lanovka (iný mechanizmus ako minca pri doske II): v Histórii sa most
      // postupne rozsvieti (lampy od nás k pylónu, laná, UFO) a z UFO sa sama
      // spustí po lane mosadzná kapsula; západka ju otvorí a v nej leží Tieňová
      // doska III. Bez kľúča, bodov, chýb a pokuty; doska príde iba raz, keď
      // kapsula dorazí (príznak, udalosť keyUsed).
      keyRitual: {
        kind: "cableCar",
        rewardItemId: "tienova-doska-3",
        doneFlagId: "kap2_most_lanovka_otvorena",
        prompt: "Na moste sa rozsvecujú svetlá. Ťuknutím na obrázok to zrýchliš.",
        buttonLabel: "Otvoriť kapsulu",
        playingText: "Z UFO sa po lane spúšťa mosadzná kapsula. Ťuknutím na obrázok to zrýchliš.",
        latchText: "Kapsula dorazila. Ťukni na západku a otvor ju.",
        latchLabel: "Otvoriť kapsulu",
        openingText: "Západka cvakla a kapsula sa otvára.",
        accessibleLabel: "Otvoriť kapsulu",
        skipLabel: "Zrýchliť na koniec",
      },
      events: [
        {
          trigger: "keyUsed",
          actions: [
            {
              type: "addInventoryItem",
              item: {
                id: "tienova-doska-3",
                title: "Tieňová doska III",
                icon: "▣",
                description: "Tretia doska. Výrez ukazuje most zavesený na pylóne.",
                view: {
                  art: "shadowPlate",
                  numeral: "III",
                  cutout: "bridge",
                  alt: "Mosadzná tieňová doska so siluetou mosta s pylónom a UFO vo výreze",
                },
              },
            },
          ],
        },
      ],
      itemNotices: [
        {
          itemId: "tienova-doska-3",
          text: "Pribudlo do Inventára: Tieňová doska III",
        },
      ],
      solvedImage: {
        art: "bridge",
        alt: "Most SNP s pylónom a UFO nad Dunajom",
      },
      nextReflection: "",
    },

    /*
     * Scéna 5 (27. 12. 2026): Sad Janka Kráľa. Karta miesta (cesta z mosta,
     * mapa iba na vstup do parku, bez popisov kruhov), pátračova poznámka,
     * úloha o znamení na kamennej guli (odpovede iba ako hash, nápovedy ani
     * texty ju neprezradia), mini hra „Hviezdna mapa“ (bez číslice) a pečať:
     * vosk na starom liste, pečatidlo a otlačok s číslicou. Bronzová pečať a
     * otlačok pribudnú na konci predstavenia (udalosť keyUsed), aj po
     * preskočení mini hry.
     */
    {
      id: "sad-janka-krala",
      location: "Sad Janka Kráľa",
      mapPoint: null,
      title: "Sad Janka Kráľa",
      cinematicText:
        "Nie každá stopa je napísaná. Niektoré sú vytesané do kameňa. Dvanásť kruhov, dvanásť znamení. Postav sa k najbližšiemu a pozeraj sa pozorne.",
      voiceLine: "",
      arrival: {
        cardTitle: "Ďalšie miesto",
        name: "Sad Janka Kráľa",
        note: "Prejdi cez Most SNP pešo na druhý breh. Z konca mosta choď chodníkom okolo bistra, asi 250 metrov, približne štyri minúty. Hľadaj kruh s lavičkou a kamennou guľou v strede. Kruh stojí po pravej strane chodníka. Spočiatku ho zakrýva biely betónový múr, prejdi k jeho otvoru.",
        arriveLabel: "Som pri kruhu",
        seenFlagId: "kap2_sad_prichod",
        mapsLabel: "Otvoriť v mapách",
        // Iba vstup do parku pri konci mosta (OpenStreetMap, priblíženie 16):
        // pri hľadanom kruhu by mapa ukázala popis, ktorý prezrádza odpoveď.
        mapsUrl: "https://www.openstreetmap.org/?mlat=48.13615&mlon=17.10487#map=16/48.13615/17.10487",
      },
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_sad_poznamka_precitana",
      },
      investigation: {
        objective:
          "Postav sa pri vstupe do kruhu a pozri sa na šikmú plochu kamennej gule. Ktoré znamenie zverokruhu je na nej vytesané?",
        observationType: "observation",
      },
      puzzle: {
        id: "kap2-sad-gula",
        question:
          "Postav sa pri vstupe do kruhu a pozri sa na šikmú plochu kamennej gule. Ktoré znamenie zverokruhu je na nej vytesané?",
        // Odpovede iba ako SHA-256 (getPuzzleAnswerHash): bez veľkých písmen,
        // diakritiky a medzier, bez preklepov. Samotné odpovede tu nie sú.
        acceptedAnswers: [],
        acceptedAnswerHashes: [
          "523b716a905fc95a9169d34282da449cf1e097f24ef01ae33872418d9c5c996b",
          "30c0a1f32e9132a818aa705be58a6063abeee5cb9c1451857c2a6965bbc8006f",
          "d9c17f5c000ba507f932b5b60cb9211a3034a1337b7eb6f12f78ccf23f715827",
        ],
        hints: [
          "Nepozeraj sa na celú guľu, len na šikmú plochu navrchu. Všimni si jej vlnitý okraj.",
          "Zverokruh má dvanásť znamení. Toto je zviera, nie ľudská postava ani predmet.",
          "Vlnitý okraj okolo tváre je hriva. Ktoré znamenie zverokruhu má hrivu?",
        ],
        wrongText: "Pozri sa na guľu ešte raz, na jej šikmú plochu.",
      },
      // Mini hra „Hviezdna mapa“: po vyriešení úlohy, pred Históriou miesta.
      // Preskočenie s pokutou, pre čítačku bez pokuty. Bez číslice a predmetu.
      // Klamlivé hviezdy sú od každej úsečky ďaleko (test kap2s5).
      minigame: {
        id: "kap2-sad-hviezdy",
        eyebrow: "Sad Janka Kráľa",
        title: "Hviezdna mapa",
        doneFlagId: "kap2_sad_mapa_hotova",
        spec: {
          type: "starMap",
          intro:
            "Na nočnej oblohe sa skrýva súhvezdie. Ťukni na dve hviezdy a spoj ich podľa pátračovho náčrtu v rohu.",
          hints: [
            "Pozri sa na náčrt v rohu a sleduj, ktoré body spája čiara.",
            "Začni najjasnejšou hviezdou, tou, ktorá pulzuje.",
            "Náčrt je otočený. Porovnávaj uhly medzi čiarami, nie polohu bodov.",
          ],
          accessibleFreeSkip: true,
          stars: [
            { x: 70, y: 84 },
            { x: 72, y: 66 },
            { x: 66, y: 50 },
            { x: 60, y: 36 },
            { x: 50, y: 26 },
            { x: 40, y: 28 },
            { x: 38, y: 52 },
            { x: 36, y: 68 },
            { x: 12, y: 56 },
          ],
          decoys: [
            { x: 84, y: 22 },
            { x: 24, y: 38 },
            { x: 54, y: 62 },
            { x: 86, y: 90 },
          ],
          edges: [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
            [4, 5],
            [2, 6],
            [6, 8],
            [8, 7],
            [6, 7],
            [7, 0],
          ],
          sketchRotation: 25,
          seed: 1775,
          boardLabel:
            "Nočná obloha s hviezdami. V ľavom hornom rohu je pátračov náčrt, ako sa hviezdy spájajú.",
          sketchLabel: "Hviezdy na oblohe",
          progressText: "Spojené: {spojene} z {spolu} úsečiek",
          selectedText: "Vybraná. Ťukni na druhú hviezdu.",
          wrongText: "Tieto hviezdy náčrt nespája.",
          repeatText: "Táto čiara už svieti.",
          solvedText: "Hviezdna mapa je hotová.",
          skipText: "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov.",
        },
      },
      history: {
        id: "kap2-sad-historia",
        title: "História miesta",
        shortText: "",
        // Overené v katalógu Umenie mesta Bratislavy (27. 12. 2026).
        fullText:
          "Dvanásť rovnako tvarovaných gúľ so znameniami zverokruhu vytvoril v rokoch 1977 až 1981 sochár Rastislav Miklánek. Sú z červeného andezitu a podľa pôvodného zámeru mali symbolizovať jednotlivé mesiace roka. Park, v ktorom stoja, vznikol v rokoch 1774 až 1776 a je najstarším verejným parkom v strednej Európe.",
      },
      // Pečať (samo, bez tlačidla): tma, starý list, liaty vosk, pečatidlo sa
      // pritlačí a zdvihne, v otlačku sa zjaví znak a v kartuši číslica.
      // Bez kľúča, bodov, chýb a pokuty; predmety prídu iba raz na konci
      // predstavenia (príznak, udalosť keyUsed), aj po preskočení mini hry.
      keyRitual: {
        kind: "seal",
        rewardItemId: "otlacok-pecate",
        doneFlagId: "kap2_sad_pecat_otlacena",
        prompt: "Na starom liste sa chystá pečať. Ťuknutím na obrázok to zrýchliš.",
        buttonLabel: "Ukázať otlačok pečate",
        playingText: "Na starom liste sa chystá pečať. Ťuknutím na obrázok to zrýchliš.",
        accessibleLabel: "Ukázať otlačok pečate",
        skipLabel: "Zrýchliť na koniec",
        revealText: "V kartuši otlačku sa objavila číslica {cislica}.",
      },
      events: [
        {
          trigger: "keyUsed",
          actions: [
            {
              type: "addInventoryItem",
              item: {
                id: "bronzova-pecat",
                title: "Bronzová pečať",
                icon: "🔏",
                description: "Pečať nesie znak, ktorý sa odhalí až v otlačku.",
                view: {
                  art: "sealStamp",
                  alt: "Bronzové pečatidlo s drevenou rukoväťou",
                },
              },
            },
            {
              type: "addInventoryItem",
              item: {
                id: "otlacok-pecate",
                title: "Otlačok pečate",
                icon: "🔴",
                description: "Červený vosk s otlačkom bronzovej pečate.",
                view: {
                  art: "sealImprint",
                  alt: "Červený vosk s otlačkom pečate.",
                  digitText: "V kartuši otlačku je číslica {cislica}.",
                  hint: "V otlačku je ukrytá číslica. Prezri ho pozorne.",
                },
                secretCode: "8",
              },
            },
          ],
        },
      ],
      itemNotices: [
        {
          itemId: "bronzova-pecat",
          text: "Pribudlo do Inventára: Bronzová pečať",
        },
        {
          itemId: "otlacok-pecate",
          text: "Pribudlo do Inventára: Otlačok pečate",
        },
      ],
      solvedImage: {
        art: "seal",
        alt: "Starý list s červenou voskovou pečaťou",
      },
      nextReflection: "",
    },

    /*
     * Scéna 6 (28. 12. 2026): Gotická veža v Sade Janka Kráľa. Karta miesta
     * (špendlík priamo na vežu, OpenStreetMap, priblíženie 18; mapa počet
     * oblúkov neukazuje), pátračova poznámka, úloha (odpovede iba ako hash,
     * číslo odpovede nie je v textoch pred vyriešením), mini hra „Kružba“
     * (bez číslice) a lúč: svetlo prejde oknom, na stene svetlý štvorlístok,
     * zo škáry sa vysunie Tieňová doska IV. Doska sa zapíše hneď na začiatku
     * Histórie (udalosť keyUsed, raz), aj po preskočení mini hry.
     */
    {
      id: "goticka-veza",
      location: "Gotická veža",
      mapPoint: null,
      title: "Gotická veža",
      cinematicText:
        "Táto veža nestála vždy tu. Kedysi sa týčila nad strechami Starého Mesta. Obíď ju dookola a pozeraj sa pozorne.",
      voiceLine: "",
      arrival: {
        cardTitle: "Ďalšie miesto",
        name: "Gotická veža",
        note: "Z kruhu pokračuj parkom, asi päťsto metrov, približne sedem minút. Hľadaj kamennú vežu s ostrými oblúkmi. Je otvorená, môžeš sa postaviť pod ňu.",
        arriveLabel: "Som pri veži",
        seenFlagId: "kap2_veza_prichod",
        mapsLabel: "Otvoriť v mapách",
        // Špendlík priamo na veži (stred obrysu v OpenStreetMap, priblíženie 18).
        // Mapa ukazuje obrys ako kruh a názov veže, počet oblúkov neprezradí.
        mapsUrl: "https://www.openstreetmap.org/?mlat=48.134036&mlon=17.113943#map=18/48.134036/17.113943",
      },
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_veza_poznamka_precitana",
      },
      investigation: {
        objective: "Obíď vežu dookola a spočítaj oblúkové otvory v jej spodnej časti. Koľko ich je?",
        observationType: "counting",
      },
      puzzle: {
        id: "kap2-veza-obluky",
        question: "Obíď vežu dookola a spočítaj oblúkové otvory v jej spodnej časti. Koľko ich je?",
        // Odpovede iba ako SHA-256 (getPuzzleAnswerHash): číslom aj slovom, bez
        // diakritiky a medzier, bez preklepov. Samotné odpovede tu nie sú.
        acceptedAnswers: [],
        acceptedAnswerHashes: [
          "46e6a090c420bd0d16c6ad1402a70f1628891c470b82abeb964e6506d4dd4860",
          "36624b331cc2cf60bc3eaef01ff0c0848b165f2e34a526637ab96d9fb9058e3a",
        ],
        hints: [
          "Obíď vežu a pozeraj sa na jej spodnú časť.",
          "Počítaj oblúky, ktoré siahajú až k zemi, nie štíty nad nimi.",
          "Oblúky sú rovnaké a rozmiestnené rovnomerne. Začni pri jednom a počítaj, kým sa k nemu nevrátiš.",
        ],
        wrongText: "Obíď vežu ešte raz a počítaj pozorne.",
      },
      // Mini hra „Kružba“: po vyriešení úlohy, pred Históriou miesta.
      // Preskočenie s pokutou, pre čítačku bez pokuty. Bez číslice a predmetu.
      // Ťuknutie otočí prstenec aj najbližší vnútornejší (vnútorný sám); každý
      // stav sa dá vyriešiť a štart je 8 ťahov od riešenia (test kap2s6).
      minigame: {
        id: "kap2-veza-kruzba",
        eyebrow: "Gotická veža",
        title: "Kružba",
        doneFlagId: "kap2_veza_kruzba_zarovnana",
        spec: {
          type: "tracery",
          intro:
            "Kruhové okno veže má tri kamenné prstence. Otáčaj ich ťuknutím, kým nebude hlavný výrez každého prstenca pod značkou lúča hore.",
          hints: [
            "Všimni si, že otočenie jedného prstenca pohne aj ďalším.",
            "Sleduj značku hore: výrez musí byť pod ňou na každom prstenci.",
            "Ak sa zasekneš, vráť jeden krok a skús iný prstenec.",
          ],
          accessibleFreeSkip: true,
          steps: 6,
          start: [3, 1, 1],
          boardLabel:
            "Kruhové gotické okno s kamennými prstencami. Na každom prstenci sú výrezy v tvare štvorlístka, hlavný výrez má zlatý krúžok a bodku. Hore je pevná značka lúča.",
          ringText: "Prstenec {prstenec}, poloha {poloha} z {polohy}, {stav}",
          stateLabels: { aligned: "výrez je pod značkou", notAligned: "výrez nie je pod značkou" },
          progressText: "Zarovnané: {zarovnane} z {spolu} prstencov",
          undoLabel: "Späť o krok",
          solvedText: "Kružba je zarovnaná.",
          skipText: "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov.",
        },
      },
      history: {
        id: "kap2-veza-historia",
        title: "História miesta",
        shortText: "",
        // Overené údaje od Miloša (28. 12. 2026), bez roku presunu.
        fullText:
          "Horná časť tejto veže kedysi patrila veži Františkánskeho kostola v centre mesta. Keď zemetrasenie narušilo jej statiku, v kostole ju nahradila novogotická časť, vysvätená 16. mája 1897. Pôvodnú gotickú časť postavili v tomto parku ako záhradný altánok.",
      },
      // Lúč (samo, bez tlačidla): tma, okno so zarovnanými prstencami, lúč
      // prejde oknom, na stene svetlý štvorlístok, pod ním sa otvorí škára a
      // vysunie sa doska IV, pomalé priblíženie. Bez kľúča, bodov, chýb a
      // pokuty; doska príde hneď na začiatku Histórie (príznak, udalosť keyUsed).
      keyRitual: {
        kind: "beam",
        rewardItemId: "tienova-doska-4",
        doneFlagId: "kap2_veza_doska_vysunuta",
        prompt: "Oknom veže preniká lúč svetla. Ťuknutím na obrázok to zrýchliš.",
        buttonLabel: "Ukázať dosku",
        playingText: "Oknom veže preniká lúč svetla. Ťuknutím na obrázok to zrýchliš.",
        accessibleLabel: "Ukázať dosku",
        skipLabel: "Zrýchliť na koniec",
      },
      events: [
        {
          trigger: "keyUsed",
          actions: [
            {
              type: "addInventoryItem",
              item: {
                id: "tienova-doska-4",
                title: "Tieňová doska IV",
                icon: "▣",
                description: "Štvrtá doska. Výrez ukazuje kamennú vežu s ostrými oblúkmi.",
                view: {
                  art: "shadowPlate",
                  numeral: "IV",
                  cutout: "tower",
                  alt: "Mosadzná tieňová doska so siluetou kamennej veže s ostrými oblúkmi vo výreze",
                },
              },
            },
          ],
        },
      ],
      itemNotices: [
        {
          itemId: "tienova-doska-4",
          text: "Pribudlo do Inventára: Tieňová doska IV",
        },
      ],
      solvedImage: {
        art: "tower",
        alt: "Kamenná stena s kruhovým gotickým oknom. Lúč svetla dopadá na stenu ako svetlý štvorlístok a pod ním sa zo škáry vysúva doska.",
      },
      nextReflection: "",
    },

    /*
     * Scéna 7 (28. 12. 2026): Starý most. Karta miesta (špendlík na plošine s
     * lavičkami na pravej strane mosta pri ceste od parku, OpenStreetMap,
     * priblíženie 18), pátračova poznámka, úloha o tvare druhého mosta (odpoveď
     * iba ako hash) s políčkom „Je hmla a most nevidím“ (kresba mosta až po
     * zaškrtnutí, nápovedy počas zaškrtnutia zadarmo), mini hra „Pixelový znak“
     * (bez číslice) a znak na moste: políčka sa rozsvietia na oceľovej výplni a
     * symbol sa vtlačí do Zápisníka symbolov. Symbol sa zapíše na začiatku
     * predstavenia (príznak obradu, raz), aj po preskočení mini hry. Bez dosky.
     */
    {
      id: "stary-most",
      location: "Starý most",
      mapPoint: null,
      title: "Starý most",
      cinematicText:
        "Tento most sa volá Starý, ale starý nie je. Pozri sa na druhý most, ktorý z tejto plošiny vidíš. Jeho tvar ti ukáže písmeno.",
      voiceLine: "",
      arrival: {
        cardTitle: "Ďalšie miesto",
        name: "Starý most",
        note: "Od gotickej veže choď k mostu, ktorý sa volá Starý, hoci je nový. Je to asi sedemsto metrov, približne deväť minút. Na most vstúp od parku a drž sa jeho pravej strany. V strede mosta nájdeš plošinu s lavičkami, tam sa zastav.",
        safetyNote: "Drž sa chodníka, električky a bicykle idú vedľa.",
        arriveLabel: "Som na moste",
        seenFlagId: "kap2_stary_most_prichod",
        mapsLabel: "Otvoriť v mapách",
        // Špendlík na plošine s lavičkami na pravej strane mosta pri ceste od
        // parku (nad pilierom bližšie k parku), priblíženie 18. Miloš potvrdil.
        mapsUrl: "https://www.openstreetmap.org/?mlat=48.137550&mlon=17.117330#map=18/48.137550/17.117330",
      },
      opening: {
        eyebrow: "Pátračova poznámka",
        continueLabel: "Pokračovať",
        seenFlagId: "kap2_stary_most_poznamka_precitana",
      },
      investigation: {
        objective: "Pozri sa na most s bielym oblúkom. Ktoré písmeno by si videl, keby si ho položil na bok?",
        observationType: "architecture",
      },
      puzzle: {
        id: "kap2-stary-most-tvar",
        question: "Pozri sa na most s bielym oblúkom. Ktoré písmeno by si videl, keby si ho položil na bok?",
        // Odpoveď iba ako SHA-256 (getPuzzleAnswerHash); veľké a malé písmeno
        // majú po úprave textu rovnaký odtlačok. Samotná odpoveď tu nie je.
        acceptedAnswers: [],
        acceptedAnswerHashes: [
          "9854461bf1d6c66a1c6d26ac75f9ae0a361f8d74422360874ae0bbc481ee50d6",
        ],
        hints: [
          "Ak z plošiny vidíš most s UFO, si na zlej strane mosta. Vráť sa ku vstupu a vyber druhý chodník.",
          "Pozri sa na oblúk a na rovnú čiaru, na ktorej stojí. Otoč si ten tvar v hlave tak, aby rovná čiara stála zvislo.",
          "Je to prvé písmeno mena rieky pod mostom.",
        ],
        wrongText: "Pozri sa na tvar mosta ešte raz.",
        // Hmla: kresba mosta (docs/nahlady/apollo-silueta.svg, bez C2PA) sa
        // načíta až po zaškrtnutí; nápovedy počas zaškrtnutia sú zadarmo.
        fogOption: {
          flagId: "kap2_stary_most_hmla",
          label: "Je hmla a most nevidím",
          description: "Ukáže kresbu mosta. Nápovedy budú bez odpočtu bodov.",
          freeHintsText: "Nápovedy sú teraz zadarmo.",
          imageSrc: "/images/chapter-two/most-v-hmle.svg",
          imageAlt: "Bočný pohľad na most s bielym oblúkom nad zelenou dráhou",
          imageWidth: 600,
          imageHeight: 260,
        },
      },
      // Mini hra „Pixelový znak“: po vyriešení úlohy, pred Históriou miesta.
      // Preskočenie s pokutou, pre čítačku bez pokuty. Bez číslice a predmetu.
      // Riešenie je jediné a znak netvorí písmeno (test kap2s7).
      minigame: {
        id: "kap2-stary-most-znak",
        eyebrow: "Starý most",
        title: "Pixelový znak",
        doneFlagId: "kap2_stary_most_znak_hotovy",
        spec: {
          type: "nonogram",
          intro:
            "Na oceľovej výplni mosta sa skrýva pixelový znak. Vyfarbi políčka podľa čísel pri riadkoch a stĺpcoch, potom ťukni na „Skontrolovať“.",
          hints: [
            "Čísla pri riadku ukazujú, koľko políčok za sebou treba vyfarbiť.",
            "Začni riadkom alebo stĺpcom, kde číslo vyplní celú šírku.",
            "Políčka, ktoré určite zostanú prázdne, označ krížikom.",
          ],
          accessibleFreeSkip: true,
          solution: [
            "#...#.#",
            "#######",
            ".......",
            "#.#.#.#",
            ".......",
            "#.#.#.#",
          ],
          boardLabel: "Mriežka pixelového znaku, 7 stĺpcov a 6 riadkov.",
          cellText: "Riadok {riadok}, stĺpec {stlpec}, {stav}",
          stateLabels: { empty: "prázdne", filled: "vyfarbené", cross: "krížik" },
          rowClueText: "Riadok {riadok}: {cisla}",
          colClueText: "Stĺpec {stlpec}: {cisla}",
          emptyClueText: "prázdny",
          modeLabel: "Čo urobí ťuknutie",
          fillLabel: "Vyfarbiť",
          crossLabel: "Krížik",
          checkLabel: "Skontrolovať",
          wrongText: "Ešte to nesedí. Porovnaj čísla pri riadkoch a stĺpcoch.",
          resetLabel: "Začať odznova",
          resetDoneText: "Mriežka je vymazaná",
          solvedText: "Znak je hotový.",
          skipText: "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov.",
        },
      },
      history: {
        id: "kap2-stary-most-historia",
        title: "História miesta",
        shortText: "",
        // Text z karty scény (Miloš), bez roku otvorenia obnoveného mosta.
        fullText:
          "Na tomto mieste stál prvý stály most cez Dunaj v Bratislave. Vojna ho zničila a nový, pôvodne len dočasný, postavili do pol roka. Stál až do roku 2013. Dnešný most pre električky, cyklistov a chodcov má zelenú farbu, ktorú si vybrali Bratislavčania v internetovej ankete.",
      },
      // Znak na moste (samo, bez tlačidla): políčka sa rozsvietia na oceľovej
      // výplni a symbol sa vtlačí do Zápisníka. Bez kľúča, bodov, predmetu a
      // číslice; symbol sa zapíše hneď na začiatku Histórie (príznak, raz).
      keyRitual: {
        kind: "pixelSign",
        doneFlagId: "kap2_stary_most_znak_vtlaceny",
        prompt: "Znak sa na moste rozsvecuje. Ťuknutím na obrázok to zrýchliš.",
        buttonLabel: "Ukázať znak",
        playingText: "Znak sa na moste rozsvecuje. Ťuknutím na obrázok to zrýchliš.",
        accessibleLabel: "Ukázať znak",
        skipLabel: "Zrýchliť na koniec",
      },
      symbolReward: {
        id: "pixelovy-znak-mosta",
        title: "Pixelový znak mosta",
        art: "pixelSign",
        alt: "Pixelový znak mosta",
        notice: "Do Zápisníka symbolov pribudol symbol: Pixelový znak mosta",
        awardFlagId: "kap2_stary_most_znak_vtlaceny",
      },
      solvedImage: {
        art: "pixelSign",
        alt: "Zelená oceľová konštrukcia mosta s kosoštvorcovou výplňou. Políčka pixelového znaku sa na nej rozsvietia a znak sa vtlačí do Zápisníka symbolov.",
      },
      nextReflection: "",
    },
  ],

  // Scéna 8 ešte nie je: po scéne 7 tichá dočasná karta (bez názvu miesta).
  upcoming: {
    title: "Ďalšie miesto: pripravujeme",
    backLabel: "Späť do menu",
  },

  // Rovnaké nápisy navigácie ako v kapitole I.
  guidance: chapterOne.guidance,
};
