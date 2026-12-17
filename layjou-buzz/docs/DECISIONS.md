# Layjou Buzz · Décisions

Format : contexte, options, choix, raison. « En attente » signifie que la décision revient à Hamza.

## D1. Monorepo ou fork : **B, fork** (décidé par Hamza le 4 décembre 2026)
- Contexte : World est dans `layjou-world/`, à côté de Layjou Blocks à la racine de sa branche.
- Choix : `layjou-buzz/` est une copie du code de World (`src/core`, `src/game`, `src/ui`, `src/i18n`, `src/data`, tests unitaires). `layjou-world/` n'est pas modifié.
- Conséquences : les assets World sont copiés avec le lot Codex dans `layjou-buzz/public/assets`. Les fichiers identiques à ceux de World ont le même blob Git, donc la copie ne coûte presque rien en taille de repo. Les corrections de `core/store` faites dans un jeu doivent être reportées à la main dans l'autre.

## D2. Base de la branche `feature/buzz`
- Contexte : la branche de la session (`ccr-f9ca9ef5-ioey8m`) contient Layjou Blocks, sans aucun code World.
- Options : partir de la branche de la session, ou de `origin/claude/keen-mccarthy-11mf6r` (World 0.14.1).
- Choix : **`claude/keen-mccarthy-11mf6r`**. Raison : Buzz doit cohabiter avec World, quelle que soit l'option de D1. Blocks n'est pas modifié.

## D3. Emplacement provisoire des livrables de l'Étape 0
- Choix : `layjou-buzz/` (audit, schémas zod, docs). Les fichiers rejoindront `apps/buzz` (A) ou resteront en place (B) à l'Étape 1.
- Raison : ne rien déplacer de World avant D1.

## D4. Amitié : 5 niveaux pour 3 paliers de dialogue
- Contexte : le cahier demande 5 niveaux. La bible et les données en ont 3 (`friendshipLevel` 0 à 2, 4 répliques chacun).
- Options : (a) 5 niveaux de jeu, chacun associé à un palier de dialogue (1 et 2 → rencontre, 3 et 4 → compagnie, 5 → complicité) ; (b) 3 niveaux seulement.
- Choix : **(a)**. Raison : on respecte le cahier sans inventer de réplique ni d'ID. Les cœurs 2 et 4 débloquent des réactions (animation `happy` ou `dance`) plutôt que du texte.

## D5. Réglages moteur par planète
- Contexte : gravité, météo et durée du jour sont absents des données de la pipeline.
- Choix : `layjou-buzz/src/data/engine.json`, propre au jeu, validé par zod, sans aucun ID d'asset. Valeurs initiales : Pastelia g = 0,8, Cristallis 1,0, Aquarion 0,9 (avec plongée), Nébuleuse 0,45 (planeur), Ferraille-Ville 1,0, Playora 0,85 (en multiples de la gravité World).
- Raison : ce sont des paramètres de game design, qui pourront être ajustés en test.

## D6. Version iOS minimale (proposée, à confirmer avant l'Étape 11)
- Contexte : les packs Buzz ne contiennent que de l'OGG Vorbis, et iOS ne lit l'Ogg qu'à partir de la version 18.4.
- Options : (a) demander les `.aac` à la pipeline et garder iOS 15.0 au minimum, comme World (IPHONEOS_DEPLOYMENT_TARGET = 15.0) ; (b) exiger iOS 18.4.
- Recommandation : **(a)**, pour ne pas exclure les iPad familiaux plus anciens. D'ici là, le code choisit le format le plus adapté : AAC s'il existe dans le manifeste, sinon OGG.

## D7. Modèle économique : **jeu entièrement gratuit, accessoires en vente** (décidé par Hamza le 4 décembre 2026)
- Remplace « démo + jeu complet ». Toutes les planètes et tous les aliens sont accessibles sans achat.
- Boutique : uniquement des packs d'accessoires et de déco (non consommables), comme Layjou World 0.11. Pas de pub, pas de loot box, pas de monnaie virtuelle, pas de timer. Parental gate avant tout achat, « Restaurer mes achats », cache signé hors ligne.
- Aucun prix dans le code : le prix vient du store (RevenueCat). Aucun prix à fixer pour le jeu lui-même.

## D8. Identifiants (provisoires, à confirmer avant la création des fiches)
- Bundle utilisé en développement : `com.layjou.buzz` (capacitor.config.ts). Produits proposés : `com.layjou.buzz.pack_<nom>`, avec un entitlement RevenueCat par pack. Ces identifiants deviennent irréversibles une fois créés dans App Store Connect et la Play Console.

## D9. Taille des planètes
- Contexte : les terrains de la pipeline mesurent 24 × 24 m (dénivelé < 1 m) et les props sont placés en coordonnées absolues.
- Options : (a) garder l'échelle de la pipeline, avec un horizon et des bords doux ; (b) agrandir toute la zone, ce qui grossirait aussi les props par rapport à Layjou.
- Choix : **(a)**. Raison : on respecte les données. À 4 ans, une petite zone dense est lisible. Les bords repoussent doucement le joueur, sans mur visible.

## D10. Rendu des props : clones plutôt qu'instances
- Contexte : des instances d'un maillage qui n'est pas ajouté à la scène ne s'affichent pas.
- Choix : clones (géométrie partagée avec le conteneur en cache). Les 50 props d'une planète sont tous distincts, donc les instances n'économiseraient rien. Mesure sur Pastelia : 49 draw calls.

## D11. Saut et jetpack selon la gravité
- Contexte : la gravité change par planète (`buzz-engine.json`). Avec une vitesse de saut en √g, la hauteur reste identique partout et la gravité ne se sent pas.
- Choix : vitesse de saut en g^0,25 × `jumpScale`. La hauteur varie donc en 1/√g : 1,32 m sur Pastelia (g 0,8) et 1,58 m sur Nébuleuse (g 0,45), contre 1,18 m dans World. La chute maximale et le planeur varient en √g.
- Jetpack : on maintient Saut en l'air (même geste que le planeur de World, aucun bouton de plus pour un enfant de 4 ans). Il pousse vers le haut pendant 1,2 s au plus et se recharge au sol. Le clip `glide` sert d'animation (M-09).
- Ajout au contrôleur partagé (`controller.ts`) : champ `jetpack` optionnel, donc sans effet quand il est absent. Les 177 tests World passent toujours.

## D12. Le vaisseau se pose sur chaque planète
- Contexte : seule la zone de Pastelia nomme le vaisseau (`ship: cabin_space_cloud`), sans position pour la coque.
- Choix : le Nuage-Fusée (coque, cabine, console) fait partie des assets de **toutes** les planètes. Il n'est jamais libéré pendant un voyage et sert de retour au hub partout. Sa place est calculée, sans être inventée dans les données : on teste trois anneaux de 16 positions autour du point d'atterrissage, et on garde celle qui laisse le plus de place aux props, aliens et créatures, à l'intérieur des bords. Le calcul est déterministe et testé.
- Coque `ship_dormant` jusqu'à `event_space_first_seed` (réparation par la quête de Bulbine), puis `ship_restored`.
- À revoir si la pipeline fournit une position de vaisseau par zone : elle aurait alors priorité.

## D13. Hyperespace et mouvement réduit
- Tunnel : l'effet `hyperspace` de la pipeline, sur un disque placé devant la caméra, pendant que la planète se charge. Durée minimale de 2,6 s, pour que le voyage se sente même si la planète est déjà en cache.
- Avec « réduire les animations » (préférence du système, `prefers-reduced-motion`) : pas de tunnel, juste un fondu court vers le bleu nuit. L'option dans les réglages du jeu sera ajoutée avec le panneau Buzz.

## D14. Sauvegarde Buzz séparée
- Clés `layjou-buzz.save` et `layjou-buzz.save.previous` : on ne touche jamais une sauvegarde Layjou World sur le même appareil. Le schéma est versionné (V1 : planète, à bord ou non, événements, planètes visitées), avec le même moteur de migrations que World.
- Les 6 emplacements de partie de World seront repris quand la sauvegarde contiendra l'inventaire (Étape 5).

