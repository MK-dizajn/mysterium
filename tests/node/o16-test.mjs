// Krok M3 (scéna 4): kryptex so 4 krúžkami, rok z pamätnej tabule, pergamen s číslicou.
// Rok aj meno zakladateľa sa čítajú z dát hry, v teste nie sú napísané.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch = game.chapters[0];
const s4 = ch.scenes.find(s => s.id === "venturska-brana-spomienok");
const item = (s4?.events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item;
const mg = item?.minigame;
const year = mg?.answer ?? "";
const plain = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// ===== Logika
const spec = { type: "cryptex", answer: "2468" };
const start = E.createCryptexState(spec);
check("začiatok: štyri krúžky na 0 a nie je riešenie", JSON.stringify(start) === "[0,0,0,0]" && !E.isCryptexSolved(spec, start));
check("krúžok sa točí dokola (po 9 príde 0, pred 0 je 9)", E.turnCryptexRing([9, 0, 0, 0], 0, 1)[0] === 0 && E.turnCryptexRing([0, 0, 0, 0], 1, -1)[1] === 9);
check("ťah o viac číslic (aj cez celé otočenie)", E.turnCryptexRing([0, 5, 0, 0], 1, 3)[1] === 8 && E.turnCryptexRing([0, 5, 0, 0], 1, -12)[1] === 3);
check("otočí sa iba jeden krúžok, ostatné ostanú", JSON.stringify(E.turnCryptexRing([1, 2, 3, 4], 2, 1)) === "[1,2,4,4]");
check("neplatný krúžok nič nezmení", JSON.stringify(E.turnCryptexRing([1, 2, 3, 4], 7, 1)) === "[1,2,3,4]");
check("správne nastavenie otvorí kryptex", E.isCryptexSolved(spec, [2, 4, 6, 8]) && !E.isCryptexSolved(spec, [2, 4, 6, 9]) && !E.isCryptexSolved(spec, [2, 4, 6]));
check("kontrola uloženého stavu", E.isValidCryptexState([0, 9, 5, 1], 4) && !E.isValidCryptexState([0, 1, 2], 4) && !E.isValidCryptexState([0, 1, 2, 10], 4) && !E.isValidCryptexState([0, 1, 2, 1.5], 4) && !E.isValidCryptexState("x", 4) && !E.isValidCryptexState(null, 4));

// ===== Dáta scény 4
check("scéna 4: Pečať vzdelanosti má mini hru kryptex", item?.id === "evidence-academia-seal" && mg?.type === "cryptex");
check("riešenie: štyri číslice (rok z tabule), začiatok nie je riešením", /^\d{4}$/.test(year) && !E.isCryptexSolved(mg, E.createCryptexState(mg)));
check("tlačidlo „Potiahnuť za konce“", mg?.submitLabel === "Potiahnuť za konce");
check("nápovedy zadarmo: 3, iba „Preskočiť (−10)“; bez pokuty pre čítačku", mg?.hints?.length === 3 && mg.accessibleFreeSkip === true);
check("nápoveda 1: tmavá kovová tabuľa (nie vytesaný na doske)", /na tmavej kovovej tabuli/.test(mg?.hints?.[0] ?? "") && !/vytesan|doske/.test(mg.hints[0]));
check("nápoveda 2: dva časové údaje, storočie nestačí", /dva časové údaje/.test(mg?.hints?.[1] ?? "") && /Storočie ti nestačí/.test(mg.hints[1]));
check("nápoveda 3: všetky štyri číslice riešenia v poradí", (mg?.hints?.[2]?.match(/\d/g) ?? []).join("") === year);
check("v kryptexe pergamen s číslicou; po hre ostane kryptex (pravidlo schránky)", mg?.compartment?.look?.shape === "cryptex" && mg.compartment.look.contents === "digit" && /pergamen/.test(mg.compartment.openText));
const mgTexts = mg ? [mg.intro, mg.submitLabel, mg.wrongText, mg.solvedText, mg.compartment.openText, mg.hints[0], mg.hints[1]] : [];
check("v textoch mini hry (okrem 3. nápovedy) nie je žiadna číslica", mgTexts.length === 7 && mgTexts.every(t => !/[0-9]/.test(t)));
check("zlý rok neprezradí, ktorý krúžok nesedí", /Niektorý krúžok/.test(mg?.wrongText ?? "") && !/prv|druh|tret|štvrt/.test(mg.wrongText));

// Rok je v celej hre iba v riešení a v 3. nápovede kryptexu.
const hits = [];
// Aj rozdelené číslice („1 · 2 · 3 · 4“) – medzi číslicami najviac 3 iné znaky.
const yearPattern = new RegExp(year.split("").join("\\D{0,3}"));
const walk = (node, path) => {
  if (typeof node === "string") { if (yearPattern.test(node)) hits.push(path); return; }
  if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
};
walk(game, "hra");
const allowed = hits.filter(p => /minigame\.answer$/.test(p) || /minigame\.hints\.2$/.test(p));
check("rok je v texte hry iba v 3. nápovede kryptexu (a v riešení)", year.length === 4 && hits.length === 2 && allowed.length === 2, hits.join(", "));
check("príbeh miesta a artefakt: „v 15. storočí“", /bola založená v 15\. storočí z podnetu/.test(s4.history.fullText) && /bola založená v 15\. storočí\.$/.test(s4.artifact.shortFact));
check("úloha bez zmeny: nápovedy úlohy bez roku, odpoveď je meno zakladateľa", s4.puzzle.hints.length === 3 && s4.puzzle.hints.every(h => !h.includes(year)) && s4.puzzle.hints[2].startsWith("Správna odpoveď je"));

// Meno zakladateľa (odpoveď úlohy) nie je v textoch mini hry ani v kresbe.
const nameParts = [...new Set(s4.puzzle.acceptedAnswers.flatMap(a => plain(a).split(/\s+/)).filter(w => w.length >= 5))];
const art = read("components/minigames/CryptexArt.tsx");
const gameUi = read("components/minigames/CryptexGame.tsx");
check("meno zakladateľa nie je v textoch mini hry", nameParts.length >= 1 && [...mgTexts, mg.hints[2]].every(t => nameParts.every(n => !plain(t).includes(n))), nameParts.join(", "));
check("meno zakladateľa ani rok nie sú v kresbe kryptexu a v hre", nameParts.every(n => !plain(art).includes(n) && !plain(gameUi).includes(n)) && !art.includes(year) && !gameUi.includes(year));
const artTexts = [...art.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1].trim());
check("v kresbe sú iba číslice krúžkov a číslica na pergamene (žiadny pevný nápis)", artTexts.length >= 4 && artTexts.every(t => /^\{(previous|value|next|digit)\}$/.test(t)), artTexts.join(" "));

