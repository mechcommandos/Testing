# Layjou World

Jeu d'aventure cosy en 3D pour layjou.com (PWA) et pour iOS/Android via Capacitor. TypeScript strict, Vite, Babylon.js 9.

- **APK de test (étape 1)** : [`release/LayjouWorld-0.1.0-etape1-debug.apk`](release/LayjouWorld-0.1.0-etape1-debug.apk)
- **Audit des assets (étape 0)** : [`docs/AUDIT.md`](docs/AUDIT.md)
- **Assets et données manquants** : [`MISSING_ASSETS.md`](MISSING_ASSETS.md)

Les assets (`public/assets`, `src/data`, `src/shaders`, `design`, `tools/assets`) viennent de la pipeline Codex et ne sont pas modifiés à la main.

## Commandes

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build && npm run test:e2e
```

```bash
npm run android:debug
```

L'APK est alors dans `android/app/build/outputs/apk/debug/app-debug.apk`. Prérequis Android : JDK 21, SDK Android 36, et `android/local.properties` contenant `sdk.dir=<chemin du SDK>`.

## Étape 1 : scène de test

La scène charge la Plage depuis le manifeste : terrain (heightmap 16 bits et splat map), eau et ciel (shaders de la pipeline), 24 objets, la cabane-atelier, Mélo, et l'avatar `chibi-base`. Les boutons en bas jouent les 8 animations du rig. Caméra orbitale : glisser pour tourner, molette ou pincement pour zoomer.

### Critères d'acceptation

- Le jeu démarre sans erreur en console, sur le web et dans l'APK, **hors ligne** (décodeur Draco embarqué).
- Tous les JSON passent la validation zod, sans aucune référence cassée (`npm test`).
- Le HUD de debug affiche 0 asset manquant et 0 incohérence de données.
- Les 8 animations du rig se lancent depuis les boutons.
- Les objets sont posés sur le terrain (hauteur relative au sol), pas dans le vide ni enterrés.
- Moins de 150 draw calls.

### Comment tester

1. `npm test` : 17 tests unitaires (données, manifeste, heightfield, bus d'événements, i18n).
2. `npm run build && npm run test:e2e` : charge la scène dans Chromium, joue `run`, vérifie les draw calls et l'absence d'erreurs. Capture dans `test-results/beach.png`.
3. Sur téléphone : installer l'APK (`adb install -r release/LayjouWorld-0.1.0-etape1-debug.apk`), lancer « Layjou World », vérifier l'orientation paysage, le HUD et les animations.

### Métriques de performance (lues dans le HUD de debug)

| Métrique | Mesure actuelle | Cible |
| --- | --- | --- |
| Draw calls | 40 | ≤ 150 |
| Chargement de la Plage | ~230 ms (desktop, cache local) | < 3 s sur mobile milieu de gamme |
| FPS | à mesurer sur appareil (le conteneur de test rend en logiciel) | 30 à 60 |
| Bundle JS | 2,94 Mo (678 Ko gzip) | réduit à l'étape 9 |
| APK | 17 Mo | — |