## D15. Météo spatiale, journée et faune
- Contexte : la pipeline fournit une texture de particules par zone (`particle`), une musique de jour et de nuit, une ambiance, et un `time` par créature. Elle ne fournit ni état météo ni horaire.
- Choix : on réutilise l'horloge et la machine météo de World. Les humeurs Buzz (rosée, pétales, scintillements, bulles, brise, brume, étincelles, confettis) sont définies dans `buzz-engine.json` : lumière, vent, débit, taille, montée ou chute, teinte de la palette. Pas de pluie ni d'orage : c'est plus doux pour les 4 ans et cohérent avec l'espace. Chaque planète tire seulement les humeurs de sa liste ; zod refuse une humeur inconnue.
- Périodes de la faune : matin à partir de 5 h, après-midi à partir de 12 h, soir à partir de 17 h, nuit à partir de 20 h 30 (réglables). Les 8 espèces de Pastelia sont toutes créées à l'arrivée ; seules celles de la période en cours sont visibles, ce qui évite tout chargement en cours de journée.
- Musique : fondu enchaîné jour/nuit selon la lumière (`soundMix` de World). Chaque piste est un `LazyLoop` : elle n'est décodée que lorsqu'elle est audible, puis libérée après 20 s de silence (économie de mémoire). À bord, seul le thème du vaisseau (`shipMusic`) joue.

## D16. Objets, collecte et album
- Ramassage : un prop de planète donne un objet si son modèle correspond à **un seul** objet de `items.json`. Les cinq étoiles-graines partagent `prop_space_bud` : ce sont des récompenses de quête, jamais des objets au sol. Tous les ingrédients des 8 recettes se ramassent sur au moins une planète (testé).
- Réapparition : 6 h de jeu (`buzz-engine.json` > `pickups`), soit 5 min réelles, au lieu de 24 h dans World. Pastelia n'a qu'une source de rosée et le coussin en demande deux : avec 24 h, il faudrait deux journées de jeu, ce qui est trop long pour un enfant de 4 ans.
- Album : on **observe** les créatures (bouton Action), on ne les capture pas. Pas de canne à pêche ni de filet dans Buzz : les poissons et insectes d'Aquarion et de Cristallis s'observent comme la faune. C'est plus simple et plus doux, sans nouvelle mécanique.
- Sac, atelier et notifications : les panneaux de World (`ItemsHud`, `InventoryPanel`, `CraftPanel`), alimentés par les objets et recettes Buzz mis au format World. Les manifestes de tous les packs sont indexés (sans rien charger) à l'ouverture du sac, de l'atelier ou de l'album, pour afficher les icônes des autres planètes.
- Cuisine : pas encore jouable (M-11, question ouverte).

## D17. Amitié, quêtes en 3 gestes et serre
- Amitié : la `Friendship` de World telle quelle (5 niveaux, points de `gameplay.social`). Les répliques de la pipeline sont lues par palier (D4 : niveaux 0-1 rencontre, 2-3 compagnie, 4 complicité).
- Cadeau préféré : Bulbine et Tournelle n'ont pas de `favoriteGifts` dans les données. Pour les 6 autres aliens, le cadeau préféré est l'objet de leur quête, et la bible dit que Bulbine « reçoit une coupelle de rosée ». À défaut de `favoriteGifts`, on prend donc l'objet de la quête. Ce n'est pas un ID inventé : il vient de `quests.json`.
- Quête : apporter l'objet, puis faire les 3 gestes un par un dans le dialogue (choix + animation + voix). La récompense et les événements arrivent après le 3ᵉ geste. Les gestes s'enregistrent un par un : on peut s'interrompre et reprendre.
- Événements : `repair`/`restore` dès que leurs quêtes sont terminées ; `plant` quand l'enfant plante l'étoile-graine dans le pot de la serre (`model.herb-pot-mint` de la cabine). La serre est le geste de la bible qui « fait apparaître un chemin sur la carte ».
- Récompense vêtement (`wear_*`) : ajoutée à la liste `wardrobe` de la sauvegarde, distincte des accessoires de la boutique (Étape 10).

