# Publication de Layjou World

## Web : développement et tests seulement

Le jeu sort uniquement sur iOS et Android. Le build web (`npm run dev`, `npm run build`) sert au développement, aux tests e2e et à Capacitor : il n'est publié nulle part, sans service worker ni hébergement public.

La CI (workflow `layjou-world`) vérifie chaque push (types, tests unitaires, build, e2e) puis produit l'APK et l'AAB. Les clés publiques RevenueCat viennent des **variables** du dépôt `REVENUECAT_IOS_KEY` et `REVENUECAT_ANDROID_KEY` (voir `docs/STORE_SETUP.md`).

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
- `ANDROID_KEYSTORE_BASE64`, qui contient `base64 -w0 release.jks` ;
- `ANDROID_STORE_PASSWORD` ;
- `ANDROID_KEY_ALIAS` ;
- `ANDROID_KEY_PASSWORD`.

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

L'icône et l'écran de démarrage sont déjà en place. L'app est verrouillée en paysage.

## Icônes

```bash
npm run icons
```

Cette commande régénère toutes les icônes (PWA, Android, iOS) et les écrans de démarrage à partir du dessin de `tools/pwa/icon.py`.
