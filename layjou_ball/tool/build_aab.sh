#!/usr/bin/env bash
# Construit l'App Bundle de production de LayJou Ball, signé avec la clé d'envoi Layjou,
# puis vérifie que la signature est bien celle des autres jeux Layjou.
#
# Usage (depuis le dossier layjou_ball/) :
#   export LAYJOU_KEYSTORE=/chemin/absolu/layjou-upload-key.jks
#   export LAYJOU_KEY_ALIAS=layjou-upload          # facultatif (valeur par défaut)
#   ./tool/build_aab.sh                            # demande les mots de passe sans les afficher
# ou bien avec android/keystore.properties (storeFile, storePassword, keyAlias, keyPassword).
set -euo pipefail
cd "$(dirname "$0")/.."

# Empreinte SHA-256 du certificat de la clé d'envoi Layjou (CN=Layjou, O=Layjou),
# relevée sur les App Bundles déjà publiés (Battle, Blocks, Bubble, Kart, Puzzle, Run).
EXPECTED="${LAYJOU_EXPECTED_SHA256:-BC:77:3C:53:33:BC:AC:E2:BB:F2:BE:F2:6A:E0:27:23:96:F4:2E:6B:F4:70:05:76:5E:14:E3:13:46:C2:42:FA}"

if [[ ! -f android/keystore.properties ]]; then
  if [[ -z "${LAYJOU_KEYSTORE:-}" ]]; then
    echo "✗ Indique la clé : export LAYJOU_KEYSTORE=/chemin/absolu/layjou-upload-key.jks (ou crée android/keystore.properties)." >&2
    exit 1
  fi
  [[ -f "$LAYJOU_KEYSTORE" ]] || { echo "✗ Fichier introuvable : $LAYJOU_KEYSTORE" >&2; exit 1; }
  export LAYJOU_KEY_ALIAS="${LAYJOU_KEY_ALIAS:-layjou-upload}"
  if [[ -z "${LAYJOU_KEYSTORE_PASSWORD:-}" ]]; then
    read -rsp "Mot de passe du keystore : " LAYJOU_KEYSTORE_PASSWORD; echo
    export LAYJOU_KEYSTORE_PASSWORD
  fi
  if [[ -z "${LAYJOU_KEY_PASSWORD:-}" ]]; then
    read -rsp "Mot de passe de la clé (Entrée = le même) : " LAYJOU_KEY_PASSWORD; echo
    export LAYJOU_KEY_PASSWORD="${LAYJOU_KEY_PASSWORD:-$LAYJOU_KEYSTORE_PASSWORD}"
  fi
fi

VERSION=$(grep -E '^version:' pubspec.yaml | sed -E 's/version: *//')
echo "→ LayJou Ball $VERSION : App Bundle de production (vraies annonces, vrais achats)"
flutter pub get >/dev/null
flutter build appbundle --release

AAB=build/app/outputs/bundle/release/app-release.aab
FP=$(keytool -printcert -jarfile "$AAB" | awk '/SHA256:/ {print $2; exit}')
echo "→ Certificat de signature : $FP"
if [[ "$FP" != "$EXPECTED" ]]; then
  echo "✗ Ce n'est PAS la clé d'envoi Layjou attendue ($EXPECTED). AAB non copié." >&2
  exit 2
fi

mkdir -p release
OUT="release/LayJouBall-${VERSION%%+*}-release.aab"
cp "$AAB" "$OUT"
echo "✓ $OUT prêt à envoyer sur Google Play (signé avec la clé Layjou)."
echo "  À chaque mise à jour : augmenter le nombre après « + » dans pubspec.yaml (version: 1.0.0+N)."
