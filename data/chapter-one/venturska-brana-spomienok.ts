import type { Scene } from "../../types/game";
import { COUNT_INSPECT_TIMING, EDUCATION_SEAL_RAYS } from "./item-art";

export const venturskaBranaSpomienokScene: Scene = {
  id: "venturska-brana-spomienok",
  location: "Academia Istropolitana",
  // Súradnice odmeral Miloš v Google Maps 21. 11. 2026 (docs/SUPIS-MIEST.md).
  mapPoint: { lat: 48.1423873, lng: 17.1063151 },
  title: "4. Dom, v ktorom sa začalo vzdelanie",

  cinematicText:
  "Z Panskej ulice sa vraciaš na Ventúrsku a po krátkej chôdzi prichádzaš k domu, v ktorom sa pred stáročiami učilo. Si na správnom mieste. Za nenápadnou fasádou sa kedysi stretávali učenci, astronómovia a ľudia, ktorí sa snažili porozumieť svetu.",
  cinematicAudioSrc: "/audio/hlas-027-rozpravac.mp3",

  // Hlas #28 má od 8. 12. 2026 nový text a nahrá sa znova. Kým nová nahrávka
  // nie je, cesta k súboru chýba a tlačidlo „Prečítať nahlas“ sa neukáže.
  voiceLine:
    "Prvý údaj si našiel na dome. Druhý si vypočítal na priečelí lekárne. Teraz hľadaj miesto, kde sa otázky nepovažovali za slabosť, ale za začiatok poznania. Meno muža, ktorý ho založil, otvorí ďalšiu časť denníka.",

  investigation: {
    objective:
        "Na Ventúrskej ulici nájdi budovu Academie Istropolitany a prezri si pamätnú tabuľu na jej fasáde. Hľadaj meno panovníka, ktorý školu založil.",
    detectiveHint:
        "Pátrač nehľadá rok ani názov školy. Potrebuje meno človeka, ktorý dal vzdelaniu v meste nový začiatok.",
    observationType: "inscription",
   },

  puzzle: {
    id: "puzzle-venturska-brana",
    answerLabel: "Zadaj meno panovníka, ktorý školu založil.",
    question:
      "Nájdi na Ventúrskej ulici budovu Academie Istropolitany a pamätnú tabuľu na jej fasáde. Ktorý panovník podľa tabule založil túto školu?",
    acceptedAnswers: [
      "matej korvin",
      "matej korvín",
      "matias korvin",
      "matiáš korvín",
      "korvin",
      "korvín",
      "matej",
    ],
    hints: [
      // Bez roku založenia: rok bude riešením kryptexu (pravidlo v docs/NAVRH-MINIHIER.md).
      "Škola vznikla ako prvá univerzita na území dnešného Slovenska. Na tmavej tabuli hľadaj meno uhorského kráľa.",
      "Odpoveď má dve slová: krstné meno a priezvisko. Priezvisko sa začína písmenom K a má šesť písmen.",
      "Správna odpoveď je Matej Korvín.",
    ],
  },

  history: {
    id: "history-venturska",
    title: "Prvá univerzita na území dnešného Slovenska",
    shortText:
      "Za nenápadnou fasádou na Ventúrskej ulici sídlila Academia Istropolitana.",
    fullText:
      // Bez roku založenia: rok je riešením kryptexu a hráč ho hľadá na tabuli (docs/NAVRH-MINIHIER.md).
      "Academia Istropolitana bola založená v 15. storočí z podnetu uhorského kráľa Mateja Korvína. Považuje sa za prvú univerzitu na území dnešného Slovenska. Pôsobili na nej učenci z viacerých častí Európy a vyučovala sa tu okrem iného matematika, astronómia, medicína a slobodné umenia. Názov Istropolitana vychádza zo slova Istropolis, teda z pomenovania Bratislavy ako mesta na Dunaji.",
  },

  artifact: {
    id: "artifact-academia-istropolitana",
    title: "Academia Istropolitana",
    icon: "🎓",
    shortFact:
      "Prvá univerzita na území dnešného Slovenska bola založená v 15. storočí.",
    fullText:
      "Budova Academie Istropolitany na Ventúrskej ulici je pripomienkou obdobia, keď sa Bratislava stala miestom európskeho vzdelania. Medzi jej učiteľmi boli matematici, astronómovia, lekári a humanisti. Mnoho ľudí prejde popri budove bez toho, aby tušili, že kráčajú okolo jednej z najvýznamnejších kapitol dejín vzdelávania na Slovensku.",
  },

  // Bez „rodovým znakom“ – prezrádzalo odpoveď ďalšej úlohy.
  nextReflection:
    "Meno zakladateľa pridalo do skladačky ďalšiu vrstvu. Pátrač teraz vedie tvoju pozornosť od vzdelania k moci.",

  route:
    "Pokračuj po Ventúrskej smerom na Františkánske námestie. Zastav sa pred Mirbachovým palácom.",

  events: [
    {
      trigger: "puzzleSolved",
      conditions: [
        {
          type: "flag",
          id: "venturska_solved",
          value: false,
        },
      ],
      actions: [
        {
          type: "setFlag",
          flagId: "venturska_solved",
        },
        {
          type: "addInventoryItem",
          item: {
            id: "evidence-academia-seal",
            title: "Pečať vzdelanosti",
            icon: "🏵️",
            description:
              "Bronzová pečať s otvorenou knihou a kráľovskou korunou. Pripomína časy, keď v meste vznikla prvá univerzita.",
            evidenceKind: "object",
            secretCode: "6",
            clue: "Pri františkánoch stojí palác, ktorý nesie meno svojho posledného majiteľa.",
            inspect: {
              kind: "count",
              art: "educationSeal",
              intro: "Preskúmaj predmet a objav niečo, čo si nečakal.",
              hint: "Skús ťuknúť na to, čo žiari okolo koruny.",
              secondHint:
                "Označ každý detail, ktorý vidíš. Keď označíš všetky, objavíš číslo.",
              firstTapText: "Pokračuj. Zdá sa, že tu ešte niečo je.",
              timing: COUNT_INSPECT_TIMING,
              foundText:
                "Objavil si číslo, ktoré ti na konci pomôže odomknúť tajomstvo.",
              hotspotLabel: "Lúče okolo koruny na pečati",
              countPoints: EDUCATION_SEAL_RAYS,
              countLabel: "Lúč",
            },
            // Mini hra (M3): kryptex so 4 krúžkami, otvorí ho rok založenia z pamätnej tabule.
            // Rok je iba na tabuli a v 3. nápovede (pravidlo „hráč sa nezasekne“).
            minigame: {
              type: "cryptex",
              answer: "1465",
              intro:
                "Pátrač ukryl ďalšiu stopu do kryptexu. Otvorí ho iba rok, keď sa v tomto dome začalo s vyučovaním. Nastav ho na krúžkoch a potiahni za konce.",
              submitLabel: "Potiahnuť za konce",
              wrongText: "Kryptex nepovolil. Niektorý krúžok ešte nesedí s tabuľou.",
              solvedText: "Ozvalo sa tiché cvaknutie. Kryptex povoľuje.",
              hints: [
                "Rok je na tmavej kovovej tabuli pri vchode. Hľadaj ho pri slove o založení, nie pri opise stavby.",
                "Na tabuli sú dva časové údaje. Storočie ti nestačí: kryptex chce celý rok so štyrmi číslicami.",
                "Nastav 1 · 4 · 6 · 5 a potiahni za konce.",
              ],
              compartment: {
                openText:
                  "Krúžky zapadli a koncovky povolili. Z valca vykĺzol pergamen s jedinou napísanou číslicou.",
                look: { shape: "cryptex", contents: "digit" },
              },
              // Hráč s čítačkou obrazovky kresbu nevidí: môže hru preskočiť bez pokuty.
              accessibleFreeSkip: true,
            },
            evidenceOrder: 4,
            actId: "act-2",
          },
        },
      ],
    },
  ],

  branches: [
    {
     targetSceneId: "mirbachov-palac",
     conditions: [
         {
         type: "flag",
         id: "venturska_solved",
        },
        ],
    },
    ],

};