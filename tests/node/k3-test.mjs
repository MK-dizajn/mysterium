// Test kroku K3: obrazovky overujú kód iba cez jednu funkciu (verifyUnlockCode), stav „Overujem…“, chyba servera.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const screen = read("components/screens/UnlockCodeScreen.tsx"), page = read("app/page.tsx"), menu = read("components/screens/ChapterMenuScreen.tsx");
check("obrazovka kódu volá iba overovaciu funkciu (nie porovnanie odtlačkov)", screen.includes("verifyUnlockCode") && !screen.includes("findUnlockCode"));
check("hra (page) neporovnáva odtlačky priamo", !page.includes("findUnlockCode"));
check("čakanie na overenie: „Overujem…“, tlačidlo vypnuté, aria-busy", screen.includes("Overujem…") && /aria-busy=\{isVerifying\}/.test(screen) && /disabled=\{!value\.trim\(\) \|\| isVerifying\}/.test(screen));
check("server nedostupný: vlastná správa", screen.includes("\"unavailable\"") && screen.includes("Kód sa teraz nedá overiť. Skontroluj pripojenie a skús znova."));
check("menu: „Mám kód časti“ pri odomknutej kapitole", menu.includes("Mám kód časti"));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
