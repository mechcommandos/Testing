#!/usr/bin/env bash
# Installe les outils son/musique pour jeux arcade (macOS avec Homebrew, ou Linux).
# Usage : bash install-unix.sh [--npm]
set -u
DEST="$HOME/GameAudioTools"
mkdir -p "$DEST"
OS="$(uname -s)"

github_asset() { # repo, regex, dossier
  local repo="$1" pat="$2" out="$3" url
  echo "==> GitHub : $repo"
  url=$(curl -fsSL "https://api.github.com/repos/$repo/releases/latest" \
        | grep -Eo '"browser_download_url": *"[^"]+"' | cut -d'"' -f4 | grep -Ei "$pat" | head -n1)
  [ -z "$url" ] && { echo "!! Aucun fichier ne correspond ($pat) pour $repo"; return; }
  mkdir -p "$out"; local f="$out/$(basename "$url")"
  curl -fL "$url" -o "$f" || { echo "!! Échec du téléchargement"; return; }
  case "$f" in
    *.zip) unzip -oq "$f" -d "$out" && rm "$f" ;;
    *.tar.gz|*.tgz) tar -xzf "$f" -C "$out" && rm "$f" ;;
    *.AppImage) chmod +x "$f" ;;
  esac
  echo "    -> $out"
}

if [ "$OS" = "Darwin" ]; then
  command -v brew >/dev/null || { echo "Installez Homebrew d'abord : https://brew.sh"; exit 1; }
  brew install --cask lmms || echo "!! lmms : vérifier avec 'brew search lmms'"
  brew install --cask milkytracker || echo "!! milkytracker"
  github_asset tildearrow/furnace 'macos|mac|osx|dmg' "$DEST/Furnace"
  github_asset raysan5/rfxgen     'mac|osx|dmg'       "$DEST/rFXGen"
else
  if   command -v apt-get >/dev/null; then sudo apt-get update && sudo apt-get install -y lmms milkytracker unzip curl
  elif command -v dnf     >/dev/null; then sudo dnf install -y lmms milkytracker unzip curl
  elif command -v pacman  >/dev/null; then sudo pacman -S --noconfirm lmms milkytracker unzip curl
  else echo "Gestionnaire de paquets non reconnu : installez lmms et milkytracker à la main"; fi
  github_asset tildearrow/furnace 'linux.*(AppImage|tar\.gz)' "$DEST/Furnace"
  github_asset raysan5/rfxgen     'linux.*(tar\.gz|zip)|\.AppImage' "$DEST/rFXGen"
fi

if [ "${1:-}" = "--npm" ]; then
  command -v npm >/dev/null && npm install zzfx howler tone || echo "!! npm introuvable"
fi

cat <<TXT

Outils installés dans : $DEST
Dans le navigateur : https://sfxr.me (jsfxr) | https://sfbgames.itch.io/chiptone | https://beepbox.co
À télécharger à la main : Magical 8bit Plug 2 (YMCK), DefleMask (https://www.deflemask.com), Bfxr (https://www.bfxr.net)
Banques CC0 : https://kenney.nl/assets?q=audio | OpenGameArt (512 Sound Effects 8-bit) | https://freesound.org
TXT
