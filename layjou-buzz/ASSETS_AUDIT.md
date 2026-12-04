# Layjou Buzz · Audit du repo et des assets (Étape 0)

Date : 4 décembre 2026. Branche : `feature/buzz`, créée depuis `origin/claude/keen-mccarthy-11mf6r` (Layjou World 0.14.1).
Lot audité : archive `Layjou-Buzz-Assets.tar.gz` (1 796 fichiers, 37 Mo), comparée à `layjou-world/`.
Outils : `layjou-buzz/schemas/validate.ts` (zod) et un script de contrôle croisé (hashes, tailles, triangles GLB, dimensions PNG, références).

## 1. Le repo

| Constat | Détail |
|---|---|
| Branche de la session | `ccr-f9ca9ef5-ioey8m` contient **Layjou Blocks** (puzzle 2D, AdMob, crédits consommables). Ce projet n'a pas de lien technique avec Buzz, et son modèle (pubs, consommables) est interdit pour Buzz. |
| Layjou World | Présent uniquement sur la branche `claude/keen-mccarthy-11mf6r`, dans le sous-dossier `layjou-world/`. Version 0.14.1, 41 commits, ~29 000 lignes. La racine de cette branche contient aussi Layjou Blocks. |
| Stack World | TypeScript strict, Vite 8, Babylon.js 9.38 (imports ciblés), zod 4, Capacitor 8, RevenueCat 14.1.2, Vitest, Playwright. Les GLB sont compressés en Draco, avec un décodeur local dans `public/vendor/draco`. |
| État World (mesuré ici) | `npm ci` OK, `typecheck` OK, **177/177 tests** (22 fichiers), build OK : JS principal de 542 ko (160 ko gzip). Pas de script `lint`. CI GitHub `.github/workflows/layjou-world.yml`. |
| Code réutilisable (World) | `core/` : bus d'événements, manifeste, chargeur Babylon avec cache et libération par zone, sauvegarde versionnée avec migrations et 6 emplacements, réglages, audio et mixage, voix, qualité adaptative, rapport de perf, haptique, i18n. `core/store/` : EntitlementService avec cache signé, PurchaseService RevenueCat, Mock et Unavailable, parental gate. `game/` : joueur, rig, animation, contrôleur, caméra, entrées, terrain, ciel, météo, horloge, saisons, végétation en thin instances, PNJ (routines, amitié, quêtes, conversation), inventaire, craft, cuisine, pêche, insectes, album, cabane décorable. `ui/` : HUD, contrôles tactiles, dialogues, boutique, réglages, garde-robe, sauvegardes. |
| Point faible | `src/main.ts` fait 2 054 lignes : l'assemblage du jeu y est monolithique. Les modules `core/` sont propres mais dépendent de `data/schemas.ts`, qui contient des enums propres à World (`BiomeId = beach|forest|mountain|park`). |
| Modèle éco World | Depuis la 0.11, World est gratuit, avec un pack d'accessoires. Le code « démo + jeu complet + verrous » de la 0.10 existe dans l'historique Git et peut resservir pour Buzz. |

## 2. Organisation réelle des données (écarts avec le cahier des charges)

