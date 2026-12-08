import type { Scene } from "../../types/game";

export const lekarenUSalvatoraScene: Scene = {
  id: "lekaren-u-salvatora",
  location: "Lekáreň U Salvátora",
  // Súradnice odmeral Miloš v Google Maps 21. 11. 2026 (docs/SUPIS-MIEST.md).
  mapPoint: { lat: 48.141446, lng: 17.105571 },
  title: "3. Mysli na koniec",

  // Hlasy #21 a #22: nový text z 8. 12. 2026, nahraté znova v ten istý deň
  // (docs/SUPIS-HLASOV.md). Text sa musí zhodovať s nahrávkou.
  cinematicText:
    "Po Michalskej a Ventúrskej ulici prichádzaš na Panskú ulicu k historickej Lekárni U Salvátora. Si na správnom mieste. Jej priečelie však ukrýva viac než názov. Pátrač tu nehľadal slová, ale tých, ktorí ich nesú.",
  cinematicAudioSrc: "/audio/hlas-021-rozpravac.mp3",

  voiceLine:
    "Liečiteľ musí poznať nielen začiatok svojho rozhodnutia, ale aj jeho následky. Preto počítam. Spočítaj tých, ktorí nesú názov, a vynásob ich tým, čo nesú. Výsledok je koniec rady.",
  voiceLineAudioSrc: "/audio/hlas-022-patrac.mp3",

  // Latinský nápis „Quidquid agis…“ na fasáde v teréne nie je (overenie Miloša
  // 8. 12. 2026). Úloha stojí na anjelikoch pri tabuliach s názvom lekárne nad
  // výkladmi. Počet anjelikov ani počet tabúľ nesmie byť v žiadnom texte hry.
  investigation: {
    objective:
      "Postav sa pred Lekáreň U Salvátora a pozri sa na priečelie nad výkladmi. Pátrač tentoraz nehľadá slová, ale tých, ktorí ich nesú.",
    detectiveHint:
      "Počítaj iba anjelikov, ktorí stoja pri tabuliach s názvom. Malé hlavičky pri vchode do výpočtu nepatria.",
    observationType: "counting",
  },

  puzzle: {
    id: "puzzle-lekaren-salvator",
    answerLabel: "Zadaj výsledok ako číslo.",
    question:
      "Spočítaj všetkých anjelikov, ktorí držia tabule s názvom lekárne, a vynásob ich počet počtom týchto tabúľ. Aký je výsledok?",
    acceptedAnswers: [
      "18",
      "osemnásť",
      "osemnast",
      "výsledok je 18",
      "vysledok je 18",
      "je to 18",
      "výsledok je osemnásť",
      "vysledok je osemnast",
    ],
    hints: [
      "Pozri sa nad výklady, pod okná prvého poschodia. Anjelikovia stoja po stranách tabúľ.",
      "Najprv zisti, koľko je tabúľ a koľko anjelikov stojí pri nich. Potom tieto dve čísla vynásob.",
      "Správna odpoveď je 18.",
    ],
  },

  history: {
    id: "history-lekaren-salvator",
    title: "Lekáreň, ktorú strážia anjelikovia",
    shortText:
      "Názov lekárne na priečelí nesú krídlatí anjelikovia. Budova je z roku 1904, no vzácny mobiliár vo vnútri je omnoho starší.",
    fullText:
      "Dnešná budova Lekárne U Salvátora vznikla v roku 1904 pre lekárnika Rudolfa Adlera. Názov lekárne na jej priečelí držia krídlatí anjelikovia, ktorých si okoloidúci často nevšimnú. Vo vnútri sa nachádza barokový lekárenský mobiliár s viac než 300-ročnou históriou, ktorý sa spája s niekdajšou jezuitskou lekárňou. Pátrač si tu zapísal jedinú radu: Čokoľvek robíš, mysli na koniec.",
  },

  artifact: {
    id: "artifact-lekaren-u-salvatora",
    title: "Lekáreň U Salvátora",
    icon: "⚕️",
    shortFact:
      "Historická lekáreň z roku 1904 ukrýva barokový mobiliár starší než 300 rokov.",
    fullText:
      "Lekáreň U Salvátora patrí medzi najvýraznejšie historické lekárne Bratislavy. Budova pochádza z roku 1904, no jej príbeh siaha omnoho hlbšie. Vzácny barokový mobiliár má viac než 300 rokov. Pátrač si tu zapísal zásadu, ktorá platila pre lekárnikov aj pátračov: konať rozvážne a myslieť na následky.",
  },

  nextReflection:
    "Výsledok z priečelia bol druhou časťou skladačky. Pátrač tým pripomenul, že každé rozhodnutie má svoj dôsledok.",

  // Bez čísla domu – číslo by sa dalo zameniť za stopu alebo číslicu kódu.
  route:
    "Pokračuj po Panskej ulici späť na Ventúrsku. Zastav sa pri budove Academie Istropolitany s pamätnou tabuľou.",

  events: [
    {
      trigger: "puzzleSolved",
      conditions: [
        {
          type: "flag",
          id: "lekaren_solved",
          value: false,
        },
      ],
      actions: [
        {
          type: "setFlag",
          flagId: "lekaren_solved",
        },
        {
          type: "addInventoryItem",
          item: {
            id: "evidence-apothecary-seal",
            title: "Pátračova strana z denníka",
            icon: "📜",
            description:
              "Zažltnutá strana z pátračovho denníka. Pátrač si na ňu nakreslil staré lekárnické váhy a zapísal radu: Čokoľvek robíš, mysli na koniec.",
            evidenceKind: "document",
            secretCode: "1",
            clue: "Vráť sa na ulicu, kde sa v meste prvýkrát učilo ako na univerzite. Hľadaj dom poznania.",
            evidenceOrder: 3,
            actId: "act-1",
            inspect: {
              kind: "hotspot",
              art: "journalPage",
              intro: "Preskúmaj predmet a objav niečo, čo si nečakal.",
              hint: "Aj druhá strana listu môže niečo skrývať. Pozri sa, čo si pátrač poznačil.",
              foundText:
                "Objavil si číslo, ktoré ti na konci pomôže odomknúť tajomstvo.",
              hotspotLabel: "Podčiarknutá číslica v poznámke na zadnej strane listu",
            },
            // Mini hra (M4, rozhodnutie Miloša 8. 12. 2026): lekárnické váhy namiesto šifry.
            // Odmena na tom istom mieste, bez údaja z terénu a bez čísel z úlohy scény.
            // Súčty závaží na pravej miske nikdy nedajú čísla z úlohy (overuje test O18).
            minigame: {
              type: "scales",
              weights: [2, 5, 7, 10],
              rounds: [
                { substance: "Šalvia", mass: 9, solution: [2, 7] },
                { substance: "Harmanček", mass: 12, solution: [5, 7] },
                { substance: "Myrha", mass: 14, solution: [2, 5, 7] },
              ],
              unit: { one: "drachma", few: "drachmy", many: "drachiem" },
              intro:
                "Pátrač si na list nakreslil staré lekárnické váhy a poznamenal si, že posledné vyváženie prezradí, čo ukryl. Na ľavej miske je liečivá látka so známou hmotnosťou. Polož na pravú misku závažia tak, aby sa ramienko vyrovnalo.",
              balancedText: "Váhy sú v rovnováhe.",
              solvedText: "Váhy sú v rovnováhe. Ramienko sa ustálilo.",
              hints: [
                "Závažia patria na prázdnu misku. Ak ramienko klesne na ich stranu, jedno závažie zober späť.",
                "Najťažšie závažie nie je vždy správne. Niekedy látku vyváži až spojenie menších.",
                "Šalvia: 2 a 7. Harmanček: 5 a 7. Myrha: 2, 5 a 7.",
              ],
              compartment: {
                openText:
                  "Ramienko sa ustálilo a pravá miska sa nadvihla. Na jej dne je vyrytá číslica.",
                look: { shape: "scales", contents: "digit" },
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
      targetSceneId: "venturska-brana-spomienok",
      conditions: [
        {
          type: "inventoryItem",
          itemId: "evidence-brass-house-token",
        },
        {
          type: "inventoryItem",
          itemId: "evidence-apothecary-seal",
        },
      ],
    },
  ],
};