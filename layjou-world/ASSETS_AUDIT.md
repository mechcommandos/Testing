# Audit des assets et des données (cahier des charges v2)

Date : 4 décembre 2026, version du jeu 0.9.5 (commit `482c377`).
Cet audit remplace le premier audit de l'étape 0 ([`docs/AUDIT.md`](docs/AUDIT.md)), qui reste la référence historique.

## 1. Arborescence réelle

| Dossier | Contenu | Comptes |
| --- | --- | --- |
| `public/assets/manifest.json` | Manifeste v1 : `version`, `base` (`/assets/`), `initialZone` (`beach`), `zones` (ids préchargés par biome), `assets` | 859 entrées |
| `public/assets/models/` | Modèles `.glb` (Draco) | 362 |
| `public/assets/ui/` | Icônes `.png`, une par modèle | 362 |
| `public/assets/textures/` | Atlas, heightmap et splat des 4 biomes, plus bulle, nuage, cœur, feuille, contour, ciel, étincelle, étoile, rampe toon | 21 |
| `public/assets/sprites/` | Sprites 9-slice de l'interface (bar, button, cursor, fill, inventory, joystick, panel, thumb) | 8 |
| `public/assets/audio/` | Supprimé en 1.9.2 : les 53 sons (106 fichiers `.ogg` et `.aac`) sont désormais des recettes du moteur de son (`src/data/sound.json`) | 0 |
| `src/data/` | 19 fichiers JSON de données, plus `dialogues/` (fr, en) et `zones/` (beach, forest, mountain, park) | voir § 3 |
| `src/shaders/` | `materials.js` (shaders de la pipeline), `pipelineAdapt.ts`, `terrain.ts` | 4 |
| `design/` | `characters.json`, `style-guide.md`, `launcher-art.jpg`, rapports de validation, `icons/*.svg` | — |
| `tools/assets/` | Pipeline Codex (Blender, textures, audio, icônes, validation) : domaine de Codex, non modifié | — |
| `tools/pwa/` | Génération du service worker, des icônes et du splash | 3 |

### Manifeste

