import type { Condition } from "../engine/conditions";

export type GameId = string;
export type ChapterId = string;
export type SceneId = string;
export type ActId = string;
export type PuzzleId = string;
export type ArtifactId = string;
export type CodexEntryId = string;

export type Artifact = {
  id: ArtifactId;
  title: string;
  icon: string;
  shortFact: string;
  fullText: string;
};

export type EvidenceKind =
  | "object"
  | "document"
  | "symbol"
  | "fragment";

/**
 * Ako hráč hľadá číslicu na predmete (obrazovka „Prezrieť“, krok B1b-2).
 * Predmet bez inspect má číslicu nájdenú hneď po získaní.
 */
export type ItemInspectArt =
  | "token"
  | "journalPage"
  | "squareMap"
  | "oldTownMap"
  | "educationSeal"
  | "keyTooth";

/** Poloha prvku na počítanie na líci predmetu (0 až 1 zľava a zhora). */
export type InspectCountPoint = {
  x: number;
  y: number;
  /** Názov prvku pre čítačku (napríklad „Okienko“); inak countLabel predmetu. */
  label?: string;
};

/** Kedy sa ukážu nápovedy a „Ukáž číslicu“ (ms od otvorenia alebo poslednej aktivity). */
export type InspectTiming = {
  hintMs: number;
  secondHintMs?: number;
  revealMs: number;
};

/**
 * Prepis nahrávky: všetky slová sa dajú ťuknúť a vyzerajú rovnako. Hráč musí
 * hľadané slovo nájsť sám, nič nie je zvýraznené (pravidlo od 9. 12. 2026).
 */
export type ItemInspectTranscript = {
  before: string;
  /** Hľadané slovo; ťuknutím naň hráč objaví číslicu. Pred nájdením nie je zvýraznené. */
  answerWord: string;
  after: string;
  /** Krátky pokyn pod prepisom (neprezradí slovo). */
  instruction: string;
  /** Oznámenie pre čítačku po nájdení slova (bez číslice). */
  foundAnnouncement: string;
};

export type ItemInspect = {
  /** hotspot = miesto na kreslenom predmete, transcript = slovo v prepise. */
  kind: "hotspot" | "count" | "transcript";
  /** Ktorý kreslený obrázok predmetu sa použije (pri prepise nie je). */
  art?: ItemInspectArt;
  /** Úvodný text – tajomný, neprezrádza, že a kde je niečo ukryté. */
  intro: string;
  /** Jemná nápoveda po asi 20 s nečinnosti. */
  hint: string;
  /** Druhý stupeň nápovedy (napríklad po 40 s). */
  secondHint?: string;
  /** Krátky riadok po prvom ťuknutí na prvok (iba raz). */
  firstTapText?: string;
  /** Vlastné časy nápovedí; bez nich 20 s nápoveda a 40 s „Ukáž číslicu“. */
  timing?: InspectTiming;
  /** Text po objavení číslice. */
  foundText: string;
  /** Popis miesta s číslicou pre čítačku obrazovky (nie je viditeľný). */
  hotspotLabel: string;
  transcript?: ItemInspectTranscript;
  /** Prvky na počítanie (kind "count"); ich počet sa rovná číslici. */
  countPoints?: InspectCountPoint[];
  /** Názov jedného prvku pre čítačku (napríklad „Veža“), bez poradového čísla. */
  countLabel?: string;
  /** Poradie časti zloženého predmetu (zuby kľúča 1 až 3): spoje a obrys celku. */
  artPart?: number;
};

/** Jeden číselník mini hry (napríklad deň, mesiac, rok). */
export type MiniGameDial = {
  /** Názov pre čítačku a popis pod číselníkom („Deň“). */
  label: string;
  /** Hodnoty v poradí otáčania. */
  values: string[];
  /** Správna hodnota (skutočný údaj z miesta). */
  answer: string;
  /** Začiatočná hodnota (inak prvá). */
  start?: string;
};

/**
 * Vzhľad tajnej schránky (jeden diel pre všetky scény a kapitoly).
 * Pečať nesie vlastný znak hry, nikdy znak mesta.
 */
export type CompartmentLook = {
  /**
   * Tvar schránky: truhlička (scéna 9), výklenok v múre (scéna 2), kryptex (scéna 4),
   * lekárnické váhy (scéna 3) alebo zadná strana mapy s tajným atramentom (scéna 5).
   */
  shape?: "casket" | "niche" | "cryptex" | "scales" | "inkMap";
  /** Vosková pečať cez škáru veka, alebo bez pečate (iba zámok). */
  seal?: "wax" | "none";
  /** Čo leží vnútri: zub Zlatého kľúča s vyrytou číslicou, alebo iba číslica. */
  contents?: "keyTooth" | "digit";
  /** Drevo, kov a vosk: dub s mosadzou, alebo železo s čiernym voskom. */
  palette?: "oakBrass" | "ironBlack";
  /** Voliteľné textúry (cesty k obrázkom WebP); bez nich sa drevo a zamat kreslia. */
  textures?: { wood?: string; lining?: string };
};

/**
 * Mini hra, ktorou hráč získa číslicu predmetu (namiesto „Prezrieť“).
 * Číslica ostáva v secretCode predmetu; mini hra rozhoduje iba, kedy sa odhalí.
 */
