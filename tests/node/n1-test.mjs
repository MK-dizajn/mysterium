// Test krokov N0 (rámec mini hier) a N1 (scéna 9: dátum na číselníkoch + tajná schránka).
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const E = await import("./engine/index.ts");
const C = await import("./engine/constants.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const ch = game.chapters[0];
const itemOf = s => (s.events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item;
const s9 = ch.scenes[8];
const tooth3 = itemOf(s9);

// ===== N0: rámec
check("pokuta za „Preskočiť“ je 10 bodov", C.SKIP_PENALTY === 10);
const fresh = E.createNewGameState();
check("nová hra: prázdny zoznam preskočených a stav mini hier", Array.isArray(fresh.skippedCodeItemIds) && fresh.skippedCodeItemIds.length === 0 && fresh.minigameState && Object.keys(fresh.minigameState).length === 0);
const base = { ...fresh, score: 500, inventory: [tooth3] };
const sk = E.skipCodeDigit?.(base, tooth3.id);
check("preskočenie: číslica nájdená, odhalená, preskočená, −10 bodov", sk && sk.foundCodeItemIds.includes(tooth3.id) && sk.revealedCodeItemIds.includes(tooth3.id) && sk.skippedCodeItemIds.includes(tooth3.id) && sk.score === 490, JSON.stringify(sk && [sk.score, sk.skippedCodeItemIds]));
check("preskočenie druhýkrát: nič sa nezmení (žiadna ďalšia pokuta)", E.skipCodeDigit?.(sk, tooth3.id) === sk);
const skFree = E.skipCodeDigit?.(base, tooth3.id, { free: true });
check("preskočenie pre čítačku: bez pokuty", skFree?.score === 500 && skFree.foundCodeItemIds.includes(tooth3.id));
check("preskočenie predmetu, ktorý hráč nemá: nič", E.skipCodeDigit?.(fresh, tooth3.id) === fresh);
const low = E.skipCodeDigit?.({ ...base, score: 4 }, tooth3.id);
check("pokuta neklesne pod 0 bodov", low?.score === 0);
const found = E.markCodeDigitFound({ ...base }, tooth3.id);
check("už nájdená číslica sa nedá preskočiť (bez pokuty)", E.skipCodeDigit?.(found, tooth3.id) === found);
const withState = E.setMinigameState?.(base, tooth3.id, { values: [3, 2, 1], hintsRead: 1 });
check("stav mini hry sa uloží pod predmet", JSON.stringify(withState?.minigameState?.[tooth3.id]) === JSON.stringify({ values: [3, 2, 1], hintsRead: 1 }));
store.clear(); E.saveGameState({ ...withState, screen: "history" });
const loaded = E.loadRepairedGameState(game);
check("uloženie v2: stav mini hry aj preskočené prežijú F5", JSON.stringify(loaded?.minigameState) === JSON.stringify(withState.minigameState) && Array.isArray(loaded.skippedCodeItemIds));
store.clear(); const old = { ...fresh, screen: "history" }; delete old.minigameState; delete old.skippedCodeItemIds;
localStorage.setItem("mysterium-progress-v2", JSON.stringify(old));
const oldLoaded = E.loadRepairedGameState(game);
check("staré uloženie bez nových polí: doplnia sa prázdne", Array.isArray(oldLoaded?.skippedCodeItemIds) && oldLoaded.minigameState && typeof oldLoaded.minigameState === "object");
check("kľúč uloženia ostáva v2", C.SAVE_KEY === "mysterium-progress-v2");

// zvuky: pripravené miesta, ticho kým súbory nie sú
const sm = read("lib/soundManager.ts");
check("zvuky mini hier pripravené (dial-click, minigame-wrong, compartment-open, digit-reveal, hint-open), zatiaľ ticho", ["dial-click", "minigame-wrong", "compartment-open", "digit-reveal", "hint-open"].every(id => sm.includes(`"${id}"`)) && /ready: false/.test(sm));
check("vibrácia: iba ak ju prehliadač vie", /navigator\.vibrate/.test(read("lib/haptics.ts")) && /typeof navigator/.test(read("lib/haptics.ts")));

// ===== N1: scéna 9
const mg = tooth3?.minigame;
check("scéna 9: mini hra „dátum na číselníkoch“", mg?.type === "dateDials" && mg.dials?.length === 3, JSON.stringify(mg?.type));
check("číselníky: deň 1–31, mesiac I–XII, rok", mg?.dials?.[0].values.length === 31 && mg.dials[1].values.join(",") === "I,II,III,IV,V,VI,VII,VIII,IX,X,XI,XII" && mg.dials[2].values.includes("1805"));
check("správny dátum 26 · XII · 1805 (z pamätnej tabule)", mg?.dials?.map(d => d.answer).join(" ") === "26 XII 1805");
check("tri stupne nápovedy", mg?.hints?.length === 3 && mg.hints[0].includes("pamätnej tabuli") && mg.hints[1].includes("rímskou") && mg.hints[2].includes("26") && mg.hints[2].includes("XII") && mg.hints[2].includes("1805"));
check("tajná schránka po vyriešení", Boolean(mg?.compartment?.openText));
check("číslica bez zmeny (odtlačok), poradie a akt bez zmeny", (await V.digitsUnchanged()) && tooth3.evidenceOrder === 9 && tooth3.actId === "act-3");
check("predmet si nechal obrázok zubu (zobrazenie po objavení)", tooth3.inspect?.art === "keyTooth" && tooth3.inspect.artPart === 3);
// Od 7. 12. 2026 má mini hru aj scéna 2 (posuvné puzzle, test O15), od 8. 12. 2026 scéna 4 (kryptex, test O16).
const s2 = ch.scenes.find(s => s.id === "tajna-stopa-michalska");
const s4 = ch.scenes.find(s => s.id === "venturska-brana-spomienok");
// Od 8. 12. 2026 aj scéna 3 (lekárnické váhy, test O18). Mini hry kapitoly I sú scény 2, 3, 4 a 9.
const s3 = ch.scenes.find(s => s.id === "lekaren-u-salvatora");
// Od 9. 12. 2026 aj scéna 5 (tajný atrament, test O20).
const s5 = ch.scenes.find(s => s.id === "mirbachov-palac");
check("ostatné scény bez mini hry (scéna 2 posuvné puzzle, scéna 3 váhy, scéna 4 kryptex, scéna 5 tajný atrament)", itemOf(s2)?.minigame?.type === "slidingPuzzle" && itemOf(s3)?.minigame?.type === "scales" && itemOf(s4)?.minigame?.type === "cryptex" && itemOf(s5)?.minigame?.type === "secretInk" && ch.scenes.filter(s => s !== s9 && s !== s2 && s !== s3 && s !== s4 && s !== s5).every(s => !itemOf(s)?.minigame));
const st0 = E.createDateDialsState?.(mg);
check("začiatočné nastavenie nie je riešenie", st0 && !E.isDateDialsSolved(mg, st0));
let st = st0;
const target = mg.dials.map(d => d.values.indexOf(d.answer));
mg.dials.forEach((d, i) => { const delta = target[i] - st[i]; for (let k = 0; k < Math.abs(delta); k++) st = E.stepDateDial(mg, st, i, Math.sign(delta)); });
check("nastavenie 26 · XII · 1805 je riešenie", E.isDateDialsSolved?.(mg, st));
check("koliesko sa točí dokola (z I späť na XII)", (() => { let s = [...st0]; s[1] = 0; s = E.stepDateDial(mg, s, 1, -1); return s[1] === 11; })());
check("zlý mesiac (XI) nie je riešenie", !E.isDateDialsSolved?.(mg, st.map((v, i) => i === 1 ? 10 : v)));

// texty a hlasy bez zmeny
check("nahraté hlasy #57 a #58 bez zmeny", s9.cinematicAudioSrc === "/audio/hlas-057-rozpravac.mp3" && s9.voiceLineAudioSrc === "/audio/hlas-058-patrac.mp3");
// „Ukáž číslicu“ nahradilo „Preskočiť“
const insp = read("components/items/ItemInspector.tsx");
check("okno „Prezrieť“: „Ukáž číslicu“ nahradilo „Preskočiť (−10 bodov)“", !insp.includes("Ukáž číslicu") && insp.includes("Preskočiť (−${SKIP_PENALTY} bodov)"));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
