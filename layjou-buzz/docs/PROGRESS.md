# Layjou Buzz · Avancement

À la reprise d'une session : relire ce fichier et DECISIONS.md, faire `git status`, puis reprendre à la première étape non terminée.

## Étape 0 : audit, choix d'architecture, schémas, plan (terminée)

**Fait**
- Audit du repo : World 0.14.1 trouvé sur `claude/keen-mccarthy-11mf6r` (`layjou-world/`). La branche de la session ne contient que Layjou Blocks. `feature/buzz` est créée depuis World (D2).
- Audit des assets (`ASSETS_AUDIT.md`) : 1 466 IDs, 0 fichier manquant, 0 hash faux, 0 référence pendante. 14 écarts d'organisation sont documentés (A-01 à A-14).
- Schémas zod : `schemas/buzz.ts` (Universe, PackManifest, Planet, Alien, DialogueLine, Creature, Ride, Minigame, Cosmetic, Zone, plus la vérification des références croisées). `schemas/validate.ts` contrôle tout le lot.
- Plan technique, comparaison monorepo/fork et risques : `docs/PLAN.md`. Décisions D1 à D8 : `docs/DECISIONS.md`. Manques : `MISSING_ASSETS.md` (M-01 à M-10).

**Testé**
- `node layjou-buzz/schemas/validate.ts <lot>` (Node 22, zod 4.6.7) : OK sur 7 catalogues, 6 zones, 6 planètes, 8 aliens et 5 mini-jeux. Test négatif : une clé inconnue et `paidRandomness: true` sont rejetées. `tsc --strict` OK.
- Base World : `npm ci`, `typecheck` et `build` OK, **177/177 tests**.

**Métriques**
- `public/assets` complet : 20,26 Mo, sous les 25 Mo. JS principal de World : 542 ko (160 ko gzip).
- Triangles : aliens ≤ 5 911 (plafond 6 000). Atlas ≤ 1 024 px.

Décisions de Hamza (4 décembre) : **D1 = fork**, **D7 = jeu gratuit et boutique d'accessoires seulement**.

## Étape 1 : projet, chargeur par planète, scène de test (terminée)

**Fait**
- Fork : `layjou-buzz/` reprend `src/core`, `game`, `ui`, `i18n`, les données World et les 22 fichiers de tests unitaires de World. `layjou-world/` n'est pas modifié. ESLint 10 est ajouté (`npm run lint`).
- Lot Codex importé : `public/assets` (World + 6 packs), `src/data/buzz`, `design`, `assets_ai`, `CREDITS.md`.
- Données Buzz : `src/buzz/data.ts` (fichiers de `src/data/buzz/**` validés par zod et fusionnés par type) et `buzzReferenceErrors` (0 référence pendante).
- Chargement par planète : `planetAssets()` (liste des assets d'une planète), `PlanetStreamer` (indexe les manifestes de packs après contrôle de taille et de sha256, précharge, puis libère la planète précédente), `ManifestIndex.addPack` et `defineZone`.
- Scène : `planetScene.ts` (terrain, ciel `planet_sky`, 50 props, aliens, faune, effets `materialOverrides`, placeholders signalés) et `GroundSampler` (hauteur du sol lue sur le maillage du terrain).
- Capacitor : plateformes Android et iOS ajoutées, `npx cap sync` OK (bundle provisoire `com.layjou.buzz`).

**Testé**
- `npm run typecheck` OK, `npm run lint` OK, `npm test` : **186/186** (177 World + 9 Buzz), `npm run build` OK, `npx cap sync` OK.
- e2e `tests/e2e/smoke.spec.ts` (Chromium avec SwiftShader) : Pastelia se charge sans placeholder, puis le voyage vers Cristallis réussit et libère 77 ressources.

**Métriques** (scène de test, rendu logiciel SwiftShader : FPS non représentatif)
- Pastelia : **49 draw calls**, 25 010 triangles actifs, 4 matériaux, 8 textures, 81 entrées en cache.
- Cristallis : 41 draw calls, 18 665 triangles, 68 entrées en cache après libération.
- Bundle : 336 ko de JS de jeu (77 ko gzip) et 2,93 Mo de Babylon (674 ko gzip). World : 542 ko et 3,04 Mo.

**Limites connues**
- Le ciel `planet_sky` est un dégradé plat, sans étoiles visibles de jour.
- Pas encore de contrôles : la caméra orbitale sert de test.
- Le manifeste n'a pas changé depuis le lot du 4 décembre : aucun nouvel asset Codex.

## Étape 2 : joueur, caméra, contrôles tactiles, gravité, HUD (terminée)

**Fait**
- `src/data/game/buzz-engine.json` (schéma `BuzzEngine`) : par planète, la gravité, l'échelle du saut, le niveau de l'eau, le planeur, la durée du jour, la météo et la marge de bord. Également la caméra et le jetpack. Aucun ID d'asset.
- `movementFor()` adapte les réglages de mouvement de World à chaque planète (D11). Le contrôleur de World gagne un jetpack léger optionnel.
- `BuzzGame` (`src/buzz/game.ts`) relie les systèmes de World : `PlayerAvatar` (pas fixe), caméra orbitale qui ne traverse pas le sol, `InputManager` (clavier, souris, manette, tactile) et `TouchControls` (joystick et boutons, affichés sur écran tactile). Il gère aussi le HUD (nom de la planète, aide, écran de chargement avec barre de progression).
- Collisions : sol lu sur le maillage, cercles pour les props et les aliens, bords doux réglables (D9). Au changement de planète, le joueur est replacé au point d'atterrissage avec la nouvelle gravité.
- `main.ts` se réduit au démarrage et aux hooks de test (`player()`, `teleport`, `gravity()`, `missingClips`).

**Testé**
- typecheck, lint, **189/189** tests unitaires (dont 3 sur la physique par planète et le jetpack), build, `npx cap sync` OK.
- e2e : marche au clavier (1,1 m en 0,9 s, retour au mode sol). Saut mesuré : 1,25 m sur Pastelia et 1,54 m sur Nébuleuse, contre 1,32 m et 1,58 m en théorie (échantillonnage à 4 images/s sous SwiftShader). Capture : `test-results/step2-nebuleuse.png`.

**Métriques**
- Logique par image (entrées, contrôleur, caméra) : **0,12 ms** de CPU en moyenne. FPS non mesurable ici : le rendu logiciel SwiftShader donne 4 à 9 FPS quelle que soit la scène.
- Pastelia : 53 draw calls, 26 206 triangles. Nébuleuse : 36 draw calls, 17 439 triangles.
- Bundle : 413 ko de JS de jeu (+77 ko : HUD, contrôles tactiles et entrées de World) et 2,88 Mo de Babylon.

**Limites connues**
- Les boutons Boutique, Garde-robe et Réglages du HUD de World s'affichent mais ne font rien : ils seront branchés aux Étapes 5 et 10.
- Clips `fall`, `dive` et `climb` absents du rig (comme dans World) : ils se rabattent sur `jump`, `swim` et `walk` (M-09). Depuis D41, la chute a son propre mouvement.
- Pas encore de sons ni de vibrations sur les événements du joueur (Étape 4).

## Étape 3 : vaisseau, carte des étoiles, hyperespace (terminée)

**Fait**
- Vaisseau (`src/buzz/ship.ts`) : la coque est garée près du point d'atterrissage de chaque planète (D12). Elle est dormante avant la réparation de Bulbine, restaurée après. Approcher puis « Monter à bord » (E ou bouton d'action) mène à la cabine `cabin_space_cloud` : pièce de 4 × 4 m, meubles et console aux positions des données, sol plat, caméra rapprochée, pas de jetpack.
- Carte des étoiles (`starMapUi.ts`), ouverte depuis la console : les 6 planètes dans l'ordre de `universe.json`, avec la vignette `map` de chaque zone. Les planètes verrouillées par `requiresEvent` montrent un cadenas et un message doux ; la planète actuelle fait redescendre sans voyage.
- Hyperespace (`hyperspace.ts`) : tunnel `hyperspace` de la pipeline pendant le chargement de la planète, puis libération de la précédente. Variante sans tunnel si le système demande moins d'animations (D13).
- Progression (`progress.ts`) et sauvegarde Buzz V1 (`save.ts`, D14) : planète, à bord ou non, événements, planètes visitées. Reprise au même endroit après relance.
- `recordEvent()` est prêt pour les quêtes de l'Étape 6.