export type MiniGameSpec = {
  intro: string;
  /** Tri stupne nápovedy: kam sa pozrieť, čo hľadať, takmer riešenie. */
  hints: [string, string, string];
  /** Tajná schránka po vyriešení (text pri otvorení a vzhľad). */
  compartment?: { openText: string; look?: CompartmentLook };
  /** Pre čítačku obrazovky „Preskočiť“ bez pokuty (posuvné puzzle, skladanie). */
  accessibleFreeSkip?: boolean;
  /** „Preskočiť“ bez pokuty pre všetkých (mini hra scény po vyriešení úlohy). */
  freeSkip?: boolean;
} & (
  | {
      type: "dateDials";
      dials: MiniGameDial[];
      submitLabel: string;
      wrongText: string;
    }
  | {
      /** Posuvné puzzle: obrázok rozdelený na size × size dielikov, jedno voľné miesto. */
      type: "slidingPuzzle";
      /** Obrázok skladačky (vlastná kresba v kóde). */
      art: "narrowHouse";
      size: 3;
      /** Zamiešanie: počet ťahov z poskladaného stavu a semienko (vždy rovnaké rozloženie). */
      shuffleMoves: number;
      seed: number;
      /** Popis obrázka pre čítačku obrazovky. */
      artLabel: string;
      /** Text po poskladaní, kým sa otvorí výklenok. */
      solvedText: string;
    }
  | {
      /** Kryptex: valec s krúžkami číslic 0–9, otvorí ho údaj z miesta (rok). */
      type: "cryptex";
      /** Správne číslice zľava doprava (skutočný údaj z miesta), jedna na krúžok. */
      answer: string;
      /** Tlačidlo na otvorenie („Potiahnuť za konce“). */
      submitLabel: string;
      /** Text pri zlom nastavení (neprezradí, ktorý krúžok nesedí). */
      wrongText: string;
      /** Text, keď krúžky zapadnú, kým sa kryptex otvorí. */
      solvedText: string;
    }
  | {
      /**
       * Lekárnické váhy: na ľavej miske látka so známou hmotnosťou, hráč na pravú
       * misku kladie závažia, kým sa ramienko nevyrovná. Kolá idú za sebou, zadania
       * sú vždy rovnaké. Údaj z terénu netreba (odmena na tom istom mieste).
       */
      type: "scales";
      /** Závažia na podnose (každé raz), napríklad 2, 5, 7, 10. */
      weights: number[];
      /** Kolá od ľahkého po ťažšie: látka, jej hmotnosť a riešenie (pre 3. nápovedu a test). */
      rounds: { substance: string; mass: number; solution: number[] }[];
      /** Jednotka v troch tvaroch: 1 drachma, 2 drachmy, 5 drachiem. */
      unit: { one: string; few: string; many: string };
      /** Text, keď sa kolo vyrovná. */
      balancedText: string;
      /** Text po poslednom kole, kým sa miska nadvihne. */
      solvedText: string;
    }
  | {
      /**
       * Tajný atrament: hráč obráti mapu a ťahá sviečku po zadnej strane. Kde sa
       * papier zohreje, objaví sa atrament: čiara → vzor (ružica) → stred s číslicou.
       * Údaj z terénu netreba (odmena na tom istom mieste).
       */
      type: "secretInk";
      /** Popis prednej strany mapy pre čítačku. */
      frontLabel: string;
      /** Tlačidlo na obrátenie mapy. */
      flipLabel: string;
      /** Nápoveda priamo na prednej strane (so šípkou otočenia), čítačka ju oznámi. */
      flipHint: string;
      /** Nápoveda pri prvom dotyku prstom na zadnej strane (3 s). */
      flameHint: string;
      /** Popis zadnej strany a sviečky pre čítačku (ako ju posúvať). */
      candleLabel: string;
      /** Pokyn pod mapou po obrátení. */
      dragHint: string;
      /** Oznámenia, keď sa objaví čiara a keď vzor (bez číslice). */
      stageTexts: [string, string];
    }
  | {
      /**
       * Svetlá na javisku (kapitola II, scéna 1): tmavá silueta priečelia a štítky
       * s časťami budovy. Hráč priradí štítok k pásmu (potiahnutím, alebo ťuknutím
       * na štítok a potom na pásmo); správne pásmo sa rozsvieti. Číslicu nedáva.
       */
      type: "stageLights";
      /** Štítky v poradí, v akom ich hráč vidí; zone = pásmo, kam štítok patrí. */
      labels: { zone: StageLightsZone; text: string }[];
      /** Mená pásiem zhora nadol pre čítačku (neutrálne podľa polohy, bez čísel). */
      zoneNames: [string, string, string, string, string];
      /** Popis kresby pre čítačku. */
      artLabel: string;
      /** Text pri zlom pásme. */
      wrongText: string;
      /** Text po rozsvietení všetkých pásiem. */
      solvedText: string;
      /** Tlačidlo po rozsvietení (pokračuje k úlohe). */
      continueLabel: string;
      /** Text v potvrdení „Preskočiť“ (číslicu táto hra nedáva). */
      skipText: string;
    }
  | {
      /**
       * Oživ fontánu (kapitola II, scéna 2): mriežka s rúrami. Hráč otáča rúry
       * ťuknutím a dielce z lišty kladie do prázdnych polí, kým voda od bazéna
       * (pod mriežkou) nedotečie k výtoku nad mriežkou. Riadky sa rátajú zhora.
       */
      type: "fountainPipes";
      cols: number;
      rows: number;
      /** Pole, do ktorého voda vteká zdola (z bazéna). */
      source: PipeCellPosition;
      /** Pole, z ktorého voda vyteká hore (k výtoku). */
      outlet: PipeCellPosition;
      /** Rúry na mriežke, ktoré sa otáčajú (start = začiatočné otočenie 0–3). */
      pipes: (PipeCellPosition & { kind: FountainPipeKind; start: number })[];
      /** Prázdne polia na dielce z lišty. */
      slots: PipeCellPosition[];
      /** Dielce v lište (aj pokazené, ktoré vodu neprevedú). */
      tray: FountainTrayPieceKind[];
      /** Popis mriežky pre čítačku. */
      boardLabel: string;
      /** Text pri pokazenom dielci. */
      wrongText: string;
      /** Text, keď fontána ožije. */
      solvedText: string;
      /** Tlačidlo po oživení fontány. */
      continueLabel: string;
    }
  | {
      /**
       * Napni laná (kapitola II, scéna 4): mostovka pod lanami sa prehýba. Ťuknutie
       * na lano ho napne o stupeň: nadvihne svoj úsek mostovky o 2 a susedné úseky
       * o 1. Napnutie je cyklické (po poslednom stupni sa lano povolí na začiatok),
       * takže hra sa nikdy nezasekne. Cieľ: každý úsek leží rovno. Laná sú v poradí
       * od brehu k pylónu; stav úseku je pri lane s rovnakým poradím.
       */
      type: "bridgeCables";
      /** Mená lán pre čítačku a pre zoznam pod schémou, od brehu k pylónu (bez čísel). */
      cableNames: string[];
      /**
       * Riešenie: koľkokrát ťuknúť na každé lano od začiatku (od brehu k pylónu).
       * Z neho sa počíta prehnutie mostovky, takže hra je vždy riešiteľná.
       */
      solution: number[];
      /** Počet stupňov napnutia lana (po poslednom sa vráti na začiatok). */
      tensionSteps: number;
      /** Popis schémy pre čítačku (bez počtu lán). */
      boardLabel: string;
      /** Stav úseku (text pri kontrolke, nielen farba). */
      stateLabels: { level: string; sag: string; tight: string };
      /** Tlačidlo, ktoré vráti všetky laná na začiatok. */
      resetLabel: string;
      /** Text po vyrovnaní mosta. */
      solvedText: string;
      /** Tlačidlo po vyrovnaní mosta. */
      continueLabel: string;
      /** Text v potvrdení „Preskočiť“ (hra nedáva číslicu). */
      skipText: string;
    }
  | {
      /**
       * Hviezdna mapa (kapitola II, scéna 5): nočná obloha s hviezdami súhvezdia a
       * klamlivými hviezdami, v rohu pátračov náčrt (menší a otočený). Hráč ťuká
       * dvojice hviezd; správna úsečka sa rozsvieti a ostane, chybná zhasne bez
       * trestu. Hotovo, keď svietia všetky úsečky. Mŕtvy stav nevznikne.
       * Súradnice 0 až 100, y nadol.
       */
      type: "starMap";
      /** Hviezdy súhvezdia (prvá je najjasnejšia a na začiatku pulzuje). */
      stars: { x: number; y: number }[];
      /** Klamlivé hviezdy (neležia na žiadnej úsečke ani tesne pri nej). */
      decoys: { x: number; y: number }[];
      /** Úsečky ako dvojice poradí hviezd v `stars` (od 0). */
      edges: [number, number][];
      /** Otočenie náčrtu v stupňoch. */
      sketchRotation: number;
      /** Zamiešanie mien hviezd pre čítačku (vždy rovnaké poradie, nič neprezradí). */
      seed: number;
      /** Popis oblohy pre čítačku (bez názvu súhvezdia). */
      boardLabel: string;
      /** Popis náčrtu pre čítačku. */
      sketchLabel: string;
      /** Stav pre čítačku: {spojene} a {spolu} sa nahradia číslami. */
      progressText: string;
      /** Veta po výbere prvej hviezdy. */
      selectedText: string;
      /** Veta pri chybnej dvojici. */
      wrongText: string;
      /** Veta pri dvojici, ktorá už svieti. */
      repeatText: string;
      /** Text po spojení všetkých úsečiek. */
      solvedText: string;
      /** Text v potvrdení „Preskočiť“ (hra nedáva číslicu). */
      skipText: string;
    }
  | {
      /**
       * Kružba (kapitola II, scéna 6): kruhové gotické okno so sústrednými
       * kamennými prstencami (od vonkajšieho po vnútorný). Na každom je hlavný
       * výrez; cieľ je mať ho na každom prstenci pod pevnou značkou lúča hore.
       * Ťuknutie otočí prstenec o krok v smere hodinových ručičiek a s ním aj
       * najbližší vnútornejší prstenec (vnútorný sa otáča sám). Stav sa dá vždy
       * vyriešiť (test kap2s6 prejde všetky stavy).
       */
      type: "tracery";
      /** Počet polôh prstenca (otočenie o 360 / steps stupňov). */
      steps: number;
      /**
       * Začiatočná poloha každého prstenca od vonkajšieho: o koľko krokov je
       * hlavný výrez za značkou v smere hodinových ručičiek (0 = pod značkou).
       */
      start: number[];
      /** Popis okna pre čítačku. */
      boardLabel: string;
      /**
       * Stav prstenca pre čítačku: {prstenec}, {poloha}, {polohy} a {stav} sa
       * nahradia (poloha od 1, 1 = hlavný výrez pod značkou).
       */
      ringText: string;
      /** {stav} v `ringText`: výrez je, alebo nie je pod značkou. */
      stateLabels: { aligned: string; notAligned: string };
      /** Stav pre čítačku aj pod oknom: {zarovnane} a {spolu} sa nahradia. */
      progressText: string;
      /** Tlačidlo, ktoré vráti posledné otočenie. */
      undoLabel: string;
      /** Text po zarovnaní všetkých prstencov. */
      solvedText: string;
      /** Text v potvrdení „Preskočiť“ (hra nedáva číslicu). */
      skipText: string;
    }
  | {
      /**
       * Pixelový znak (kapitola II, scéna 7): maľovaná krížovka. Čísla pri
       * riadkoch a stĺpcoch sa počítajú z riešenia; „Skontrolovať“ prijme iba
       * presne tento vzor (test kap2s7 overí, že je jediný).
       */
      type: "nonogram";
      /** Riešenie po riadkoch: „#“ = vyfarbené, „.“ = prázdne. */
      solution: string[];
      /** Popis mriežky pre čítačku. */
      boardLabel: string;
      /** Políčko pre čítačku: {riadok}, {stlpec} a {stav} sa nahradia (od 1). */
      cellText: string;
      /** {stav} v `cellText`. */
      stateLabels: { empty: string; filled: string; cross: string };
      /** Čísla riadka pre čítačku: {riadok} a {cisla} sa nahradia. */
      rowClueText: string;
      /** Čísla stĺpca pre čítačku: {stlpec} a {cisla} sa nahradia. */
      colClueText: string;
      /** {cisla} pre prázdny rad. */
      emptyClueText: string;
      /** Prepínač režimu ťuknutia. */
      modeLabel: string;
      fillLabel: string;
      crossLabel: string;
      /** Tlačidlo kontroly a hláška pri nesprávnom vzore (bez trestu). */
      checkLabel: string;
      wrongText: string;
      /** Tlačidlo „Začať odznova“ (vymaže políčka aj krížiky, bez trestu) a ohlásenie pre čítačku. */
      resetLabel: string;
      resetDoneText: string;
      /** Text po správnej kontrole. */
      solvedText: string;
      /** Text v potvrdení „Preskočiť“ (hra nedáva číslicu). */
      skipText: string;
    }
);

