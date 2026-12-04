# Assets et données manquants

Liste à transmettre à la pipeline Codex. Tant qu'un élément manque, le jeu affiche un placeholder (cube rose) ou utilise une valeur provisoire de `src/data/engine.json`. Le HUD de debug compte les assets manquants en temps réel.

État au build actuel (étape 1, scène de la plage) : **0 asset manquant à l'exécution**.

## Corrections de la pipeline (données existantes)

- [ ] `model.chibi-base` et `texture.beach-atlas` : passer en biome `shared` (aujourd'hui `beach`).
- [ ] `manifest.json` : `base` relatif (`assets/`) ou supprimé.
- [ ] `npcs.json` : `shape` et `species` (loutre, renard, lièvre, chouette, macareux) ne correspondent plus aux nouveaux modèles robots des 5 PNJ.
- [ ] `clothes.json` : les chaussons n'ont qu'un socket (`leg-left`). Prévoir une attache par pied.
- [ ] `items.json` : ajouter `kind` à shell, starfish, bucket, lantern, crate, pebbles.
- [ ] `recipes.json` : ingrédients cohérents avec le nom du plat ; recettes pour les 10 plats qui n'en ont pas (milk-roll, sesame-loaf, rye-bun, ginger-biscuit, honey-cake, oat-cookie, berry-scone, apple-tart, sweet-bun, rice-cake).
- [ ] `cabins.json` : un modèle et une icône par cabane (les 6 utilisent `shell-cabin`).
- [ ] `zones/forest|mountain|park.json` : vraie disposition des objets (aujourd'hui en grille régulière), plus une orientation `yaw` pour chaque objet.
- [ ] Documenter l'orientation des heightmaps et des splat maps (ligne d'image → axe du monde).

## Par étape

### Étape 2 : joueur et contrôles
- [ ] Animations du rig manquantes, remplacées en attendant (le HUD de debug les compte) : `climb` (→ `walk`), `fall` (→ `jump`). `dive` est fait depuis la 0.14.3 (`tools/assets/dive.ts`). Manquent aussi `interact`/`pickup`, `land`, et une animation de coup par outil (filet, hache, pelle, arrosoir).
- [ ] Sprites mobiles : icônes pour les boutons d'action (sauter, plonger, interagir, outil) ; aujourd'hui les boutons sont du texte sur `ui.button`.
- [ ] Valeurs de déplacement validées par le game design : vitesses, hauteur de saut, planeur, nage, escalade (provisoires dans `engine.json > movement`).
- [ ] Liste des surfaces escaladables (provisoire : `engine.json > climbable`, seul l'atelier de la plage).
- [ ] Mélo à déplacer : il est sur le coin de l'atelier.
- [ ] Profondeur de l'eau : niveau d'eau et fond marin (provisoires : `engine.json > water`).

### Étape 3 : monde
- [ ] Niveau d'eau par zone (provisoire : `engine.json > water`).
- [ ] Aspect du sol par canal de splat : couleurs, rides, mouchetures (provisoire : `engine.json > terrain.channels`).
- [ ] Surfaces d'escalade (volumes ou tags dans les zones).
- [ ] Météo par zone et par saison, durée d'une journée, heures d'aube et de crépuscule (provisoire : `engine.json > time` et `weather`).
- [ ] Végétation par biome : modèles, canal, densité, échelle (provisoire : `engine.json > vegetation`, seule la plage est remplie).
- [ ] Texture de pluie dédiée (provisoire : `texture.spark`).
- [ ] Hauteur réelle des troncs (provisoire : collision cylindrique de rayon `collision.minPropRadius × échelle`).
- [ ] Liaisons entre biomes : portails ou bandes de transition, points d'apparition.
- [ ] Niveaux de LOD, ou distances de visibilité par catégorie.

### Étape 8 : sauvegarde, biomes, puzzles
- [ ] Coût de réparation de chaque manège et récompense finale (provisoire : `gameplay.json > park`, avec des objets de la plage).
- [ ] Autres types de puzzles : la pipeline ne fournit que la restauration du parc (`park-restoration.json`).
- [ ] Liaisons entre biomes : position des panneaux de sentier (provisoire : `travel.signs`, en `[-1, -6]` hors plage), ordre des zones, éventuels déblocages.
- [ ] Végétation de la forêt, de la montagne et du parc (provisoire : `engine.json > vegetation`). La montagne emprunte l'herbe des dunes de la plage : il manque une herbe alpine.
- [ ] Couleurs du sol par biome (provisoire : `engine.json > terrain.zoneChannels`).
- [x] Les quatre zones sont des îles reliées par des ponts. Le choix est fait : un archipel, positions dans `engine.json > world`.
- [ ] Pont : modèle généré en code (`bridge.ts`, planches, poteaux, cordes, fanions). Un modèle `model.rope-bridge` (tronçon répétable et rampes) le remplacerait.
- [ ] Poissons : l'axe avant des modèles n'est pas documenté (provisoire : `underwater.modelYaw = 0`), et il manque une animation de nage (ondulation). Les tailles sont tirées de `fish.json` (cm) × `sizeScale`.
- [ ] Sous l'eau : pas de textures de rayons de lumière, de reflets ni de surface vue d'en dessous. Ils sont générés en code (dégradés CSS et shader). Il manque aussi un modèle de fond marin (provisoire : sable généré).
- [ ] Son d'ambiance sous-marine et bulles : provisoire, synthétisé en Web Audio (`src/core/underwaterSound.ts` : grondement filtré, nappe grave, bulles aléatoires). Un vrai enregistrement `audio.underwater` le remplacerait.
- [ ] Algues, herbiers et coraux (branche, éventail, cerveau) : provisoire, générés en code (`src/game/world/flora.ts`, ids `proc.*` dans `engine.json`). Des modèles de la pipeline (`model.kelp`, `model.coral-*`) les remplaceraient sans changer le code : il suffit de changer l'id dans les règles.
- [ ] Commandes tactiles : il manque des sprites de boutons (`ui.button-jump`, `ui.button-action`…) et des icônes de verbes (parler, ramasser, fabriquer, voyager, réparer). Provisoire : icônes SVG dessinées en code dans `touchControls.ts`.
- [ ] Herbe alpine et fleurs alpines (edelweiss, gentianes) : provisoire, générées en code (`proc.alpine-grass`, `proc.alpine-flowers`). Il manque encore des arbres de montagne enneigés (la montagne réutilise les arbres de la forêt).
- [ ] Textures de détail du sol (herbe, sable, roche, neige) : aujourd'hui du bruit procédural dans le shader.
- [ ] Icônes des biomes pour l'écran de voyage (aujourd'hui du texte).
- [ ] Animation de réparation d'un manège (aujourd'hui une gerbe d'étoiles et le son `restored`).

### Étape 7 : cabane et décoration
- [ ] Emplacement de la maison du joueur et choix de la cabane (provisoire : `gameplay.json > home`, `cloud-lodge` en `[-5, 0]` sur la plage).
- [ ] Prix, tags et surface au sol des meubles : aujourd'hui tout le catalogue est gratuit et l'emprise est mesurée sur le modèle.
- [ ] Règles de visite (PNJ qui viennent voir la cabane, bonus d'amitié selon les meubles).
- [ ] Le toit de `cloud-lodge` laisse des jours vus de l'intérieur : un modèle intérieur, ou un toit séparé, serait plus propre.
- [ ] Icônes des outils de décoration (tourner, couleur, ranger) : aujourd'hui du texte.

### Étape 4 : interactions, inventaire, craft
Tout est provisoire dans `src/data/gameplay.json` (validé par zod et par les références croisées) :
- [ ] Objets : noms et descriptions fr/en (provisoire : `src/i18n/items.{fr,en}.json`, noms seulement), prix, taille de pile, rareté.
- [ ] Inventaire : nombre de cases, taille des piles, objets de départ.
- [ ] Recettes : station de chaque recette (provisoire : établi pour la lanterne, casserole pour les 10 plats ; le four n'a aucune recette), durée.
- [ ] Emplacement des stations dans les zones (provisoire : toutes dans l'atelier de la plage).
- [ ] Outils : action, portée, délai, cibles (provisoire : pelle = creuser le sable, hachette = secouer les palmiers ; filet, canne et arrosoir attendent l'étape 6).
- [ ] Tables de butin : creuser (coquillages, galets, légumes) et secouer (fruits). Fruits et légumes n'ont aucune source dans les données de la pipeline.
- [ ] Délais de réapparition (objets ramassés, trous, arbres).
- [ ] Modèles 3D des stations (établi, casserole, four) à poser dans l'atelier ; animation de ramassage et d'outil (déjà listées à l'étape 2).

### Étape 5 : PNJ, dialogues, amitié, quêtes
- [ ] Routines horaires par PNJ (lieux, heures) et graphe de navigation par zone : aujourd'hui les PNJ restent à leur place et se tournent vers le joueur.
- [ ] Amitié : seuils des 5 niveaux, points par action, récompenses par niveau (provisoire : `gameplay.json > social`).
- [ ] Dialogues : une seule réplique par PNJ dans `dialogues/*.json`. Il faut des répliques par niveau d'amitié, des réactions aux cadeaux et des textes de quête par PNJ (provisoire : répliques génériques `talk.*` dans `src/i18n/ui.*.json`).
- [ ] Noms de quêtes fr/en (provisoire : `quest.*` dans `src/i18n`).
- [ ] Formes plurielles des noms d'objets (aujourd'hui « Coquillage × 3 »).
- [ ] Quêtes : étapes multiples, prérequis, déblocage de zones, récompenses variées.
- [ ] Déclencheurs de rencontre pour Sivelle, Nuvin, Orlune et Pibou dans leurs zones (seul `meet-melo` est placé).

### Étape 6 : cuisine, pêche, collection
Provisoire dans `gameplay.json > fishing`, `bugs`, `cooking` :
- [ ] Cuisine : nombre d'étapes, vitesse du curseur, largeur de la zone, étapes différentes selon le plat ; station de chaque plat (le four n'a aucune recette).
- [ ] Poissons : rareté (provisoire : poids décroissants selon la taille), heure, météo, difficulté. Poissons pour la forêt, la montagne et le parc (les 6 poissons sont de la plage).
- [ ] Papillons : rareté, lieux d'apparition. Papillons pour la plage, la montagne et le parc (les 4 sont dans la forêt : le système de filet est prêt et testé, il s'activera à l'étape 8).
- [ ] Modèle de bouchon et de fil de pêche (provisoire : sphère rose).
- [ ] Album : textes de description fr/en ; icône du bouton Album.
- [ ] Arrosoir : rien à arroser dans les données (pas de cultures).

### Étape 7 : décoration de cabane
- [ ] Meubles : style (tags), empreinte sur la grille, type (sol, mur, plafond, tapis), prix.
- [ ] Règles d'apparition des visiteurs selon le style.

### Étape 8 : énigmes, autres biomes
- [ ] Modèles : plaque de pression, bloc à pousser, cristal (éteint et allumé), porte ou barrière de ruine.
- [ ] Données d'énigme : disposition, solution, récompense, lien avec la restauration du parc.
- [ ] `park-restoration.json` : coût de restauration de chaque attraction.

### Étape 12 : UI
- [ ] Chaînes d'interface fr/en fournies par la pipeline (provisoire : `src/i18n/ui.{fr,en}.json`).
- [ ] Police de l'interface.
- [ ] Cadres 9-slice pour la barre de progression (`ui.bar`/`ui.fill` n'ont pas de marges dans `interface.json`).

### Étape 13 : événements saisonniers
- [ ] `events.json` ne contient que des rencontres. Il faut des événements saisonniers : dates, contenus, objets, décorations, musiques.

### Étape 9 : publication
- [ ] Logo officiel et écran-titre. Provisoire : l'icône (île, palmier, soleil, poisson) est dessinée en code par `tools/pwa/icon.py`, qui produit les icônes PWA, Android (dont l'icône adaptative) et iOS, ainsi que les écrans de démarrage. `npm run icons` les régénère.
- [ ] Textes de la fiche des stores (description courte et longue fr/en, captures, classification d'âge) et politique de confidentialité (le jeu ne collecte rien, à confirmer).
- [ ] Hébergeur de layjou.com : le workflow déploie par SSH et rsync (secrets `DEPLOY_*`). À adapter si l'hébergeur impose autre chose (FTP, Netlify…).

### 0.9.1 : outil en main et voix
- [ ] Os ou point d'attache « main » dans les rigs (`chibi-base.glb`). Provisoire : l'outil est accroché au bas du bras droit, avec une pose réglée à la main par outil dans `engine.json > player.heldTools`.
- [ ] Voix enregistrées des PNJ (optionnel). Provisoire : synthèse vocale de l'appareil. Le résultat dépend des voix installées. Sur Android, sans moteur de synthèse (Google Speech Services), les dialogues restent muets.

### 0.9.2 : ciel, tenues
- [ ] Les entrées des 6 tenues (`model.skin-*`, `icon.skin-*`) ont été ajoutées à la main dans `manifest.json` (taille et sha256 calculés), car l'archive « 6 Skins » ne contenait pas de manifeste. La pipeline devra les régénérer.
- [ ] Les tenues n'ont pas d'animation `climb` ni `fall` (`dive` est ajoutée par `tools/assets/dive.ts`) : ce sont les mêmes remplacements que pour l'ancien modèle de base.
- [ ] Ciel : dessiné par un shader du jeu (`skyDome.ts`), à la place de l'effet `sky` de la pipeline. Une texture de ciel ou de lune de la pipeline pourra le remplacer.
- [ ] `npcs.json` et `design/characters.json` : le nom « LayJou » a été changé à la main. La pipeline devra le reprendre.

### 0.9.3 : parcelles, poissons
- [ ] Parcelles de légumes : dessinées par un shader du jeu (`gardenBeds.ts`), faute de modèle de potager ou de pousses dans la pipeline. Des modèles de plants (`model.crop-*`) pourront les remplacer.
- [ ] `fish.json` ne définit des poissons que pour la plage. Provisoire : sur les autres îles, la canne pêche parmi toutes les espèces. Il faudrait des poissons de rivière et de lac de montagne.

### 0.9.4 : cabane
- [ ] `cabins.json` : la cabane `layjou-home` (3 × 3 cases, 6 × 6 m) a été ajoutée à la main. La pipeline devra la reprendre.
- [ ] `model.cabin-roof` n'est qu'un pan incliné : posé par case, il fait des dents de scie. Provisoire : toit à deux pentes construit par le jeu (`buildGableRoof`), avec les couleurs des atlas du toit et du mur. Il faudrait un toit à deux pentes à la bonne taille, ou des modules faîtage, pan et pignon.

### Cahier des charges v2 (étape 0 du 4 décembre)
Assets et données que le nouveau plan demande et que la pipeline ne fournit pas encore. Chaque manque aura un placeholder en jeu.

**Boutique et achats (étape 9)**
- [ ] `store.json` : le jeu est gratuit (0.11.0). Un seul pack d'accessoires, écrit côté jeu : `pack_star` (les six accessoires « -5 »), id `com.layjou.world.pack_star` sur les deux stores. À valider avant de créer les produits dans App Store Connect et la Play Console.
- [ ] Visuels de la boutique : vignettes de packs, icône cadenas, icône « possédé ». Provisoire : l'icône d'un accessoire du pack et des emojis.
- [ ] `clothes.json` : les `offset` ne correspondent pas aux tenues jouables (`skin-*`). L'écharpe se retrouve dans le corps, le nœud dans la tête, et les chaussons dépassent à peine des pieds. En 0.11.0, le jeu ajuste chaque famille d'accessoires d'après la taille réelle de la partie du corps (`fitOnSocket` dans `src/game/player/accessories.ts`). Des offsets par tenue, ou mesurés sur `skin-*`, permettraient de revenir aux données.
- [ ] Sons : achat réussi, achat en attente, restauration. Provisoire : `audio.equip`, `audio.menu-focus`.
- [ ] Contenu DLC (vêtements, mobilier, cabanes, saisons, biomes) : aucun pack défini. Le catalogue l'accepte dès qu'il existe (`kind: dlc` ou `cosmetic_pack`).

**Monde et PNJ**
- [ ] Événements saisonniers : `events.json` ne contient que des rencontres. Il manque un format de saison (dates, décor, objets, musique). Provisoire (0.12.0) : quatre saisons de 3 jours de jeu (`gameplay.json > seasons`). Elles teintent l'herbe du sol et les plantes procédurales, changent les chances de météo, font tomber pétales, feuilles ou neige. Les arbres et touffes d'herbe du pipeline gardent leurs couleurs : il faudrait des variantes saisonnières, ou un uniform de teinte dans `src/shaders/materials.js`.
- [ ] Routines horaires des PNJ (lieux selon l'heure) et points de navigation. Provisoire : PNJ fixes.
- [ ] Poissons de forêt, de montagne et du parc ; insectes de plage, de montagne et du parc.
- [ ] Musiques de nuit : `nightMusic` est dans les zones, mais le jeu ne l'utilise pas encore. Ce n'est pas un manque d'asset.
- [ ] Visiteurs de cabane selon le style : il manque des tags de style sur les meubles (`furniture.json`) et une table de visiteurs. Provisoire (0.12.0) : le visiteur est choisi par les couleurs des meubles (`variants[].color`), les couleurs du PNJ (`npcs.json > colors`) et l'amitié. Seule la couleur `mint` correspond aujourd'hui à un PNJ (Orlune).

**Accessibilité**
- [ ] Mode daltonien : palettes alternatives pour les repères colorés (parcelles, poissons rares, états des boutons). Données à définir côté jeu ; aucun asset nécessaire.

**Stores (étape 10)**
- [ ] Captures d'écran et vidéo de présentation (App Store, Google Play), icône 1024 px sans transparence pour iOS, bannière Google Play 1024 × 500.

