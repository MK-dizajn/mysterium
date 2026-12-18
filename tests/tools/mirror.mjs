// Kópia projektu na testy v Node: zdrojáky, dáta a dokumenty; v súboroch .ts dostanú relatívne
// importy príponu (.ts alebo /index.ts), aby ich Node vedel načítať priamo.
// Použitie: node mirror.mjs <cieľový priečinok>
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
const PROJECT = "C:/Users/milos/Documents/Projekty/mysterium";
const target = resolve(process.argv[2]);
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const dir of ["app", "components", "data", "engine", "hooks", "lib", "types", "docs", "public/videos", "public/audio", "public/images"]) {
  if (existsSync(join(PROJECT, dir))) cpSync(join(PROJECT, dir), join(target, dir), { recursive: true });
}
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let fixed = 0;
for (const file of walk(target).filter(f => f.endsWith(".ts"))) {
  const src = readFileSync(file, "utf8");
  const out = src.replace(/(from\s+|import\()(["'])(\.{1,2}\/[^"']+?)\2/g, (all, kw, q, spec) => {
    if (/\.(ts|tsx|js|mjs|json)$/.test(spec)) return all;
    const base = resolve(dirname(file), spec);
    if (existsSync(base + ".ts")) return `${kw}${q}${spec}.ts${q}`;
    if (existsSync(join(base, "index.ts"))) return `${kw}${q}${spec}/index.ts${q}`;
    return all;
  });
  if (out !== src) { writeFileSync(file, out); fixed++; }
}
console.log(`kópia: ${target} (upravených súborov: ${fixed})`);