/** Poloha poľa mriežky s rúrami (riadok zhora, stĺpec zľava, od 0). */
export type PipeCellPosition = { row: number; col: number };

/** Rúra, ktorá vodu prevedie: rovná, alebo koleno. */
export type FountainPipeKind = "straight" | "elbow";

/** Dielec v lište: dobrá rúra, alebo prasknutá či zaslepená (vodu neprevedie). */
export type FountainTrayPieceKind = FountainPipeKind | "cracked" | "blind";

/** Pásma priečelia divadla zhora nadol (kapitola II, scéna 1). */
export type StageLightsZone = "sudosie" | "napis" | "medailony" | "balkon" | "vchody";

/**
 * Mini hra scény (nie na predmete): po vyriešení úlohy, pred Históriou miesta.
 * Stav sa ukladá v minigameState pod id; doneFlagId = hra skončila (vyriešená
 * alebo preskočená). Body nemení.
 */
export type SceneMiniGame = {
  id: string;
  eyebrow: string;
  title: string;
  spec: MiniGameSpec;
  doneFlagId: string;
  /**
   * Predmet s číslicou, ktorý pribudne na konci hry (udalosť `minigameDone`).
   * Vyriešenie: číslica nájdená; preskočenie: číslica odhalená s pokutou
   * (bez `freeSkip` a mimo preskočenia pre čítačku).
   */
  codeItemId?: string;
};

/**
 * Uložený stav jednej mini hry (prečítané nápovedy a nastavenie: číselníky,
 * alebo pri posuvnom puzzle rozloženie dielikov po pozíciách).
 */
export type MiniGameSavedState = {
  hintsRead?: number;
  values?: number[];
};

