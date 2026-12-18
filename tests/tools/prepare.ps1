# Priprava pracovneho priecinka testov (mimo projektu): cerstva kopia projektu pre Node,
# ulozene hry pre testy v prehliadaci a fixtures.json (kody zamkov a odpovede z dat hry).
# Vsetko sa tu vytvara nanovo z dat hry, nic z toho nepatri do repozitara.
# Pouzitie: & tests\tools\prepare.ps1   (vrati cestu k pracovnemu priecinku)
$ErrorActionPreference = "Stop"
$tools = $PSScriptRoot
$W = Join-Path $env:LOCALAPPDATA "mysterium-tests"
$copy = Join-Path $W "copy"
New-Item -ItemType Directory -Force $W | Out-Null

node "$tools\mirror.mjs" $copy | Out-Null
foreach ($f in "gen-saves.mjs", "gen-saves-e5.mjs", "c1-make-save.mjs", "o15-make-save.mjs", "o16-make-save.mjs", "o18-make-save.mjs", "o20-make-save.mjs", "rebuild-l1-before.mjs", "gen-fixtures.mjs") {
  Copy-Item "$tools\$f" $copy -Force
}

foreach ($d in "b4b\after", "b3b\after", "c1\after", "e5", "o15", "o16", "o18", "o20", "shots") {
  New-Item -ItemType Directory -Force (Join-Path $W $d) | Out-Null
}

Push-Location $copy
try {
  node gen-saves.mjs $W | Out-Null
  node gen-saves-e5.mjs $W | Out-Null
  node c1-make-save.mjs | Out-Null
  Move-Item "save-scene1.json", "save-history3.json", "save-history10.json" "$W\c1\after" -Force
  $guardian = "$W\b4b\after\save-guardian.json"
  node o16-make-save.mjs $guardian "$W\o16\save-scene4.json" | Out-Null
  node o15-make-save.mjs $guardian "$W\o15\save-scene2.json" | Out-Null
  node o18-make-save.mjs $guardian "$W\o18\save-scene3.json" | Out-Null
  node o20-make-save.mjs "$W\o16\save-scene4.json" $guardian "$W\o20\save-scene5.json" | Out-Null
  node rebuild-l1-before.mjs | Out-Null
  Move-Item "l1-answers-before.json" $W -Force
  node gen-fixtures.mjs "$W\fixtures.json" | Out-Null
} finally {
  Pop-Location
}

$need = "b4b\after\save-guardian.json", "b3b\after\save-act3.json", "c1\after\save-scene1.json", "o15\save-scene2.json", "o16\save-scene4.json", "o18\save-scene3.json", "o20\save-scene5.json", "l1-answers-before.json", "fixtures.json"
$missing = $need | Where-Object { -not (Test-Path (Join-Path $W $_)) }
if ($missing) { throw ("Priprava testov: chybaju subory " + ($missing -join ", ")) }
if (-not (Get-ChildItem "$W\e5" -Filter "save-*.json")) { throw "Priprava testov: chybaju ulozene hry E5" }
$W
