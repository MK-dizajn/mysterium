import type { Scene } from "../../types/game";

export const mirbachovPalacScene: Scene = {
  id: "mirbachov-palac",
  location: "Mirbachov palác",
  // Súradnice odmeral Miloš v Google Maps 21. 11. 2026 (docs/SUPIS-MIEST.md).
  mapPoint: { lat: 48.1448137, lng: 17.1078713 },
  title: "5. Znak posledných pánov",

  cinematicText:
  "Z Ventúrskej prichádzaš na Františkánske námestie. Oproti kostolu stojí bohato zdobený Mirbachov palác. Si na správnom mieste. Pátrač však nehľadá jeho najvýraznejšiu ozdobu, ale znak človeka, ktorého rod tu zanechal svoju stopu.",
  cinematicAudioSrc: "/audio/hlas-033-rozpravac.mp3",

  voiceLine:
    "Majitelia prichádzajú a odchádzajú. Ich mená vyblednú, no znaky zostávajú nad hlavami tých, ktorí sa nikdy nepozrú nahor. Nájdi symbol ukrytý pod korunou.",
  voiceLineAudioSrc: "/audio/hlas-034-patrac.mp3",

  investigation: {
    objective:
      "Postav sa pred hlavné priečelie Mirbachovho paláca a prezri jeho hornú strednú časť. Nad oknami hľadaj výzdobu zakončenú korunou.",
    detectiveHint:
      "Pátrač nehľadá sochu ani letopočet. Hľadá znak, ktorým šľachtický rod označoval svoj majetok a pôvod.",
    observationType: "symbol",
  },

  puzzle: {
    id: "puzzle-mirbachov-palac",
    answerLabel: "Zadaj, čo sa nachádza pod korunou.",
    question:
      "Aký druh rodového znaku sa nachádza v hornej strednej časti fasády pod grófskou korunou?",
    acceptedAnswers: [
      "erb",
      "rodovy erb",
      "rodový erb",
      "slachticky erb",
      "šľachtický erb",
      "znak",
      "rodovy znak",
      "rodový znak",
    ],
    hints: [
      // Medailóny overil Miloš podľa fotky (21. 11. 2026).
      "Je to veľký kamenný ornament s dvoma farebnými medailónmi. Patrí grófom Nyáryovcom, nie Mirbachovi, podľa ktorého sa palác volá.",
      "Svoj vlastný mal každý šľachtický rod. Odpoveď má tri písmená.",
      "Správna odpoveď je erb.",
    ],
  },

  history: {
    id: "history-mirbachov-palac",
    title: "Palác, ktorý sa stal galériou",
    shortText:
      "Rodový erb na fasáde patril Nyáryovcom, predposledným súkromným majiteľom paláca.",
    fullText:
      "Mirbachov palác vznikol v rokoch 1768 až 1770 ako honosné mestské sídlo. Jeho hornú strednú časť zdobí rodový erb Nyáryovcov pod grófskou korunou. Predposledným majiteľom bol gróf Koloman Nyáry. Posledný majiteľ, Emil Mirbach, si uvedomoval historickú aj umeleckú hodnotu paláca. Budova neskôr prešla do vlastníctva mesta a od roku 1975 slúži ako Galéria mesta Bratislavy.",
  },

  artifact: {
    id: "artifact-mirbachov-palac",
    title: "Mirbachov palác",
    icon: "🎨",
    shortFact:
      "Na fasáde paláca zostal rodový erb jeho predposledných majiteľov.",
    fullText:
      "Mirbachov palác je jedným z najzachovalejších rokokových palácov starého Prešporka. Jeho fasáda spája prísnu symetriu s bohatou ornamentálnou výzdobou. Rodový erb nad priečelím pripomína Nyáryovcov, hoci palác dnes nesie meno až svojho posledného súkromného majiteľa Emila Mirbacha.",
  },

  nextReflection:
    "Rodový erb pripomenul, že mená majiteľov sa môžu stratiť, no ich znaky zostávajú.",

  route:
    "Z Františkánskeho námestia pokračuj krátkou cestou na Hlavné námestie. Zastav sa pred vežou Starej radnice.",

  events: [
    {
      trigger: "puzzleSolved",
      conditions: [
        {
          type: "flag",
          id: "mirbachov_palac_solved",
          value: false,
        },
      ],
      actions: [
        {
          type: "setFlag",
          flagId: "mirbachov_palac_solved",
        },
        {
          type: "addInventoryItem",
          item: {
            id: "evidence-nyary-crest-seal",
            title: "Kus mapy: námestie",
            icon: "🗺️",
            description:
              "Útržok starej mapy s pôdorysom námestia pri Mirbachovom paláci. Niekto ho starostlivo zložil a uschoval medzi pátračove poznámky.",
            evidenceKind: "document",
            secretCode: "0",
            clue: "Hlavné námestie je blízko. Choď k veži, z ktorej sa mesto kedysi spravovalo samo.",
            evidenceOrder: 5,
            actId: "act-2",
            inspect: {
              kind: "hotspot",
              art: "squareMap",
              intro: "Preskúmaj predmet a objav niečo, čo si nečakal.",
              hint: "Mapy majú dve strany. Hľadaj značku, podľa ktorej sa pátrač orientoval.",
              foundText:
                "Objavil si číslo, ktoré ti na konci pomôže odomknúť tajomstvo.",
              hotspotLabel: "Číslica pri kompase na zadnej strane mapy",
            },
            // Mini hra „Tajný atrament“ (9. 12. 2026): mapu obrátiť a zohriať sviečkou.
            minigame: {
              type: "secretInk",
              intro:
                "Pátrač na zadnú stranu mapy písal neviditeľným atramentom. Obráť mapu a zohrej papier plameňom sviečky.",
              frontLabel:
                "Predná strana mapy s pôdorysom Františkánskeho námestia.",
              flipLabel: "Obrátiť mapu",
              flipHint: "Ťukni a obráť mapu",
              flameHint: "Plameň je nad prstom",
              candleLabel:
                "Zadná strana mapy so sviečkou. Ťahaj sviečku prstom po papieri alebo ju posúvaj šípkami. Kde sa papier zohreje, objaví sa atrament.",
              dragHint: "Ťahaj sviečku prstom po papieri.",
              stageTexts: [
                "Na papieri sa objavila hnedá čiara.",
                "Čiary sa spájajú do vzoru.",
              ],
              hints: [
                "Pátrač písal správy, ktoré oko nevidí. Teplo ich vráti na papier.",
                "Obráť mapu a pomaly veď plameň po prázdnej strane. Keď sa ukáže hnedá čiara, pokračuj po nej.",
                "Čiara vedie k veternej ružici v pravej dolnej štvrtine. Zohrej jej stred.",
              ],
              compartment: {
                openText:
                  "Teplo prebudilo posledné tajomstvo. V strede ružice sa ukázala číslica, ktorú pátrač ukryl.",
                look: { shape: "inkMap", contents: "digit" },
              },
              // Hráč s čítačkou obrazovky kresbu nevidí: môže hru preskočiť bez pokuty.
              accessibleFreeSkip: true,
            },
          },
        },
      ],
    },
  ],

  branches: [
    {
      targetSceneId: "stara-radnica",
      conditions: [
        {
          type: "flag",
          id: "mirbachov_palac_solved",
        },
      ],
    },
  ],
};