# Layjou Buzz · Plan technique (Étape 0)

## 1. Monorepo ou fork

> **Décidé : option B (fork)**, voir DECISIONS D1. La section ci-dessous garde l'analyse de l'Étape 0.

Constat : Layjou World vit dans `layjou-world/`, sur la branche `claude/keen-mccarthy-11mf6r`. La racine de cette branche est un autre jeu (Layjou Blocks) avec son propre `package.json`. Buzz a besoin des 13 Mo d'assets World (modèles, icônes, skins, sons) **et** des 6,7 Mo de packs Buzz.

### Option A : monorepo npm workspaces (recommandée)

```
layjou/                         racine des workspaces (package.json, tsconfig.base.json, eslint.config.js)
  packages/core   @layjou/core    events, manifest (multi-packs), loader + Draco, save (moteur de migrations), settings, audio, voice, i18n, quality, perfReport, platform, haptics
  packages/ui     @layjou/ui      touchControls, dialogueUi, HUD de base, panneau de réglages, 9-slice, écran du parental gate
  packages/store  @layjou/store   EntitlementService (cache signé), PurchaseService (RevenueCat, Mock, Unavailable), parentalGate
  packages/game   @layjou/game    joueur, rig, caméra, entrées, PNJ, inventaire, craft, cuisine, album, déco : extraits au fil des étapes 2, 5, 6 et 7
  apps/world      Layjou World (déplacé depuis layjou-world/ avec git mv, historique conservé)
  apps/buzz       Layjou Buzz
```

- Les assets World restent **à un seul endroit** (`apps/world/public/assets`). Buzz les sert grâce à un petit plugin Vite (publicDir multiple au dev, copie au build), plus ses propres packs `buzz/`. Pas de doublon de 13 Mo de binaires dans Git.
- Chaque extraction vers `packages/` est un commit atomique validé par la suite World : typecheck, 177 tests unitaires, e2e Playwright. World ne régresse pas sans que les tests le signalent.
- Avantages : un bug corrigé dans les achats, le parental gate, la sauvegarde ou la conformité Kids l'est pour les deux jeux. Ce sont les zones où une erreur coûte le plus (refus en revue, achats perdus). Une seule version de Babylon et de Capacitor.
- Coûts : il faut déplacer `layjou-world/` (et donc ses assets) et mettre à jour la CI (`paths: layjou-world/**`), les chemins de `docs/DEPLOY.md` et `release-check.ts`. Il faut aussi rendre génériques les schémas (`BiomeId` est un enum World) et découper le `main.ts` de 2 054 lignes au fur et à mesure.

### Option B : fork dans le même repo

`layjou-buzz/` est une copie du code de `layjou-world/` (sans ses assets), avec son propre `package.json`, sans aucune modification de World.

- Avantages : démarrage immédiat, aucun risque pour World à l'approche de la soumission, aucun déplacement de fichiers.
- Coûts : deux copies de `core/store` et de la conformité à maintenir, des corrections à reporter à la main. Les 13 Mo d'assets World sont soit copiés (doublon Git), soit servis par alias vers `../layjou-world/public/assets`, ce qui crée un couplage fragile sans contrat.