## D18. Décoration de la cabine et garde-robe
- Contexte : World a une décoration (`CabinLayout`, `FurnitureView`, `DecorUi`) et une garde-robe (`WardrobePanel`, `Accessories`). La pipeline Buzz fournit une seule cabine (le Nuage-Fusée), 6 tenues, 4 vêtements spatiaux et aucun habitat.
- Options : (A) décorer seulement le vaisseau avec les meubles World, ou (B) inventer des habitats par planète. **Choix : A.** B demanderait des données et des IDs absents ; c'est la question M-13.
- Catalogue : 22 meubles World choisis pour leur petite taille (`buzz-engine.json` > `decor.catalog`, tous vérifiés dans `furniture.json` par un test). Pas de lits ni de grandes tables : la cabine fait 4 × 4 m.
- Postes fixes : les meubles de `cabins.json` restent en place (ils portent les interactions). `CabinLayout` reçoit des obstacles en option ; sans eux, World se comporte comme avant (testé).
- Grille de 0,25 m, au lieu de 0,5 m dans World : la pièce est petite.
- Entrée : la couchette, qui est le coin repos de la bible.
- Caméra : vue plongeante fixe en décoration. En jeu, elle est limitée aux murs de la cabine.
- Garde-robe : les tenues et vêtements sont gratuits, sauf le casque de pilote, récompense de Tournelle (D17). La teinte utilise l'attribut COLOR_0 des modèles, comme World. Les accessoires de la boutique viendront à l'Étape 10.
- Démarrage : les manifestes des packs (JSON légers) sont indexés avant la création du jeu, pour que les icônes et vêtements des autres packs soient connus. Le coût est faible (0,7 s jusqu'à « prêt » en local).

## D19. Sol des planètes : shader splat de World
- Contexte : Hamza trouvait le sol très laid. Le mesh de terrain de la pipeline était rendu avec une seule case de l'atlas. Chaque zone fournit pourtant une splat RGBA (bible : « splat normalisée »), que le jeu n'utilisait pas.
- Options : (A) appliquer le shader de terrain de World sur le mesh de la pipeline, avec la splat et 4 looks de palette par planète ; (B) peindre de nouvelles textures, ce qui demande des assets et modifierait la pipeline. **Choix : A.** Pas de nouvel asset, géométrie inchangée, tout est réglable dans les données.
- La création du matériau de World est extraite (`createTerrainMaterial`) sans changer World (même code, testé).
- Réglages Buzz : netteté 7 (World : 2,6) pour des plaques franches, macro 0,1 vers des teintes claires (beurre et écume), pentes à la couleur « roche » de la planète, pas de bande de rivage.
- La splat est décodée en JS (fast-png), comme dans World : sous WebKit, le décodage du navigateur prémultiplierait l'alpha, qui sert de 4ᵉ poids.
- Aquarion garde son sol « gelée ».

## D20. Playora : tickets, mini-jeux et souvenirs
- Ticket : `item_playora_token` ne se ramasse que sur un prop, toutes les 6 h. Le dépenser pour chacune des 6 attractions demanderait environ 36 h de jeu, trop long pour un enfant de 4 ans. Options : (A) le consommer, ou (B) le montrer comme un ticket, sans le dépenser. **Choix : B.** Le son de la pipeline s'appelle d'ailleurs `audio_playora_ticket`.
- Les attractions sont celles de l'énigme d'inauguration (`zone.puzzle` > `items`), pas une liste écrite dans le code.
- Mini-jeux : logique pure séparée du dessin, pour des tests sans rendu. Dessin en canvas 2D plutôt qu'en scène 3D : moins cher, lisible en tactile, et les assets dédiés manquent (M-07).
- Règles pour les enfants : pas d'échec ni de minuteur. Les étoiles valent 3 sans erreur, 2 avec une ou deux erreurs, 1 sinon. Le souvenir arrive à la première partie terminée, quel que soit le niveau, comme le dit la bible (« le premier tableau terminé donne le souvenir »).
- Souvenirs : ce sont des accessoires de garde-robe (socket `body`), verrouillés jusqu'à leur gain. Ils sont gagnés en jouant et ne sont jamais vendus : la boutique de l'Étape 10 ne les reprendra pas.
- Montagnes russes : la bible prévoit une « promenade panoramique ». C'est un tour de caméra de 9 s, désactivé en mouvement réduit.
- L'événement `event_playora_seed` reste lié aux quêtes de Pomplin et Cléodie, puis à la plantation (D17). Le `result` de l'énigme d'inauguration n'est pas utilisé pour ne pas compter cet événement deux fois.

## D21. Énigmes des planètes dans le monde, et gestes de quête liés
- La pipeline décrit quatre énigmes : contrôle, objets, cible, résultat. Options : (A) des mini-jeux sur canvas, comme à Playora, ou (B) des énigmes jouées dans le monde, avec les props des zones. **Choix : B.** C'est l'esprit de la bible : on explore la planète, et les props existent déjà aux bonnes positions. Seul l'appariement des rondelles de Ferraille (`tap_matching_outline`) passe par un petit panneau, parce que c'est un geste de toucher.
- Gestes bloqués : la quête de Cristallis lie son étape `align` à l'énigme. Les autres quêtes donnent l'énigme au niveau de la quête, sans dire quelle étape. Par analogie, c'est le geste du milieu qui attend l'énigme (`catch_bubbles`, `assemble_hub`, `open_wings`). À Playora, l'énigme est l'inauguration du parc (D20).
- Le jeu n'échoue jamais. Une bulle se porte une à la fois. Une forme fausse invite à réessayer. Une hélice sautée ramène à la dernière hélice, sans rien perdre.
- La récompense de Cristallis (`reward` de l'énigme) n'est donnée qu'à la première résolution. L'énigme reste rejouable (`repeatable`) sans nouvelle récompense.
- Le fanion de Playora (`item_playora_pennant`) se fabrique à l'établi avec 2 pièces (`recipes.json`). Aucune règle spéciale n'est nécessaire.

## D22. Boutique de Buzz : quoi vendre, ids et prix
- Contenu : la garde-robe de Buzz n'avait que 4 tenues spatiales, et aucun asset spatial n'est prévu pour la vente. Options : (A) reprendre les 30 accessoires de World, déjà livrés dans les assets de Buzz et ajustés aux mêmes skins, et vendre seulement la « Collection Étoile » (6 accessoires de fête, variante 5), comme World ; (B) attendre des packs spatiaux dédiés. **Choix : A.** C'est une donnée réversible : on peut ajouter, retirer ou remplacer un pack sans changer de code.
- Ids des produits : le `store.json` copié de World portait les ids de World, qui ne fonctionneraient pas dans l'app `com.layjou.buzz`. Inventer `com.layjou.buzz.pack_star` est interdit (« n'invente jamais un ID »), et un id devient irréversible une fois créé dans les stores. **Choix :** `storeProductIds` devient optionnel par plateforme. Un produit sans id s'affiche sur téléphone avec « prix indisponible » et ne peut pas être acheté. La boutique de test le vend sous un id interne `mock.<id>`. Un test refuse tout id qui ne commence pas par `com.layjou.buzz.`.
- Prix : `targetPrice` devient optionnel et disparaît de Buzz (« aucun prix en dur », « oublie le prix »). La boutique de test affiche « — ».
- Cache « signé » : on garde le cache de World, un JSON avec une somme de contrôle. Il détecte un cache abîmé ou modifié à la main, mais une vraie signature demanderait un serveur, car une clé cachée dans l'app ne protège rien. Le store reste l'autorité et remplace le cache à chaque vérification. Une vraie signature reste possible via un serveur ou les receipts RevenueCat côté serveur, si on le veut un jour.
- `core/store` est partagé avec World (D1) : les changements de schéma, d'ids optionnels et de langue de la boutique sont à reporter dans World s'il en a besoin.

## D23. Préparation de la sortie (étape 11)
- Outils repris de World et adaptés :
  - signature Android par `android/keystore.properties`, ignoré par git ;
  - `Info.plist`, manifeste Android (paysage, retrait d'AD_ID), `PrivacyInfo.xcprivacy` ajouté au projet Xcode ;
  - `npm run release:check` et `release:sync` ;
  - captures des stores (6 scènes Buzz × 4 formats) ;
  - workflow CI `layjou-buzz`.
- La CI utilise des noms de variables et de secrets préfixés `BUZZ_`. Options : (A) partager les noms de World, ce qui ferait signer Buzz avec la clé de World et utiliser les clés RevenueCat de World, ou (B) des noms séparés. **Choix : B.**
- Réglages : le bouton du HUD ne faisait rien. Options : (A) cacher le bouton ; (B) brancher le panneau de World en masquant ce que Buzz n'a pas (lecture à voix haute, écran des parties, aide aux couleurs, palier de qualité). **Choix : B.** Les parents ont besoin des volumes et de la langue, et aucun bouton ne doit rester mort pendant la revue. Le panneau garde la langue, la taille du texte, les trois volumes, le plafond de 30 i/s, la sensibilité, l'axe inversé, les vibrations, les touches et l'affichage des performances. Ce dernier est maintenant rempli dans Buzz (fps, appels de rendu, ms de logique) pour les mesures sur appareil.
- Hors de portée de ce conteneur, à faire par Hamza : le build Android signé (pas de SDK Android ici), l'archive iOS (Xcode sur Mac), TestFlight, le test interne Play et la soumission, qui demandent tes comptes, certificats et clés.
- Le `store-listing.md` de Buzz est un brouillon, qui ne cite que des fonctions présentes dans le jeu. La politique de confidentialité (`docs/legal/`) est le modèle de World, avec ses champs `[raison sociale]` à remplir.


## D24. Nom de l'app : Layjou Galaxy
- Décision de Hamza (4 décembre) : l'app s'appelle **Layjou Galaxy** sur l'écran d'accueil, dans les stores et dans le jeu. Le package reste `com.layjou.buzz` (iOS et Android), comme les ids prévus pour les produits (`com.layjou.buzz.*`, D8 et D22).
- Changé : `capacitor.config.ts`, `strings.xml` Android, `Info.plist` iOS (`CFBundleDisplayName`), le titre et l'écran de chargement (`index.html`, `loading.title`), les fiches des stores, la note pour la revue Apple et la politique de confidentialité.
- Inchangé : le code, les dossiers et les documents internes, qui parlent encore de « Buzz » comme nom de projet. Le nom affiché et le nom du package n'ont pas à être les mêmes.


## D25. Mise à niveau après l'audit (image, ressenti, contenu, sortie)
Demande de Hamza (4 décembre) : traiter les priorités 2 à 5 de l'audit sans attendre de validation. Tout est fait sans nouvel asset : formes procédurales, modèles de la zone clonés, sons de World.
- **Corps de la planète** (`dressing.ts`). Options : (A) une sphère sous le terrain, qui laisse le carré flotter au-dessus ; (B) une jupe qui part du bord du terrain, plate puis courbe, et qui fond vers la couleur de l'horizon. **Choix : B.** Sa couleur est la moyenne des aspects du sol le long du bord de la carte de splat, pour qu'on ne voie pas la jointure.
- **Bord et ciel** : 18 grands rochers et plantes de la planète (clones agrandis des modèles de la zone, hors de portée du joueur) et jusqu'à 4 planètes voisines dans le ciel, aux couleurs de leur sol. Ils sont retirés au palier de qualité bas.
- **Ombres** : un disque doux sous chaque objet debout, sous les amis, les attractions et le joueur (une seule passe de rendu par instances). Options : (A) de vraies ombres portées, qui demandent de réécrire les shaders de la pipeline et coûtent cher sur petit téléphone ; (B) des ombres rondes. **Choix : B.**
- **Shader toon** : bandes d'ombre plus marquées et liseré de lumière face à la caméra (`pipelineAdapt.ts`, uniform `eyePos`).
- **Caméra de dialogue** : vue de côté des deux visages ; le joueur et l'ami se regardent. Les amis se tournent vers le joueur quand il approche et le saluent une fois par visite.
- **Rayon des miroirs de Cristallis** : un rayon par miroir, qui rejoint son récepteur quand le miroir est aligné (M-16 levé, sans asset).
- **Attractions** : 30 % plus grandes, elles surgissent à la réparation, puis respirent ; le carrousel tourne.
- **Mini-jeux** : même logique, nouveau dessin (ciel du soir, collines, halos, panier, kart, bulles de savon). Ils restent en 2D (M-07).
- **Récompenses** (`celebrate.ts`) : confettis en CSS, grand symbole, son de réussite et vibration, pour les énigmes, les quêtes, les cœurs d'amitié, les attractions, les mini-jeux, les nouvelles planètes et le cadeau du jour. Rien ne bouge si le système demande moins d'animations.
- **Vaisseau** : décollage avant l'hyperespace et atterrissage à l'arrivée (1,5 s chacun), sautés en mouvement réduit.
- **Boutons** : un tic sonore et une vibration légère sur chaque bouton.
- **Cadeau du jour** : au premier lancement d'un jour, un objet ramassable d'une planète déjà visitée. Pas de série à tenir, pas de compte à rebours, rien à perdre en sautant un jour (règle « pas de timer payant » respectée).
- **Boutique** : deuxième pack, « Collection Comète » (`pack_comet`, les six accessoires n° 4), sans id ni prix comme `pack_star` (D22). Trois accessoires de chaque sorte restent gratuits. Les ids des stores sont à créer par Hamza.
- **Qualité et daltonisme** : les deux réglages de World sont branchés (résolution par palier, résolution adaptative sur téléphone en mode auto, filtre de couleurs).
- **Sons AAC** (M-01 levé) : `scripts/make-aac.sh` crée un jumeau `.aac` de chaque `.ogg` de Buzz avec ffmpeg (61 fichiers, 3,1 Mo). Le jeu prend le `.aac` quand l'appareil ne lit pas l'Ogg. `release:check` refuse un `.ogg` sans jumeau. Les manifestes de la pipeline ne sont pas modifiés.
- **Icône et écran de démarrage** (M-02 et M-03, provisoires) : `scripts/make-icons.py` les découpe dans la carte de titre du pack (la fusée, Layjou), sans le texte « Layjou Buzz ». L'icône par défaut de Capacitor est remplacée.
- **Non fait, et pourquoi** :
  - cuisine (M-11) : les seuls ingrédients de Buzz sont des objets de quête (rosée, perles, rondelles). En faire de la soupe casserait les quêtes et n'aurait pas de sens. Il faut des ingrédients de la pipeline ;
  - habitats des amis (M-13) : aucune donnée ni meuble par planète ;
  - mode photo : enregistrer ou partager une image demande deux plugins natifs, une permission et un contrôle parental sur le partage, impossibles à tester ici ;
  - voix et tutoriel (priorité 1 de l'audit) : hors de cette demande ; faits ensuite, voir D26.

## D26. Jouer sans savoir lire (priorité 1 de l'audit)
Demande de Hamza (4 décembre) : lancer la priorité 1. Le public a 4 ans et plus : rien d'essentiel ne doit passer par un texte.
- **Voix.** Options : (A) des voix enregistrées, qui demandent un studio ou un service de synthèse en ligne, donc des fichiers à produire pour chaque ligne et chaque langue ; (B) la synthèse vocale de l'appareil, déjà dans World (`@capacitor-community/text-to-speech`, licence MIT, déjà une dépendance, hors ligne, aucune donnée envoyée). **Choix : B.** Chaque ami a sa hauteur et son débit, un narrateur lit les consignes, les indices d'énigme et les messages du parc. La musique baisse pendant la lecture. Le réglage « Lire les dialogues à voix haute » est de nouveau affiché. Limite : la qualité de la voix dépend du téléphone ; de vraies voix enregistrées restent à fournir (M-19).
- **Guide sans texte** (`guide.ts`). Options : (A) un tutoriel en écrans successifs, à lire ou à écouter avant de jouer ; (B) un guide permanent dans le monde : un repère qui danse au-dessus du prochain but, une flèche autour du joueur quand le but est loin ou hors champ, et la voix qui dit le but une fois. **Choix : B**, parce qu'un enfant de 4 ans ne retient pas une consigne donnée à l'avance. Le but vient des quêtes : aller voir l'ami, trouver l'objet le plus proche, revenir, faire l'énigme de la planète, puis monter à bord quand une planète jamais visitée est ouverte, et toucher la console.
- **Premiers pas** : sur écran tactile, une main montre le joystick jusqu'à ce que l'enfant ait marché 1,5 m. Le long texte d'aide n'est plus affiché sur téléphone.
- **Images dans les dialogues** : l'objet demandé par un ami est dessiné, une icône par exemplaire, grisée tant qu'il manque. Chaque choix porte un pictogramme (donner, cadeau, au revoir, geste).
- **Boutons** : le bouton d'action change de dessin selon le geste (parler, ramasser, monter à bord, observer, planter, tourner un miroir, réparer).
- Le guide n'a pas de réglage pour le couper : il ne montre que le prochain pas d'une quête et disparaît quand la planète est finie. À revoir si les tests avec des enfants plus grands le demandent.

## D27. Icône et écran de démarrage fournis par Hamza
Demande de Hamza (5 décembre) : mettre à jour l'écran de démarrage et l'icône avec ses deux images (le pilote qui salue dans son vaisseau). Elles remplacent `public/icons/galaxy-pilot.png` et `public/icons/galaxy-scene.jpg`, et `scripts/make-icons.py` régénère toutes les tailles Android, iOS et web.
- **Icône Android adaptative.** Options : (A) l'image entière comme premier plan, comme avant ; Android n'en montre que le centre (72 sur 108) et coupe l'antenne et les bords ; (B) l'image réduite dans ce centre, sur une copie floutée d'elle-même. **Choix : B**, le dessin reste entier dans le cercle ou le carré du lanceur. Fond de l'icône : bleu nuit #130A84, la couleur des bords de l'image. L'icône ronde des anciens lanceurs est découpée en disque.
- **Logo sur l'écran de démarrage.** Options : (A) au centre, comme avant, mais il cacherait le vaisseau, qui occupe maintenant le centre et la droite ; (B) dans le ciel vide à gauche en paysage, en bas sur le sol en portrait et sur les écrans carrés d'iOS. **Choix : B.** L'écran de chargement du jeu (`index.html`) suit la même mise en page, et le recadrage garde l'antenne et le vaisseau sur les écrans plus allongés.
- **Vaisseau noir.** Le nouveau vaisseau (commit de Hamza du 5 décembre) garde ses matériaux glTF (PBR), mais la scène n'a aucune lumière : tout est rendu par les shaders toon, et il apparaissait noir. Options : (A) ajouter une lumière et un environnement pour le PBR, au prix d'un style différent du reste et d'un rendu plus lourd ; (B) repeindre au chargement chaque pièce opaque avec le shader toon à sommets colorés, dans la couleur de son matériau, et la vitre avec un matériau translucide simple. **Choix : B** (`planetScene.ts`, `repaint`). Les couleurs viennent du modèle, sans modifier le fichier.
- **Logo** (demandes de Hamza, 5 décembre). Après un essai en texte, le logo officiel « Layjou » (bleu et rose, tiré de `assets_ai/galaxy-lockup.png`) est revenu, posé sur un calque blanc qui déborde tout autour, avec une ombre noire à la place de l'ancienne ombre blanche. `make-icons.py` le prépare une fois (`public/icons/layjou-logo.png`, utilisé par l'écran de chargement du jeu) et le dessine sur les écrans de démarrage natifs. « galaxy » reste en texte : police du système sur l'écran de chargement, Inter ExtraBold (licence SIL Open Font License, `scripts/fonts`, jamais embarquée dans l'app) sur l'image du démarrage natif. `public/icons/layjou-wordmark.png` n'est plus utilisé.

## D28. Toute la planète jouable, ronde, chargée par zones
Demandes de Hamza (5 décembre) : que toute la planète soit jouable, chargée et déchargée par zones en arrière-plan à mesure que le joueur avance, la zone de destination préchargée (pas de blocage) ; puis que la planète reste sphérique : en marchant tout droit, on revient au point de départ. Réduire la taille des planètes est permis si les ressources l'exigent.
- **Planète ronde.** Options : (A) une vraie sphère, avec une gravité vers le centre ; il faudrait réécrire le déplacement, la caméra, les collisions, les énigmes et le placement de tout, et le centre modélisé (un carré plat de 24 m) se plierait mal ; (B) un monde plat qui se répète tous les `period` mètres (sur x et sur z), courbé en sphère seulement à l'affichage. **Choix : B.** Le jeu reste en coordonnées planes. Au-delà d'une demi-période, le joueur est ramené dans la période autour du centre ; c'est le même sol, rien ne bouge à l'écran. Le dessin se fait autour du joueur, sur une sphère de rayon `curve` (30 m) : l'horizon se courbe, et les objets lointains s'enfoncent derrière et penchent vers l'extérieur. La couture est derrière la planète, et les sommets au-delà de 1,7 rayon sont repliés au point opposé : on ne la voit jamais. Mathématiquement, c'est un tore (marcher tout droit ramène au départ, dans les deux axes) ; on le voit comme une petite planète, dans l'esprit des jeux de « petites planètes ».
- **Courbure sur tous les matériaux** (`src/buzz/curve.ts`). Options : (A) modifier chaque shader du jeu ; (B) ajouter automatiquement, à la fin de chaque vertex shader, une fonction qui relit la position écran en coordonnées du monde, la courbe et reprojette le déplacement. **Choix : B**, sans toucher aux shaders du pipeline. Le ciel et les planètes du ciel restent plats (`metadata.flat`). La fonction pure `bendPoint` reproduit le calcul pour les tests. Les collisions et la hauteur du sol se calculent sur le sol plat ; la courbure est seulement visuelle, et nulle sous les pieds du joueur.
- **Taille.** Une période de 128 m, soit 16 384 m², au lieu du disque de 64 m de rayon prévu d'abord : le tour se fait en une trentaine de secondes de marche, le tour en courant plus vite encore. Le sol généré prolonge le bord du centre modélisé (bande de raccord de 8 m), avec des collines douces (±1,6 m) d'un bruit qui se répète avec la planète. Sur Aquarion, ce sol reste au-dessus de l'eau.
- **Zones.** Options : (A) des hexagones, plus proches de cercles ; ils ne pavent pas exactement une période carrée sur la grille de 1 m ; (B) des carrés de 16 m (8 × 8 par planète), chargés selon des **cercles** de distance. **Choix : B.** Une zone se charge quand son centre est à moins de 30 m du joueur ou du point où il sera dans 2,5 s (préchargement dans la direction de la marche), et se décharge au-delà de 40 m (hystérésis, pas de clignotement à une frontière). Les distances se mesurent par le plus court chemin autour de la planète. Au plus une zone construite par image, dans un budget de 4 ms ; les zones autour du point d'atterrissage sont construites avant l'apparition du joueur.
- **Contenu des zones.** Chaque zone a un sol (grille de 1 m, shader de terrain de World, texture de mélange générée pour la planète), des massifs de décor et deux objets à ramasser de la planète, toujours les mêmes (graine du nom de la planète). Les clés de ramassage sont `<planète>~<zone>#n`, comme celles des objets modélisés, avec la même repousse. Un sol grossier de toute la période (grille de 4 m, un peu plus bas) remplit le lointain.
- **Décor.** Options : (A) cloner les modèles pour chaque zone : des centaines de draw calls ; (B) une instance « mince » par modèle pour toutes les zones chargées. **Choix : B** : 10 modèles du décor de la planète au plus (petits et moyens, hors énigmes et objets à ramasser), donc un draw call par pièce de modèle, quel que soit le nombre de zones. Mesuré : 32 à 90 draw calls selon l'endroit, sous le plafond de 150.
- **Bord et corps de la planète** (D25) : le corps sous le carré et les rochers de bord n'ont plus lieu d'être, le sol continue tout autour (option `round` de l'habillage). Les ombres douces des zones s'ajoutent par groupe.

## D29. Lever les yeux vers le ciel
Remarque de Hamza (5 décembre) : on ne peut pas tourner la caméra librement pour regarder le ciel. La caméra ne descendait jamais sous 0,15 rad au-dessus de l'horizon, donc elle regardait toujours vers le bas.
- **Regard vers le haut.** Options : (A) laisser la caméra passer sous le joueur ; elle rentrerait dans le sol et se collerait au personnage ; (B) le bras de la caméra s'arrête à 0,12 rad (`armPitchMin`), et au-delà la caméra reste où elle est et relève son regard, jusqu'à 1,25 rad (72°) au-dessus de l'horizon (`pitchMin`). **Choix : B** (`viewTarget` dans `followCamera.ts`). Le tour horizontal était déjà libre sur 360°.
- **Ciel lissé** (avec l'accord de Hamza pour modifier les images). Vu de près, le ruban d'un pixel et les étoiles d'un pixel des six ciels (512 × 256) faisaient des marches d'escalier. `scripts/smooth-skies.py` les redessine en 1024 × 512 avec un flou qui se raccorde sur le bord gauche-droite, remet les étoiles en petits points ronds, et met à jour toutes les empreintes (manifestes des planètes, `manifest.json`, les deux `universe.json`). La sphère du ciel passe à 48 segments ; c'est toujours un seul draw call.

## D30. Rendu doux : lumière, formes lissées, tapis de sol, étoiles
Demande de Hamza (5 décembre) : un rendu plus doux et élégant pour les scènes, les personnages et le décor, avec les mêmes couleurs, plus de détails, sans coût à l'exécution. Revue faite sur les 743 modèles (manifestes et géométrie : 252 triangles en médiane pour les modèles Galaxy, budget 800), les shaders, les atlas et les captures des 6 planètes. Hamza a donné son accord pour les trois lots, y compris pour toucher à `tools/assets/`.
- **Lumière douce** (shaders seulement). Les 4 bandes d'ombre du toon se fondent l'une dans l'autre sur leur dernier tiers ; une touche de la couleur de l'horizon éclaire le dessus des objets ; le pied de chaque objet est un peu plus sombre, ce qui l'ancre au sol ; les objets et le sol se fondent dans la couleur d'horizon de la planète avec la distance (`look` dans `buzz-engine.json`). La couleur d'horizon vient de l'image du ciel de chaque planète, plus du bleu commun. Coût : deux lectures de la rampe au lieu d'une et quelques opérations par pixel.
- **Formes lissées.** Options : (A) régénérer les 743 modèles dans le pipeline (`tools/assets/`) avec des normales lissées : toutes les empreintes des manifestes changent, pour un résultat identique à l'écran ; (B) lisser les normales au chargement (`src/core/smoothNormals.ts`) : chaque sommet prend la moyenne des faces voisines à moins de 50° de la sienne. **Choix : B**, donc `tools/assets/` n'est finalement pas modifié. Les formes rondes (têtes, chapeaux, galets) deviennent douces, les arêtes vives (cristaux, caisses) restent nettes. Aucun triangle ni draw call de plus ; quelques millisecondes par modèle au chargement, une seule fois.
- **Tapis de sol.** Une touffe de brins, deux fleurs et un caillou (30 triangles), aux couleurs de la planète (premier look du sol, sa couleur d'accent, sa roche), dessinée 56 fois par zone en instances : un seul draw call, environ 20 000 triangles. Absent en qualité basse. Le shader toon à couleurs de sommets accepte maintenant les instances.
- **Étoiles.** Redessinées dans les images de ciel (D29), elles apparaissaient en croix grossières vues de près. Options : (A) des images de ciel encore plus grandes ; (B) des étoiles calculées par le shader du ciel. **Choix : B** : rondes et nettes à tout angle, chacune avec son scintillement lent, plus discrètes le jour. Les images de ciel sont lissées sans étoiles (`scripts/smooth-skies.py`).
- **Pas fait dans ce lot** : arêtes adoucies par ajout de triangles, dégradés dans les tuiles de l'atlas, joues et reflets des personnages. Ils demandent de régénérer les modèles et l'atlas dans le pipeline ; à décider après essai sur téléphone.

## D31. Voyage sans perte d'affichage, cabine, ciel vivant, visages et arêtes
Demandes de Hamza (5 décembre) : faire les trois améliorations laissées de côté en D30 ; des étoiles filantes de temps en temps ; les autres planètes visibles depuis chaque planète, sans détails ; un intérieur de Nuage-Fusée plus beau ; et deux défauts : l'intérieur parfois invisible, le décor parfois absent après un voyage.
- **Les deux défauts d'affichage avaient une seule cause.** À chaque voyage, le chargeur libère ce que la planète suivante n'utilise pas. Il gardait bien les modèles du vaisseau, mais pas leur atlas, qui est celui de Pastelia : la cabine perdait ses murs et son sol dès le premier voyage. Au retour sur une planète déjà visitée, son atlas et son ciel étaient rechargés, mais les matériaux partagés gardaient l'ancienne texture, libérée : plus aucun décor ni ciel. Corrections : ce que la planète suivante utilise inclut maintenant les dépendances de ses modèles (`ManifestIndex.releasable`), et un matériau partagé suit sa texture quand elle est rechargée (`WorldMaterials.shared`). Reproduit avant correction (Pastelia au retour : 29 draw calls au lieu de 78 ; cabine : 11 au lieu de 14), couvert par le test e2e « D31 ».
- **Les trois améliorations, sans régénérer les modèles.** Les générateurs des modèles Buzz ne sont pas dans le dépôt (audit A-13) : `tools/assets/` ne contient que la palette. Options : (A) réécrire les 743 GLB et les 10 atlas hors pipeline, ce qui change toutes les empreintes des manifestes et demande un encodeur Draco ; (B) tout faire au chargement et dans les shaders. **Choix : B**, `tools/assets/` et les fichiers d'assets ne changent pas.
  - *Arêtes adoucies* : chaque normale d'une arête vive penche de 30 % vers la moyenne des faces voisines (`smoothNormals`, paramètre `soften`). Les faces prennent un peu de la lumière de leurs voisines près des arêtes, comme avec un chanfrein. Aucun triangle ajouté ; ce n'est pas un vrai chanfrein de géométrie, qui aurait coûté des triangles sur chaque objet.
  - *Dégradés des tuiles* : le shader toon éclaircit chaque couleur de l'atlas vers le haut de sa tuile et la fonce vers le bas (±10 %, centre inchangé). Les objets dont la texture couvre la tuile (rochers, cristaux, plantes) ne sont plus d'une seule teinte ; les personnages, qui lisent le centre des tuiles, gardent exactement leurs couleurs. Vérifié : dans les modèles, le haut de la tuile correspond au haut de l'objet.
  - *Joues et reflets* : au chargement, la tête de chaque personnage reçoit une joue rose sous chaque œil et un second reflet dans chaque œil (`src/core/faceDetails.ts`, 48 triangles). Les yeux sont reconnus à leur forme : la plus grande paire de petites pièces rondes et plates à l'avant de la tête. Les pièces sont ajoutées à la géométrie de la tête et colorées par l'atlas (rose, porcelaine) : aucun draw call ni asset en plus. Contrôlé à l'écran sur les 6 tenues du joueur et les 8 amis.
  - *Bouche du joueur* (remarque de Hamza après essai : on ne voit pas toujours sa bouche). La bouche des 6 tenues du joueur est un trait de 1 cm, invisible à quelques pas ; celle des amis est une vraie forme ouverte. Quand la bouche d'une tête n'est qu'un trait fin (elle remplit moins de 55 % de son contour), un sourire plein de couleur corail est dessiné par-dessus, au même endroit et à la même largeur (10 triangles). Les amis gardent leur bouche d'origine.
- **Ciel.** Les planètes voisines étaient 4 sphères à 100 m, absentes en qualité basse, que la brume de D30 délavait. Options : (A) garder des maillages, hors brume ; (B) les dessiner dans le shader du ciel. **Choix : B** : les 5 autres planètes sont des disques unis avec un côté jour, une bande claire et un anneau pour certaines, réparties tout autour au-dessus de l'horizon, à leurs couleurs. Aucun maillage, donc jusqu'à 8 draw calls de moins, et elles sont là dans toutes les qualités. Les étoiles filantes sont aussi dans le shader : un trait bref, au plus un toutes les 5 secondes et environ une fois sur deux, plus discret le jour ; aucune avec le réglage système « réduire les animations ».
- **Cabine.** La cabine du pipeline est un sol nu entre deux murets, ouvert sur le noir. Une pièce est construite autour (`src/buzz/cabinDressing.ts`), en formes plates aux couleurs de la palette, sans nouvel asset : quatre murs et un plafond, un grand pare-brise sur l'espace au-dessus de la console, un hublot de chaque côté, des fanions au fond, une lampe, des lattes et un tapis rond. Un maillage, un draw call, environ 700 triangles. Tout est tourné vers l'intérieur : vue de dehors (vue haute de la décoration, caméra qui dépasse un mur), la pièce ne cache jamais l'intérieur.

## D32. Un seul sol par planète, texte non sélectionnable, mini-jeux entiers à l'écran
Demandes de Hamza (5 décembre).
- **Sol.** Le carré central de chaque planète (l'ancien terrain du pipeline) portait sa propre carte de mélange ; le reste de la planète, généré par zones, un mélange calculé sur la bordure de cette carte. Vu du ciel, le carré se détachait sur les six planètes ; sur Aquarion, il était en gelée turquoise au milieu d'un sol rose. Options : (A) retoucher la carte du centre pour qu'elle rejoigne le bord ; (B) un seul matériau pour toute la planète. **Choix : B.** Le centre adopte le matériau des zones, avec des coordonnées de texture tirées de la position dans le monde : plus aucune couture. Le dosage des quatre aspects vient de la moyenne de la carte du centre (`meanWeights`), pour garder le caractère de chaque planète. Sur Aquarion, toute la planète porte la gelée du pipeline, rendue opaque : en transparence, on voyait les couches de sol superposées.
- **Sélection de texte.** Un appui long sélectionnait le texte du jeu et faisait apparaître le bouton « Copier » du navigateur, y compris dans l'appli. La sélection, le menu d'appui long et le glisser d'image sont coupés en CSS dans `index.html` ; les champs de saisie restent sélectionnables.
- **Mini-jeux.** Leur zone de jeu gardait sa largeur et dépassait en hauteur sur un téléphone à l'horizontale. Elle prend maintenant la plus grande taille 4:3 qui tient dans l'écran (`src/buzz/minigames/panel.ts`). Vérifié à 740×360, 915×412 et 390×780.

## D33. Ciel bleu nuit, plus d'étoiles, étoiles qui scintillent
Demande de Hamza (5 décembre) : le ciel est trop clair. Options : (A) repeindre les six textures de ciel du pipeline ; (B) assombrir dans le shader du ciel. **Choix : B**, sans toucher aux assets : le ciel de chaque planète vire au bleu nuit (93 % au zénith, 70 % à l'horizon, où il reste une lueur de la teinte de la planète). La brume des lointains suit la même couleur (`NIGHT_SKY` dans `dressing.ts`). Les étoiles sont deux fois plus nombreuses, avec une seconde couche plus fine ; environ une sur quatre parmi les plus brillantes lance de temps en temps un éclat à quatre branches (coupé si « réduire les animations » est actif). Le sol et les objets gardent leur lumière de jour.

## D34. Aquarion : un vrai sol à la place de la gelée
Retour de Hamza (9 décembre) : sur Aquarion, le sol se confond avec le ciel. La gelée du pipeline est une couleur unie sans relief, pensée pour être vue en transparence ; étendue à toute la planète (D32) et sous un ciel bleu nuit (D33), elle prenait la teinte du ciel. Options : (A) éclaircir la gelée ; (B) donner à Aquarion le même sol texturé que les cinq autres planètes, avec ses quatre aspects déjà définis (coquillage, hauts-fonds, sable, algues). **Choix : B** : un sol turquoise et sable, avec du relief, net contre le ciel. L'effet gelée ne sert plus au sol ; le code qui l'étendait à la planète est retiré.

## D35. Les messages en haut à droite se replient
Retour de Hamza (9 décembre) : la liste des objectifs en haut à droite gêne le jeu quand elle s'allonge. Ces messages (objectif du guide, objets ramassés) s'empilaient jusqu'à quatre, sur toute la largeur, et descendaient sur les boutons d'action d'un téléphone. Désormais un nouveau message replie ceux d'avant le dernier : deux au plus restent, sur 46 % de la largeur au plus (`src/ui/itemsUi.ts`). Ils s'effacent toujours seuls après 2,7 s et ne captent aucun toucher.

## D36. Étoiles et planètes dans la bande de ciel que la caméra montre
Retour de Hamza (9 décembre) : plus d'étoiles, plus de planètes voisines, plus d'étoiles filantes. Mesure : en vue de jeu, la caméra regarde vers le bas et ne montre qu'une fine bande de ciel autour de l'horizon (jusqu'à 2° au-dessus au centre de l'écran, plus bas sur les côtés, la planète étant ronde). Or les étoiles s'effaçaient sous 17°, les planètes étaient placées entre 11° et 35°, et l'allègement de D33 coupait tout sous l'horizon : le ciel n'était garni que pour qui levait les yeux. Correction : les étoiles descendent jusqu'à 8° sous l'horizon ; trois des cinq planètes voisines sont posées sur l'horizon (les deux autres restent en hauteur) ; les étoiles filantes passent aussi bas. Rien n'est calculé plus bas, là où le sol cache le ciel. Le ciel est aussi dessiné après le décor (`src/core/engine.ts`) : le test de profondeur écarte les pixels que le sol cache, ce qui rend la moitié du coût du ciel en rendu logiciel (mesuré : 200 ms → 173 ms par image sur deux cœurs).

## D37. Plus de joues roses
Demande de Hamza (9 décembre) : enlever les joues rouges des amis et du joueur. Les joues ajoutées au chargement en D31 ne sont plus posées (`faceDetails` sans `cheekUv`). Le second reflet dans les yeux et le sourire lisible du joueur restent.

## D38. Une bande-son propre à Galaxy, de vrais bruitages et des vibrations
Retour de Hamza (16 décembre) : la bande-son et les effets sonores ne plaisent pas ; ajouter les retours haptiques. Constat avant de toucher au code : les musiques étaient des boucles mono de 16 s, les bruitages des bips très courts, et rien ne sonnait pour les pas, le saut, l'atterrissage, les ailes ou le jetpack. Un mini-jeu réussi lançait une boucle de musique de 16 s en guise de jingle, plusieurs jingles s'empilaient au même moment (objet rangé, fête, énigme), et la seule vibration du jeu était un tic léger.

Options : (A) réécrire les fichiers audio de la pipeline, ce qui change les empreintes des manifestes et touche à des données que Galaxy ne possède pas ; (B) un pack de sons propre à Galaxy, posé à côté, que le jeu joue à la place des anciens identifiants. **Choix : B.** Les données de la pipeline et leurs identifiants ne changent pas ; `src/data/game/buzz-feedback.json` dit quel son du pack remplace quel ancien son (`replace`, 71 entrées) et `AudioSystem.setAliases` fait le lien. Retirer le pack redonne l'ancien son, sans autre changement.

- **Le pack** (`public/assets/buzz/sound/`, 71 sons) est calculé par `scripts/audio/` : `synth.py` (instruments, percussions, réverbération), `music.py` (les partitions), `sfx.py` (bruitages et ambiances), `build.py` (rendu, niveaux, encodage, index `src/data/game/buzz-sound.json`). Aucun échantillon, rien de téléchargé : tout sort du code, et relancer le script redonne les mêmes fichiers. Python, numpy et ffmpeg sont des outils de développement ; rien d'eux n'entre dans l'app.
- **Musique** : 13 morceaux écrits à la main, de 60 à 72 s, en stéréo, qui bouclent sans couture. Une mélodie par planète, avec sa couleur (Pastelia : kalimba et guitare ; Cristallis : valse de célesta et de harpe ; Aquarion : marimba et harpe ; Nébuleuse Sucrée : swing de glockenspiel et de pizzicati ; Ferraille-Ville : basse synthétique et percussions de ferraille ; Playora : valse d'orgue de manège ; le vaisseau : vibraphone et piano électrique, au calme). La version nuit reprend le même tempo, la même longueur et les mêmes accords avec moins d'instruments : le passage du jour à la nuit se fait en fondu, calé en phase.
- **Bruitages** : 52 sons (pas en 4 variantes, saut, atterrissage, choc, ailes, plouf, jetpack, portes, décollage, hyperespace, atterrissage du vaisseau, ramassages, plantation, scan, cadeau, atelier, tenue, meuble posé, réussites, énigmes, mini-jeux, tickets, une voix par ami) et 6 ambiances de 20 s.
- **Niveaux** mesurés avec `ebur128` : musique à −15 LUFS, ambiances à −21 LUFS, bruitages calés en crête. Le moteur audio a un limiteur en sortie : deux sons forts en même temps ne saturent pas.
- **Un moment, un retour** (`src/buzz/feedback.ts`) : chaque moment du jeu a une entrée dans `buzz-feedback.json` (`cues`) qui donne son son (variantes jouées tour à tour, hauteur légèrement variée, écart minimal entre deux déclenchements) et sa vibration. Une fête ne joue plus qu'un seul jingle.
- **Vibrations** (`src/core/haptics.ts`) : sept gestes (tic, léger, moyen, fort, réussite, alerte, erreur) et des phrases avec pauses pour les grands moments (décollage, hyperespace, atterrissage, énigme résolue). Sur téléphone : le plugin Capacitor Haptics, déjà dans le projet. Dans un navigateur : `navigator.vibrate`. Le réglage « Vibrations » coupe tout ; au moins 35 ms entre deux vibrations, et une phrase en cours n'est pas hachée par un tic.
- **Moteur audio** (`src/core/audio.ts`) : hauteur de lecture réglable, pas plus d'un même son toutes les 30 ms, mémoire d'une boucle rendue quand elle s'arrête.
- **Coûts** : l'app grossit de 19 Mo (11 Mo d'Ogg, 8,3 Mo de jumeaux AAC). Une minute de musique stéréo décodée occupe environ 25 Mo en mémoire, d'où la libération à l'arrêt. Les 71 anciens fichiers remplacés restent dans l'app (1,2 Mo d'Ogg) ; ils ne sont plus chargés.
- **Limites** : je ne peux pas écouter le résultat ici. Les niveaux, l'équilibre grave/aigu, les longueurs et les boucles sont vérifiés par mesure ; le goût reste à juger à l'oreille, sur téléphone. Sur un iPhone avant iOS 18.4, les jumeaux AAC sont en mono et laissent un très court blanc à chaque tour de boucle.

## D39. Arrière-plan et bouton retour
Trouvé pendant l'analyse du 16 décembre : Galaxy n'appelait jamais `initPlatform`, la mise en place native héritée de World. Désormais, quand l'app quitte l'écran (bouton d'accueil, appel, verrouillage), le son, la voix et les vibrations s'arrêtent et la partie est sauvegardée ; tout reprend au retour. Sur Android, le bouton retour ferme d'abord le panneau ouvert (contrôle parental, boutique, réglages, vestiaire, mini-jeu, énigme, carte, sac, album, amis, mode décoration) et ne met l'app en arrière-plan que s'il n'y a rien à fermer. Au clavier, Échap ferme aussi les réglages.

## D40. Son : boucles AAC en stéréo, nappe d'hyperespace, app allégée
Demande de Hamza (16 décembre) : traiter le « reste à faire » de `docs/ANALYSE.md`. Quatre points touchent au son.

**iPhone avant iOS 18.4 (point 6).** Ces appareils ne lisent pas l'Ogg et prennent le jumeau AAC, jusqu'ici en mono, avec un court blanc à chaque tour de boucle : un décodeur AAC ajoute ou retire quelques dizaines de millisecondes au début du fichier. Options : (A) garder les jumeaux tels quels ; (B) des jumeaux en stéréo, préparés pour boucler. **Choix : B.** Le jumeau d'une boucle est écrit avec une marge : la dernière demi-seconde de la boucle, la boucle, puis sa première demi-seconde. Le moteur ne fait tourner qu'une fenêtre de la longueur exacte de la boucle, prise un quart de seconde après le début (`loopWindow` dans `src/core/audio.ts`). Peu importe ce que le décodeur décale, jusqu'à un quart de seconde dans un sens ou dans l'autre : la fenêtre tombe toujours sur du son continu. La longueur exacte et la marge sont dans l'index (`seconds`, `preroll`). Musique à 96 kb/s en stéréo, ambiances à 64 kb/s en stéréo, bruitages à 64 kb/s en mono. Mesure sur les 13 musiques, avec le décodeur de ffmpeg : à la couture, l'écart entre la fin et le début reste au niveau du bruit de l'encodage. `scripts/make-aac.sh` ne touche plus au pack ; ses jumeaux viennent de `scripts/audio/build.py`.

**Fin de voyage silencieuse (point 5).** Le bruitage d'hyperespace dure 3,4 s ; un chargement plus long finissait sans son. Une nappe de 2 s qui boucle (`warp`, calculée comme le reste du pack) monte sous le bruitage et tient jusqu'à l'arrivée, puis s'efface en 0,7 s. Réglages dans `buzz-feedback.json` (`warp`).

**Poids de l'app (point 7).** L'analyse proposait deux leviers : (A) une qualité d'encodage plus basse ou une nuit dérivée du jour, ce qui s'entend ou demande un mixage dans le jeu ; (B) ne plus embarquer ce qui n'est jamais lu. **Choix : B**, sans rien changer à ce qu'on entend. Le lecteur web d'Android lit toujours l'Ogg : les `.aac` ne sont plus mis dans l'app Android (`ignoreAssetsPattern` dans `android/app/build.gradle`). iOS garde les deux formats. Le levier A reste disponible si le poids compte encore.

**Anciens sons remplacés (point 8).** Options : (A) supprimer les 71 fichiers du dépôt, ce qui touche aux données de la pipeline et à leurs manifestes ; (B) les laisser dans le dépôt et ne plus les copier dans l'app. **Choix : B.** Au build, `vite.config.ts` lit la table `replace` de `buzz-feedback.json` et retire de `dist` chaque son remplacé et son jumeau (142 fichiers, 4,2 Mo). Enlever une ligne de `replace` remet l'ancien son dans l'app au build suivant.

**Mesures** (dossier web embarqué dans l'app) : Android passe d'environ 50,7 Mo à 31,6 Mo, soit 19 Mo de moins : le coût de la nouvelle bande-son est effacé. iOS ne bouge presque pas (50,3 Mo) : les jumeaux stéréo coûtent 3,7 Mo, les anciens sons retirés en rendent 4,2. `npm run release:check` vérifie sur les APK construits qu'une musique du pack est là en Ogg, qu'aucun `.aac` n'est embarqué et qu'aucun son remplacé ne reste. Mesuré par la CI sur le commit `262f88b` : `release:check` a lu les APK construits (musique du pack en Ogg présente, aucun `.aac`, aucun son remplacé), et les trois paquets Android réunis (APK de debug, APK de release, AAB) pèsent 127,8 Mo contre 124,1 Mo avant la nouvelle bande-son, soit environ 1,2 Mo de plus par paquet.

**Limites** : pas d'iPhone ancien ici. La boucle AAC est vérifiée par mesure, avec le décodeur de ffmpeg, pas avec celui d'Apple ; la marge est faite pour absorber l'écart entre décodeurs. À écouter sur un iPhone avant iOS 18.4 si tu en vises.

## D41. La chute a son mouvement ; la grimpe et le plongeon n'arrivent jamais dans Galaxy
Point 4 du reste à faire : trois animations manquent dans les modèles (chute, plongeon, grimpe). Mesures avant de coder :
- **Grimpe** : aucune planète de Galaxy ne pose d'objet à escalader (la liste des blocs à grimper est toujours vide). Le joueur ne grimpe jamais.
- **Plongeon et nage** : la seule eau est sur Aquarion, profonde de 31 cm au plus ; la nage commence à 75 cm. Le joueur ne nage et ne plonge jamais. Le « plouf » du pack (D38) est prêt mais ne s'entend donc pas : l'analyse du 16 décembre le comptait à tort parmi les sons présents en jeu.
- **Chute** : elle se voit à chaque saut un peu haut, et prenait la pose du saut.

Options pour la chute : (A) attendre un clip de la pipeline (les générateurs des modèles ne sont pas dans ce dépôt) ; (B) écrire le mouvement au chargement, à partir de données, comme les détails du visage (D31). **Choix : B.** `src/buzz/derivedClips.ts` ajoute au personnage un clip `fall` décrit dans `buzz-engine.json` (`derivedClips`) : bras levés et écartés qui battent, jambes qui pédalent, tête un peu baissée, boucle de 0,8 s, avec un fondu depuis le mouvement précédent. Il s'applique aux six tenues, qui partagent le même squelette. Il ne remplace jamais un clip du modèle : le jour où la pipeline livre un vrai `fall`, c'est lui qui joue, sans changement de code.

Rien n'est écrit pour la grimpe ni pour le plongeon : un mouvement que personne ne peut voir serait du code mort. M-09 reste ouvert pour le jour où Galaxy aura de l'eau profonde ou un mur à grimper.

## D42. Invite d'action en pastille, boutons arrondis, une seule police de titre
Points 1 à 3 du reste à faire.
- **Invite d'action** (« Monter à bord · Nuage-Fusée ») : une pastille claire aux bords ronds, posée au-dessus du bouton d'action, avec une ombre légère ; un texte trop long est coupé par des points de suspension au lieu de passer sur le personnage (`src/ui/itemsUi.ts`).
- **Onglets de l'album et boutons de niveau des mini-jeux** : arrondis et colorés comme le reste (`src/buzz/albumUi.ts`, `src/buzz/minigames/panel.ts`), avec un état « choisi » et un contour visible au clavier.
- **Titres de panneaux** : tous dans la police de titre, en turquoise. En cherchant, j'ai trouvé que cette police, Marcellus, était nommée dans les styles mais n'était pas dans l'app : chaque téléphone affichait sa propre police à empattements, différente sur Android et sur iPhone. Options : (A) garder la police de secours de chaque système ; (B) embarquer Marcellus. **Choix : B** : le même titre sur tous les appareils, pour 46 ko. Marcellus est sous licence SIL Open Font License 1.1 (© 2012 Brian J. Bonislawsky, Astigmatic), qui permet de l'embarquer dans une app vendue ; le fichier vient du dépôt `google/fonts`, sans modification, et la licence est livrée à côté (`public/fonts/Marcellus-OFL.txt`). Aucun appel réseau : la police est dans l'app.
