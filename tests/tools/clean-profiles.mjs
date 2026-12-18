// Zmaže profily testovacieho Chromu (chrome-profile-*) iba v pracovnom priečinku testov.
// Použitie: node clean-profiles.mjs <pracovný priečinok>
import { readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
if (!process.argv[2]) throw new Error("Chýba pracovný priečinok testov.");
const sp = resolve(process.argv[2]);
const names = readdirSync(sp, { withFileTypes: true }).filter(d => d.isDirectory() && /^chrome-profile-/.test(d.name)).map(d => d.name);
let ok = 0, bad = 0;
for (const name of names) {
  const p = join(sp, name);
  if (dirname(p) !== sp) continue;
  try { rmSync("\\\\?\\" + p, { recursive: true, force: true, maxRetries: 3 }); ok++; } catch (e) { bad++; if (bad <= 3) console.log(name, e.code); }
}
const left = readdirSync(sp).filter(n => /^chrome-profile-/.test(n)).length;
console.log(`priecinok: ${sp}`);
console.log(`zmazane: ${ok}, chyby: ${bad}, ostalo: ${left}`);