export type InventoryItem = {
  id: string;
  title: string;
  icon: string;
  description: string;
  consumable?: boolean;

  evidenceKind?: EvidenceKind;
  secretCode?: string;
  evidenceOrder?: number;
  actId?: ActId;
  inspect?: ItemInspect;
  /** Mini hra na získanie číslice; bez nej ostáva hľadanie v „Prezrieť“ (inspect). */
  minigame?: MiniGameSpec;
  /** Vodidlo na ďalšie miesto – smeruje, ale neprezrádza odpoveď ďalšej úlohy. */
  clue?: string;
  /**
   * Obrázok predmetu na prezretie v Inventári (zväčšenie a posúvanie, bez
   * otáčania). Predmet bez číslice kódu, napríklad tieňová doska.
   */
  view?: ItemView;
  /**
   * Minca na prezretie v 3D okne mince (kapitola II, minca z fontány): otvorí
   * sa rubom s vyrytou číslicou (`secretCode`). Bez 3D obrázok rubu a veta.
   */
  coinView?: CoinView;
};

/** Minca v okne mince: líce s osemcípou hviezdou, rub s vyrytou číslicou. */
export type CoinView = {
  /** Popis mince pre čítačku obrazovky (bez číslice). */
  alt: string;
};

/** Tieňová doska na prezretie v Inventári. */
export type ShadowPlateView = {
  art: "shadowPlate";
  /** Rímske číslo na doske (I až V). */
  numeral: string;
  /** Silueta vo výreze (zástupná kresba alebo silueta veže); bez nej je výrez tmavý. */
  cutout?: "fountain" | "bridge" | "tower";
  /** Symbol vyrytý na okraji dosky. */
  rimSymbol?: "fish";
  /** Popis obrázka pre čítačku obrazovky. */
  alt: string;
};

/**
 * Kreslený predmet na prezretie v Inventári: tieňová doska, bronzové pečatidlo,
 * alebo otlačok pečate vo vosku (s číslicou predmetu `secretCode`, kreslenou za behu).
 */
export type ItemView =
  | ShadowPlateView
  | {
      art: "sealStamp";
      alt: string;
    }
  | {
      art: "sealImprint";
      /** Popis obrázka pre čítačku obrazovky (bez číslice). */
      alt: string;
      /** Veta pre čítačku s číslicou: {cislica} sa nahradí číslicou predmetu. */
      digitText: string;
      /** Veta pri predmete v Inventári (číslicu hráč nájde v otlačku). */
      hint: string;
    };

export type CodexEntry = {
  id: CodexEntryId;
  title: string;
  shortText: string;
  fullText: string;
};

export type InvestigationType =
  | "observation"
  | "inscription"
  | "architecture"
  | "symbol"
  | "counting"
  | "comparison"
  | "inventory"
  | "deduction";

export type Investigation = {
  objective: string;
  detectiveHint?: string;
  observationType?: InvestigationType;
};

export type Puzzle = {
  id: PuzzleId;

  /**
   * Starší formát zadania. Zostáva voliteľný, aby sa nerozbili
   * existujúce scény, ktoré ešte neprešli na nový investigation flow.
   */
  question?: string;

  /**
   * Krátky pokyn nad vstupom, napríklad:
   * "Zapíš názov mesta" alebo "Zapíš číslo domu".
   */
  answerLabel?: string;

  acceptedAnswers: string[];
  /**
   * Prijaté odpovede iba ako SHA-256 (engine/answerMatching.ts, getPuzzleAnswerHash):
   * odpoveď sa v dátach nedá prečítať. Porovnáva sa bez veľkých písmen,
   * diakritiky, medzier a interpunkcie, bez odpúšťania preklepov. Keď je
   * vyplnené, `acceptedAnswers` ostáva prázdne.
   */
  acceptedAnswerHashes?: string[];
  /**
   * Odpustiť aj drobné preklepy (ako otázka na miesto vo finále kapitoly I:
   * od 5 znakov 1, od 10 znakov 2). Bez neho iba presná zhoda.
   */
  allowTypos?: boolean;
  hints: string[];
  /** Vlastný text pri zlej odpovedi (inak všeobecný). */
  wrongText?: string;
  /** Krátka poznámka pod úlohou, stále viditeľná a zadarmo (napríklad pri lešení). */
  fieldNote?: string;
  /**
   * Známe nesprávne odpovede s vlastnou hláškou namiesto všeobecnej
   * (napríklad „Slavkovský mier“ – hráč je blízko, ale pomýlil si bitku s mierom).
   */
  nearMisses?: { answers: string[]; message: string }[];
  /**
   * Políčko „Je hmla…“ pod otázkou (kapitola II, scéna 7, engine/puzzleFog.ts).
   * Zaškrtnuté: ukáže sa kresba miesta a nápovedy otvorené počas zaškrtnutia
   * sú zadarmo (aj po odškrtnutí). Stav aj nápovedy zadarmo sú príznaky v uložení.
   */
  fogOption?: PuzzleFogOption;
};

export type PuzzleFogOption = {
  /** Príznak v uložení: políčko je zaškrtnuté. */
  flagId: string;
  label: string;
  /** Doplnok pre čítačku (čo políčko urobí). */
  description: string;
  /** Veta pod políčkom, kým je zaškrtnuté. */
  freeHintsText: string;
  /** Kresba miesta: načíta sa až po zaškrtnutí (pred ním nie je v stránke). */
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
};

export type DetectiveNote = {
  number: number | string;
  title: string;
  /** Odseky zápisu – skutočný text (číta ho aj čítačka), nie obrázok. */
  paragraphs: string[];
  /** Podpis pod zápisom (zobrazí sa s pomlčkou). */
  signature: string;
  /** Hlas pátrača, ktorý zápis číta (napríklad /audio/hlas-008-patrac.mp3). */
  audioSrc?: string;
  /**
   * Nepovinný obrázok čistého papiera s priehľadným pozadím; ak je,
   * nahradí papier nakreslený v kóde (text ostáva v HTML).
   */
  paperImageSrc?: string;
  /** Predmet v Inventári, pri ktorom je tlačidlo „Prečítať zápis“. */
  itemId?: string;
  introText?: string;
  continueLabel?: string;
  unlockFlagId?: string;
  readFlagId: string;
};

/**
 * Strážca odovzdá zápis textom: ukáže sa po písanom rozhovore
 * (keď video Strážcu chýba), kým hráč zápis neprečíta.
 */
export type NoteHandover = {
  title: string;
  /** Text Strážcu pri odovzdaní zápisu. */
  text: string;
  viewNoteLabel: string;
  closeNoteLabel: string;
};

/**
 * Video Strážcu namiesto písaného rozhovoru. Po skončení alebo „Preskočiť“
 * sa vykonajú tie isté akcie ako po rozhovore a otvorí sa zápis.
 * Keď súbor chýba, ostane rozhovor (npcGate).
 */
export type GuardianVideo = StoryVideoContent & {
  completeActions: GameAction[];
};

