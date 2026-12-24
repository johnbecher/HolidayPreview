$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$personal = Split-Path -Parent $root

function Copy-Game([string]$sourceName, [string]$destName) {
  $source = Join-Path $personal $sourceName
  $dest = Join-Path $root $destName
  if (-not (Test-Path $source)) {
    throw "Missing source folder: $source"
  }
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Copy-Item (Join-Path $source "index.html") (Join-Path $dest "index.html") -Force
  Copy-Item (Join-Path $source "favicon.svg") (Join-Path $dest "favicon.svg") -Force
  Copy-Item (Join-Path $source "css") (Join-Path $dest "css") -Recurse -Force
  Copy-Item (Join-Path $source "js") (Join-Path $dest "js") -Recurse -Force
}

Copy-Game "HolidayCheer" "holiday-cheer"
Copy-Game "RescueSantaClaus" "rescue-santa-claus"

function Add-PreviewChrome([string]$gameDir) {
  $indexPath = Join-Path $root "$gameDir\index.html"
  $html = Get-Content -Raw $indexPath
  if ($html -notmatch 'name="robots"') {
    $html = $html -replace '<meta name="viewport"[^>]*>', "`$0`r`n    <meta name=`"robots`" content=`"noindex, nofollow`" />"
  }
  if ($html -notmatch 'id="hub-link"') {
    $html = $html -replace '<div id="hud">', "<a id=`"hub-link`" href=`"../`">Holiday games</a>`r`n      <div id=`"hud`">"
  }
  Set-Content -Path $indexPath -Value $html -NoNewline

  $cssPath = Join-Path $root "$gameDir\css\game.css"
  $css = Get-Content -Raw $cssPath
  if ($css -notmatch '#hub-link') {
    $css += @"

#hub-link {
  position: absolute;
  top: 16px;
  left: 18px;
  z-index: 2;
  border-radius: 999px;
  padding: 10px 16px;
  font: 700 16px "Trebuchet MS", "Segoe UI", sans-serif;
  color: #2a1840;
  text-decoration: none;
  background: linear-gradient(#ffe9a8, #ffc857);
  box-shadow: 0 4px 0 #c9841d;
}
"@
    Set-Content -Path $cssPath -Value $css -NoNewline
  }
}

Add-PreviewChrome "holiday-cheer"
Add-PreviewChrome "rescue-santa-claus"

Write-Host "Refreshed HolidayPreview from private source folders."