// Bez 4 rovnakých slov za sebou zo zadania, otázky, nápovied úlohy a Rady pátrača.
const words = t => t.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
const grams = t => { const w = words(t); return new Set(w.slice(0, -3).map((_, i) => w.slice(i, i + 4).join(" "))); };
const objective = [s4.investigation.objective, s4.investigation.detectiveHint, s4.puzzle.answerLabel, s4.puzzle.question, ...s4.puzzle.hints].join(" ");
const shared = [...mgTexts, mg.hints[2]].flatMap(t => [...grams(t)]).filter(g => grams(objective).has(g));
check("texty mini hry neopakujú úlohu scény (žiadne 4 rovnaké slová za sebou)", shared.length === 0, shared.join(" | "));

// ===== Obrazovka
const frame = read("components/minigames/MiniGame.tsx");
check("rámec: kryptex, uložený stav sa overí (poškodený = začiatok 0 · 0 · 0 · 0)", /spec\.type === "cryptex"/.test(frame) && /isValidCryptexState\(saved, spec\.answer\.length\) \? saved : createCryptexState\(spec\)/.test(frame) && /<CryptexGame/.test(frame));
check("rámec: nastavené krúžky idú do otvárania kryptexu", /values=\{spec\.type === "cryptex" \? values : undefined\}/.test(frame));
check("ovládanie: tlačidlá ▲ ▼ pre každý krúžok", /data-ring-up/.test(gameUi) && /data-ring-down/.test(gameUi) && /aria-label=\{`Krúžok \$\{ring \+ 1\}: o jeden vyššie`\}/.test(gameUi) && /h-11 w-full min-w-11/.test(gameUi));
check("ovládanie: krúžok je „otočný ovládač“ pre čítačku (šípky)", /role="spinbutton"/.test(gameUi) && /aria-valuenow=\{values\[ring\]\}/.test(gameUi) && /aria-label=\{`Krúžok \$\{ring \+ 1\} zo \$\{ringCount\}`\}/.test(gameUi) && /ArrowUp/.test(gameUi) && /ArrowDown/.test(gameUi));
check("ovládanie: ťah prstom hore a dole (18 px na číslicu)", /DRAG_STEP_PX = 18/.test(gameUi) && /onPointerMove/.test(gameUi) && /setPointerCapture/.test(gameUi) && /touch-none/.test(gameUi));
check("zvuky: cvaknutie, zlý rok, krúžky zapadnú; bez puzzle-success", /play\("dial-click"\)/.test(gameUi) && /play\("minigame-wrong"\)/.test(gameUi) && /play\("minigame-correct-step"\)/.test(gameUi) && !/puzzle-success/.test(gameUi));
check("vibrácia: cvaknutie, zlý rok, zapadnutie", /vibrate\(HAPTIC\.step\)/.test(gameUi) && /vibrate\(HAPTIC\.wrong\)/.test(gameUi) && /vibrate\(HAPTIC\.lock\)/.test(gameUi));
check("zlý rok: kryptex sa zatrasie", /minigame-shake/.test(gameUi));
check("zapadnuté krúžky chvíľu ostanú (0,9 s, pri vypnutých animáciách 0,3 s)", /SOLVED_SHOW_MS = 900/.test(gameUi) && /REDUCED_SOLVED_SHOW_MS = 300/.test(gameUi));