export type NpcGate = {
  requiredFlagId: string;
  eyebrow: string;
  title: string;
  paragraphs: string[];
  buttonLabel: string;
};

export type SceneBranch = {
  targetSceneId: SceneId;
  conditions?: Condition[];
};

export type GameScreen =
  | "landing"
  | "intro"
  | "puzzle"
  | "history"
  | "actTransition"
  | "actChest"
  | "finaleGuardian"
  | "finaleChest"
  | "finalePhoto"
  | "finalePlace"
  | "finish"
  | "artifact"
  | "inventory"
  | "artifacts"
  | "quests"
  | "questJournal"
  | "npc";

export type QuestStatus = "locked" | "active" | "completed";

export type QuestReward = {
  score?: number;
  artifact?: Artifact;
  item?: InventoryItem;
};

export type Quest = {
  id: string;
  title: string;
  description: string;
  completedText?: string;
  reward?: QuestReward;
};

export type QuestProgress = {
  questId: string;
  status: QuestStatus;
  completedAtSceneId?: SceneId;
};

export type GameAction =
  | {
      type: "addScore";
      value: number;
    }
  | {
      type: "addArtifact";
      artifact: Artifact;
    }
  | {
      type: "startQuest";
      questId: string;
    }
  | {
      type: "completeQuest";
      questId: string;
    }
  | {
      type: "setFlag";
      flagId: string;
    }
  | {
      type: "clearFlag";
      flagId: string;
    }
  | {
      type: "toggleFlag";
      flagId: string;
    }
  | {
      type: "startDialogue";
      dialogueId: string;
      nodeId: string;
    }
  | {
      type: "setScreen";
      screen: GameScreen;
    }
  | {
      type: "addInventoryItem";
      item: InventoryItem;
    }
  | {
      type: "removeInventoryItem";
      itemId: string;
    };

/**
 * minigameDone = mini hra scény skončila (vyriešená alebo preskočená);
 * keyUsed = hráč vložil kľúč pri obrade scény (`keyRitual`).
 */
export type GameEventTrigger = "puzzleSolved" | "sceneEntered" | "minigameDone" | "keyUsed";

export type GameEvent = {
  trigger: GameEventTrigger;
  conditions?: Condition[];
  actions: GameAction[];
};

export type DialogueChoice = {
  id: string;
  text: string;
  conditions?: Condition[];
  actions?: GameAction[];
  nextDialogueNodeId?: string;
};

export type DialogueNode = {
  id: string;
  speaker: string;
  text: string;
  choices?: DialogueChoice[];
};

export type Dialogue = {
  id: string;
  title: string;
  nodes: DialogueNode[];
};

export type Npc = {
  id: string;
  name: string;
  role?: string;
  portrait?: string;
  description?: string;
  dialogueId: string;
};

/**
 * Bod na mape (zemepisná šírka a dĺžka) pre budúci odkaz „Otvoriť v mapách“
 * v tvare https://www.google.com/maps?q=šírka,dĺžka. Hra polohu telefónu
 * nezisťuje – bod slúži iba na odkaz. Súradnice odmeria Miloš v Google Maps
 * (docs/SUPIS-MIEST.md).
 */
export type MapPoint = {
  lat: number;
  lng: number;
};

export type Scene = {
  id: SceneId;
  location: string;
  /** Bod zastávky na mape; null = zatiaľ neodmerané. */
  mapPoint?: MapPoint | null;
  title: string;
  cinematicText: string;
  /** Hlas rozprávača k úvodnému odseku scény. */
  cinematicAudioSrc?: string;
  /** Citát „Hlas pátrača“ nad úlohou; prázdny = bez citátu. */
  voiceLine: string;
  /** Nahratý „Hlas pátrača“. */
  voiceLineAudioSrc?: string;

  /**
   * Úvodná obrazovka scény (názov a cinematicText, tlačidlo). Kým ju hráč
   * nepotvrdí, úloha sa neukáže; nad úlohou sa text potom už neopakuje.
   */
  /** Karta miesta pred pátračovou poznámkou (bez máp, kapitola II). */
  arrival?: SceneArrival;
  opening?: SceneOpening;
  /** Karty predmetov získaných za scénu v Histórii miesta (kapitola II). */
  itemNotices?: SceneItemNotice[];
  /** Mini hra po vyriešení úlohy, pred Históriou miesta (bez číslice). */
  minigame?: SceneMiniGame;
  /**
   * Obrad s kľúčom po mini hre (kapitola II, scéna 2): predmet z Inventára
   * (minca) otvorí skrýšu na obrázku a odmena príde udalosťou `keyUsed`.
   */
  keyRitual?: SceneKeyRitual;

  investigation?: Investigation;
  detectiveNote?: DetectiveNote;
  noteHandover?: NoteHandover;
  guardianVideo?: GuardianVideo;
  npcGate?: NpcGate;

  /** Úloha scény; tichá zastávka (`quietStop`) ju nemá. */
  puzzle?: Puzzle;
  /**
   * Tichá zastávka (kapitola II, scéna 3): bez úlohy, nápovedí, mini hry,
   * bodov, zvukov a predmetov. Po pátračovej poznámke História miesta, tichý
   * okamih a symbol do Zápisníka symbolov.
   */
  quietStop?: SceneQuietStop;
  history: CodexEntry;
  /** Artefakt za scénu (scéna kapitoly II môže byť bez artefaktu). */
  artifact?: Artifact;
  /** Symbol do Zápisníka symbolov za vyriešenú úlohu (kapitola II). */
  symbolReward?: CodeSymbol;
  /** Pokojný obrázok nad históriou po vyriešení (bez čísel). */
  solvedImage?: SceneImage;
  /** Pátračova poznámka po vyriešení (nad vodidlom na ďalšie miesto); prázdna = bez karty. */
  nextReflection: string;
  /** Cesta na ďalšie miesto pre „Ukáž cestu“ (bez úniku odpovede). */
  route?: string;

  conditions?: Condition[];
  branches?: SceneBranch[];
  events?: GameEvent[];

  dialogues?: Dialogue[];
  npcs?: Npc[];
};

/**
 * Karta miesta pred scénou (kapitola II, scéna 2): miesto je hneď vedľa,
 * preto bez adresy, máp a navigácie; „Som pri …“ zapíše príznak (F5).
 */
