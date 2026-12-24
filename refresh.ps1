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
  $viewport = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1" />'
  if ($html -match '<meta name="viewport"[^>]*>') {
    $html = $html -replace '<meta name="viewport"[^>]*>', $viewport
  }
  if ($html -notmatch 'name="theme-color"') {
    $html = $html -replace [regex]::Escape($viewport), @"
$viewport
    <meta name="theme-color" content="#0b1430" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="mobile-web-app-capable" content="yes" />
"@
  }
  if ($html -notmatch 'name="robots"') {
    $html = $html -replace '<meta name="viewport"[^>]*>', "`$0`r`n    <meta name=`"robots`" content=`"noindex, nofollow`" />"
  }
  if ($html -notmatch 'rel="manifest"') {
    $html = $html -replace '<link rel="icon"[^>]*>', @"
`$0
    <link rel="apple-touch-icon" href="../apple-touch-icon.png" />
    <link rel="manifest" href="../manifest.webmanifest" />
"@
  }
  if ($html -notmatch 'css/mobile.css') {
    $html = $html -replace '<link rel="stylesheet" href="css/game.css" />', @"
<link rel="stylesheet" href="css/game.css" />
    <link rel="stylesheet" href="../css/mobile.css" />
"@
  }
  if ($html -notmatch 'id="hub-link"') {
    $html = $html -replace '<div id="hud">', "<a id=`"hub-link`" href=`"../`">Holiday games</a>`r`n      <div id=`"hud`">"
  }
  if ($html -notmatch 'js/mobile.js') {
    $html = $html -replace '</body>', "    <script src=`"../js/mobile.js`"></script>`r`n  </body>"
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
