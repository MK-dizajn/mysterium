// Hodnoty pre Node testy vypočítané z dát hry pri každom behu:
// kódy zámkov truhlice (z číslic predmetov), odpovede úloh a názov ďalšieho miesta.
// Testy tak nemajú v sebe zapísané skutočné kódy ani odpovede.
// run-node.ps1 kopíruje tento súbor do kópie projektu vedľa testov.
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");

export const chapter = game.chapters[0];

/** Predmety s číslicou (sceny 1 až 9). */
export const digitItems = chapter.scenes
  .flatMap((scene) => (scene.events ?? []).flatMap((event) => event.actions ?? []))
  .map((action) => action.item)
  .filter((item) => item?.secretCode);

/** Číslica predmetu podľa id (z dát, nikde sa nevypisuje). */
export const itemDigit = (itemId) => digitItems.find((item) => item.id === itemId)?.secretCode;

/**
 * Stráž, že sa číslice predmetov nezmenili: porovná odtlačok (sha256, prvých 16 znakov)
 * všetkých dvojíc „id predmetu:číslica“ so zapísaným odtlačkom. Číslice samé v teste nie sú.
 */
const DIGITS_FINGERPRINT = "191bb87aef48de16";
export const digitsUnchanged = async () => {
  const { createHash } = await import("node:crypto");
  const pairs = digitItems.map((item) => `${item.id}:${item.secretCode}`).sort().join("|");
  return createHash("sha256").update(pairs).digest("hex").slice(0, 16) === DIGITS_FINGERPRINT;
};

/** Krátky odtlačok textu (sha256, prvých 16 znakov). */
export const fingerprint = async (text) => {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
};

/**
 * Stráž, že sa prijímané odpovede úloh (všetky scény) nezmenili.
 * Testy berú odpovede z dát; bez tejto stráže by zmenu odpovede v dátach nezachytili.
 */
const ANSWERS_FINGERPRINT = "a566cc6fff0dbce5";
export const answersUnchanged = async () =>
  (await fingerprint(JSON.stringify(chapter.scenes.map((scene) => scene.puzzle.acceptedAnswers ?? [])))) === ANSWERS_FINGERPRINT;

/** Stráž, že sa tretie nápovedy úloh („Správna odpoveď je …“) nezmenili. */
const THIRD_HINTS_FINGERPRINT = "846513a534602223";
export const thirdHintsUnchanged = async () =>
  (await fingerprint(JSON.stringify(chapter.scenes.map((scene) => scene.puzzle.hints?.[2] ?? "")))) === THIRD_HINTS_FINGERPRINT;

/** Číslice kódu zámku aktu ako pole reťazcov (napr. pre unlockFinaleLock). */
export const codeOf = (actId) =>
  digitItems
    .filter((item) => item.actId === actId)
    .sort((a, b) => a.evidenceOrder - b.evidenceOrder)
    .map((item) => item.secretCode);

/** Kód zámku aktu ako reťazec číslic. */
export const codeText = (actId) => codeOf(actId).join("");

/** Zlý kód: rovnaký ako správny, iba posledná číslica je iná. */
export const wrongCodeOf = (actId) => {
  const code = codeOf(actId);
  return [...code.slice(0, -1), String((Number(code.at(-1)) + 1) % 10)];
};

/** Id aktov podľa poradia zámkov (I, II, III). */
export const actIds = chapter.acts.map((act) => act.id);

/** Regulárny výraz, ktorý nájde ktorýkoľvek kód zámku (aj s medzerami, čiarkami alebo pomlčkami medzi číslicami). */
export const anyCodeRegex = () =>
  new RegExp(actIds.map((id) => `(?<!\\d)${codeOf(id).join("\\s*[–,-]?\\s*")}(?!\\d)`).join("|"));

/** Prijímané odpovede úlohy scény (index scény od 0). */
export const answersOf = (sceneIndex) => chapter.scenes[sceneIndex].puzzle.acceptedAnswers ?? [];

/** Ďalšie miesto vo finále (názov, prijímané odpovede). */
export const place = chapter.finale.nextPlace;

/** Prvé písmeno malé / veľké (odpoveď vložená do vety). */
export const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);
export const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Text bez diakritiky. */
export const plain = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Preklepy pre testy tolerancie odpovedí. */
export const typo = {
  /** Posledné písmeno nahradené iným. */
  lastChanged: (t) => t.slice(0, -1) + (t.at(-1) === "x" ? "y" : "x"),
  /** Bez posledného písmena. */
  lastDropped: (t) => t.slice(0, -1),
  /** Dve susedné písmená vymenené (od pozície i). */
  swapped: (t, i) => t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2),
  /** Písmeno na pozícii i zdvojené. */
  doubled: (t, i) => t.slice(0, i + 1) + t[i] + t.slice(i + 1),
  /** Písmeno na pozícii i vynechané. */
  dropped: (t, i) => t.slice(0, i) + t.slice(i + 1),
};
