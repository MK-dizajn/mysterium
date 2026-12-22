// Test kroku K1 (menu kapitol): katalóg kapitol, overenie kódu (jedna funkcia), uloženie odomknutí, staršie hry.
// Iba skúšobné kódy (TEST-…); skutočné kódy sa nikde nepíšu.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.window = globalThis.window ?? { addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const sha = t => createHash("sha256").update(t, "utf8").digest("hex");
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const catalogModule = await import("./data/chapters-catalog.ts").catch(() => ({}));
const verifierModule = await import("./lib/codeVerifier.ts").catch(() => ({}));
const storeModule = await import("./lib/unlockStore.ts").catch(() => ({}));
const { unlockCodes } = await import("./data/unlock-codes.ts");
const catalog = catalogModule.chaptersCatalog ?? [];
const chapterOne = game.chapters[0];

// 1) katalóg kapitol
check("katalóg: tri kapitoly Bratislavy", catalog.length === 3 && catalog.every(c => c.cityId === "bratislava"), JSON.stringify(catalog.map(c => c.id)));
const [k1, k2, k3] = catalog;
check("kapitola I: dostupná, názov a podnázov z obsahu", k1?.id === chapterOne.id && k1.status === "available" && k1.number === "I" && k1.title === chapterOne.title && k1.subtitle === "Zlatý prešporský kľúč");
check("kapitola I: trasa – zastávky podľa scén, štart Michalská brána", k1?.route?.stops === chapterOne.scenes.length && k1.route.start === "Michalská brána");
check("kapitola I: dĺžka „asi 2 hodiny (orientačne)“, dočasný údaj", k1?.route?.duration === "asi 2 hodiny (orientačne)" && k1.route.isPlaceholder === true);
// Od kroku 1c (22. 12. 2026) má kapitola II obsah (úvod) a je dostupná (zamknutá kódom).
const chapterTwo = game.chapters[1];
check("kapitola II: dostupná, nadpis z obsahu, podnadpis „Tiene starého Prešporka“, bez trasy", k2?.number === "II" && k2.id === chapterTwo?.id && k2.status === "available" && k2.title === chapterTwo.title && k2.title === chapterOne.title && k2.subtitle === "Tiene starého Prešporka" && !k2.route);
check("kapitola III: „Kapitola III“, Čoskoro, bez obsahu a trasy", k3?.number === "III" && k3.title === "Kapitola III" && k3.status === "comingSoon" && !k3.route && !game.chapters.some(c => c.id === k3.id));

// 2) kódy: kapitoly I a II + akty II a III kapitoly I, iba odtlačky
const chapterCodes = unlockCodes.filter(c => !c.target.actId);
check("kódy: kód kapitoly I a II (bez aktu) a dva kódy aktov kapitoly I", chapterCodes.length === 2 && chapterCodes[0].target.chapterId === chapterOne.id && chapterCodes[1].target.chapterId === chapterTwo?.id && unlockCodes.filter(c => c.target.actId).length === 2 && unlockCodes.filter(c => c.target.actId).every(c => c.target.chapterId === chapterOne.id), JSON.stringify(unlockCodes.map(c => c.id)));
check("kódy: iba odtlačky (64 znakov), všetky rôzne", unlockCodes.every(c => /^[0-9a-f]{64}$/.test(c.codeHash)) && new Set(unlockCodes.map(c => c.codeHash)).size === unlockCodes.length && unlockCodes.length === 4);
check("dáta kódov: nič podobné čitateľnému kódu", !/\b[0-9A-Z]{4}-[0-9A-Z]{4}\b/.test(read("data/unlock-codes.ts")) && !/\b[0-9A-Z]{4}-[0-9A-Z]{4}\b/.test(read("data/chapters-catalog.ts")));

