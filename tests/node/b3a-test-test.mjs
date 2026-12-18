// Test kroku B3a: dáta finále a logika enginu (bez obrazoviek).
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0; let warnings = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const warn = (n) => { console.log(`UPOZORNENIE ${n}`); warnings++; };

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0];
const F = chapter.finale;
const V = await import("./test-values.mjs");
const [A1, A2, A3] = V.actIds;
const P = V.place.acceptedAnswers; // [celý názov, skratka, kratší názov]
const has = name => typeof E[name] === "function";
for (const fn of ["getFinaleLocks", "unlockFinaleLock", "insertFinaleKey", "openFinaleChest", "submitFinalePlace", "isAnswerAccepted", "getAllowedTypos", "countTypos"]) check(`engine má funkciu ${fn}`, has(fn));

// --- dáta ---
check("kapitola má finále v dátach", Boolean(F));
const act3 = chapter.acts.find(a => a.id === "act-3");
check("koniec aktu III: zloženie kľúča (keyAssembly)", act3?.ending?.kind === "keyAssembly", act3?.ending?.kind);
check("koniec aktu III: odmena torn-photo-fragment-act-3", act3?.ending?.reward?.id === "torn-photo-fragment-act-3");
check("zámky finále: akt I, II, III", JSON.stringify(F?.chest?.lockActIds) === JSON.stringify(["act-1", "act-2", "act-3"]));
const sceneItems = chapter.scenes.flatMap(s => s.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item.id);
check("kľúč pre stredný zámok je odmena scény 10", F?.chest?.keyItemId === "golden-pressburg-key-complete" && sceneItems.includes(F.chest.keyItemId));
const endingIds = chapter.acts.map(a => a.ending?.reward?.id).filter(Boolean);
check("fotografia: 4 útržky (3 z koncov aktov + 1 z truhlice)", F?.photo?.fragmentIds?.length === 4 && endingIds.every(id => F.photo.fragmentIds.includes(id)) && F.photo.fragmentIds.includes(F.chest.reward.id), JSON.stringify(F?.photo?.fragmentIds));
check("fotografia: zdroj obrázka je v dátach", typeof F?.photo?.imageSrc === "string" && F.photo.imageSrc.length > 0, F?.photo?.imageSrc);
check("ďalšie miesto: názov je prvá prijímaná odpoveď, Hviezdoslavovo námestie 1", F?.nextPlace?.name === P[0] && /Hviezdoslavovo námestie 1/.test(F?.nextPlace?.address ?? ""), F?.nextPlace?.address);
check("ďalšie miesto: tri prijaté odpovede (celý názov, skratka veľkými písmenami, kratší názov)", P.length === 3 && P[1] === P[1].toUpperCase() && P[1].length <= 4 && P[0].endsWith(P[2].split(" ").at(-1)));
check("záverečný text je v dátach", (F?.ending?.paragraphs?.length ?? 0) > 0);
// od videa 3 (Strážca prináša truhlicu) má Strážca video; bez neho ostáva text s pokračovaním
check("Strážca: tlačidlo Preskočiť a video v dátach", F?.guardian?.skipLabel === "Preskočiť" && /\.mp4$/.test(F?.guardian?.videoSrc ?? ""));
if (F?.nextPlace?.isPlaceholder) warn(`ďalšie miesto „${F.nextPlace.name}“ je dočasný údaj (isPlaceholder) – pred vydaním nahradiť`);

// --- zámky ---
const start = { ...E.createNewGameState(), screen: "puzzle", currentSceneIndex: 9, currentActId: "act-3" };
const locks = s => E.getFinaleLocks(chapter, s);
check("kódy zámkov = číslice predmetov aktov podľa poradia (z dát scén)", locks(start).map(l => l.code.join("")).join(" ") === V.actIds.map(V.codeText).join(" ") && locks(start).every(l => l.code.length === 3));
check("číslice predmetov bez zmeny (odtlačok)", await V.digitsUnchanged());
check("na začiatku je na rade zámok I", locks(start).map(l => `${l.lockLabel}:${l.isOpen ? "o" : "z"}${l.isNext ? "*" : ""}`).join(" ") === "I:z* II:z III:z");
let r = E.unlockFinaleLock(chapter, start, "act-2", V.codeOf(A2));
check("zámok II pred zámkom I sa neotvorí", r.result === "notNext" && r.gameState === start, r.result);
r = E.unlockFinaleLock(chapter, start, "act-1", V.wrongCodeOf(A1));
check("zlý kód nič neotvorí (stav bez zmeny)", r.result === "wrong" && r.gameState === start, r.result);
r = E.unlockFinaleLock(chapter, start, "act-1", V.codeOf(A1));
check("správny kód otvorí zámok I", r.result === "opened" && locks(r.gameState)[0].isOpen, r.result);
let s = r.gameState;
check("príznak „zámok I otvorený“ je v uložení (flags)", s.flags["finale-lock-open-act-1"] === true, JSON.stringify(s.flags));
r = E.unlockFinaleLock(chapter, s, "act-1", V.codeOf(A1));
check("opakované otvorenie zámku I nič nezmení", r.result === "alreadyOpen" && r.gameState === s, r.result);
r = E.unlockFinaleLock(chapter, s, "act-3", V.codeOf(A3));
check("zámok III pred zámkom II sa neotvorí", r.result === "notNext" && r.gameState === s, r.result);
r = E.insertFinaleKey(chapter, s);
check("kľúč sa nedá vložiť pred tromi zámkami", r.result === "locksClosed" && r.gameState === s, r.result);
s = E.unlockFinaleLock(chapter, s, "act-2", V.codeOf(A2)).gameState;
s = E.unlockFinaleLock(chapter, s, "act-3", V.codeOf(A3)).gameState;
check("všetky tri zámky otvorené", locks(s).every(l => l.isOpen) && !locks(s).some(l => l.isNext));
r = E.unlockFinaleLock(chapter, s, "act-9", ["1", "2", "3"]);
check("neexistujúci zámok nič nezmení", r.gameState === s, r.result);

