# Cela seria testov v prehliadaci (alebo vybrane testy): priprava pracovneho priecinka,
# hotova verzia hry (npm run test:server), testy po jednom a na konci vzdy zastavenie servera.
# Pouzitie: & tests\run-series.ps1 [-Tests @("o20","o20:reduced")] [-Prefix st]
param(
  [string]$Prefix = "st",
  [string[]]$Tests = @("b3b", "b4b", "b4c1", "b4c2", "b4c3", "b4c3:reduced", "c1", "d2", "d3a", "d4", "d5", "c6", "g1", "g1:reduced", "e5", "e5:reduced", "f3", "f3:reduced", "h2", "h2:reduced", "h3", "h3:reduced", "i1", "i1:reduced", "k2", "k2:reduced", "k3", "k3:reduced", "l1", "l1:reduced", "n1", "n1:reduced", "o1", "o1:reduced", "o3", "o3:reduced", "o4", "o4:reduced", "o5", "o5:reduced", "o6", "o6:reduced", "o7", "o7:reduced", "o9", "o9:reduced", "o12", "o12:reduced", "o13", "o13:reduced", "o14", "o14:reduced", "o15", "o15:reduced", "o16", "o16:reduced", "o18", "o18:reduced", "o19", "o19:reduced", "o20", "o20:reduced", "s1", "s1:reduced", "kap2", "kap2:reduced", "kap2s1", "kap2s1:reduced", "kap2s2", "kap2s2:reduced", "kap2s3", "kap2s3:reduced", "kap2s4", "kap2s4:reduced")
)
$T = $PSScriptRoot
$proj = Split-Path $T -Parent
$start = Get-Date
$W = & "$T\tools\prepare.ps1"
Set-Location $proj
$ok = 0; $bad = 0
try {
  npm run test:server 2>&1 | Select-Object -Last 2
  if (-not (Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue)) { "Testovaci server nebezi - testy sa nespustia."; exit 1 }
  foreach ($entry in $Tests) {
    $name, $variant = $entry.Split(":")
    $label = "$Prefix-$name" + $(if ($variant) { "-$variant" } else { "" })
    $out = & "$T\run-browser.ps1" -Name $name -Variant $variant -Label $label 2>&1 | Out-String
    $last = (($out.Trim() -split "`n")[-1]).Trim()
    if ($last -match "TEST: v.{1,3}etko OK") { $ok++ } else { $bad++ }
    "{0,-12} : {1}" -f $entry, $last
    $out -split "`n" | Where-Object { $_ -match "^FAIL|CHYBA V PREHLIADACI|Error:" } | ForEach-Object { "    " + $_.Trim() }
  }
} finally {
  npm run stop 2>&1 | Select-Object -Skip 4
  "behov: {0}, OK: {1}, s chybou: {2}" -f @($Tests).Count, $ok, $bad
  "trvanie: {0:N0} min" -f ((Get-Date) - $start).TotalMinutes
}
