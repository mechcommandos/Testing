# Installe les outils son/musique pour jeux arcade (Windows 10/11, PowerShell)
# Usage : powershell -ExecutionPolicy Bypass -File .\install-windows.ps1 [-AvecNpm]
param([switch]$AvecNpm)
$ErrorActionPreference = 'Continue'
$Dest = Join-Path $env:USERPROFILE 'GameAudioTools'
New-Item -ItemType Directory -Force -Path $Dest | Out-Null

function Install-Winget($id) {
  Write-Host "==> winget : $id"
  winget install --id $id -e --silent --accept-package-agreements --accept-source-agreements
}

function Get-GithubAsset($repo, $pattern, $outDir) {
  Write-Host "==> GitHub : $repo"
  try {
    $rel = Invoke-RestMethod "https://api.github.com/repos/$repo/releases/latest" -Headers @{ 'User-Agent' = 'install-son' }
    $asset = $rel.assets | Where-Object { $_.name -match $pattern } | Select-Object -First 1
    if (-not $asset) { Write-Warning "Aucun fichier ne correspond à '$pattern' pour $repo"; return }
    New-Item -ItemType Directory -Force -Path $outDir | Out-Null
    $file = Join-Path $outDir $asset.name
    Invoke-WebRequest $asset.browser_download_url -OutFile $file
    if ($file -like '*.zip') { Expand-Archive $file -DestinationPath $outDir -Force; Remove-Item $file }
    Write-Host "    -> $outDir"
  } catch { Write-Warning "Échec pour $repo : $_" }
}

# Applications (winget) - si un ID échoue, cherchez-le avec : winget search <nom>
Install-Winget 'LMMS.LMMS'
Install-Winget 'OpenMPT.OpenMPT'

# Applications (GitHub releases)
Get-GithubAsset 'tildearrow/furnace' 'win.*\.zip$|Windows.*\.zip$' (Join-Path $Dest 'Furnace')
Get-GithubAsset 'raysan5/rfxgen'     'win.*\.zip$|Windows.*\.zip$' (Join-Path $Dest 'rFXGen')

# Librairies côté code (si Node.js est installé)
if ($AvecNpm) {
  if (Get-Command npm -ErrorAction SilentlyContinue) { npm install zzfx howler tone } else { Write-Warning 'npm introuvable' }
}

Write-Host @"

Outils installés dans : $Dest
À installer / ouvrir à la main :
  Navigateur (rien à installer) : https://sfxr.me (jsfxr)  |  https://sfbgames.itch.io/chiptone  |  https://beepbox.co
  Plugin VST gratuit : Magical 8bit Plug 2 (YMCK)  |  DefleMask : https://www.deflemask.com
  Bfxr : https://www.bfxr.net
Banques de sons (CC0) :
  Kenney : https://kenney.nl/assets?q=audio
  512 Sound Effects (8-bit style) : https://opengameart.org (recherche : 512 Sound Effects 8-bit)
  Freesound : https://freesound.org   Sonniss GDC Bundle : https://sonniss.com/gameaudiogdc
"@