export type SceneArrival = {
  /** Malý nadpis karty („Ďalšie miesto“). */
  cardTitle: string;
  /** Názov miesta. */
  name: string;
  /** Krátka veta, kde miesto je. */
  note: string;
  /** Tlačidlo príchodu („Som pri fontáne“). */
  arriveLabel: string;
  /** Príznak v uložení: hráč je na mieste. */
  seenFlagId: string;
  /** Tlačidlo do máp (iba hľadanie podľa názvu, bez presného bodu); bez neho karta nemá mapy. */
  mapsLabel?: string;
  mapsQuery?: string;
  /**
   * Hotový odkaz do máp namiesto hľadania podľa názvu (Sad Janka Kráľa:
   * OpenStreetMap so špendlíkom pri vstupe do parku, bez popisov, ktoré by
   * prezradili odpoveď). Má prednosť pred `mapsQuery`.
   */
  mapsUrl?: string;
  /** Veta o bezpečnosti v samostatnom riadku (Most SNP: „Pozeraj bezpečne…“). */
  safetyNote?: string;
};

/** Tichá zastávka: bez úlohy a bodov, iba texty a tlačidlo „Pokračovať“ hneď. */
export type SceneQuietStop = {
  /** Text tichého okamihu po Histórii miesta. */
  momentText: string;
  continueLabel: string;
  /** Príznak: hráč prečítal Históriu miesta (F5 sa k nej nevráti). */
  historyReadFlagId: string;
  /** Čo sa ukáže v súhrne bodov namiesto bodov („Tichá zastávka“). */
  scoreLabel: string;
};

/**
 * Obrad s kľúčom (kapitola II, scéna 2): po mini hre sa na spodnej obruči fontány
 * objaví výklenok, hráč doň vloží mincu a za odsunutým kusom steny nájde dosku.
 * Bez bodov, chýb a pokuty; kľúč (minca) ostáva v Inventári. Odmena je v
 * udalostiach scény so spúšťačom `keyUsed` a príde iba raz (príznak).
 */
export type SceneKeyRitual = {
  /**
   * Predmet, ktorý slúži ako kľúč (ostáva v Inventári). Bez neho obrad bez
   * kľúča (Most SNP: lanovka s pákou a západkou).
   */
  keyItemId?: string;
  /**
   * Druh obradu a kresby: minca do výklenku fontány (predvolené), lanovka na
   * moste, alebo pečať (Sad Janka Kráľa: vosk na starom liste, pečatidlo, otlačok
   * s číslicou; samo, bez tlačidla), alebo lúč (Gotická veža: svetlo prejde
   * kružbou, na stene svetlý štvorlístok, zo škáry sa vysunie doska; samo, bez
   * tlačidla, doska sa zapíše hneď na začiatku).
   */
  kind?: "coin" | "cableCar" | "seal" | "beam" | "pixelSign";
  /** Pečať: veta pre čítačku po odhalení číslice ({cislica} sa nahradí číslicou z dát). */
  revealText?: string;
  /** Druhé tlačidlo lanovky (západka kapsuly), keď kapsula dorazí. */
  latchLabel?: string;
  /** Veta pod obrázkom, keď kapsula dorazila a čaká na západku. */
  latchText?: string;
  /** Veta pod obrázkom, kým sa kapsula otvára. */
  openingText?: string;
  /** Jedno tlačidlo pre čítačku na celý postup lanovky. */
  accessibleLabel?: string;
  /** Popis ťuknutia na obrázok, ktoré zrýchli rozsvietenie a lanovku na koniec. */
  skipLabel?: string;
  /**
   * Predmet, ktorý hráč nájde v skrýši (kvôli oprave starého uloženia). Znak
   * na moste (pixelSign) predmet nedáva, iba symbol do Zápisníka symbolov.
   */
  rewardItemId?: string;
  /** Príznak v uložení: kľúč je vložený, skrýša otvorená (F5). */
  doneFlagId: string;
  /** Veta pod obrázkom, kým hráč kľúč nevloží. */
  prompt: string;
  /** Tlačidlo na obrázku pre ťuknutie, klávesnicu a čítačku („Vložiť mincu“). */
  buttonLabel: string;
  /** Veta počas obradu (oznámi ju aj čítačka). */
  playingText: string;
};

/** Scéna s úlohou (všetky okrem tichých zastávok). */
export type PuzzleScene = Scene & { puzzle: Puzzle };

/** Hláška o predmete, ktorý hráč dostal za scénu (karta v Histórii miesta). */
export type SceneItemNotice = {
  itemId: string;
  text: string;
};

/** Úvodná obrazovka scény (napríklad pátračova poznámka pred úlohou). */
export type SceneOpening = {
  /** Malý nadpis nad názvom scény („Pátračova poznámka“). */
  eyebrow: string;
  continueLabel: string;
  /** Príznak v uložení: úvod je prečítaný (F5 sa k nemu nevráti). */
  seenFlagId: string;
};

/** Symbol do Zápisníka symbolov (kapitola II). */
export type CodeSymbol = {
  id: string;
  title: string;
  /** Kresba symbolu v kóde. */
  art: "theatreMask" | "emptyFrame" | "pixelSign";
  /** Popis kresby pre čítačku obrazovky. */
  alt: string;
  /** Hláška po získaní symbolu. */
  notice: string;
  /**
   * Príznak, ktorým sa symbol zapíše (Starý most: na začiatku predstavenia).
   * Bez neho sa symbol zapíše vyriešením úlohy.
   */
  awardFlagId?: string;
};

/** Kreslený obrázok scény (v kóde, bez čísel), alebo obrázok fontány (kapitola II, scéna 2). */
export type SceneImage = {
  art: "stageLights" | "fountain" | "bridge" | "seal" | "tower" | "pixelSign";
  /** Popis obrázka pre čítačku obrazovky. */
  alt: string;
};

export type ActEndingKind =
  | "guardianVoice"
  | "seal"
  | "mysteryReveal"
  | "keyAssembly";

/** Ľahký moment na konci aktu (bez truhlice). */
export type ActEnding = {
  kind: ActEndingKind;
  /** Nadpis momentu, napríklad „Hlas Strážcu“ alebo „Pečať“. */
  label: string;
  text: string;
  /** Hlas, ktorý text konca aktu číta. */
  audioSrc?: string;
  /** Predmet, ktorý hráč na konci aktu dostane (iba raz). */
  reward?: InventoryItem;
  continueLabel: string;
};

export type Act = {
  id: ActId;
  title: string;
  /** Scény aktu v poradí, v akom ich hráč prechádza. */
  sceneIds: SceneId[];
  /** Označenie zámku truhlice pre tento akt (napríklad „I“). */
  lockLabel: string;
  ending?: ActEnding;
  /** „Vydaj sa k …“ pri začiatku aktu odomknutom kódom (prvý akt používa príchod kapitoly). */
  arrival?: ChapterArrival;
};

/** Kód „Mám kód“: iba odtlačok, nikdy samotný kód. */
export type UnlockCode = {
  id: string;
  /** SHA-256 z upraveného kódu s predponou (engine/unlockCodes.ts). */
  codeHash: string;
  label: string;
  target: {
    chapterId: ChapterId;
    /** Bez aktu kód odomkne celú kapitolu; s aktom odomkne kapitolu a hra začne od aktu. */
    actId?: ActId;
  };
};