**Recommandation : A**, en extrayant progressivement (core, store et ui à l'Étape 1, game au besoin). Le facteur décisif : Buzz réutilise la quasi-totalité du socle (store, sauvegarde, rig, cuisine, craft, album) et les mêmes assets. Un fork doublerait le code le plus sensible pour la conformité Kids. Comme l'option A déplace `layjou-world/`, elle demande ton accord explicite (règle « renommer/déplacer des assets »).

## 2. Architecture de Buzz

- **Boot** : `universe.json` (validé par zod), puis les manifestes des packs initiaux (`buzz`, `prairie`), le manifeste World, puis l'écran titre.
- **Chargeur par planète** : `PlanetStreamer.enter(planetId)` résout `universe.planets[].packs`, charge les manifestes (sha256 vérifiés), puis la fermeture des dépendances de la zone (terrain, atlas, heightmap, splat, ciel, props, personnages, faune). `leave()` libère tout ce que la planète suivante n'utilise pas (`AssetContainer.dispose`, textures, buffers audio). Le préchargement démarre pendant l'hyperespace.
- **ECS léger** : entités = ids, composants en `Map` par type, systèmes ordonnés (input, mouvement, physique simple, animation, IA, interaction, audio, UI). Pas de bibliothèque ECS externe.
- **Machines à états** : jeu (titre, vaisseau, carte, hyperespace, planète, mini-jeu), joueur (sol, saut, planeur, jetpack, nage, plongée, escalade), PNJ (routine, conversation), attractions (dormante, en réparation, restaurée).
- **Données** : catalogues des packs validés par zod au chargement, références croisées vérifiées en test. `engine.json` propre à Buzz pour les réglages moteur par planète (gravité, saut, météo, durée du jour), sans aucun ID d'asset.
- **Physique** : collisions simples (capsule contre heightfield et boîtes ou sphères des props), comme dans World. Havok (+1,2 Mo de wasm) seulement si l'Étape 9 l'exige ; la décision sera consignée.
- **Sauvegarde** : `SaveV1` Buzz, avec migrations du même moteur que World. Clé distincte (`layjou-buzz.save`), 6 emplacements.
- **Achats** (D7) : jeu entièrement gratuit. `store.json` Buzz ne contient que des packs d'accessoires et de déco non consommables, gérés par EntitlementService (RevenueCat ou Mock), derrière le parental gate. Prix lu dans le store, jamais écrit en dur.

## 3. Étapes, critères d'acceptation et métriques

| Étape | Critères d'acceptation | Métriques |
|---|---|---|
| 1 Projet + chargeur + scène test | `npm run typecheck`, `lint`, `test` et `build` au vert pour Buzz **et** World. `npx cap sync` OK. Scène de test : rig de Layjou + terrain et props de Pastelia chargés via les manifestes, sans URL en dur. Libération vérifiée par test (compteur de ressources revenu à 0). | Draw calls, triangles, taille du pack initial (fermeture des dépendances), taille du bundle JS |
| 2 Joueur, caméra, tactile, gravité, HUD | Joystick et boutons tactiles. Saut et planeur dont la hauteur dépend de `engine.json > gravity`. Caméra sans traverser le terrain. HUD 9-slice. | FPS sur la scène de test, temps de calcul par image |
| 3 Vaisseau et carte stellaire | Intérieur `cabin_space_cloud`. Carte des 6 planètes avec verrous par `requiresEvent`. Hyperespace qui précharge la planète, avec une variante à mouvement réduit. | Temps de transition, mémoire avant et après le voyage |
| 4 Pastelia complète | 50 props, faune selon l'heure, météo, jour et nuit, musique jour/nuit avec crossfade, Bulbine présente | ≤ 150 draw calls, ≥ 30 FPS en palier bas |
| 5 Interactions, inventaire, craft, cuisine, collecte | Recettes des catalogues, album des 40 espèces, items persistés | Tests unitaires des systèmes |
| 6 Aliens, dialogues, amitié, quêtes | 8 aliens, 96 paires FR/EN, 5 niveaux d'amitié (D4), quêtes en 3 gestes | Tests i18n (clés appariées) |
| 7 Décoration | Grille, snap, rotation dans le vaisseau et les habitats, sauvegarde | — |
| 8 Playora + framework de mini-jeux | Interface `MiniGame` (init, start, update, pause, resume, end, dispose). 5 mini-jeux pilotés par `minigames.json`, 3 niveaux chacun, souvenir au premier tableau terminé. Ruine → restauré. | FPS pendant un mini-jeu |
| 9 Planètes restantes + énigmes | Cristallis, Aquarion (plongée), Nébuleuse (planeur), Ferraille-Ville et leurs 5 énigmes (`puzzles`) | Mémoire libérée au changement de planète |
| 10 Boutique | `store.json` (packs d'accessoires seulement, D7), EntitlementService, RevenueCat et Mock, parental gate, aperçu 3D, « Restaurer mes achats », cache hors ligne signé | Tests des états (achat, attente, annulation, hors ligne) |
| 11 Release | Builds signés, `release:check`, conformité Kids/Familles/RGPD, captures, checklist appareils | Bundle, démarrage à froid, mémoire |

Budgets permanents : 30 à 60 FPS (option 30 FPS), ≤ 150 draw calls, pack initial < 25 Mo, triangles conformes à la bible, aucune requête réseau hors RevenueCat.

## 4. Risques

| # | Risque | Prob. | Impact | Parade |
|---|---|---|---|---|
| R-01 | L'extraction vers `packages/` casse World juste avant sa soumission | Moyenne | Fort | Extraction par petits commits, suite World (177 tests + e2e) à chaque commit, aucune modification de comportement |
| R-02 | Le `main.ts` monolithique de World (2 054 lignes) freine la réutilisation des systèmes de jeu | Forte | Moyen | Buzz assemble ses propres scènes. On n'extrait que les systèmes, jamais le `main.ts`. |
| R-03 | Audio Buzz uniquement en OGG : muet sous iOS < 18.4 | Certaine (iOS < 18.4) | Moyen | Demander les AAC à la pipeline (M-01) ou fixer iOS 18.4 au minimum (D6) |
| R-04 | Nouveaux effets de `materials.js` incompatibles avec les patchs de `pipelineAdapt.ts` | Moyenne | Moyen | Test « chaque patch s'applique une fois » étendu aux 14 effets dès l'Étape 1 |
| R-05 | Mémoire sur les appareils d'entrée de gamme (6 planètes, textures non compressées) | Moyenne | Fort | Libération par planète testée, mesures de mémoire, KTX2 envisagé plus tard (hors pipeline actuelle) |
| R-06 | Données de pipeline hétérogènes (aliens, quêtes, ruine/dormant) | Certaine | Faible | Unions zod documentées, tests de références |
| R-07 | Revue Apple Kids : achats, liens externes, collecte de données | Moyenne | Fort | Reprise du dossier World (STORE_SUBMISSION, PrivacyInfo, release-check), parental gate partout |
| R-08 | Pas de Mac ni d'appareil réel ici : iOS non compilable, performances réelles non mesurées | Certaine | Moyen | Mesures web et Android (émulateur ou APK). Checklist appareils pour Hamza. |
| R-09 | Les générateurs de la pipeline Buzz sont absents du repo | Certaine | Faible | Les assets sont consommés tels quels. Les demandes passent par MISSING_ASSETS. |

## 5. Commandes

```bash
cd layjou-buzz
npm install
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npx cap sync
npx cap open ios
npx cap open android
```
