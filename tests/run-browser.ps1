# Jeden test v prehliadaci proti beziacemu serveru (npm run test:server, port 3000).
# Spusta bezhlavy Chrome na porte 9333, po teste ho zavrie a zmaze jeho profil.
# Pouzitie: & tests\run-browser.ps1 -Name o20 [-Variant reduced] [-Label meno] [-Query "?bez3d"]
# Pracovny priecinok musi byt pripraveny (tools\prepare.ps1; run-series.ps1 to robi sam).
param(
  [Parameter(Mandatory = $true)][string]$Name,
  [string]$Variant = "",
  [string]$Label = "",
  [string]$Query = "",
  [int]$Port = 3000
)
$T = $PSScriptRoot
$W = Join-Path $env:LOCALAPPDATA "mysterium-tests"
$env:MYSTERIUM_TEST_WORK = $W
if (-not $Label) { $Label = $Name + $(if ($Variant) { "-$Variant" } else { "" }) }

# Nastavenia Chromu ako v povodnych spustacoch kazdeho testu.
$plain = @("c6", "d2", "d3a", "g1", "e5")
$autoplay = @("o14", "o15", "o16", "o18", "o19", "o20")
$flags = @("--headless=new", "--remote-debugging-port=9333", "--no-first-run")
if ($plain -notcontains $Name) { $flags += "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist" }
if ($autoplay -contains $Name) { $flags += "--autoplay-policy=no-user-gesture-required" }

$guardian = "$W\b4b\after\save-guardian.json"
$url = "http://localhost:$Port/$Query"
$shots = "$W\shots"
$v = if ($Variant) { $Variant } else { "3d" }
$copy = "$W\copy"
switch ($Name) {
  "b3b" { $args2 = @($url, $shots, $Label, "$W\b3b\after\save-act3.json", $Variant) }
  "b4b" { $args2 = @($url, $shots, $Label, $guardian, $Variant) }
  "c1" { $args2 = @($url, $shots, $Label, "$W\c1\after", $Variant) }
  "c6" { $args2 = @($url, $shots, $Label, $guardian) }
  "d2" { $args2 = @($url, $shots, $Label, $guardian, $copy) }
  "e5" { $args2 = @($url, $shots, $Label, "$W\e5", $v) }
  "o15" { $args2 = @($url, $shots, $Label, "$W\o15\save-scene2.json", $v) }
  "o16" { $args2 = @($url, $shots, $Label, "$W\o16\save-scene4.json", $v) }
  "o18" { $args2 = @($url, $shots, $Label, "$W\o18\save-scene3.json", $v) }
  "o19" { $args2 = @($url, $shots, $Label, $guardian, $copy, $v) }
  "o20" { $args2 = @($url, $shots, $Label, "$W\o20\save-scene5.json", $v) }
  default { $args2 = @($url, $shots, $Label, $guardian, $v) }
}

$prof = "$W\chrome-profile-$Label"
Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
$chrome = Start-Process -FilePath "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList ($flags + @("--user-data-dir=$prof", "about:blank")) -PassThru
try {
  node "$T\browser\$Name-browser.mjs" @args2
} finally {
  Stop-Process -Id $chrome.Id -Force -ErrorAction SilentlyContinue
  Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match "chrome-profile-$Label" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 800
  node "$T\tools\clean-profiles.mjs" $W | Out-Null
}
