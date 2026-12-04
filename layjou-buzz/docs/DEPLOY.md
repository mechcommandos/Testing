# Publication de Layjou Galaxy

## Web : développement et tests seulement

Le jeu sort uniquement sur iOS et Android. Le build web (`npm run dev`, `npm run build`) sert au développement, aux tests e2e et à Capacitor : il n'est publié nulle part, sans service worker ni hébergement public.

La CI (workflow `layjou-buzz`) vérifie chaque push (types, tests unitaires, build, e2e) puis produit l'APK et l'AAB. Les clés publiques RevenueCat viennent des **variables** du dépôt `BUZZ_REVENUECAT_IOS_KEY` et `BUZZ_REVENUECAT_ANDROID_KEY` (préfixe `BUZZ_` pour ne pas se mélanger avec World) (voir `docs/STORE_SETUP.md`).

## Android (Google Play)

1. Créer une fois la clé de signature, puis la conserver précieusement : sans elle, aucune mise à jour sur le Play Store n'est possible.

```bash
keytool -genkeypair -keystore android/release.jks -alias layjou -keyalg RSA -keysize 2048 -validity 10000
```

2. Créer `android/keystore.properties`. Ce fichier est ignoré par git.

```properties
storeFile=release.jks
storePassword=…
keyAlias=layjou
keyPassword=…
```

3. Construire :

```bash
npm run android:release
```

Les fichiers produits :
- `android/app/build/outputs/bundle/release/app-release.aab`, à envoyer sur le Play Store ;
- `android/app/build/outputs/apk/release/app-release.apk`, pour installer directement.

En CI, les mêmes valeurs passent par les secrets suivants :
- `BUZZ_ANDROID_KEYSTORE_BASE64`, qui contient `base64 -w0 release.jks` ;
- `BUZZ_ANDROID_STORE_PASSWORD` ;
- `BUZZ_ANDROID_KEY_ALIAS` ;
- `BUZZ_ANDROID_KEY_PASSWORD`.

À chaque version, augmenter `versionCode` et `versionName` dans `android/app/build.gradle`.

## iOS (App Store)

Le projet Xcode est dans `ios/`. Il utilise Swift Package Manager, sans CocoaPods. Il faut un Mac avec Xcode.

```bash
npm run ios:sync
```

```bash
npx cap open ios
```

Ensuite, dans Xcode :
1. Choisir l'équipe de signature (compte Apple Developer).
2. Faire *Product → Archive*, puis envoyer sur App Store Connect.

L'app est verrouillée en paysage. L'icône et l'écran de démarrage sont encore ceux de Capacitor ou de World : icônes Buzz à fournir (M-02, M-03).

## Icônes

Les icônes Buzz ne sont pas encore livrées (M-02 : `buzz-ios.png`, `buzz-android-fg.png`, `buzz-android-bg.png`). Quand elles arriveront, les placer dans `ios/App/App/Assets.xcassets/AppIcon.appiconset/` et `android/app/src/main/res/mipmap-*`, par exemple avec `npx @capacitor/assets generate`.
