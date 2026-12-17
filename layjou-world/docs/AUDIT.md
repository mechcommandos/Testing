# Étape 0 : audit des assets et des données

Audit réalisé sur l'archive `Layjou-World-Complet.zip`, copiée telle quelle dans `layjou-world/`.
Les chiffres ci-dessous ont été vérifiés par script et par les tests (`npm test`).

## 1. Ce qui est livré

| Élément | Contenu vérifié |
| --- | --- |
| Manifeste | 847 assets : 356 modèles, 356 icônes, 106 audio (53 sons en OGG + AAC), 21 textures, 8 sprites 9-slice. 23 Mo au total. Depuis 1.9.2, plus aucun fichier audio : les sons sont générés par le moteur de son. |
| Intégrité | 847/847 fichiers présents, taille et SHA-256 conformes, 0 dépendance cassée, 0 doublon d'ID. |
| Budgets | Les 356 GLB respectent leur budget de triangles (109 906 triangles au total). Tous compressés en Draco. |
| Zones | Préchargement : plage 414 IDs, forêt 250, montagne 212, parc 238. |
| Rig | `model.chibi-base` : rig **rigide** (racine, corps, tête, 2 bras, 2 jambes), sans skinning, 8 animations : idle, walk, run, jump, glide, swim, fish, cook. Les 5 PNJ ont le même rig et les mêmes animations. 26 modèles animés au total (faune comprise). |
| Données | 95 objets, 11 recettes, 6 poissons, 4 insectes, 30 vêtements, 60 meubles × 3 coloris, 6 cabanes, 5 PNJ, 5 quêtes, 5 événements, 1 réplique par PNJ et par langue, 8 musiques, 7 attractions du parc. |
| Références | 0 ID inconnu : chaque `model.*`, `icon.*`, `audio.*`, `texture.*`, `ui.*` des JSON existe dans le manifeste. Recettes, quêtes, PNJ, dialogues et événements se résolvent tous. |
| Shaders | Un seul fichier, `src/shaders/materials.js` : toon, outline, water, grass, sky, cloud, mist. |

## 2. Incohérences à corriger dans la pipeline

Classées par impact. Les contournements côté code sont déjà en place.