// --- kľúč a truhlica ---
r = E.insertFinaleKey(chapter, s);
check("bez Zlatého kľúča v inventári sa nedá vložiť", r.result === "missingKey" && r.gameState === s, r.result);
const keyItem = chapter.scenes[9].events[0].actions.find(a => a.type === "addInventoryItem" && a.item.id === F.chest.keyItemId).item;
s = { ...s, inventory: [...s.inventory, keyItem] };
r = E.openFinaleChest(chapter, s);
check("truhlica sa neotvorí pred vložením kľúča", r.result === "keyNotInserted" && r.gameState === s, r.result);
r = E.insertFinaleKey(chapter, s);
check("kľúč sa vloží po troch zámkoch", r.result === "inserted" && r.gameState.flags["finale-key-inserted"] === true, r.result);
s = r.gameState;
check("opakované vloženie kľúča nič nezmení", E.insertFinaleKey(chapter, s).result === "alreadyInserted");
r = E.openFinaleChest(chapter, s);
const count4 = st => st.inventory.filter(i => i.id === F.chest.reward.id).length;
check("truhlica sa otvorí a pridá štvrtý útržok", r.result === "opened" && count4(r.gameState) === 1 && r.gameState.flags["finale-chest-opened"] === true, r.result);
s = r.gameState;
let again = s; for (let i = 0; i < 4; i++) again = E.openFinaleChest(chapter, again).gameState;
check("štvrtý útržok iba raz (4× otvorenie)", count4(again) === 1 && E.openFinaleChest(chapter, s).result === "alreadyOpen");
E.saveGameState(s);
const reloaded = E.loadRepairedGameState(game);
check("po F5 (uloženie a načítanie) ostanú zámky, kľúč a truhlica", ["finale-lock-open-act-1", "finale-lock-open-act-2", "finale-lock-open-act-3", "finale-key-inserted", "finale-chest-opened"].every(f => reloaded?.flags[f] === true) && count4(reloaded) === 1);
check("po F5 už truhlicu nejde otvoriť druhýkrát", E.openFinaleChest(chapter, reloaded).result === "alreadyOpen" && count4(E.openFinaleChest(chapter, reloaded).gameState) === 1);

// --- tolerancia preklepov ---
check("počet povolených preklepov: 4 písmená 0, 5 písmen 1, 10 písmen 2", E.getAllowedTypos("abcd") === 0 && E.getAllowedTypos("abcde") === 1 && E.getAllowedTypos("abcdefghi") === 1 && E.getAllowedTypos("abcdefghij") === 2 && E.getAllowedTypos(P[1]) === 0);
check("preklep: výmena dvoch susedných písmen = 1", E.countTypos("divadlo", "divdalo") === 1);
const accepted = F?.nextPlace?.acceptedAnswers ?? [];
const full = P[0], plainFull = V.plain(full), abbr = P[1], short = P[2];
const words = plainFull.split(" ");
const table = [
  [full, true], [plainFull.toLowerCase(), true], [full.toUpperCase(), true],
  ["  " + words.join("   ").toLowerCase() + "  ", true], [V.typo.lastChanged(plainFull), true], [V.typo.swapped(plainFull, 4), true],
  [V.typo.lastDropped(plainFull), true], [V.typo.dropped(V.typo.doubled(plainFull, words[0].length + 4), plainFull.length - 2), true], [abbr.toLowerCase(), true], [abbr.split("").join(".") + ".", true],
  [short, true], [V.plain(short).toLowerCase(), true],
  ["", false], [words.at(-1), false], [words.slice(0, -1).join(" ") + " muzeum", false], [V.typo.lastChanged(abbr).toUpperCase(), false], [V.typo.swapped(abbr, 1), false],
  [words.map(w => w.slice(0, -1)).join(" "), false], ["Bratislavsky hrad", false], ["Narodne muzeum", false], ["Michalska brana", false],
];
for (const [input, expected] of table) {
  const got = E.isAnswerAccepted(input, accepted);
  check(`odpoveď č. ${table.findIndex(t => t[0] === input) + 1} → ${expected ? "prijatá" : "odmietnutá"}`, got === expected, `vyšlo ${got}`);
}
r = E.submitFinalePlace(chapter, s, "Bratislavsky hrad");
check("zlé miesto: príznak sa nenastaví", r.isCorrect === false && r.gameState === s);
r = E.submitFinalePlace(chapter, s, plainFull.toLowerCase());
check("správne miesto: príznak „miesto zadané“", r.isCorrect === true && r.gameState.flags["finale-place-solved"] === true);
check("opakované zadanie miesta nič nezdvojí", E.submitFinalePlace(chapter, r.gameState, abbr).gameState === r.gameState);

// --- kapitola bez finále ---
const noFinale = { ...chapter, finale: undefined };
check("kapitola bez finále: žiadne zámky, nič sa nezmení", E.getFinaleLocks(noFinale, start).length === 0 && E.unlockFinaleLock(noFinale, start, "act-1", V.codeOf(A1)).gameState === start && E.openFinaleChest(noFinale, start).gameState === start);

console.log(failed ? `TEST: ${failed} chýb${warnings ? `, ${warnings} upozornení` : ""}` : `TEST: všetko OK${warnings ? `, ${warnings} upozornenie` : ""}`);