**Testé**
- typecheck, lint, **195/195** tests unitaires (+6 : verrous de la carte, vaisseau présent sur chaque planète, stationnement, sauvegarde et repli sur la sauvegarde précédente), build, `npx cap sync` OK.
- e2e, 4/4 au vert. Parcours complet : monter à bord, console, carte verrouillée, événement, voyage vers Cristallis, rechargement de la page, reprise sur Cristallis. Variante à mouvement réduit testée à part. Captures : `test-results/step3-*.png`.

**Métriques**
- Voyage Pastelia → Cristallis : **3,9 s** avec le tunnel (2,6 s minimum plus les fondus), **1,1 s** en mouvement réduit (chargement réel d'environ 0,9 s en local).
- Mémoire : 69 ressources libérées. Le cache passe de 81 à 77 entrées : les 4 assets du vaisseau restent chargés. Le tas JS de Chromium reste à 26 Mo, mais cette mesure est arrondie et peu fiable ; la mesure sur appareil est à faire.
- Logique par image : 0,16 à 0,24 ms. Pastelia : 54 draw calls (+1 pour la coque). Bundle de jeu : 435 ko (110 ko gzip).

**Limites connues**
- On ne sort pas encore de la cabine à pied : la carte ramène sur la planète actuelle.
- Pas de sons de voyage (Étape 4, avec l'audio).
- Seule Pastelia est ouverte en jeu normal. Les autres planètes s'ouvriront avec les quêtes de l'Étape 6 ; pour les tests, le hook `__buzz.grant()` les ouvre.

## Étape 4 : Pastelia complète (terminée)

**Fait**
- Jour et nuit : horloge de World, avec la durée de journée de chaque planète (20 min) et un départ à 9 h. Le soleil se déplace, la teinte de nuit et le ciel `planet_sky` s'assombrissent. L'heure est sauvegardée.
- Faune selon l'heure (`ambience.ts`) : les 8 espèces de Pastelia sont présentes, et chacune ne se montre qu'à sa période (`time` de creatures.json).
- Météo spatiale (D15) : machine météo de World avec les humeurs de la planète. Particules de la texture de zone autour du joueur (`planetWeather.ts`, un seul draw call), avec montée et fondu progressifs.
- Son (`soundscape.ts`) : musique de jour et de nuit en fondu enchaîné selon la lumière, ambiance de Pastelia (extension), thème du vaisseau à bord. Les pistes sont décodées à la demande et libérées après un silence.
- Bulbine et Tournelle sont présentes sur Pastelia, avec les 50 props, la coque du vaisseau et la faune.

**Testé**
- typecheck, lint, **202/202** tests unitaires (+7 : périodes, faune présente à chaque période, durée du jour, humeurs par planète, refus d'une humeur inconnue, fondu jour/nuit, libération des pistes), build, `npx cap sync` OK.
- e2e (5/5) : matin puis nuit, espèces visibles différentes, pluie de pétales, rosée nocturne, musique de nuit déclarée, Bulbine présente. Captures : `test-results/step4-*.png`.

**Métriques**
- Pastelia de jour avec pétales : **52 draw calls**, 26 262 triangles. De nuit avec rosée : 52 draw calls, 26 406 triangles. Très en dessous du plafond de 150.
- Logique par image : 0,5 à 0,8 ms sous SwiftShader (horloge, météo, son, HUD compris), contre 0,2 ms à l'Étape 3. FPS réel à mesurer sur appareil.
- Bundle de jeu : 449 ko (115 ko gzip).

**Limites connues**
- Audio OGG seulement : muet sous iOS < 18.4 tant que les AAC manquent (M-01, D6).
- Pas encore de réglage « réduire les animations » ni de volumes dans le jeu : le panneau de réglages de World n'est pas encore branché.
- Les créatures sont immobiles (idle) : leurs déplacements viendront avec l'album à l'Étape 5.

## Étape 5 : interactions, sac, atelier, collecte, album (terminée, sauf la cuisine)

**Fait**
- Interaction de World (`pickTarget` : portée et orientation) sur toutes les cibles : coque (monter à bord), objets au sol (ramasser), créatures visibles (observer), console (carte), établi de la cabine (atelier). Invite « E · Ramasser · Rosée-lampe » au clavier, bouton Action en tactile.
- Collecte (`items.ts`, `collection.ts`) : objets au sol liés aux props, sac de World (24 cases, piles de 30), réapparition après 6 h de jeu (D16), notification et son de l'objet.
- Atelier : les 8 recettes Buzz sur l'établi `model.craft-table-rose`, avec la fabrication atomique de World.
- Album des 40 espèces (`album.ts`, `albumUi.ts`) : un onglet par planète, silhouettes pour les espèces inconnues, période d'apparition.
- Sauvegarde : sac, props ramassés, album (champs optionnels de la sauvegarde V1, D14).
- Correction d'un bug hérité de World : Échap ne fermait plus un panneau quand le bouton cliqué devenait désactivé (`Modal`).

**Testé**
- typecheck, lint, **210/210** tests unitaires (+8 : objets au sol, recettes toutes faisables, fabrication, réapparition, noms FR/EN des 20 objets, album, sauvegarde), build, `npx cap sync`.
- e2e « étape 5 » : ramasser la rosée, attendre sa réapparition, la reprendre, observer une créature, fabriquer un coussin, ouvrir l'album, recharger la page (le sac est conservé). Captures : `test-results/step5-*.png`.

**Métriques**
- Pastelia : draw calls inchangés (les props ramassés sont masqués, pas recréés).
- Bundle de jeu : 468 ko (121 ko gzip).

**Limites connues**
- Cuisine : M-11, en attente de données ou d'une décision.
- Pas de pêche ni de filet : la faune s'observe (D16).
- Noms provisoires de 8 objets (M-12).


## Étape 6 : aliens, dialogues, amitié, quêtes en 3 gestes (terminée)

**Fait**
- Parler aux aliens (`friends.ts`, boîte de dialogue de World) : réplique de la pipeline selon le palier d'amitié (5 niveaux World lus sur les 3 paliers de la bible, D4), qui tourne parmi les 4 répliques du palier.
- Amitié de World : points de conversation (1 fois par jour), cadeaux (préféré, aimé, neutre, déjà offert aujourd'hui), quête terminée ; toast quand l'amitié grandit.
- Quêtes en 3 gestes (`social.ts`) : la quête démarre à la première rencontre ; on apporte l'objet, puis on fait les 3 gestes de la bible avec l'ami (animation et voix). La récompense arrive après le 3ᵉ geste : un objet dans le sac, ou un vêtement débloqué dans la garde-robe (casque de Tournelle).
- Événements : la quête de Bulbine répare le Nuage-Fusée et ouvre Cristallis. Les 5 étoiles-graines se plantent dans le pot de la serre (cabine) une fois leurs quêtes terminées, et chacune ouvre la planète suivante.
- 24 gestes et 8 noms de quêtes en FR/EN, repris de la bible.
- Sauvegarde : amitié, quêtes, compteurs de conversation, garde-robe (champs optionnels V1).

**Testé**
- typecheck, lint, **219/219** tests unitaires (+9 : paliers, 96 paires FR/EN avec les mêmes clés, rotation des répliques, quête complète, chaîne d'événements qui ouvre les 6 planètes, plantation, sauvegarde), build, `npx cap sync`.
- e2e « étape 6 » : rencontre avec Bulbine, remise de la rosée, 3 gestes, réparation du vaisseau, cadeau, rechargement (amitié et quête conservées). Captures : `test-results/step6-*.png`. **7/7** e2e.

**Métriques**
- Pastelia : 52 draw calls (inchangé), logique par image 0,67 ms.
- Bundle de jeu : 486 ko (126 ko gzip), soit +18 ko pour la boîte de dialogue et l'amitié de World.

**Limites connues**
- Les gestes sont des choix dans le dialogue, avec une animation. Les vrais mini-gestes (puzzle de lumière de Cristallis…) viendront avec les puzzles à l'Étape 9.
- Le vêtement gagné est enregistré, mais la garde-robe Buzz n'est pas encore affichée (Étape 7).


## Étape 7 : décoration du vaisseau et garde-robe (terminée ; habitats en attente, M-13)

**Fait**
- Décoration de la cabine (`decor.ts`) : la barre de décoration, la grille et la vue des meubles de World. On l'ouvre à la couchette (« E · Décorer »). Une sélection de 22 petits meubles World tient dans la cabine de 4 × 4 m. On peut poser, déplacer (toucher le sol ou les flèches), tourner, changer de couleur et ranger. Les postes fixes (console, établi, pot de la serre, cuisine, couchette) ne peuvent pas être recouverts : un meuble posé dessus va à la place libre la plus proche.
- Vue plongeante de toute la pièce pendant la décoration. Hors décoration, la caméra reste à l'intérieur des murs : avant, elle passait derrière la paroi quand on reculait.
- Garde-robe (`outfit.ts`, panneau et accessoires de World) : les 6 tenues de `wardrobe.json`, changées en direct, et les 4 vêtements spatiaux teintables (8 couleurs). Le casque de pilote reste verrouillé jusqu'à la quête de Tournelle.
- Les meubles posés sont des obstacles pour le joueur.
- Sauvegarde : disposition, tenue et vêtements portés (champs optionnels V1). La tenue sauvegardée est chargée dès le démarrage.
- Les manifestes de tous les packs sont indexés au démarrage : de petits JSON, sans charger d'asset.

**Testé**
- typecheck, lint, **226/226** tests unitaires (+7 : catalogue, postes fixes, comportement de World inchangé, vêtements, verrou de quête, noms, sauvegarde), build, `npx cap sync`.
- e2e « étape 7 » : décoration au toucher réel du sol, puis par les crochets de test (tourner, couleur, ranger), garde-robe (tenue et combinaison), rechargement. Captures : `test-results/step7-*.png`. **8/8** e2e.

**Métriques**
- Cabine avec 5 meubles et une autre tenue : 18 draw calls, 7 400 triangles, logique par image 0,34 ms.
- Démarrage local jusqu'à « prêt » : 0,7 s (cache chaud).
- Bundle de jeu : 515 ko (134 ko gzip), soit +28 ko pour la décoration et la garde-robe de World.

**Limites connues**
- Habitats des aliens : aucune donnée (M-13, question ouverte).
- Ajustement visuel des vêtements spatiaux à relire (M-14) ; noms provisoires (M-15).


## Retouche : sol des planètes (demande de Hamza)

**Fait**
- Le sol utilisait une seule case unie de l'atlas : un vert plat avec des taches. Il passe au shader de terrain « splat » de World (D19). La texture splat de chaque planète (4 canaux, fournie par la pipeline et inutilisée jusque-là) mélange 4 looks de la palette, avec des bords nets de style dessin animé, des petits motifs (fleurs, galets, ondulations), une légère variation de couleur à grande échelle et la lumière toon. La géométrie et les hauteurs du terrain ne changent pas.
- Looks par planète dans `buzz-engine.json` > `ground`. Pastelia et Cristallis suivent les noms de canaux de la pipeline. Les pentes prennent la couleur « roche » de la planète au lieu du brun de World.
- Aquarion garde son sol « gelée » (effet de la pipeline).

**Testé** : 229/229 unitaires (+3), e2e (le sol de Pastelia utilise le shader), 8/8 e2e, build, `npx cap sync`.

**Métriques** : draw calls inchangés (52 sur Pastelia). Le shader coûte environ 7 calculs de bruit par pixel : 5 fps au lieu de 8 dans le rendu logiciel du conteneur, sans signification sur un vrai GPU. C'est le shader que World utilise déjà sur mobile ; à vérifier sur appareil à l'Étape 11. Bundle : 550 ko (146 ko gzip), +35 ko pour le décodeur PNG et le shader.

**Limite** : Playora et Nébuleuse restent doux et laiteux, car leurs splats ont de grandes zones mélangées. Les couleurs sont réglables dans `buzz-engine.json` sans toucher au code.


## Étape 8 : Playora et cadre des mini-jeux (terminée)

**Fait**
- Parc de Playora (`park.ts`) : les 6 attractions de l'énigme d'inauguration, aux positions de `rides.json`, dormantes puis réparées. Montrer un jeton-ticket répare une attraction, sans le dépenser (D20). Quand les six sont réparées, le parc rouvre (toast et fanfare). Les attractions sont des obstacles pour le joueur.
- Cadre des mini-jeux (`minigames/logic.ts`, `view.ts`, `panel.ts`) : logique pure et déterministe (pas de temps fixe, hasard à graine), dessin sur canvas 2D aux couleurs de Playora (formes simples, M-07), panneau commun (règle, 3 niveaux illustrés, partie, étoiles, rejouer).
- Les 5 mini-jeux de la bible, chacun avec ses 3 niveaux : Pluie d'étoiles (glisser), Cosmo-karts (glisser, avance automatique), Bulles en bouquet (toucher l'anneau), Le pas des étoiles (toucher au rythme), Broder le ciel (glisser ou deux touchers).
- Aucun échec : une erreur fait répéter le motif et coûte au plus une étoile (de 1 à 3). Le premier tableau terminé donne le souvenir annoncé au départ. On rejoue sans limite. Pas de hasard payant (le schéma refuse `paidRandomness: true`).
- Les souvenirs gagnés s'ajoutent à la garde-robe (accessoires « Corps »), avec l'icône de leur attraction.
- Les montagnes russes offrent un tour panoramique de 9 s au-dessus du parc. Il est désactivé en mouvement réduit (toast seulement).
- Sauvegarde : attractions réparées, meilleur score et nombre de parties par jeu, souvenirs.
- Correction : une tenue sauvegardée avec un vêtement débloqué (casque, souvenir) était retirée au chargement.

**Testé**
- typecheck, lint, **242/242** tests unitaires (+13 : les 5 jeux à chaque niveau, erreurs qui coûtent une étoile, porte ratée qui revient, silences du rythme, constellation au glisser et en deux touchers, parc, souvenirs, textes et sons), build, `npx cap sync`.
- e2e « étape 8 » : Playora, refus sans ticket, réparation, une vraie partie de Pluie d'étoiles à la souris (3 étoiles), souvenir dans la garde-robe, six attractions, tour panoramique, rechargement. **9/9** e2e. Captures : `test-results/step8-*.png`.

**Métriques**
- Playora avec les 6 attractions : 31 draw calls, 12 000 triangles, logique 0,38 ms par image. Mini-jeux : canvas 2D de 640 × 480, sans texture.
- Bundle : 573 ko (153 ko gzip), soit +22 ko.

**Limites connues**
- Graphismes des mini-jeux : formes simples (M-07).
- Le jeton ne se ramasse qu'à un seul endroit de Playora (`prop_space_playora_star_1`).
- L'inauguration ne déclenche pas l'événement de la graine de Playora : `events.json` le lie aux quêtes de Pomplin et Cléodie, et la graine se plante dans la serre (D17).

**Prochaines tâches (Étape 9)** : planètes restantes et énigmes.

## Étape 9 : planètes restantes et énigmes (terminée)

**Fait**
- Les quatre énigmes de la pipeline se jouent dans le monde (`puzzles.ts` pour l'état pur, `puzzleWorld.ts` pour la scène), avec les props des zones :
  - Cristallis, miroirs de lumière : chaque toucher tourne un miroir d'un quart de tour, avec une rotation douce. C'est résolu quand le rotor et le cadran visent la lune et la feuille. La première résolution donne la graine-étoile prévue (`reward`). L'énigme reste rejouable.
  - Aquarion, bulles de la cloche : une bulle à la fois, prise à une perle et portée à la cloche. Elle flotte au-dessus du héros. Après trois bulles, le jardin remonte.
  - Ferraille, arroseur : on ramasse les trois rondelles, puis un panneau à la manivelle propose d'associer chaque rondelle à sa forme en creux (rond, ovale, hexagone). Ce sont des pictogrammes, sans lecture nécessaire. Ensuite, l'abreuvoir apparaît.
  - Nébuleuse, courants : le pompon passe d'hélice en hélice dans l'ordre. Une hélice sautée ramène à la dernière (courant ascendant, `fallRecovery`). Ensuite, le perchoir ouvre la voile.
- Le prop « résultat » de chaque énigme reste caché jusqu'à la résolution.
- Chaque étape donne un son de la pipeline et un message d'aide avec un compteur (`2/3`).
- Quêtes (D21) : le geste lié à l'énigme attend qu'elle soit résolue. Avant cela, l'alien dit quoi faire. À Playora, ce geste attend la réouverture du parc (6 attractions réparées).
- Toutes les quêtes restent faisables : chaque objet de quête se ramasse ou se fabrique. Le fanion de Playora se fabrique à l'établi avec 2 pièces.
- La sauvegarde garde les énigmes résolues et l'état de celles en cours.

**Testé**
- typecheck, lint, **250/250** tests unitaires (+8 : les quatre énigmes, l'état sauvegardé, les gestes bloqués, les sons du moteur), build, `npx cap sync`.
- e2e « étape 9 » : la quête d'Ondélie bloquée au geste du milieu, trois bulles portées, le jardin, la fin de la quête ; les miroirs de Cristallis et sa graine ; les rondelles et le panneau de Ferraille, avec une erreur ; les hélices de Nébuleuse, avec un retour en arrière ; le rechargement. **10/10** e2e. Captures : `test-results/step9-*.png`.

**Métriques** (Chromium logiciel, comme aux étapes précédentes)

| Planète | Draw calls | Triangles | Logique par image |
|---|---|---|---|
| Cristallis | 31 | 11 700 | 0,35 ms |
| Aquarion | 34 | 17 100 | 0,24 ms |
| Ferraille | 35 | 16 500 | 0,24 ms |
| Nébuleuse | 34 | 16 800 | 0,61 ms |

- Bundle : 589 ko (157 ko gzip), soit +16 ko.

**Limites connues**
- Aucun rayon de lumière n'est dessiné entre les miroirs et leurs cibles : le miroir tourne, puis un message confirme. Aucun asset de faisceau n'existe, donc à ajouter en M-16 si on le veut.
- Le « vol plané » de Nébuleuse se fait en touchant les hélices dans l'ordre : il n'y a pas de physique de courant.

**Prochaines tâches (Étape 10)** : boutique d'accessoires, droits d'achat, contrôle parental, restauration des achats.

## Étape 10 : boutique d'accessoires (terminée, sauf les ids du store)

**Fait**
- La boutique de World (`core/store`, `ui/storeUi.ts`) est branchée dans Buzz.
  - Sur téléphone, elle passe par RevenueCat, avec les clés publiques de `.env.local`. Sans clé, la boutique est indisponible.
  - Sur le web et en e2e, une boutique de test est utilisée, marquée « Boutique de test : aucun paiement réel ».
  - Au démarrage, le cache des droits décide hors ligne (au plus 4 s d'attente du store). Les droits sont revérifiés au retour au premier plan.
- Le bouton cadeau du HUD ouvre la boutique. Toucher un accessoire verrouillé dans la garde-robe l'ouvre aussi.
- La garde-robe propose maintenant les 30 accessoires de World (casquettes, nœuds, sacs, tabliers, écharpes et chaussons) à côté des tenues spatiales.
  - Ils sont gratuits, sauf les 6 de la « Collection Étoile » (variante 5), le seul pack vendu.
  - Les souvenirs de Playora, la tenue spatiale et le casque gagné en quête ne sont jamais vendus. Un test le vérifie.
- Le contrôle parental (une multiplication écrite en lettres) passe avant tout achat, toute restauration et le lien de confidentialité.
- « Restaurer mes achats » est en place.
- Après un achat, une restauration ou un remboursement, la tenue portée est revérifiée.
- Aucun prix dans le jeu : `targetPrice` est retiré du `store.json` de Buzz, et le prix affiché vient uniquement du store.
- Les ids de World (`com.layjou.world.pack_star`) sont retirés, et aucun id n'est inventé (D22). Les textes du pack suivent la langue du jeu.

**Testé**
- typecheck, lint, **254/254** tests unitaires (+4 : un produit sans id vendu par la boutique de test mais pas par un vrai store, une boutique sans prix ni id emprunté, des souvenirs jamais vendus), build, `npx cap sync`.
- e2e « étape 10 » :
  - un accessoire verrouillé ouvre la boutique ;
  - le contrôle parental est raté puis annulé, sans achat ;
  - l'achat réussit et l'accessoire devient portable ;
  - la restauration passe derrière le contrôle parental ;
  - le rechargement garde l'achat ;
  - un achat annulé ne débloque rien.
- **12/12** e2e. Captures : `test-results/step10-*.png`.

**Métriques**
- Bundle : 609 ko (163 ko gzip), soit +20 ko. La boutique ne coûte rien au rendu (panneau DOM).

**Reste à faire par Hamza (bloquant pour la sortie)**
- Créer le produit dans App Store Connect et la Play Console, puis l'entitlement `pack_star` dans RevenueCat. Ensuite, me donner les ids, ou les mettre dans `src/data/store.json` (`storeProductIds`).
- Le prix se règle dans les stores.
- Mettre les clés publiques RevenueCat (`appl_…`, `goog_…`) dans `.env.local`, jamais dans le dépôt.

**Prochaines tâches (Étape 11)** : optimisation, builds signés, TestFlight et test interne Play, conformité, soumission.

## Étape 11 : préparation de la sortie (terminée dans le dépôt ; reste chez Hamza)

**Fait**
- Android : signature de release par `android/keystore.properties` (jamais commité), paysage, retrait d'AD_ID, version 0.1.0.
- iOS : `Info.plist` de World (paysage, plein écran, chiffrement non soumis à déclaration, français et anglais, arm64) et `PrivacyInfo.xcprivacy` ajouté au projet Xcode.
- `npm run release:check` vérifie les versions, le privacy manifest, l'absence de SDK de pub ou d'analytics, les permissions, les deux langues, l'absence de clé secrète RevenueCat et la longueur des textes des fiches. Il passe.
- `npm run store:screenshots` produit 6 scènes Buzz dans les 4 formats exigés : Play 1920×1080, iPhone 2622×1206 et 2868×1320, iPad 2752×2064. Les fichiers vont dans `release/store/<langue>/`, ignoré par git.
- Le workflow CI `layjou-buzz` lance lint, types, tests, build, e2e, APK et AAB, avec des variables et secrets préfixés `BUZZ_` (D23).
- Réglages : le panneau de World est branché dans Buzz avec les options que Buzz applique (D23). L'affichage des performances est rempli pour les mesures sur appareil.
- Docs : STORE_SETUP, STORE_SUBMISSION, DEPLOY, DEVICE_CHECKLIST et PRIVACY_CHECKLIST adaptés à Buzz, `store-listing.md` en brouillon, et le modèle de politique de confidentialité.

**Testé**
- typecheck, lint, **254/254** tests unitaires, build, `npx cap sync`, `release:check`.
- **13/13** e2e : ajout de l'étape 11 (réglages gardés au rechargement, options absentes masquées).

**Métriques**
- Bundle : 623 ko (environ 166 ko gzip).
- Planètes : 31 à 35 appels de rendu, 12 000 à 17 000 triangles, 0,2 à 0,7 ms de logique par image (rendu logiciel).
- Le fps réel reste à mesurer sur téléphone (DEVICE_CHECKLIST).

**Non faisable ici (comptes, certificats, matériel)** : build Android signé (pas de SDK Android dans le conteneur), archive iOS (Mac et Xcode), TestFlight, test interne Play, soumission.


## Mise à niveau après l'audit : priorités 2 à 5 (D25)

**Fait**
- Image : corps rond de la planète au-delà du terrain, grands rochers sur le bord, planètes voisines dans le ciel, ombres douces sous les objets, les amis et le joueur, liseré de lumière et bandes d'ombre plus marquées sur les modèles.
- Caméra de dialogue de côté, sur les deux visages. Les amis se tournent vers le joueur et le saluent.
- Rayon de lumière des miroirs de Cristallis.
- Attractions de Playora plus grandes et animées. Mini-jeux redessinés (toujours en 2D).
- Ressenti : confettis, son de réussite et vibration sur chaque réussite ; tic et vibration sur chaque bouton ; décollage et atterrissage du vaisseau.
- Contenu : cadeau du jour ; deuxième pack de boutique, « Collection Comète » (sans id ni prix, M-17).
- Sortie : sons AAC pour iOS < 18.4, icône et écran de démarrage provisoires de Galaxy, réglages de qualité et de daltonisme branchés.

**Testé**
- typecheck, lint, **262/262** tests unitaires (8 nouveaux), build, `npx cap sync`, `release:check` (qui vérifie maintenant les jumeaux AAC).
- **14/14** e2e : le nouveau test « polish » couvre le décor, le rayon des miroirs, les confettis, le décollage et l'atterrissage, et le cadeau du jour. L'étape 11 vérifie que qualité et daltonisme sont offerts.

**Métriques** (rendu logiciel)
- Appels de rendu par planète : 42 à 62 (31 à 35 avant), pour un budget de 150.
- Triangles : 19 000 à 32 000 (12 000 à 17 000 avant).
- Logique : 0,2 à 0,5 ms par image.
- Sons : +3,1 Mo d'AAC.
- Le fps réel reste à mesurer sur téléphone ; le palier bas retire les rochers du bord et les planètes du ciel.

**Non fait** : cuisine (M-11), habitats (M-13), mode photo. Raisons dans D25. La voix et le tutoriel sont faits dans la section suivante.

## Jouer sans savoir lire : priorité 1 de l'audit (D26)

**Fait**
- Voix : les dialogues des amis sont lus à voix haute (une hauteur de voix par ami), un narrateur lit les consignes, les indices d'énigme, les messages du parc et le cadeau du jour. La musique baisse pendant la lecture. Réglage « Lire les dialogues à voix haute » affiché.
- Guide sans texte : repère au-dessus du prochain but, flèche autour du joueur quand le but est loin ou hors champ, but dit une fois par la voix. Le but suit les quêtes, l'énigme de la planète, puis le vaisseau et la console.
- Premiers pas : une main montre le joystick sur écran tactile.
- Dialogues : l'objet demandé est dessiné (grisé tant qu'il manque), pictogramme sur chaque choix.
- Bouton d'action : un dessin par geste.

**Testé**
- typecheck, lint, tests unitaires (6 nouveaux, `buzzGuide.test.ts`), build, `npx cap sync`, `release:check`.
- e2e : nouveau test « guide and voice » (repère, flèche, voix de l'ami et du narrateur, image de l'objet, réglage coupé, main sur téléphone).
- Le test de saut de l'étape 2 mesurait pendant une durée fixe : sur la machine de CI, plus lente depuis D25, le saut de Nébuleuse était coupé avant son sommet. Il mesure maintenant jusqu'à l'atterrissage. Son seuil (saut 1,2 fois plus haut sur Nébuleuse) était aussi la valeur exacte donnée par la physique, donc sans marge : il passe à 1,1. C'est ce test qui a fait échouer le build de D25 en CI, sans APK.

**À vérifier sur téléphone** : la voix elle-même. Le navigateur de test n'a pas de moteur vocal : les tests vérifient ce qui est envoyé à la synthèse, pas le son.

## Icône et écran de démarrage de Hamza (D27)
- Les deux images de Hamza remplacent l'icône et la scène de démarrage ; `scripts/make-icons.py` régénère Android (icône adaptative, ronde, splash paysage et portrait), iOS (AppIcon, Splash) et le web (favicon, icônes PWA).
- L'écran de chargement du jeu reprend la scène, logo et chargement à gauche du vaisseau.
- En cas d'échec du chargement, l'écran propose un bouton « Réessayer ». Le détail de l'erreur, affiché un temps pour le diagnostic, est retiré à la demande de Hamza ; il reste dans la console (`window.__buzz.error`). La cause de l'échec signalé sur téléphone est encore inconnue.
- Le nouveau vaisseau (glTF PBR) s'affichait noir : il est repeint en toon au chargement.

## Toute la planète jouable et ronde (D28)
- Chaque planète est un monde fermé de 128 m de côté, dessiné en sphère : en marchant tout droit, on revient au départ.
- Le reste de la planète, autour du centre modélisé, est découpé en 64 zones de 16 m. Elles se construisent en arrière-plan, celles vers lesquelles on marche en premier, et se libèrent derrière le joueur. Une zone prend moins de 4 ms par image.
- Chaque zone a un sol à collines, des massifs de décor de la planète et deux objets à ramasser (avec repousse), ainsi que des collisions et des ombres.
- Tests : unitaires `tests/unit/buzzZones.test.ts` (sol, zones, chargement, contenu, courbure) et e2e « D28 » (chargement, déchargement, tour de planète, draw calls). Le test D25 vérifie l'absence de rochers de bord.
- À vérifier sur téléphone : la fluidité en courant longtemps tout droit, et l'impression de petite planète (rayon de courbure réglable, `world.curve` dans `buzz-engine.json`).

## Regarder le ciel (D29)
- La caméra peut regarder jusqu'à 72° au-dessus de l'horizon ; elle reste au-dessus du sol et relève son regard.
- Les six ciels sont lissés en 1024 × 512 (ruban sans escalier, étoiles rondes), avec les empreintes des manifestes à jour.
- Le test e2e step 8 a désormais 180 s, comme les autres longs tests ; il avait dépassé 90 s sur la machine CI lente.

## Rendu doux (D30)
- Ombres fondues, lumière d'ambiance, pied des objets ancré, brume vers l'horizon de chaque planète.
- Normales lissées au chargement : formes rondes douces, arêtes vives conservées, sans triangle en plus.
- Tapis de touffes, fleurs et cailloux sur le sol généré (un draw call) ; étoiles rondes qui scintillent, dessinées par le shader.
- Tests : `smoothNormals.test.ts`, tapis de sol dans `buzzZones.test.ts`, et le test e2e D28 vérifie le tapis.
- À vérifier sur téléphone : la fluidité (un peu plus de calcul par pixel et environ 20 000 triangles de plus) et le dosage de la brume (`look.haze`).

## Voyage, cabine, ciel et visages (D31)
- Corrigé : après un voyage, la cabine perdait ses murs et son sol, et une planète déjà visitée perdait son décor et son ciel (texture libérée alors qu'elle servait encore).
- Cabine : une vraie pièce autour du mobilier (murs, plafond, pare-brise étoilé, hublots, fanions, lampe, tapis), en un draw call.
- Ciel : les 5 autres planètes visibles partout, dans toutes les qualités, dessinées par le shader ; étoiles filantes de temps en temps.
- Personnages : joues roses et second reflet dans les yeux, ajoutés au chargement ; le joueur a un vrai sourire à la place de son trait de bouche, lisible de loin. Objets : arêtes adoucies par la lumière, dégradé dans chaque couleur.
- Tests : `tests/unit/buzzFaces.test.ts` (visages, arêtes, pièce), `manifest.test.ts` (dépendances gardées), e2e « D31 » (aller-retour Pastelia–Cristallis, cabine, ciel).
- À vérifier sur téléphone : la cabine vue de près des murs, le dosage des joues et du dégradé, la fréquence des étoiles filantes.

## Sol uni, sélection de texte, mini-jeux (D32)
- Sol : un seul matériau pour toute la planète, le carré central ne se voit plus (six planètes vérifiées vues du ciel et à hauteur de joueur). Aquarion : gelée partout.
- Le texte du jeu ne se sélectionne plus (plus de bouton « Copier »).
- Mini-jeux : la zone de jeu tient en entier sur téléphone, à l'horizontale comme à la verticale.
- Tests : `buzzGround.test.ts` (moyenne de la carte), e2e « D28 » (le centre adopte le sol des zones).
- À vérifier sur téléphone : l'appui long sur un texte, chaque mini-jeu, le sol d'Aquarion.

## Ciel bleu nuit (D33)
- Ciel assombri vers le bleu nuit sur les six planètes, plus d'étoiles, quelques-unes scintillent par moments.
- À vérifier sur téléphone : la lisibilité du décor à l'horizon, le dosage des étoiles.

## Sol d'Aquarion (D34)
- Aquarion a le même type de sol texturé que les autres planètes (turquoise et sable) ; il ne se confond plus avec le ciel.

## Messages repliables (D35)
- Les messages en haut à droite ne s'empilent plus : deux au plus, plus étroits. Vérifié à 740×360.

## Ciel visible en jouant (D36)
- Étoiles, planètes voisines et étoiles filantes sont visibles sans lever les yeux (vérifié en taille téléphone sur quatre planètes).

## Joues retirées (D37)
- Plus de joues roses sur les amis ni sur le joueur ; reflets des yeux et sourire conservés.

## Nouvelle bande-son, bruitages et vibrations (D38)
- Musique : 13 morceaux de 60 à 72 s en stéréo (une mélodie par planète, version jour et version nuit, plus le vaisseau), à la place des boucles mono de 16 s.
- Bruitages : 52 sons, dont ceux qui manquaient (pas, saut, atterrissage, ailes, plouf, jetpack, décollage, hyperespace, atterrissage du vaisseau), 6 ambiances de 20 s, une voix par ami.
- Vibrations : chaque moment du jeu a la sienne, du tic d'un bouton à la phrase du décollage. Le réglage « Vibrations » en joue une quand on l'allume ; le réglage « Effets sonores » joue un son témoin.
- Un seul jingle par moment ; limiteur en sortie.
- Tout est calculé par `scripts/audio/build.py` (aucun échantillon). L'app grossit de 19 Mo.
- Tests : `tests/unit/buzzFeedback.test.ts` (fichiers, empreintes, jumeaux AAC, longueurs jour = nuit, table de remplacement, règles des retours, vibrations) ; e2e : étapes 2, 4, 11 et « D25 ».
- Non vérifiable ici : l'écoute. Mesuré : niveaux, équilibre des fréquences, longueurs, boucles.
- À vérifier sur téléphone : écouter chaque planète de jour et de nuit, et le vaisseau ; l'équilibre musique / bruitages ; les pas (pas trop présents) ; les vibrations sur Android et sur iPhone (trop, pas assez) ; un iPhone avant iOS 18.4 si possible.

## Arrière-plan et bouton retour (D39)
- En arrière-plan, le son et les vibrations s'arrêtent et la partie est sauvegardée.
- Le bouton retour d'Android ferme le panneau ouvert avant de quitter le jeu ; Échap ferme les réglages.
- À vérifier sur téléphone : bouton d'accueil pendant une musique, puis retour ; bouton retour avec un panneau ouvert, puis sans.

## Reste à faire de l'analyse : son (D40)
- iPhone avant iOS 18.4 : les jumeaux AAC des 21 boucles (13 musiques, 6 ambiances, jetpack, nappe d'hyperespace) sont en stéréo pour la musique et les ambiances, et bouclent sans blanc grâce à une marge d'une demi-seconde de chaque côté.
- Hyperespace : une nappe tient sous le bruitage jusqu'à l'arrivée, même si la planète met longtemps à charger.
- Android : les `.aac` ne sont plus dans l'app (jamais lus sur Android). Les 71 anciens sons remplacés et leurs jumeaux ne sont plus copiés dans l'app, sur aucune plateforme ; ils restent dans le dépôt.
- Poids du dossier web embarqué : Android 31,6 Mo au lieu d'environ 50,7 Mo ; iOS 50,3 Mo, presque inchangé.
- Tests : `buzzFeedback.test.ts` (marge et débit des jumeaux, fenêtre de boucle) ; e2e étape 4 (jumeau stéréo plus long d'une seconde) et « D25 » (nappe coupée à l'arrivée, aucun son introuvable pendant un voyage) ; `release:check` (contenu des APK).
- Mesuré par la CI sur le commit `262f88b` : `release:check` a lu les APK construits (musique du pack en Ogg présente, aucun `.aac`, aucun son remplacé), et les trois paquets Android réunis (APK de debug, APK de release, AAB) pèsent 127,8 Mo contre 124,1 Mo avant la nouvelle bande-son, soit environ 1,2 Mo de plus par paquet.
- Non vérifiable ici : un iPhone ancien.
- À vérifier sur téléphone : le son sur Android après installation de l'APK (musique, bruitages, voix) ; un voyage sur un téléphone lent ; la musique sur un iPhone avant iOS 18.4 si tu en vises.

## Reste à faire de l'analyse : chute (D41)
- Le joueur a un vrai mouvement de chute (bras levés, jambes qui pédalent), écrit au chargement pour les six tenues.
- Grimpe et plongeon : rien à faire, ces deux mouvements n'arrivent jamais dans Galaxy (pas d'objet à escalader, 31 cm d'eau au plus sur Aquarion).
- Tests : `buzzClips.test.ts` ; e2e étape 2 (le joueur soulevé de 40 m joue `fall` puis retrouve le sol).
- À vérifier sur téléphone : sauter d'une hauteur ou couper le jetpack en l'air ; la pose doit se lire comme une chute, sans à-coup à l'atterrissage.

## Reste à faire de l'analyse : interface (D42)
- Invite d'action en pastille claire au-dessus du bouton d'action.
- Onglets de l'album et boutons de niveau des mini-jeux arrondis et colorés.
- Tous les titres de panneaux dans la même police, Marcellus, désormais embarquée dans l'app (46 ko, licence OFL 1.1).
- Vérifié en taille téléphone (captures) : invite, album, mini-jeu, sac, carte, boutique, réglages, vestiaire.
- À vérifier sur téléphone : la pastille ne cache ni le personnage ni le bouton d'action ; les titres ont la même allure sur Android et sur iPhone.

## Test e2e « D26 » plus robuste
- Le run de CI du commit `d2449f0` a échoué sur un seul test : deux jeux tournaient en même temps en rendu logiciel et le second n'était pas prêt en 60 s. Le test ferme la première page avant d'ouvrir la seconde et attend jusqu'à 180 s. Rien à voir avec le jeu lui-même.
