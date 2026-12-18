// Test kroku E5 (kódy, krok 2): odtlačky kódov, porovnanie, odomknutie aktov II a III.
// Iba skúšobné kódy (TEST-…); skutočné kódy sa nikde nepíšu.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const codesModule = await import("./data/unlock-codes.ts").catch(() => ({}));
// od menu kapitol je v zozname aj kód celej kapitoly I; tu sa kontrolujú kódy aktov
const codes = (codesModule.unlockCodes ?? []).filter(c => c.target?.actId);
const chapter = game.chapters[0];
const quests = chapter.quests;
const nodeSha = t => createHash("sha256").update(t, "utf8").digest("hex");

// 1) SHA-256 vo vlastnom kóde (funguje aj bez https)
check("SHA-256: prázdny text", E.sha256Hex?.("") === nodeSha(""));
check("SHA-256: „abc“", E.sha256Hex?.("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
const long = "Prešporok ukrýval viac než jeden kľúč. ".repeat(9);
check("SHA-256: dlhý text s diakritikou (viac blokov)", E.sha256Hex?.(long) === nodeSha(long));
for (let n = 50; n <= 70; n++) { const t = "x".repeat(n); if (E.sha256Hex?.(t) !== nodeSha(t)) { check(`SHA-256: dĺžka ${n}`, false); break; } if (n === 70) check("SHA-256: dĺžky 50 až 70 (hranica bloku)", true); }

// 2) porovnanie: veľké a malé písmená, medzery, pomlčky
const norm = E.normalizeUnlockCode;
check("porovnanie: malé písmená, medzery a pomlčky sa ignorujú", norm?.("test-aaaa") === "TESTAAAA" && norm?.("  t e s t a a a a ") === "TESTAAAA" && norm?.("TEST--AAAA") === "TESTAAAA");
check("odtlačok kódu = SHA-256 z upraveného kódu s predponou", E.hashUnlockCode?.("test-aaaa") === nodeSha("mysterium-unlock:TESTAAAA"));
const testCodes = [
  { id: "test-akt-2", codeHash: nodeSha("mysterium-unlock:TESTAAAA"), label: "Test II", target: { chapterId: chapter.id, actId: "act-2" } },
  { id: "test-akt-3", codeHash: nodeSha("mysterium-unlock:TESTBBBB"), label: "Test III", target: { chapterId: chapter.id, actId: "act-3" } },
];
check("správny kód (rôzne zápisy)", ["TEST-AAAA", "test aaaa", " Test-aaaa "].every(c => E.findUnlockCode?.(c, testCodes)?.id === "test-akt-2") && E.findUnlockCode?.("testbbbb", testCodes)?.id === "test-akt-3");
check("nesprávny a prázdny kód: nič", !E.findUnlockCode?.("TEST-AAAB", testCodes) && !E.findUnlockCode?.("", testCodes) && !E.findUnlockCode?.("   ", testCodes));

// 3) dáta kódov: iba odtlačky
check("dáta: dva kódy – akt II a akt III kapitoly I", codes.length === 2 && codes.map(c => c.target.actId).join() === "act-2,act-3" && codes.every(c => c.target.chapterId === chapter.id), JSON.stringify(codes.map(c => c.id)));
check("dáta: odtlačky SHA-256 (64 znakov), rôzne", codes.every(c => /^[0-9a-f]{64}$/.test(c.codeHash)) && new Set(codes.map(c => c.codeHash)).size === 2);
check("dáta: popisy kódov", codes[0]?.label === "Kapitola I · Akt II – Moc a poznanie" && codes[1]?.label === "Kapitola I · Akt III – Posledné tajomstvo");
const src = read("data/unlock-codes.ts");
check("dáta: v súbore nie je nič podobné čitateľnému kódu", src.length > 0 && !/\b[0-9A-Z]{4}-[0-9A-Z]{4}\b/.test(src) && !/\bcode\s*:/.test(src));
check("skúšobné kódy nie sú v hre platné", !E.findUnlockCode?.("TEST-AAAA", codes));

// 4) príchod pre akty II a III
const act2 = chapter.acts[1], act3 = chapter.acts[2];
check("akt II: „Vydaj sa k Academii Istropolitane“", act2.arrival?.title === "Vydaj sa k Academii Istropolitane" && act2.arrival?.text === "Druhá časť pátrania sa začína na Ventúrskej ulici. Zastav sa pri budove Academie Istropolitany s pamätnou tabuľou." && act2.arrival?.confirmLabel === "Som na mieste" && act2.arrival?.mapsLabel === "Otvoriť v mapách" && act2.arrival?.mapsQuery.includes("Academia Istropolitana"));
check("akt III: „Vydaj sa k Maximiliánovej fontáne“", act3.arrival?.title === "Vydaj sa k Maximiliánovej fontáne" && act3.arrival?.text === "Posledná časť pátrania sa začína na Hlavnom námestí, pri fontáne v jeho strede." && act3.arrival?.confirmLabel === "Som na mieste" && act3.arrival?.mapsQuery.includes("Maximiliánova fontána"));
check("akt I: bez vlastného príchodu (používa „Vydaj sa k Michalskej bráne“)", !chapter.acts[0].arrival && chapter.arrival.title === "Vydaj sa k Michalskej bráne");

// 5) odomknutie = poctivé prejdenie predošlých aktov
function step(s) {
  if (s.screen === "puzzle") return E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
  if (s.screen === "history") return E.continueAfterHistory(s, chapter);
  if (s.screen === "actTransition") return E.completeActEnding(chapter, s);
  if (s.screen === "finaleGuardian") return E.leaveFinaleGuardian(chapter, s);
  if (s.screen === "finaleChest") {
    const next = E.getFinaleLocks(chapter, s).find(l => l.isNext);
    if (next) return E.unlockFinaleLock(chapter, s, next.actId, next.code).gameState;
    if (!s.flags["finale-chest-opened"]) return E.openFinaleChest(chapter, E.insertFinaleKey(chapter, s).gameState).gameState;
    return E.leaveFinaleChest(chapter, s);
  }
  if (s.screen === "finalePhoto") return s.flags["finale-photo-assembled"] ? E.leaveFinalePhoto(chapter, s) : E.markFinalePhotoAssembled(chapter, s);
  if (s.screen === "finalePlace") return s.flags["finale-place-solved"] ? E.leaveFinalePlace(chapter, s) : E.submitFinalePlace(chapter, s, V.place.acceptedAnswers[1]).gameState;
  return s;
}
let ref = E.applyGameActions({ ...E.createNewGameState(), screen: "puzzle" }, chapter.scenes[0].guardianVideo.completeActions, quests);
ref = { ...ref, flags: { ...ref.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const refAt = {}; let r = ref; let guard = 0;
while (r.screen !== "finish" && guard++ < 200) { r = step(r); if (r.screen === "puzzle" && !refAt[r.currentActId] && r.currentActId !== "act-1") refAt[r.currentActId] = r; }
const ids = list => list.map(i => i.id).sort().join(",");
for (const [i, actId] of [[0, "act-2"], [1, "act-3"]]) {
  const code = testCodes[i];
  const u = E.createUnlockedGameState?.(game, code);
  const want = refAt[actId];
  if (!u) { check(`${actId}: odomknutie vytvorí uloženú hru`, false); continue; }
  check(`${actId}: obrazovka „Vydaj sa…“, správny akt a scéna`, u.screen === "intro" && u.currentActId === actId && u.currentSceneIndex === want.currentSceneIndex && u.currentChapterIndex === 0, `${u.screen} ${u.currentActId} ${u.currentSceneIndex}`);
  check(`${actId}: plné body za preskočené akty (ako bez nápovedy)`, u.score === want.score && u.score > 0 && Object.keys(u.hintsUsed).length === 0, `${u.score} / ${want.score}`);
  check(`${actId}: Inventár ako po poctivom prejdení (zápis, predmety, útržky)`, ids(u.inventory) === ids(want.inventory), `${u.inventory.length} / ${want.inventory.length}`);
  check(`${actId}: artefakty a úlohy ako po prejdení`, ids(u.artifacts) === ids(want.artifacts) && JSON.stringify(u.quests) === JSON.stringify(want.quests));
  check(`${actId}: všetky príznaky z poctivého prejdenia`, Object.entries(want.flags).every(([k, v]) => u.flags[k] === v));
  check(`${actId}: videá A a B označené ako videné, zápis prečítaný, príznak kódu`, u.flags.seen_intro_city_video && u.flags.seen_guardian_handover_video && u.flags.read_detective_note_nulty_bod && u.flags[`unlocked_by_code_${code.id}`]);
  const secret = u.inventory.filter(it => it.secretCode).map(it => it.id);
  check(`${actId}: číslice predmetov nájdené (nie odhalené tlačidlom)`, secret.length > 0 && secret.every(id => u.foundCodeItemIds.includes(id)) && u.revealedCodeItemIds.length === 0, `${secret.length} predmetov`);
  store.clear(); E.saveGameState(u); const loaded = E.loadRepairedGameState(game);
  check(`${actId}: F5 / „Pokračovať“ – uložená hra sa načíta bez zmeny`, JSON.stringify(loaded) === JSON.stringify(u));
  let s = { ...u, screen: "puzzle" }; let g = 0;
  while (s.screen !== "finish" && g++ < 200) s = step(s);
  check(`${actId}: s kódom sa dá dohrať do konca (vrátane zámkov truhlice), skóre 1010`, s.screen === "finish" && s.score === 1010, `${s.screen} ${s.score}`);
}
check("odomknutie neznámeho aktu: nič", E.createUnlockedGameState?.(game, { ...testCodes[0], target: { chapterId: chapter.id, actId: "act-9" } }) === null);
check("odomknutie inej kapitoly: nič", E.createUnlockedGameState?.(game, { ...testCodes[0], target: { chapterId: "neexistuje", actId: "act-2" } }) === null);

// 6) obrazovka „Vydaj sa…“ berie príchod aktu
const page = read("app/page.tsx");
check("hra: „Vydaj sa…“ podľa aktu (inak kapitola)", /arrival \?\? currentChapter\.arrival|\.arrival \?\?/.test(page));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