| # | Attendu par le cahier | Réalité dans le lot | Conséquence |
|---|---|---|---|
| A-01 | `src/data/*.json` : planets, aliens, creatures, items, recipes, quests, dialogues, minigames, zones/*.json | Les données sont dans `src/data/buzz/` : la tranche Pastelia (vaisseau, Bulbine, Tournelle) à la racine, puis **un sous-dossier par pack** (`prairie/`, `cristallis/`, `aquarion/`, `nebuleuse/`, `ferraille/`, `playora/`), avec un fichier par type (`planets.json`, `aliens.json`, `creatures.json`, `minigames.json`, `zones/<planète>.json`, `dialogues/fr.json`, etc.). Ces fichiers sont **strictement identiques** aux `public/assets/buzz/<pack>/catalog.json` (vérifié clé par clé). *Correction du 4 décembre : la première version de l'audit n'avait pas vu ces sous-dossiers.* | Le jeu lit `src/data/buzz/**` (source de vérité, embarquée dans le bundle comme dans World). Les `catalog.json` publics ne servent que de contrôle. |
| A-02 | Pastelia | Le pack s'appelle **`prairie`** (dossier et IDs `catalog_prairie`, `audio_prairie_*`). Pastelia est répartie sur deux packs : `buzz` (vaisseau, Bulbine, Tournelle, terrain) et `prairie` (faune, musiques jour, nuit, menu et vaisseau, tenues, UI). | La démo charge `initialPacks: ["buzz", "prairie"]` (universe.json). |
| A-03 | `public/assets/manifest.json` | Il s'agit du manifeste World **plus** deux clés (`packs`, `buzzUniverse`). Le schéma strict de World (`Manifest`) le **refuse**. | Buzz a son propre schéma (`PackManifest`, `Universe`). Il ne faut pas copier ce manifeste dans `layjou-world/` sans faire évoluer son schéma. |
| A-04 | Shaders | `src/shaders/materials.js` étend celui de World (82 → 116 lignes). Il ajoute les effets `planet_sky`, `mist`, `spore`, `crystal`, `jelly`, `rings`, `weightless`, `hyperspace`. Les 4 fichiers de shaders sont en **CRLF** (World est en LF). `pipelineAdapt.ts` et `terrain.ts` sont identiques à World aux fins de ligne près. | Les patchs de `pipelineAdapt.ts` (« chaque patch s'applique exactement une fois ») sont à revérifier sur le nouveau `materials.js` à l'Étape 1. |
| A-05 | Amitié à **5 niveaux** | La bible et les données prévoient **3 paliers** (0 rencontre, 1 compagnie, 2 complicité), avec 4 répliques par palier, par alien et par langue : **96 paires FR/EN vérifiées**, avec les mêmes clés. | Décision D4. |
| A-06 | Aliens homogènes | Bulbine et Tournelle (premier lot) ont `colors` mais pas `species`, `personality`, `likes`, `favoriteGifts` ni `planet`. Les 6 autres ont la fiche complète. Tournelle est placée dans la zone Pastelia **et** fait partie des visiteurs de Playora. | Le schéma accepte les deux formes. Les champs manquants viennent de la bible, en texte seulement, sans nouvel ID. |
| A-07 | Quêtes homogènes | `steps` est tantôt une liste de chaînes, tantôt une liste d'objets `{action, model}` (Cristallis). La récompense de Tournelle est `wear_space_helmet` (un **modèle**, pas un item). | Le schéma des quêtes (Étape 6) acceptera l'union. La récompense « modèle » sera traitée comme un déblocage de tenue (`outfit_space_pilot`). |
| A-08 | Ruine / restauré | Aperçu Pastelia : `ruin`. Playora : `dormant`. | Union dans le schéma `Ride`. |
| A-09 | 5 mini-jeux | `minigame_stars`, `karts`, `bubbles`, `rhythm`, `puzzle` : conformes. Les montagnes russes (`attraction_coaster`) n'ont pas de mini-jeu, comme le prévoit la bible (promenade). Tous ont `paidRandomness: false` (imposé par le schéma). | — |
| A-10 | Gravité, météo, jour/nuit par planète | **Aucun paramètre** dans les données. | Ce sont des réglages moteur et non des IDs. Ils seront fixés dans `layjou-buzz/src/data/engine.json`, propre au jeu, et consignés dans DECISIONS.md. |
| A-11 | Audio iOS | Les packs Buzz ne livrent **que de l'OGG Vorbis**, alors que World livre OGG + AAC. Selon les notes Safari 18.4 d'Apple, « Added support for Ogg Opus and Ogg Vorbis on … iOS 18.4 ». Les notes 17.4 mentionnent le codec Vorbis sans parler du conteneur Ogg. | Risque R-03 : aucun son Buzz sous iOS < 18.4. Voir MISSING_ASSETS M-01. |
| A-12 | store.json Buzz | Copie du pack de World, avec les ids `com.layjou.world.*`. | Étape 10 : les ids de World et le prix sont retirés, et les ids de Buzz restent à créer (D22, M-08). |
| A-13 | Pipeline | `layjou-world/tools/assets/` ne contient que les générateurs World (plage, monde). Les générateurs Buzz ne sont pas dans le lot. La commande `npm run assets:build` citée par la bible n'est donc pas reproductible dans le repo. | Non bloquant. `tools/assets/` n'est pas modifié. |
| A-14 | universe.json | Les copies `src/data/buzz/universe.json` et `public/assets/buzz/universe.json` sont identiques (JSON équivalent). | — |

## 3. Contrôles chiffrés (lot complet)

| Contrôle | Résultat |
|---|---|
| Fichiers référencés absents | **0** sur 1 466 IDs d'assets (World 859 + packs 607) |
| sha256 et tailles déclarés | **0 écart** (fichiers et manifestes de packs, y compris les hashes inscrits dans universe.json) |
| IDs d'assets en double | 0 |
| Références pendantes (modèles, icônes, sons, quêtes, items, zones, événements, répliques) | **0**, à part `effects.sky = "planet_sky"`, qui est un nom d'effet de `materials.js` et pas un ID |
| Schémas zod (universe, 7 manifestes, 7 catalogues, 6 zones) | **OK**. Test négatif : une clé inconnue et `paidRandomness: true` sont bien rejetées. |
| Planètes / aliens / créatures | 6 / 8 / 40 (8, 6, 8, 6, 6 et 6 par planète), conforme à la bible |
| Props par zone | 50 placements, 50 modèles distincts par planète (bible : au moins 50) |
| Triangles | Aliens de 5 811 à 5 911 (plafond 6 000). Aucun GLB au-dessus de son `triangleBudget`. Terrain Pastelia 800, intérieur du vaisseau 368. |
| Atlas | Tous ≤ 1 024 px. Seul `ui_space_title` fait 1 280 × 720, ce qui est voulu. |
| Compression | Tous les GLB utilisent `KHR_draco_mesh_compression` (décodeur local de World à réutiliser) |
| Rig | Le joueur (`model.chibi-base`, `model.skin-*`, `model.melo`) a 7 nœuds (root, body, head, bras et jambes) et 8 clips (idle, walk, run, jump, glide, swim, fish, cook). Les aliens ont en plus un nœud `crest` et les clips `dance` et `happy`. |
| Audio | Mesure à −16 LUFS ±0,02, déjà validée par la pipeline (`design/buzz/audio-validation.json`) |
| Poids | `public/assets` fait **20,26 Mo** au total (World 13,03 Mo + packs Buzz 6,68 Mo + JSON). C'est sous le plafond de 25 Mo du pack initial, même sans streaming. Pack initial réel (buzz + prairie + fichiers World utilisés) : à mesurer à l'Étape 1 sur la fermeture des dépendances. |

## 4. Ce qui sera réutilisé tel quel, adapté ou écrit

| Réutilisé tel quel | Adapté | Nouveau pour Buzz |
|---|---|---|
| Bus d'événements, cache du chargeur, Draco, sauvegarde (moteur de migrations), réglages, audio, voix, qualité, perfReport, haptique, parental gate, Mock et Native PurchaseService, contrôles tactiles, dialogues, rig et animation, caméra, inventaire, craft, cuisine, album, décoration de cabane | Schémas (zones et IDs Buzz), manifeste (multi-packs), Entitlements (démo + jeu complet + DLC), terrain (heightmap par planète au lieu de l'archipel), contrôleur (gravité variable, jetpack et planeur, plongée), routines des PNJ (navmesh) | Carte stellaire et hyperespace, vaisseau-hub, chargeur par planète avec libération mémoire, 5 mini-jeux et leur framework, restauration de Playora, énigmes par planète, store.json Buzz, ESLint |