| # | Problème | Impact | Contournement actuel |
| --- | --- | --- | --- |
| 1 | `model.chibi-base` (avatar du joueur) et `texture.beach-atlas` sont classés biome `beach`. | En quittant la plage, le déchargement par zone libérerait l'avatar. | Le chargeur accepte des IDs « épinglés » qui ne sont jamais libérés. **À corriger : biome `shared`.** |
| 2 | `manifest.base` vaut `/assets/` (chemin absolu). | Casse la WebView Capacitor et l'hébergement sous un sous-chemin de layjou.com. | Les URL sont résolues par rapport au fichier manifeste ; `base` est ignoré. |
| 3 | Tous les GLB sont en Draco ; Babylon télécharge le décodeur depuis son CDN. | L'APK ne fonctionnerait pas hors ligne. | Décodeur glTF Draco embarqué dans `public/vendor/draco/`. |
| 4 | Heightmaps en PNG 16 bits. | Le décodage par le navigateur tronque à 8 bits (paliers de 6 cm sur la montagne). | Décodage en JS (`fast-png`), précision 16 bits conservée. |
| 5 | Splat maps : l'alpha sert de 4e poids, et 77 % des pixels ont alpha = 0. | WebKit (iOS) prémultiplie l'alpha et efface alors les poids RGB. | Décodage en JS puis envoi brut au GPU. |
| 6 | Les chaussons (`slipper-1` à `5`) ont tous le socket `leg-left`. | Un seul chausson affiché, sur le pied gauche. | Aucun. **À corriger : un socket par pied, ou deux attaches par vêtement.** |
| 7 | `events.json` ne contient que les rencontres `meet-*` : aucun événement saisonnier. | La fonctionnalité 13 n'a pas de données. | Aucun (voir MISSING_ASSETS.md). |
| 8 | Forêt, montagne et parc : objets alignés sur une grille régulière (x = −10, −7,2, −4,4… ; z = 10). Seule la plage a une vraie disposition. | Disposition provisoire. | Rendu tel quel. |
| 9 | Recettes incohérentes : la « soupe de tomates » demande abricot + navet, la « purée de maïs » prune + betterave ; aucun objet tomate ni maïs n'existe. 10 des 26 plats (pains, gâteaux…) n'ont aucune recette. | Recettes illogiques pour les joueurs. | Aucun, données à revoir. |
| 10 | `items.json` : le champ `kind` manque sur 6 objets (shell, starfish, bucket, lantern, crate, pebbles). Les insectes ont `kind: "butterfly"` mais le fichier s'appelle `bugs.json`. | Classement de l'inventaire incomplet. | `kind` optionnel dans le schéma. |
| 11 | `bugs.json` : valeur `dusk` non documentée ; `dusk-wing` apparaît le jour. Les 4 insectes sont en forêt, les 6 poissons à la plage. | Montagne et parc sans rien à collectionner. | `dawn`/`dusk` acceptés par le schéma. |
| 12 | Les 6 plans de cabane utilisent le même modèle et la même icône (`shell-cabin`). | Impossible de distinguer les cabanes dans l'UI. | Aucun. |
| 13 | 4 quêtes sur 5 donnent un coquillage en récompense ; toutes sont de type « apporte N objets ». | Progression pauvre. | Aucun. |
| 14 | Les noms des canaux de splat (`shore`, `sand`, `soil`, `grass`, `stone`) ne correspondent à aucune couleur ni région d'atlas. | Le terrain ne peut pas être texturé à partir des seules données. | Correspondance canal → couleur de palette dans `src/data/engine.json` (provisoire). |
| 15 | Aucun niveau d'eau dans les zones. | Nage, pêche et plongée impossibles à placer. | Ratio provisoire par zone dans `engine.json`. |
| 16 | Orientation de la heightmap non documentée (quelle ligne de l'image correspond au nord ?). | Risque de décalage entre terrain et objets. | Convention retenue : colonne → +X, ligne → +Z. Les objets de la plage tombent juste. **À confirmer.** |
| 17 | Shaders : pas d'effet terrain, et le shader toon lit l'uniforme `world`, donc pas d'instanciation matérielle. | Thin instances impossibles telles quelles (exigées pour la végétation). | Shader terrain écrit dans `src/shaders/terrain.ts`. Variante instanciable prévue à l'étape 3. |
| 18 | Les objets des zones n'ont pas d'orientation (`yaw`). | Tous orientés pareil. | Rotation visuelle déterministe, en attendant la donnée. |
| 19 | La palette est dans `tools/assets/palette.json`, hors de `src/data`. | Fichier d'outil utilisé à l'exécution. | Importée telle quelle et validée par zod. |
| 20 | Les données ne référencent que la variante `.ogg` des sons. | iOS < 17 ne lit pas l'OGG. | Le chargeur choisit `.ogg` ou `.aac` selon la plateforme, uniquement parmi les IDs du manifeste. (Remplacé en 1.9.2 : plus de fichier, les ids sont des noms de recettes du moteur de son.) |
| 21 | `design/characters.json` recopie `npcs.json`. | Risque de divergence. | Test de cohérence (identiques aujourd'hui). |
| 22 | Mélo est placé en (2, −4), exactement sur le coin de l'atelier (emprise x 2 à 6, z −8 à −4). Relevé à l'étape 2 avec les collisions. | Le PNJ est à moitié dans le mur. | Aucun. **À corriger : décaler Mélo d'au moins 1 m.** |
| 23 | Les terrains descendent à 0 m sur les bords et le niveau d'eau n'existe pas : l'eau de la Plage ferait au plus 16 cm, impossible d'y nager. | Nage et plongée inutilisables. | Fond marin en pente au-delà du bord du terrain (`engine.json > water`), provisoire. |

## 3. Ce qui manque

Le détail par étape est dans [`MISSING_ASSETS.md`](../MISSING_ASSETS.md). Points principaux :

- **Valeurs de gameplay** : prix, empilement, rareté, durées et fenêtres de timing de la cuisine, seuils d'amitié, routines horaires, préférences de cadeaux, styles de meubles. Comme aucune valeur ne doit être codée en dur, ces étapes sont bloquées sans ces données.
- **Énigmes** : aucun modèle de plaque, bloc ou cristal, et aucune donnée d'énigme.
- **Animations** : pas d'escalade, de plongée, de ramassage ni de coup d'outil (filet, hache, pelle).
- **Monde** : surfaces d'escalade, graphe de navigation, liaisons entre biomes, points d'apparition, météo par zone.
- **Textes** : aucun nom d'objet traduit, aucune chaîne d'interface. Les chaînes d'UI sont dans `src/i18n/ui.{fr,en}.json`, créés pour l'occasion.
- **Art** : logo, écran-titre, splash et icônes d'application (`assets_ai/inbox/` est vide).

## 4. Schémas zod

`src/data/schemas.ts` couvre le manifeste et tous les fichiers de `src/data/` : objets, recettes, poissons, insectes, vêtements, meubles, cabanes, PNJ, personnages, quêtes, événements, dialogues, restauration du parc, musique, ambiance sonore, interface, zones, ainsi que `engine.json`.

- Les objets sont stricts : une clé inconnue fait échouer la validation. Toute évolution de la pipeline est ainsi détectée et relue.
- Les IDs d'assets sont typés par préfixe (`model.`, `icon.`, `audio.`…).
- `src/data/references.ts` vérifie les références entre fichiers : IDs du manifeste, objets, PNJ, quêtes, dialogues fr/en, événements, couleurs de palette.
- Les deux vérifications tournent dans `npm test` et à chaque démarrage (les avertissements vont dans la console et dans le HUD de debug).

## 5. Plan technique

```
src/core      engine (Babylon, DPR plafonné, instrumentation), manifest (index pur, testable),
              loader (cache par ID, progression, préchargement et libération par zone, Draco local),
              events (bus typé), i18n, platform (Capacitor). À venir : ecs, save.
src/data      schemas (zod), parse, index (chargement validé), references, engine.json (réglages)
src/game      world (heightfield, terrain, environment, materials, zone), player (rig).
              À venir : camera, npc, quests, crafting, fishing, cooking, decoration, puzzles.
src/ui        HUD DOM avec 9-slice en CSS border-image (accessible, texte redimensionnable)
src/shaders   materials.js (pipeline) + terrain.ts
tests/unit    Vitest : données, manifeste, heightfield, bus, i18n
tests/e2e     Playwright : test de fumée de la scène
```

Principes :

- **Manifeste d'abord** : aucun chemin en dur. Tout passe par `ManifestIndex.get(id)`. Un ID absent devient un cube rose et est compté dans le HUD.
- **Data-driven** : les données de la pipeline restent intactes. Les réglages moteur propres au code (couleurs du terrain, niveau d'eau, caméra, budget de draw calls) sont dans `src/data/engine.json`, validé par zod.
- **Matériaux partagés** : un matériau toon par atlas. Les matériaux des GLB ne sont pas chargés (`skipMaterials`), ce qui évite aussi de télécharger les textures en double.
- **Repère droitier** (`useRightHandedSystem`) : identique à l'export glTF et aux coordonnées des zones.

### Choix à valider (2 options, une recommandée)

| Sujet | Option A | Option B | Recommandation |
| --- | --- | --- | --- |
| Physique | Havok (WASM ~2 Mo, robuste) | Collisions simples : heightfield + capsules + boîtes | **B**. Le terrain est une heightmap, le jeu n'a pas besoin de physique dynamique, et c'est plus léger sur mobile. Havok reste possible plus tard pour les blocs d'énigmes. |
| Navigation PNJ | Navmesh Recast (WASM) | Graphe de points de passage dans les JSON de zone | **B**. Déterministe et peu coûteux, mais la pipeline doit fournir les points. |
| UI | DOM/CSS (9-slice en border-image) | Babylon GUI | **A**. Accessibilité, taille de texte réglable, i18n, lecteurs d'écran. Déjà en place. |
| Végétation | Thin instances avec un shader toon instanciable | Clones fusionnés par zone (`Mesh.MergeMeshes`) | **A**. C'est l'exigence du cahier des charges ; il faut ajouter `instancesDeclaration` au shader toon. |

## 6. Risques

| Risque | Mesure | Parade |
| --- | --- | --- |
| Taille du bundle Babylon | 2,94 Mo (678 Ko gzip) | Étape 9 : audit des imports à effets de bord, chargement différé des loaders, brotli. |
| Draw calls quand les zones seront remplies | 40 aujourd'hui (budget 150) | Thin instances + matériaux par atlas (étape 3). |
| Instabilité de Maven Central (HTTP 429) pendant les builds Gradle | Constatée lors du build de l'APK | Relance avec cache Gradle ; à terme, cache CI. |
| Dérive de la pipeline | — | Schémas stricts et tests de références : le build casse au lieu de planter en jeu. |
| Audio sur iOS | OGG non lu avant iOS 17 | Repli automatique sur l'AAC. (1.9.2 : sans objet, les sons sont générés.) |
| Données de gameplay absentes | Étapes 4 à 8 et 13 | Liste détaillée dans MISSING_ASSETS.md, à transmettre à la pipeline Codex. |

## 7. Mises à jour après l'étape 2

- **PNJ remplacés** (archive « 5 PNJ ») : `melo`, `sivelle`, `nuvin`, `orlune` et `pibou` sont désormais des robots (5 719 triangles chacun, mêmes nœuds et mêmes 8 animations). Le manifeste a été mis à jour (taille, sha256). **Incohérence** : `npcs.json` décrit toujours une loutre, un renard, un lièvre, une chouette et un macareux (`shape`, `species`). Les données ne sont pas modifiées à la main ; à corriger dans la pipeline.
- **Sol** : le canal `stone` du centre de l'île était rendu en gris. Le shader de terrain a été réécrit (sable clair à rides, galets, herbe, sable mouillé et écume animée au bord de l'eau). Les couleurs viennent de la palette via `engine.json > terrain.channels`.
- **Shaders de la pipeline** : `materials.js` n'est pas modifié. `src/shaders/pipelineAdapt.ts` le corrige au chargement : instanciation (végétation), direction du soleil, teinte de nuit, lumière météo, force du vent. Un test échoue si la pipeline change le code source.