- Champs de chaque entrée : `id`, `path`, `type`, `bytes`, `sha256`, `biome`, `triangleBudget`, `dependencies`. Le plan demandait « hash » et « budget » : ce sont `sha256` et `triangleBudget`.
- Par type : 362 `model`, 362 `icon`, 106 `audio`, 21 `texture`, 8 `ui` (état de l'audit ; depuis 1.9.2 le manifeste ne liste plus aucun `audio`).
- Par biome : 325 `beach`, 161 `forest`, 149 `park`, 123 `mountain`, 101 `shared`.
- Préchargement par zone : 414 ids pour la plage, 250 pour la forêt, 212 pour la montagne, 238 pour le parc.
- Cohérence vérifiée par script le 4 décembre : aucun fichier du manifeste ne manque sur le disque, et aucun fichier du disque n'est absent du manifeste. Les tailles (`bytes`) sont vérifiées à chaque `npm test` (`tests/unit/data.test.ts`).

### Familles de modèles

| Famille | Nombre | Remarque |
| --- | --- | --- |
| Mobilier et déco (`-butter`, `-mint`, `-rose`) | 180 | 60 meubles × 3 coloris, comme `furniture.json` |
| Vêtements (`apron`, `bag`, `bow`, `cap`, `scarf`, `slipper`, de 1 à 5) | 30 | comme `clothes.json` |
| Tenues complètes (`skin-*`) | 6 | ajoutées à la main en 0.9.2 |
| Parc ruine / restauré | 14 | 7 paires |
| Outils et stations (`tool-*`) | 9 | |
| Personnages | 6 | rig `chibi-base`, plus LayJou (`melo`), Sivelle, Orlune, Nuvin, Pibou |
| Modules de cabane (`cabin-*`) | 7 | grille de 2 m |
| Nature (arbres, rochers, fleurs, flore marine, buissons, champignons, nénuphar) | — | familles numérotées |

## 2. Écarts entre le plan et la réalité

| Plan | Réalité | Décision |
| --- | --- | --- |
| `public/assets/textures/` contient aussi les particules et l'interface | Les sprites 9-slice sont dans `public/assets/sprites/` (référencés `ui.*`) | Gardé tel quel ; tout passe par le manifeste |
| `src/shaders/` : toon, contour, eau, herbe, ciel, nuages | Un seul module de la pipeline (`materials.js`), adapté par `pipelineAdapt.ts`. Le ciel et les nuages sont un shader du jeu (`skyDome.ts`), pas de la pipeline | Gardé ; noté dans `MISSING_ASSETS.md` |
| `src/data/store.json` | Absent | **Proposé à l'étape 0** : schéma zod `StoreCatalog`, brouillon `store.json`, vérification des références |
| `src/data/events.json` = événements saisonniers | Ce sont 5 rencontres de PNJ (`meet-*` → quête et dialogue), sans date ni saison | Les saisons demanderont un nouveau fichier ou un nouveau champ (à valider avec Codex) |
| Vêtements teintables | `clothes.json` : 30 vêtements avec `dyeAttribute: COLOR_0`, validés mais **jamais utilisés en jeu**. Le vestiaire (0.9.2) change de tenue complète (`player-skins.json`) | À brancher (étape 8b) |
| Rig chibi + animations, vêtements par socket | Rigs rigides (pas de skinning). Les tenues complètes ont la même structure de nœuds que `chibi-base` | Les vêtements se fixeront sur les sockets du rig |
| Poissons et insectes par biome | `fish.json` : 6 poissons, tous `beach`. `bugs.json` : 4 insectes, tous `forest` | Provisoire en jeu : pêche toutes espèces hors plage. Données à compléter par Codex |
| `cabins.json` | 7 cabanes de la pipeline, plus `layjou-home` (6 × 6 m) ajoutée à la main en 0.9.4 | À reprendre par la pipeline |
| `gameplay.json` | Écrit par le jeu, pas par la pipeline (`$comment` « provisional ») : inventaire, outils, stations, social, pêche, cuisine, cabane, parcelles, voyage, sauvegarde | Reste côté jeu |
| `design/style-guide.md` | Présent, mais ne couvre que la plage (titre « Layjou World · Beach ») | À compléter pour les autres biomes |

## 3. Données (`src/data`)

| Fichier | Entrées | Schéma zod |
| --- | --- | --- |
| `items.json` | 95 | `Items` |
| `recipes.json` | 11 | `Recipes` |
| `fish.json` | 6 | `FishList` |
| `bugs.json` | 4 | `Bugs` |
| `clothes.json` | 30 | `Clothes` |
| `furniture.json` | 60 | `FurnitureList` |
| `cabins.json` | 8 | `Cabins` |
| `player-skins.json` | 6 | `PlayerSkins` |
| `npcs.json` | 5 | `Npcs` |
| `quests.json` | 5 | `Quests` |
| `events.json` | 5 | `GameEvents` |
| `park-restoration.json` | 7 | `ParkRestoration` |
| `music.json` | 8 | `Music` |
| `soundscape.json`, `interface.json`, `controls.json`, `engine.json`, `gameplay.json` | objets | un schéma chacun |
| `dialogues/fr.json`, `dialogues/en.json` | 5 + 5 | `Dialogues` |
| `zones/*.json` | 4 biomes | `Zone` |
| **`store.json`** (nouveau, brouillon) | 1 produit | **`StoreCatalog`** |

Tous les fichiers sont validés au démarrage (`loadGameData`) et dans `npm test`. `references.ts` vérifie les ids entre fichiers et contre le manifeste. Pour `store.json`, il vérifie aussi que chaque PNJ ou meuble débloqué existe, et que la démo et le jeu complet couvrent ensemble les 4 biomes et les 5 PNJ.

### Répartition des PNJ (base de la démo)

| Biome | PNJ |
| --- | --- |
| Plage | LayJou (`melo`) |
| Forêt | Sivelle, Orlune |
| Montagne | Nuvin |
| Parc | Pibou |

La plage n'a qu'un PNJ. Pour une démo à 2 PNJ, il faudrait en déplacer un ou en ajouter un (voir `docs/PLAN.md`, décision D3).

## 4. Licences

- `CREDITS.md` : tous les modèles, textures, icônes et sons sont générés par le code du projet, sans art ni sample tiers.
- Aucun nom, personnage ou asset sous licence tierce trouvé dans les données. Le PNJ « Mélo » a été renommé « LayJou » en 0.9.2.
