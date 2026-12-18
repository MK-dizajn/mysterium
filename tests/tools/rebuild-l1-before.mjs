// Obnoví l1-answers-before.json: prijaté odpovede každej scény zo stavu tesne pred krokom L1 (commit ec97806~1).
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const repo = "C:/Users/milos/Documents/Projekty/mysterium";
const rev = "ec97806~1";
const files = execSync(`git ls-tree --name-only ${rev} data/chapter-one/`, { cwd: repo }).toString().trim().split("\n");
const out = {};
for (const f of files) {
  if (!f.endsWith(".ts")) continue;
  const src = execSync(`git show ${rev}:${f}`, { cwd: repo }).toString("utf8");
  const id = src.match(/: Scene = \{\s*id:\s*"([^"]+)"/)?.[1];
  const block = src.match(/acceptedAnswers:\s*\[([\s\S]*?)\]/)?.[1];
  if (!id || !block || !/: Scene = /.test(src)) continue;
  out[id] = [...block.matchAll(/"([^"]*)"/g)].map(m => m[1]);
}
writeFileSync(new URL("./l1-answers-before.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join("\n"));
