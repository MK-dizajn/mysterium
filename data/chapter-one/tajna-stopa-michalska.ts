import type { Scene } from "../../types/game";
import { COUNT_INSPECT_TIMING, OLD_TOWN_TOWERS } from "./item-art";

export const tajnaStopaMichalskaScene: Scene = {
  id: "tajna-stopa-michalska",
  location: "Najužší dom pri Michalskej bráne",
  // Súradnice odmeral Miloš v Google Maps 21. 11. 2026 (docs/SUPIS-MIEST.md).
  mapPoint: { lat: 48.145179, lng: 17.106679 },
  title: "2. Dom, ktorý sa zmestil do medzery",

  cinematicText:
  "Od Michalskej brány stačí urobiť len niekoľko krokov. Medzi okolitými budovami stojí nenápadný dom, ktorý väčšina návštevníkov ani nezaregistruje. Si na správnom mieste. Práve tu sa ukrýva jedna z najnezvyčajnejších stavieb starého Prešporka.",
  cinematicAudioSrc: "/audio/hlas-015-rozpravac.mp3",

  voiceLine:
    "Mesto niekedy ukryje tajomstvo tak, že ho nestavia do tieňa. Nechá ho priamo pred očami — iba mu vezme priestor. Nájdi dom, ktorý sa medzi svojich susedov takmer nezmestil.",
  voiceLineAudioSrc: "/audio/hlas-016-patrac.mp3",

  investigation: {
    objective: `Zostaň pri Michalskej bráne a prezri si domy v jej bezprostrednej blízkosti.

Nájdi fasádu, ktorá je nápadne užšia než všetky ostatné. Keď dom objavíš, prezri si jeho označenie.`,
    detectiveHint:
      "Nehľadaj veľkosťou. Hľadaj miesto, ktoré akoby vzniklo iba preto, že medzi dvoma stavbami zostala úzka medzera.",
    observationType: "architecture",
  },

  puzzle: {
    id: "puzzle-tajna-stopa-michalska",
    answerLabel: "Zapíš orientačné číslo najužšieho domu.",
    acceptedAnswers: ["15", "cislo 15", "číslo 15", "dom 15"],
    hints: [
      "Pozri sa na bránu z Michalskej ulice. Dom stojí na pravej strane, vtesnaný medzi vežu a susednú stavbu.",
      "Celý dom je široký iba asi 1,30 metra. Hľadané číslo je dvojciferné a menšie ako 20.",
      "Správna odpoveď je 15.",
    ],
  },

  history: {
    id: "history-tajna-stopa",
    title: "Dom široký iba približne 1,30 metra",
    shortText:
      "Práve si našiel dom, ktorý väčšina ľudí prehliadne napriek tomu, že stojí priamo pri jednej z najznámejších pamiatok Bratislavy.",
    fullText:
      "Dom číslo 15 pri Michalskej bráne má šírku iba približne 1,30 metra. Vznikol v úzkom priestore medzi Michalskou vežou a susednou stavbou. Uvádza sa ako najužší dom v Bratislave a niekedy dokonca ako jeden z najužších domov v Európe. Je ukážkou toho, ako sa v husto zastavanom stredovekom meste využil prakticky každý dostupný kúsok priestoru.",
  },

  artifact: {
    id: "artifact-najuzsi-dom",
    title: "Najužší dom Bratislavy",
    icon: "🏠",
    shortFact:
      "Dom číslo 15 pri Michalskej bráne má šírku iba približne 1,30 metra.",
    fullText:
      "Nenápadná stavba pri Michalskej bráne pripomína, že najzaujímavejšie mestské objavy nemusia byť najväčšie. Dom sa tiesni v úzkej medzere medzi okolitými stavbami a mnoho návštevníkov si ho napriek jeho výnimočnosti vôbec nevšimne.",
  },

  nextReflection:
    "Číslo bolo iba prvou časťou skladačky. Samo osebe ešte nič neotvára.",

  route:
    "Pokračuj Michalskou ulicou smerom na Ventúrsku a následne na Panskú ulicu. Tvojou ďalšou zastávkou je historická Lekáreň U Salvátora.",

  events: [
    {
      trigger: "puzzleSolved",
      conditions: [
        {
          type: "flag",
          id: "tajna_stopa_solved",
          value: false,
        },
      ],
      actions: [
        {
          type: "setFlag",
          flagId: "tajna_stopa_solved",
        },
        {
          type: "addInventoryItem",
          item: {
            id: "evidence-brass-house-token",
            title: "Kus mapy: staré mesto",
            icon: "🗺️",
            description:
              "Útržok starej mapy Prešporka s hradbami a strechami starého mesta. Jeden úzky dom je na nej starostlivo vyznačený.",
            evidenceKind: "document",
            secretCode: "8",
            clue: "Choď tam, kde sa mesto kedysi liečilo. Nad vchodom dodnes bdie Spasiteľ.",
            inspect: {
              kind: "count",
              art: "oldTownMap",
              intro: "Preskúmaj predmet a objav niečo, čo si nečakal.",
              hint: "Skús ťuknúť na to, čo ťa v meste zaujme.",
              secondHint:
                "Označ každý detail, ktorý vidíš. Keď označíš všetky, objavíš číslo.",
              firstTapText: "Pokračuj. Zdá sa, že tu ešte niečo je.",
              timing: COUNT_INSPECT_TIMING,
              foundText:
                "Objavil si číslo, ktoré ti na konci pomôže odomknúť tajomstvo.",
              hotspotLabel: "Veže na mape starého mesta",
              countPoints: OLD_TOWN_TOWERS,
              countLabel: "Veža",
            },
            // Mini hra (M2): posuvné puzzle 3 × 3 s vlastnou kresbou najužšieho domu.
            minigame: {
              type: "slidingPuzzle",
              art: "narrowHouse",
              size: 3,
              seed: 2026,
              shuffleMoves: 30,
              artLabel:
                "Obraz Michalskej veže s bránou a najužšieho domu, rozstrihaný na osem dielikov.",
              intro:
                "Pátrač rozstrihal obraz najužšieho domu na dieliky. Poskladaj ho a ukáže sa, čo ukryl v jeho múre.",
              solvedText: "Obraz je celý. V múre domu niečo zaškrípalo.",
              hints: [
                "Začni rohom s bránou: vrchol veže patrí do ľavého horného rohu.",
                "Úzky dom patrí do stredného stĺpca, hneď vedľa veže; dlažba je celá v spodnom riadku.",
                "Na dielikoch sa ukážu písmená A až H. Zoraď ich po riadkoch zľava doprava, voľné miesto ostane vpravo dole.",
              ],
              compartment: {
                openText:
                  "Kameň v múre povolil. Vo výklenku leží mosadzný žetón s vyrytou číslicou.",
                look: { shape: "niche", contents: "digit" },
              },
              // Hráč s čítačkou obrazovky obrázok nevidí: môže hru preskočiť bez pokuty.
              accessibleFreeSkip: true,
            },
            evidenceOrder: 2,
            actId: "act-1",
          },
        },
      ],
    },
  ],

  branches: [
    {
      targetSceneId: "lekaren-u-salvatora",
      conditions: [
        {
          type: "flag",
          id: "tajna_stopa_solved",
        },
      ],
    },
  ],
};