// 3) jedna funkcia na overenie kódu (asynchrónna – neskôr server)
const verify = verifierModule.verifyUnlockCode;
const testCodes = [
  { id: "test-kapitola-1", codeHash: sha("mysterium-unlock:TESTKAP1"), label: "Test kapitola", target: { chapterId: chapterOne.id } },
  { id: "test-akt-2", codeHash: sha("mysterium-unlock:TESTAKT2"), label: "Test akt", target: { chapterId: chapterOne.id, actId: "act-2" } },
];
const r1 = verify ? verify("test-kap1", testCodes) : null;
check("overenie vracia sľub (Promise) – pripravené na server", r1 instanceof Promise);
const v1 = await r1, v2 = verify ? await verify(" TEST AKT2 ", testCodes) : null, v3 = verify ? await verify("TEST-XXXX", testCodes) : null, v4 = verify ? await verify("   ", testCodes) : null;
check("kód kapitoly: odomkne kapitolu (bez aktu)", v1?.status === "ok" && v1.grant.chapterId === chapterOne.id && !v1.grant.actId && v1.code.id === "test-kapitola-1", JSON.stringify(v1));
check("kód aktu: odomkne kapitolu aj akt", v2?.status === "ok" && v2.grant.chapterId === chapterOne.id && v2.grant.actId === "act-2");
check("zlý a prázdny kód: „unknown“", v3?.status === "unknown" && v4?.status === "unknown");
check("bez zoznamu sa použijú kódy hry (skúšobný kód v hre neplatí)", verify ? (await verify("TEST-KAP1")).status === "unknown" : false);
// (že obrazovky volajú iba overovaciu funkciu, overí test kroku K3)

// 4) uloženie odomknutí (mimo uloženej hry)
const S = storeModule;
store.clear();
check("na začiatku nič odomknuté", S.isChapterUnlocked && !S.isChapterUnlocked(chapterOne.id));
S.unlockChapter?.(chapterOne.id, "code");
const raw = JSON.parse(store.get("mysterium-unlocks-v1") ?? "null");
check("odomknutie sa uloží pod „mysterium-unlocks-v1“ (kedy a ako)", raw?.version === 1 && raw.chapters?.[chapterOne.id]?.via === "code" && typeof raw.chapters[chapterOne.id].unlockedAt === "string");
check("odomknutá kapitola sa pamätá", S.isChapterUnlocked?.(chapterOne.id) === true);
E.clearGameState();
check("vymazanie uloženej hry (Začať odznova) odomknutie nezmaže", S.isChapterUnlocked?.(chapterOne.id) === true && store.has("mysterium-unlocks-v1"));
store.set("mysterium-unlocks-v1", "{poškodené");
check("poškodený záznam: nič neodomknuté, hra nespadne", S.isChapterUnlocked?.(chapterOne.id) === false);

// 5) staršie hry: uložená hra kapitoly I ju odomkne sama
store.clear();
E.saveGameState({ ...E.createNewGameState(), screen: "puzzle" });
S.migrateLegacySave?.(game);
check("staršia uložená hra: kapitola I odomknutá („legacy“)", S.isChapterUnlocked?.(chapterOne.id) === true && JSON.parse(store.get("mysterium-unlocks-v1")).chapters[chapterOne.id].via === "legacy");
store.clear();
E.saveGameState({ ...E.createNewGameState(), screen: "landing" });
S.migrateLegacySave?.(game);
check("bez rozohranej hry: nič sa neodomkne", S.isChapterUnlocked?.(chapterOne.id) === false);
store.clear();
S.migrateLegacySave?.(game);
check("bez uloženej hry: nič sa neodomkne", S.isChapterUnlocked?.(chapterOne.id) === false);
store.clear();
S.unlockChapter?.(chapterOne.id, "code");
E.saveGameState({ ...E.createNewGameState(), screen: "puzzle" });
S.migrateLegacySave?.(game);
check("prevzatie neprepíše existujúce odomknutie kódom", JSON.parse(store.get("mysterium-unlocks-v1")).chapters[chapterOne.id].via === "code");
check("verzia uloženej hry ostáva v2", read("engine/constants.ts").includes("mysterium-progress-v2"));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
