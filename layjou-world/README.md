# Layjou World

Jeu d'aventure cosy en 3D pour layjou.com (PWA) et pour iOS/Android via Capacitor. TypeScript strict, Vite, Babylon.js 9.

- **APK de test (étape 2)** : [`release/LayjouWorld-0.2.0-etape2-debug.apk`](release/LayjouWorld-0.2.0-etape2-debug.apk)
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

## Étape 2 : joueur, caméra, contrôles, HUD

### Ce qui marche

| Fonction | Clavier / souris | Manette (mapping standard) | Tactile |
| --- | --- | --- | --- |
| Se déplacer | ZQSD ou WASD (touches physiques), flèches | stick gauche | joystick flottant, moitié gauche de l'écran |
| Courir | Maj | stick à fond, ou L3 / RB | joystick à fond |
| Sauter, puis planer (2e appui en l'air) | Espace | A | bouton « Sauter » |
| Plonger (dans l'eau) | C ou Ctrl | B | bouton « Plonger » |
| Escalader | pousser contre un mur escaladable, puis avancer/reculer pour monter/descendre, gauche/droite pour longer | idem | idem |
| Caméra | clic puis souris (verrouillage du pointeur), molette pour zoomer | stick droit | glisser sur la moitié droite |
| Réglages | Échap | Start | bouton « Réglages » |

- **Contrôleur** (`src/game/player/controller.ts`) : machine à états pure (sol, air, planeur, nage, plongée, escalade), pas de temps fixe à 60 Hz, saut avec « coyote time » et appui anticipé, collisions simples (heightmap, cylindres pour les objets, boîtes pour les bâtiments, montée de marche). Les emprises viennent de la géométrie réelle des modèles.
- **Caméra 3e personne** (`src/game/camera/followCamera.ts`) : orbite autour du joueur, collision avec le terrain et les bâtiments (le bras se raccourcit aussitôt et se rallonge en douceur).
- **Réglages** (Capacitor Preferences, versionnés) : langue, taille du texte, sensibilité et inversion de la caméra, vibrations, infos de performance, remappage des touches (une touche ne peut servir qu'à une action).
- **Retour haptique** : saut, atterrissage, début d'escalade (Capacitor Haptics sur mobile).
- Toutes les valeurs (vitesses, gravité, caméra, touches par défaut) sont dans `src/data/engine.json` et `src/data/controls.json`, validées par zod.

### Critères d'acceptation

- Marcher, courir, sauter, planer, nager, plonger, escalader l'atelier et se hisser sur le toit, au clavier, à la manette et au tactile.
- La caméra ne traverse ni le sol ni l'atelier.
- Une touche remappée reste active après redémarrage ; la langue choisie aussi.
- Les animations suivent l'état du joueur ; les trois animations manquantes (escalade, chute, plongée) sont remplacées et signalées.
- Moins de 150 draw calls, aucune erreur en console.

### Comment tester

1. `npm test` : 43 tests unitaires (dont 14 sur le contrôleur, 6 sur la caméra, 4 sur les touches).
2. `npm run build && npm run test:e2e` : 7 scénarios Playwright (clavier, planeur, nage et plongée, escalade, remappage persistant, tactile, manette simulée).
3. Sur téléphone : installer l'APK, jouer en paysage avec le joystick, sauter deux fois pour planer, aller au bord de l'eau pour nager, grimper sur l'atelier à côté de Mélo.

### Métriques à vérifier sur appareil

| Métrique | Où la lire | Cible |
| --- | --- | --- |
| FPS | Réglages → « Afficher les infos de performance » | 30 à 60 |
| Draw calls | idem | ≤ 150 (environ 40 aujourd'hui) |
| Latence des commandes | ressenti : saut immédiat au toucher | < 1 image |
| Bundle JS | `npm run build` | 3,0 Mo (≈ 690 Ko gzip), réduit à l'étape 9 |

## Étape 1 : scène de test

La scène (étape 1) charge la Plage depuis le manifeste : terrain (heightmap 16 bits et splat map), eau et ciel (shaders de la pipeline), 24 objets, la cabane-atelier, Mélo, et l'avatar `chibi-base`.

### Critères d'acceptation

- Le jeu démarre sans erreur en console, sur le web et dans l'APK, **hors ligne** (décodeur Draco embarqué).
- Tous les JSON passent la validation zod, sans aucune référence cassée (`npm test`).
- Le HUD de debug affiche 0 incohérence de données et aucun asset manquant (depuis l'étape 2, seules les 3 animations remplacées y figurent).
- Les objets sont posés sur le terrain (hauteur relative au sol), pas dans le vide ni enterrés.
- Moins de 150 draw calls.

### Comment tester

1. `npm test` : 17 tests unitaires (données, manifeste, heightfield, bus d'événements, i18n).
2. `npm run build && npm run test:e2e` : le test de fumée charge la scène dans Chromium, vérifie les draw calls et l'absence d'erreurs. Capture dans `test-results/beach.png`.

### Métriques de performance (lues dans le HUD de debug)

| Métrique | Mesure actuelle | Cible |
| --- | --- | --- |
| Draw calls | 40 | ≤ 150 |
| Chargement de la Plage | ~230 ms (desktop, cache local) | < 3 s sur mobile milieu de gamme |
| FPS | à mesurer sur appareil (le conteneur de test rend en logiciel) | 30 à 60 |
| Bundle JS | 2,94 Mo (678 Ko gzip) | réduit à l'étape 9 |
| APK | 17 Mo | — |