/** Kapitola v menu (aj taká, ktorá ešte nemá obsah – „Čoskoro“). */
export type ChapterCatalogEntry = {
  /** Rovnaké ako id obsahu kapitoly (Chapter.id), keď obsah existuje. */
  id: ChapterId;
  cityId: string;
  /** Rímske číslo kapitoly („I“). */
  number: string;
  title: string;
  subtitle?: string;
  status: "available" | "comingSoon";
  route?: {
    stops: number;
    start: string;
    duration: string;
    /** Dočasný údaj (napríklad dĺžka pred terénnou skúškou). */
    isPlaceholder?: boolean;
  };
};

/** Výsledok overenia kódu (dnes v telefóne, neskôr na serveri). */
export type CodeVerification =
  | {
      status: "ok";
      code: UnlockCode;
      grant: { chapterId: ChapterId; actId?: ActId };
    }
  | { status: "unknown" }
  | { status: "unavailable" };

/** Strážca prináša truhlicu (video je voliteľné, bez neho sa ukáže text). */
export type FinaleGuardian = {
  title: string;
  text: string;
  /** Video (napríklad /videos/straz.mp4); nikdy sa nespustí samo. */
  videoSrc?: string;
  /** Obrázok pred spustením videa. */
  posterSrc?: string;
  /** Titulky k videu (súbor .vtt). */
  captionsSrc?: string;
  skipLabel: string;
  continueLabel: string;
};

/** Jedna truhlica s tromi zámkami, ktoré sa odomykajú v poradí. */
export type FinaleChest = {
  title: string;
  intro: string;
  /** Úvod, keď sú všetky zámky otvorené (kľúč ešte nie). */
  introAllOpen: string;
  /** Úvod po otvorení veka. */
  introOpened: string;
  /** Zámky v poradí odomykania; kódy sa berú z dôkazov scén aktu. */
  lockActIds: ActId[];
  /** Predmet, ktorý sa po troch zámkoch vloží do stredného zámku. */
  keyItemId: string;
  wrongCodeText: string;
  /** Nápoveda po 2 zlých pokusoch: {lock} = označenie zámku, {scenes} = „1, 2 a 3“. */
  lockHintScenesText?: string;
  /** Nápoveda po 4 zlých pokusoch: {digits} = číslice zo zápisníka v hre. */
  lockHintDigitsText?: string;
  lockOpenedText: string;
  /** Hláška po odomknutí posledného zámku. */
  lastLockOpenedText: string;
  /** Tlačidlo pod zámkom, ktorý je na rade. */
  unlockLabel: string;
  /** Stav zámku pre čítačku. */
  lockOpenLabel: string;
  lockClosedLabel: string;
  lockNextLabel: string;
  /** Riadok pod 3D truhlicou. */
  rotateHint: string;
  /** Riadok pod 3D truhlicou, keď sú všetky zámky otvorené. */
  rotateHintAllOpen: string;
  /** Oddialenie priblíženého zámku bez odomykania. */
  backLabel: string;
  /** Riadok pod 3D truhlicou pri priblíženom zámku. */
  dialHint: string;
  /** Popis kolieska pre čítačku, napríklad „Koliesko {index} z {count}“. */
  dialWheelLabel: string;
  /** Nadpis rozbaliteľného bloku s 2D ovládaním pod 3D truhlicou. */
  accessibleControlsTitle: string;
  insertKeyLabel: string;
  /** Riadok pod 3D truhlicou počas vkladania kľúča a otvárania veka. */
  keyTurningText: string;
  /** Riadok pod 3D truhlicou po otvorení. */
  openedHint: string;
  openedText: string;
  /** Tlačidlo po prevzatí štvrtého útržku. */
  continueLabel: string;
  /** Štvrtý útržok fotografie (pridá sa iba raz). */
  reward: InventoryItem;
};

/** Historická fotografia zložená z útržkov. */
export type FinalePhoto = {
  /**
   * Obrázkový súbor (pomer 4 : 3), ktorý kód rozreže na útržky. Kartón,
   * zrnitosť, okraje a záhyby pridá kód – výmena súboru stačí.
   */
  imageSrc: string;
  /** Malá verzia obrázka (480 × 360) pre drobné zmenšeniny útržkov. */
  thumbnailSrc?: string;
  imageAlt: string;
  /** Voliteľný obrázok starého kartónu na rub (inak prechod farieb). */
  backImageSrc?: string;
  /** Útržky v poradí skladania. */
  fragmentIds: string[];
  title: string;
  frontDescription: string;
  /** Text na zadnej strane vrátane názvu ďalšieho miesta. */
  backLines: string[];
  turnLabel: string;
  /** Tlačidlá + a − (popis pre čítačku). */
  zoomInLabel: string;
  zoomOutLabel: string;
  /** Oznámenie strany pre čítačku po otočení. */
  frontSideLabel: string;
  backSideLabel: string;
  continueLabel: string;
};

/** Zadanie názvu ďalšieho miesta a karta „Ďalšie miesto“. */
export type FinaleNextPlace = {
  question: string;
  acceptedAnswers: string[];
  wrongAnswerText: string;
  /** Finálna nápoveda s odpoveďou: pridá sa k hláške po N zlých pokusoch. */
  answerHint?: {
    afterWrongAttempts: number;
    text: string;
  };
  submitLabel: string;
  /** Otvorí fotografiu nad zadaním a jej zatvorenie. */
  showPhotoLabel: string;
  closePhotoLabel: string;
  /** Karta po správnej odpovedi. */
  cardTitle: string;
  addressLabel: string;
  directionsLabel: string;
  /** Tlačidlo z karty ďalej. */
  finishLabel: string;
  name: string;
  address: string;
  /** Bod pri hlavnom vstupe historickej budovy; null = zatiaľ neodmerané. */
  mapPoint?: MapPoint | null;
  /** Text tlačidla, ktoré otvorí adresu v Google Mapách. */
  mapsButtonLabel: string;
  directions: string;
  /** Dočasný údaj, pred vydaním sa nahradí. */
  isPlaceholder?: boolean;
};

/** Záverečný text kapitoly. */
export type FinaleEnding = {
  label: string;
  title: string;
  paragraphs: string[];
  /** Hlas rozprávača k záverečnému textu. */
  audioSrc?: string;
  /** Nadpis rámčeka s citátom; citát je bez úvodzoviek (doplní obrazovka). */
  quoteTitle: string;
  journalQuote: string;
  /** Hlas pátrača k citátu z poslednej strany denníka. */
  journalQuoteAudioSrc?: string;
  scoreLabel: string;
  continuationTitle: string;
  continuationText: string;
  /** Tlačidlo, ktoré znova ukáže kartu „Ďalšie miesto“. */
  showPlaceLabel: string;
  /** Začať kapitolu odznova a potvrdzovacie okno. */
  restartLabel: string;
  restartConfirmTitle: string;
  restartConfirmMessage: string;
  restartConfirmLabel: string;
};

