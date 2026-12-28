# Vsetky Node testy v cerstvej kopii projektu (pracovny priecinok mimo projektu).
# Pouzitie: & tests\run-node.ps1 [-Only o20,n1] [-Show]   (-Show vypise cely vystup testov)
param([string[]]$Only = @(), [switch]$Show)
$T = $PSScriptRoot
$W = & "$T\tools\prepare.ps1"
$copy = Join-Path $W "copy"
$tests = @("b1b1-test-notebook", "b1b3b-test-test", "b3a-test-test", "b3b-test", "b4a-test", "b4b-test", "b4c1-test", "b4c2-test", "b4c3-test", "b5-test", "b6-test", "b7-test", "c1-test", "c5-test", "d3a-test", "d4-test", "d5-test", "e2-test", "e3-test", "e5-test", "h1-test", "k1-test", "k3-test", "key7-test-test", "texts-test", "l1-test", "n1-test", "o1-test", "o2-test", "o3-test", "o4-test", "o5-test", "o6-test", "o7-test", "o8-test", "o9-test", "o10-test", "o11-test", "o12-test", "o13-test", "o14-test", "o15-test", "o16-test", "o18-test", "o19-test", "o20-test", "s1-saves-test", "kap2-test", "kap2s1-test", "kap2s2-test", "kap2s3-test", "kap2s4-test", "kap2s5-test", "kap2s6-test", "kap2s7-test")
if ($Only.Count) { $tests = $tests | Where-Object { $Only -contains $_ -or $Only -contains ($_ -replace '-test.*$', '') } }
Copy-Item "$T\node\hints3-data.mjs", "$T\node\test-values.mjs" $copy -Force
$bad = 0
foreach ($n in $tests) {
  Copy-Item "$T\node\$n.mjs" $copy -Force
  Push-Location $copy
  $out = node "$copy\$n.mjs" 2>&1 | Out-String
  Pop-Location
  if ($Show) { "===== $n"; $out.Trim() }
  $lines = $out -split "`n" | Where-Object { $_ -match '^FAIL' -or $_ -match '^[A-Za-z]*Error[:\s\[]' }
  if ($lines) { $bad++; "$n : " + (($out.Trim() -split "`n")[-1]); $lines | Select-Object -First 4 }
}
"Node testov: " + @($tests).Count + ", s chybou: $bad"