const sc = read("components/minigames/SecretCompartment.tsx");
const css = read("app/globals.css");
check("schránka: kryptex pri shape „cryptex“ (súbor CryptexArt.tsx)", /look\.shape === "cryptex"/.test(sc) && /import \{ CryptexArt \} from "\.\/CryptexArt"/.test(sc) && /export function CryptexArt/.test(art));
check("pravidlo: po hre ostane otvorený kryptex (v ňom iba číslica)", /return look\?\.contents === "digit";/.test(sc));
check("pokojný obrázok: krúžky pootočené o pol číslice a zakryté pergamenom", /turn === "half" \? -13 : 0/.test(art) && /frame === "open" \? "half"/.test(art) && /data-compartment-contents="digit" className="cryptex-parchment"/.test(art));
check("otvorenie: koncovky, pergamen zo štrbiny, rozvinutie, pootočenie krúžkov", ["cryptex-cap-left", "cryptex-cap-right", "cryptex-roll-out", "cryptex-unroll", "cryptex-ring-turn", "cryptex-lock"].every(k => css.includes(`@keyframes ${k}`)) && /\.cryptex--animated \.cryptex-parchment/.test(css));
check("vypnuté animácie: kryptex bez pohybu", /\.cryptex \*,/.test(css));
const brass = (art.match(/id=\{id\("brass"\)\}[\s\S]*?<\/linearGradient>/) ?? [""])[0];
const stops = [...brass.matchAll(/stopColor="#([0-9a-f]{6})"/g)].map(m => m[1]);
const isBrightYellow = hex => { const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); const max = Math.max(r, g, b), min = Math.min(r, g, b); return max > 0.8 && (max - min) / max > 0.45; };
check("koncovky z matnej starej mosadze (nie jasne žltá)", stops.length === 3 && stops.every(h => !isBrightYellow(h)), stops.join(", "));
check("vlastný medailón (kniha s korunou), nie znak mesta", /function BookMedallion/.test(art) && !/erb|znak mesta|coat/i.test(art.replace(/nie znak mesta ani erb/g, "")));

// ===== Dokumenty
const z = read("docs/ZOZNAM-ZVUKOV.md");
const nm = read("docs/NAVRH-MINIHIER.md");
const sh = read("docs/SUPIS-HLASOV.md");
const k = read("docs/KONTROLA-PRED-VYDANIM.md");
check("ZOZNAM-ZVUKOV: dial-click a minigame-correct-step aj v scéne 4", /`dial-click\.mp3`[^\n]*scény 4 a 9/.test(z) && /`minigame-correct-step\.mp3`[^\n]*scény 2(, 3)? a 4/.test(z));
check("NAVRH-MINIHIER: M3 hotová, tabuľa kovová, overené podľa fotky", /\| M3 \|[^\n]*hotov/.test(nm) && /kovová s vystúpeným písmom/.test(nm));
const line30 = sh.split("\n").find(l => l.startsWith("| 30 |")) ?? "";
check("SUPIS-HLASOV #30: „v 15. storočí“, bez roku", /v 15\. storočí/.test(line30) && !line30.includes(year));
check("KONTROLA: čitateľnosť tabule Academie naživo", /Tabuľa Academie Istropolitany je naživo čitateľná/.test(k));

console.log(failed ? `\n${failed} FAIL` : "\nvšetko OK");