export type ChapterFinale = {
  guardian: FinaleGuardian;
  chest: FinaleChest;
  photo: FinalePhoto;
  nextPlace: FinaleNextPlace;
  ending: FinaleEnding;
};

/** Texty vodidiel a tlačidla „Ukáž cestu“. */
export type ChapterGuidance = {
  nextClueTitle: string;
  showRouteLabel: string;
  hideRouteLabel: string;
  /** Odkaz do máp pri „Ukáž cestu“ (iba pri zastávke so súradnicami). */
  routeMapsLabel: string;
  inventoryClueLabel: string;
};

/**
 * Video v príbehu na celú obrazovku. Spustí sa hneď po ťuknutí, ktoré naň
 * viedlo; dá sa pozastaviť a preskočiť.
 */
export type StoryVideoContent = {
  title: string;
  videoSrc: string;
  posterSrc?: string;
  captionsSrc?: string;
  /** Krátky popis deja videa pre čítačku obrazovky. */
  videoDescription: string;
  skipLabel: string;
  /** Tlačidlo po skončení videa (napríklad „Spustiť kapitolu“); bez neho hra pokračuje hneď. */
  endLabel?: string;
  /** Príznak, že hráč video videl alebo preskočil. */
  seenFlagId: string;
  /**
   * Krátky zvuk tesne pred videom s hlasom (napríklad Strážca prehovorí).
   * Video sa spustí až po ňom, aby zvuk neznel súčasne s hlasom.
   */
  cueSound?: "npc-message";
};

/**
 * Úvodné video kapitoly po „Začať pátranie“. Ukáže sa iba raz
 * za hru (po „Začať odznova“ znova).
 */
export type ChapterIntroVideo = StoryVideoContent;

/** Obrazovka „Vydaj sa k …“: kam má hráč ísť a potvrdenie, že tam je. */
export type ChapterArrival = {
  /** Štítok nad nadpisom (bez neho „Úvodný prípad“). */
  eyebrow?: string;
  label: string;
  title: string;
  text: string;
  /** Ukáže sa iba vtedy, keď sa úvodné video nedá prehrať (aby hráč nestratil príbeh). */
  fallbackTitle?: string;
  fallbackText?: string;
  /** Miesto pre odkaz do máp. */
  mapsQuery: string;
  mapsLabel: string;
  confirmLabel: string;
};

/**
 * Karta miesta: názov, adresa a odkaz do máp. Popis cesty je nepovinný
 * (karta divadla v kapitole II ho nemá).
 */
export type PlaceCardData = {
  cardTitle: string;
  addressLabel: string;
  name: string;
  address: string;
  mapsButtonLabel: string;
  mapPoint?: MapPoint | null;
  /** Hľadanie v mapách bez odmeraného bodu (inak „názov, adresa“). */
  mapsQuery?: string;
  directionsLabel?: string;
  directions?: string;
};

/**
 * Úvod kapitoly bez scén (kapitola II, krok 1c): úvodná obrazovka, Strážca
 * odovzdá predmet, hláška o Inventári a karta prvého miesta. Postup sa
 * ukladá príznakmi (PROLOGUE_* v engine/prologue.ts), F5 vráti hráča na
 * ten istý krok.
 */
export type ChapterPrologue = {
  intro: {
    eyebrow: string;
    title: string;
    continueLabel: string;
  };
  guardian: {
    title: string;
    text: string;
    continueLabel: string;
    /** Miesto pre video Strážcu (zatiaľ nie je, ukáže sa text). */
    videoSrc?: string;
    posterSrc?: string;
    captionsSrc?: string;
    /** Miesto pre nahraný hlas Strážcu (zatiaľ nie je). */
    voiceSrc?: string;
  };
  item: InventoryItem;
  /** Hláška po prevzatí predmetu. */
  itemNotice: string;
  /** Tlačidlo, ktoré otvorí kartu miesta. */
  goLabel: string;
  place: PlaceCardData;
  /**
   * Tlačidlo na karte, keď kapitola už má scény („Som pri divadle“):
   * úvod skončí a začne prvá scéna.
   */
  arriveLabel?: string;
  /** Tlačidlo pod kartou – späť do menu kapitol. */
  backLabel: string;
};

/** Dočasná karta za poslednou hotovou scénou kapitoly (ďalšia sa pripravuje). */
export type ChapterUpcoming = {
  title: string;
  backLabel: string;
};

export type Chapter = {
  id: ChapterId;
  city: string;
  title: string;
  subtitle: string;
  introVideo?: ChapterIntroVideo;
  /** „Vydaj sa k …“ pred prvou scénou; kapitola s prológom ho nepotrebuje. */
  arrival?: ChapterArrival;
  /** Úvod kapitoly pred prvou scénou (pozri ChapterPrologue). */
  prologue?: ChapterPrologue;
  /**
   * Kapitola ešte nie je celá: po poslednej hotovej scéne dočasná karta
   * namiesto záveru; v menu ostáva „Rozohraná“.
   */
  upcoming?: ChapterUpcoming;
  quests: Quest[];
  acts: Act[];
  scenes: Scene[];
  guidance: ChapterGuidance;
  finale?: ChapterFinale;
};

export type Game = {
  id: GameId;
  title: string;
  subtitle?: string;
  defaultCity: string;
  chapters: Chapter[];
  /**
   * Štítok ukážkovej verzie na úvodnej obrazovke (počas beta testu namiesto
   * vety o zvuku). Pred vydaním sa odstráni a vráti sa pôvodná veta.
   */
  previewNotice?: string;
};

export type GameState = {
  screen: GameScreen;
  currentChapterIndex: number;
  currentSceneIndex: number;
  currentActId: ActId;
  score: number;
  artifacts: Artifact[];
  inventory: InventoryItem[];
  quests: QuestProgress[];
  flags: Record<string, boolean>;
  hintsUsed: Record<PuzzleId, number>;
  /** Predmety, na ktorých hráč našiel číslicu kódu. */
  foundCodeItemIds: string[];
  /** Predmety, ktorých číslicu hráč odhalil bez hľadania („Preskočiť“). */
  revealedCodeItemIds: string[];
  /** Predmety, ktorých hľadanie alebo mini hru hráč preskočil (−10 bodov, okrem bezplatného pre čítačku). */
  skippedCodeItemIds: string[];
  /** Stav rozohraných mini hier podľa predmetu (po F5 pokračuje). */
  minigameState: Record<string, MiniGameSavedState>;
  activeDialogueId?: string;
  activeDialogueNodeId?: string;
  activeNpcId?: string;
  returnScreen?: GameScreen;
};