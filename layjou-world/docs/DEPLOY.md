# Publication de Layjou World

## Web (layjou.com, PWA)

```bash
npm run build
```

Le dossier `dist/` contient le site complet, avec des chemins relatifs. On peut le copier tel quel à la racine ou dans un sous-dossier, par exemple `layjou.com/world/`.

- `sw.js` : le service worker. Il précache le code et les données au premier lancement. Les modèles, textures et sons sont mis en cache la première fois qu'ils servent : chaque île visitée une fois se rejoue hors ligne.
- `manifest.webmanifest` et `icons/` : installation sur l'écran d'accueil, en plein écran et en paysage.
- `.htaccess` : règles de cache pour Apache. Sur nginx :

```nginx
location = /sw.js { add_header Cache-Control "no-cache"; }
location = /index.html { add_header Cache-Control "no-cache"; }
location ~* -[A-Za-z0-9_-]{8}\.js$ { add_header Cache-Control "public, max-age=31536000, immutable"; }
types { application/manifest+json webmanifest; application/wasm wasm; model/gltf-binary glb; }
```

Le site doit être servi en HTTPS, sinon le service worker ne s'installe pas. Pour contourner un cache bloqué pendant un débogage, ouvrir la page avec `?nosw`.

### Déploiement automatique

Le workflow GitHub `layjou-world` vérifie chaque push (types, tests unitaires, build, e2e). Il produit l'APK, l'AAB et le build web.

Pour déployer :
1. Dans *Actions → layjou-world → Run workflow*, cocher **deploy**.
2. Renseigner ces secrets du dépôt :

| Secret | Contenu |
| --- | --- |
| `DEPLOY_HOST` | Serveur |
| `DEPLOY_USER` | Utilisateur SSH |
| `DEPLOY_PATH` | Dossier web |
| `DEPLOY_SSH_KEY` | Clé privée SSH |

L'envoi se fait avec `rsync` et un environnement GitHub `production`, ce qui permet d'exiger une approbation.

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
