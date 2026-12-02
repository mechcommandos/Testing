#!/usr/bin/env bash
# Construit l'IPA signé de LayJou Ball (com.layjou.ball) et l'envoie sur App Store Connect.
# À lancer sur un Mac (Xcode 16+, Flutter 3.50+), depuis le dossier layjou_ball/ :
#   export APPLE_TEAM_ID=XXXXXXXXXX              # Team ID du compte développeur
#   export ASC_KEY_ID=XXXXXXXXXX                 # clé API App Store Connect (Utilisateurs et accès › Clés)
#   export ASC_ISSUER_ID=xxxxxxxx-xxxx-…         # « Issuer ID » de la même page
#   # le fichier AuthKey_<ASC_KEY_ID>.p8 doit être dans ~/.appstoreconnect/private_keys/
#   ./tool/build_ipa.sh            # construit et envoie ;  ./tool/build_ipa.sh --no-upload pour construire seulement
set -euo pipefail
cd "$(dirname "$0")/.."
: "${APPLE_TEAM_ID:?Indique APPLE_TEAM_ID (Team ID Apple)}"

# Équipe de signature dans le projet Xcode
sed -i '' -E "s/DEVELOPMENT_TEAM = [A-Z0-9]*;/DEVELOPMENT_TEAM = ${APPLE_TEAM_ID};/g" ios/Runner.xcodeproj/project.pbxproj
grep -q "DEVELOPMENT_TEAM = ${APPLE_TEAM_ID}" ios/Runner.xcodeproj/project.pbxproj || \
  sed -i '' -E "s/(PRODUCT_BUNDLE_IDENTIFIER = com\.layjou\.ball;)/\1\n\t\t\t\tDEVELOPMENT_TEAM = ${APPLE_TEAM_ID};/g" ios/Runner.xcodeproj/project.pbxproj

flutter pub get >/dev/null
# Production : vraies annonces AdMob iOS, vrais achats (ni TEST_ADS ni SANDBOX_IAP)
flutter build ipa --release --export-options-plist=ios/ExportOptions.plist

IPA=$(ls build/ios/ipa/*.ipa | head -1)
VERSION=$(grep -E '^version:' pubspec.yaml | sed -E 's/version: *//')
mkdir -p release
cp "$IPA" "release/LayJouBall-${VERSION%%+*}.ipa"
echo "✓ release/LayJouBall-${VERSION%%+*}.ipa (build ${VERSION##*+})"

if [[ "${1:-}" != "--no-upload" ]]; then
  : "${ASC_KEY_ID:?Indique ASC_KEY_ID}" "${ASC_ISSUER_ID:?Indique ASC_ISSUER_ID}"
  xcrun altool --upload-app --type ios -f "$IPA" --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"
  echo "✓ Envoyé sur App Store Connect : le build apparaît dans TestFlight après traitement (10 à 30 min)."
fi
echo "  À chaque nouvel envoi : augmenter le nombre après « + » dans pubspec.yaml."
