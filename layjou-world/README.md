# Layjou World

Jeu d'aventure cosy en 3D pour enfants (dès 3 ans), sur iOS et Android via Capacitor. TypeScript strict, Vite, Babylon.js 9. Le build web sert uniquement au développement et aux tests.

- **APK de test (1.10.0, boutique de test)** : [`release/LayjouWorld-1.10.0-debug.apk`](release/LayjouWorld-1.10.0-debug.apk)
- **Soumission aux stores** : [`docs/STORE_SUBMISSION.md`](docs/STORE_SUBMISSION.md), [textes des fiches](docs/store-listing.md), [checklist appareils](docs/DEVICE_CHECKLIST.md), captures dans `release/store/`
- **Publication (Android, iOS)** : [`docs/DEPLOY.md`](docs/DEPLOY.md)
- **Boutique et achats** : [`docs/MONETIZATION.md`](docs/MONETIZATION.md), [`docs/STORE_SETUP.md`](docs/STORE_SETUP.md), [`docs/PRIVACY_CHECKLIST.md`](docs/PRIVACY_CHECKLIST.md), [modèle de politique de confidentialité](docs/legal/privacy-policy.fr.md)
- **Plan technique (cahier v2)** : [`docs/PLAN.md`](docs/PLAN.md)
- **Audit des assets (cahier v2)** : [`ASSETS_AUDIT.md`](ASSETS_AUDIT.md), premier audit dans [`docs/AUDIT.md`](docs/AUDIT.md)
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
npm run lint
```

```bash
npm run audit:data
```

```bash
npm run build && npm run test:e2e
```

```bash
npm run android:debug
```

`npm run lint` lance ESLint (typé : promesses oubliées, `await` inutiles, conversions de type inutiles) sur `src`, `scripts` et `tests`. `npm run audit:data` lit le manifeste du pipeline et les données du jeu, vérifie les liens entre eux et sort en erreur au moindre problème.

L'APK est alors dans `android/app/build/outputs/apk/debug/app-debug.apk`. Prérequis Android : JDK 21, SDK Android 36, et `android/local.properties` contenant `sdk.dir=<chemin du SDK>`.

## 1.10.0 : panneau de voyage en photos, parc remis en place, grande roue et montgolfière animées, caisses

- **Panneau de voyage** ([`src/ui/worldUi.ts`](src/ui/worldUi.ts)) : chaque île est un cercle avec sa photo (carte postale vue du ciel) et son nom dessous. L'île où l'on se trouve a un liseré anthracite et une épingle, et ne se choisit pas. Les photos sont dans `public/icons/island-*.jpg` (288 × 288, 8 à 14 Ko chacune, hors du manifeste comme l'image d'accueil). Les sélecteurs `.lw-travel [data-zone]` n'ont pas changé.
- **Île de jeux, mise en place** : carrousel ×1,5, montgolfière ×1,7, tourniquet ×1,35, et chaque manège a sa place (plus de carrousel collé à la grande roue, plus de tourniquet contre elle). Les accessoires de zone acceptent maintenant `yaw` et `scale` facultatifs ([`schemas.ts`](src/data/schemas.ts), `propPose` dans [`zone.ts`](src/game/world/zone.ts)). L'ancienne roue tournait de 52 degrés (rotation tirée de l'indice) et une seconde roue, un point d'intérêt, était posée au même endroit : d'où l'effet « deux anneaux croisés ». Ce point d'intérêt est supprimé.
- **Grande roue refaite en code** ([`src/game/world/ferrisWheel.ts`](src/game/world/ferrisWheel.ts)) : pied, moyeu, deux jantes et rayons, 8 nacelles de couleur qui restent à l'horizontale, 24 ampoules qui s'allument la nuit (deux couleurs en alternance). En ruine : couleurs ternes, 3 nacelles, pas d'ampoule, immobile. Réparée : elle tourne seule (un tour en 70 s, immobile avec « Réduire les animations »). Le joueur monte dans une nacelle et tourne avec la roue (14 s, un tour). Le modèle Blender de `tools/assets/` n'est pas modifié : la roue du parc n'est plus ce modèle, mais il sert toujours aux îles lointaines et aux icônes.
- **Montgolfière qui monte vraiment** : la montgolfière entière s'élève de 16 m en 16 s, le joueur debout dans la nacelle, avec un demi-tour pour regarder autour. Une corde ([`src/game/world/tether.ts`](src/game/world/tether.ts)) reste attachée à un piquet au sol et s'allonge avec la montgolfière. Un saut en cours de vol la ramène doucement au sol en 1,2 s (avant, le joueur retombait d'un coup).
- **Caisses en bois** sur la forêt (près de l'arrivée, à gauche) et sur la montagne : ce sont des caisses ramassables (`crate`, repousse en 24 h), ajoutées en dernier dans les zones pour que les ramassages déjà sauvegardés gardent leur numéro. Elles donnent des caisses de plus pour réparer le parc (la grande roue en demande 2).
- **Critères d'acceptation** : les 5 îles du panneau sont des cercles avec une vraie photo chargée ; sur le parc, aucun manège ne touche la grande roue (au moins 2 m entre elle et le carrousel ou le tourniquet) ; la roue réparée tourne seule et ses ampoules brillent la nuit ; en montgolfière, le joueur monte à plus de 8 m et la corde reste entre le sol et le panier ; une caisse se ramasse sur la forêt et sur la montagne ; `npm run audit:data` (770 assets, 0 erreur) et les tests passent.
- **Comment tester** : `npm test` ; `npm run audit:data` ; l'APK sur le téléphone : ouvrir le panneau de voyage (cercles, île actuelle grisée), aller au parc (réparer la grande roue, le carrousel, la montgolfière ; regarder la roue tourner de jour et de nuit ; monter dans la nacelle puis dans la montgolfière ; sauter pour descendre), puis ramasser une caisse en forêt et en montagne.
- **Mesures** : tests unitaires 337 → 369 ; tests dans le navigateur 73 → 80 ; APK de test 17,0 Mo (APK « release » minifié : 11,4 Mo) ; sur le parc, environ 72 à 82 appels de dessin en rendu logiciel (limite des tests : 150) ; photos du voyage 8 à 14 Ko chacune.
- **Limites** : `src/data/zones/park.json`, `forest.json` et `mountain.json` sont générés par la pipeline de Codex (`tools/assets/world-data.ts`) et ont été modifiés à la main (placement du parc, caisses) : relancer `assets:data` les écraserait, et leurs copies dans le manifeste ont été éditées de la même façon. Les photos du voyage sont des captures de la scène actuelle : à refaire si une île change beaucoup. Le rendu de la roue n'a été vu qu'en rendu logiciel (des captures, pas sur un téléphone) ; son cout en appels de dessin est faible mais pas mesuré sur un appareil. Améliorer le modèle Blender de la roue (pour les îles lointaines) demande ton accord pour toucher `tools/assets/`.

## 1.9.2 : les premiers sons sont supprimés du dépôt

Suite de la 1.9.1, sur ton accord, y compris pour la pipeline de Codex (`tools/assets/`) que tu m'avais demandé de ne pas toucher sans te demander.

- **Supprimés** : les 106 fichiers de `public/assets/audio` (8,9 Mo), leurs 106 entrées dans le manifeste (876 → 770 assets) et leur présence dans la liste des 5 zones, l'étape `audio` de la pipeline (`tools/assets/audio/` : `beach.py`, `world.py`, `meter.py`, `verify.py`), `design/audio-validation.json`, le script `npm run assets:audio`. Le manifeste a été modifié entrée par entrée, pas régénéré : le régénérer aurait aussi changé la zone des fêtes, que la pipeline ne connaît pas (voir plus bas). Le plugin de build de la 1.9.1 n'a plus d'objet et disparaît.
- **Les identifiants sonores restent** (`audio.dig.ogg`, etc.) : ce sont les noms des recettes de [`sound.json`](src/data/sound.json), utilisés partout dans les données. Ils ne sont plus des assets du manifeste. `checkReferences` ([`src/data/references.ts`](src/data/references.ts)) et `tools/assets/validate.ts` les vérifient maintenant contre `sound.json` (un `.aac` se lit comme son `.ogg`). Un id sonore sans recette est une erreur de données.
- **Moteur de son** ([`src/core/audio.ts`](src/core/audio.ts)) : le chemin « lire le fichier » (chargement, décodage, boucles de fichiers, `playableAudio`, réglage `files` de `sound.json`) n'existe plus. Un id sans recette est muet. `"enabled": false` dans `sound.json` coupe tout le son. `AudioSystem` ne reçoit plus le manifeste.
- **Test** ([`tests/unit/oldsounds.test.ts`](tests/unit/oldsounds.test.ts)) : plus de dossier `audio`, plus d'entrée `audio` dans le manifeste ni dans les zones, plus d'étape sonore dans la pipeline, et chaque id sonore cité dans le code ou les données a une recette. `sound.test.ts` lit maintenant les sons dans les données du jeu (effets, ambiances, airs) au lieu du manifeste.
- **Critères d'acceptation** : le dépôt ne contient aucun fichier de son ni aucune étape qui en fabrique ; `npm run audit:data` (770 assets, 0 erreur) et `npm test` passent ; le jeu sonne comme en 1.9.1 (les mêmes recettes, aucun fichier n'était lu).
- **Comment tester** : `npm test` ; `npm run audit:data` ; `ls public/assets` (pas de dossier `audio`) ; `unzip -l release/LayjouWorld-1.9.2-debug.apk | grep assets/audio` (aucune ligne) ; puis l'APK sur le téléphone, comparé à la 1.9.0.
- **Mesures** : le dépôt perd 111 fichiers (106 sons, 4 scripts Python, 1 rapport) ; APK de test 16,9 Mo (comme la 1.9.1) ; tests unitaires 337 ; tests dans le navigateur 73.
- **À savoir sur la pipeline** (ce n'est pas une conséquence de cette version) : `npm run assets:validate` s'arrête avant d'être allé au bout, sur `public/assets/textures/festival-atlas.png` qui n'existe pas, et signale 32 écarts avant de s'arrêter, tous sur la zone des fêtes ajoutée à la main (modèles `festival-*` absents des catalogues de `design/`, 17 entrées du manifeste qui diffèrent du disque). C'était déjà le cas avant cette version, vérifié sur le commit précédent. Aucun écart ne concerne les sons. La zone des fêtes devra un jour entrer dans la pipeline pour que `assets:build` ne la défasse pas.
- **Limites** : l'ancien son ne peut plus être remis qu'en reprenant les fichiers de l'historique git (par exemple au commit `313d0c2`, dossiers `public/assets/audio` et `tools/assets/audio`) ; le son n'a toujours pas été écouté sur un vrai téléphone ; les documents d'audit (`ASSETS_AUDIT.md`, `docs/AUDIT.md`) décrivent l'état d'avant et portent une note.

## 1.9.1 : les premiers sons ne sont plus livrés

Point 10 de la revue, sur ton accord. Aucun fichier du pipeline n'est modifié.

- **Les 106 fichiers du premier son (`public/assets/audio`, 8,9 Mo) ne sont plus dans l'application.** Le build ([`vite.config.ts`](vite.config.ts)) les retire de `dist` ; l'APK de test passe de 26,0 à 16,9 Mo (−9,1 Mo) et `dist` de 21 à 12 Mo. Le jeu ne les lisait plus : les 53 sons ont tous une recette dans `sound.json` (40 effets, 8 airs, 5 ambiances), et le chargement du démarrage ne va jamais chercher de fichier audio.
- **Pourquoi pas une suppression dans le dépôt** : ces fichiers, leurs entrées dans le manifeste et leurs identifiants (`audio.dig.ogg`, etc.) viennent de la pipeline de Codex. Les données du jeu s'y réfèrent partout (zones, objets, musique), et `npm run assets:validate` les décode et les compte. Les supprimer du dépôt obligerait à modifier `tools/assets/` et à casser ces contrôles, et la prochaine `npm run assets:build` les recréerait. Ils restent donc dans `public/assets`, mais ne sont plus livrés.
- **Un test garde la règle** ([`tests/unit/oldsounds.test.ts`](tests/unit/oldsounds.test.ts)) : chaque son du manifeste, et chaque identifiant sonore cité dans le code ou les données, doit avoir une recette. Un son ajouté sans recette ferait échouer `npm test` au lieu de devenir muet dans l'application.
- **Retour au premier son** : `"enabled": false` dans `sound.json` ne suffit plus pour une application livrée ; il faut aussi construire avec `LAYJOU_KEEP_SOUND_FILES=1 npm run build`. (Plus possible depuis la 1.9.2, qui supprime les fichiers du dépôt.)
- **Critères d'acceptation** : l'APK ne contient aucun fichier de `assets/audio` ; tous les sons se jouent comme en 1.9.0 (mêmes recettes) ; `npm test` échoue si un identifiant sonore n'a pas de recette.
- **Comment tester** : `npm test` (3 nouveaux tests), `npm run build` puis `ls dist/assets/audio` (le dossier n'existe pas), `unzip -l release/LayjouWorld-1.9.1-debug.apk | grep assets/audio` (aucune ligne), puis le jeu sur le téléphone : effets, airs et ambiances doivent sonner comme dans l'APK 1.9.0.
- **Mesures** : tests unitaires 334 → 337 ; tests dans le navigateur inchangés (73).
- **Limites** : le son n'a toujours pas été écouté sur un vrai téléphone ; sans fichier, le retour à l'ancien son demande un nouveau build avec la variable ci-dessus ; si Codex lance `assets:audio`, les fichiers reviennent dans `public/assets` (sans effet sur l'application).

## 1.9.0 : retour, pause, animations calmes, erreurs, outillage

Les points 5 à 12 de la revue du jeu, sauf le 10 (voir plus bas). Aucun fichier du pipeline n'est modifié.

- **Bouton retour d'Android** ([`src/ui/closeTop.ts`](src/ui/closeTop.ts), `closeTopPanel` dans `main.ts`) : il ferme d'abord l'écran qui est ouvert, un à la fois, du dessus vers le dessous (contrôle parental, photo, menu de la fête, sauvegardes, dialogue, boutique, voyage, manège, cuisine, vestiaire, album, sac, fabrication, réglages, puis le mode déco). Quand plus rien n'est ouvert, l'application se met en arrière-plan comme avant. La touche Échap ferme aussi le dessus avant d'ouvrir les réglages.
- **Rappel de pause** (réglages, groupe « Pour les adultes ») : Aucun, 15, 30, 45 ou 60 minutes ([`rest`](src/data/notices.json) dans `notices.json`). Le choix passe par le contrôle parental. Le temps compté est le temps réellement joué : pas en arrière-plan, pas sur l'écran-titre, pas pendant la carte de pause. Deux minutes avant, un message doux (avec image, voix et son) ; à l'heure, une carte 🌙 ferme tous les écrans ouverts, fige le personnage et lit le texte à voix haute. Seul un adulte, après le contrôle parental, ferme la carte ; Échap et le bouton retour ne la ferment pas. Rien n'est enregistré ni envoyé : le compte repart à zéro à l'ouverture de l'application.
- **« Réduire les animations »** ([`src/ui/motion.ts`](src/ui/motion.ts)) : un réglage dans les réglages (groupe Image), qui s'ajoute au choix de l'appareil (`prefers-reduced-motion`) : le jeu l'applique quand l'un ou l'autre est actif, y compris si le choix de l'appareil change pendant la partie. En mode calme : plus de transition, plus de pulsation, de rebond, de secousse ni de rotation (bouton jouer, aide du doigt, sablier, objectifs, fête, contrôle parental, touche de pêche, rayons sous l'eau) ; les messages et l'étoile se font en fondu de la même durée qu'avant (un message n'est jamais coupé) ; le flash de la photo devient un assombrissement doux.
- **Chargement en échec** : plus de message technique. Un nuage ☁️, « Le jeu n'a pas pu démarrer. Touche le bouton pour réessayer. » et un gros bouton « 🔄 Réessayer » (56 px) qui relance le jeu ; le message technique reste en petit pour l'adulte. Si le fichier du jeu lui-même n'arrive pas, un petit script de `index.html` met le même bouton à la place du sablier (fr ou en selon la langue de l'appareil).
- **Jeu bloqué** ([`src/core/safety.ts`](src/core/safety.ts), [`src/ui/errorCard.ts`](src/ui/errorCard.ts)) : la boucle de rendu avait déjà un `try/catch` (une erreur dans un système ne gèle pas le jeu). Elle sait maintenant distinguer un mauvais moment d'un jeu bloqué : si toutes les images échouent pendant 3 s (et au moins 20 de suite, `safety` dans `notices.json`), une carte « Oups, un petit souci ! » avec un bouton « 🔄 Reprendre » recharge le jeu (la partie est sauvegardée régulièrement). Même carte si les graphiques sont perdus plus de 6 s (téléphone à court de mémoire, `webglcontextlost`). Les erreurs hors boucle (`error`, `unhandledrejection`) sont tracées une fois chacune.
- **Android, build du store** : `minifyEnabled true` et `shrinkResources true` dans le build `release` ([`android/app/build.gradle`](android/app/build.gradle)), avec les règles qui gardent les plugins Capacitor (texte vers voix, vibrations, préférences, application, orientation, RevenueCat) et les méthodes appelées par la page web ([`proguard-rules.pro`](android/app/proguard-rules.pro)). Le fichier `mapping.txt` produit (`android/app/build/outputs/mapping/release/`) est à garder pour chaque version publiée : il permet de relire les rapports de plantage. Les APK de test (debug) ne sont pas touchés.
- **Outillage** : `npm run lint` (ESLint 10 + typescript-eslint, règles typées) est propre ; il a fait retirer 118 conversions de type inutiles. `npm run audit:data` n'a en réalité jamais existé (le script était déclaré, pas le fichier) : [`scripts/audit-data.ts`](scripts/audit-data.ts) le remplace (876 assets, 0 erreur, 0 avertissement). Les déclarations des crochets de test (`window.__layjou`) sont sortis de `main.ts` dans [`src/hooks.ts`](src/hooks.ts).
- **Précisions sur la revue** : les « 6 endroits » qui respectaient la réduction des animations étaient des règles du système (`prefers-reduced-motion`), il n'existait pas de réglage dans le jeu ; la boucle de rendu avait déjà un filet de sécurité ; `main.ts` n'est pas découpé pour autant (3 355 → 3 346 lignes : les 130 lignes de déclarations sont sorties, le câblage de cette version en a rajouté autant). Un vrai découpage doit se faire en étapes séparées, chacune avec ses tests.
- **Point 10 (anciens fichiers audio, 8,9 Mo) non fait, volontairement** : le retour arrière `"enabled": false` de `sound.json` s'appuie sur ces fichiers, le nouveau son n'a pas encore été validé à l'oreille, et `public/assets` et le manifeste appartiennent au pipeline de Codex. À faire après validation du son et avec ton accord.
- **Critères d'acceptation** : avec un écran ouvert, le retour le ferme sans quitter l'application ; la carte de pause ne se ferme pas sans le contrôle parental ; en mode calme, rien ne bouge en boucle ni ne glisse, et tout message reste lisible aussi longtemps ; un échec de chargement montre un bouton, jamais un texte technique ni un sablier sans fin ; un jeu dont les images échouent toutes affiche une carte avec un bouton au lieu de rester figé ; `lint`, `audit:data`, `tsc` et les tests passent.
- **Comment tester** : `npm test` (nouveaux : `closeTop`, `rest`, `safety`, `motion`, 16 tests) puis `npm run build && npx playwright test --trace off tests/e2e/safety.spec.ts` (6 tests : retour, mode calme, pause, chargement en échec, fichier du jeu absent, jeu bloqué). À la main, sur le téléphone : ouvrir le sac et presser le bouton retour (le sac se ferme, l'application reste) ; régler la pause sur 15 minutes (le contrôle parental s'ouvre), puis attendre ou utiliser `window.__layjou.rest.play(900)` dans un navigateur ; couper le réseau avant d'ouvrir l'application web pour voir la carte d'erreur. Build du store : `cd android && ./gradlew assembleRelease` (APK non signé sans `keystore.properties`).
- **Mesures** : tests unitaires 318 → 334 ; tests dans le navigateur 67 → 73. Le build `release` avec R8 compile (APK non signé de 20,4 Mo ; le web et les sons en font l'essentiel, R8 ne touche que le Java) et les classes des six plugins restent présentes.
- **Limites** : R8 est vérifié à la compilation seulement, pas en lançant l'application sur un téléphone : un plugin qui échouerait à l'exécution (vibrations, voix, achats) ne se verrait qu'avec un APK de release installé, à tester sur un appareil avant la publication ; le rappel de pause et la carte de jeu bloqué n'ont pas été essayés sur un vrai téléphone ; la carte de jeu bloqué recharge la page, donc la dernière seconde de jeu peut être perdue.

## 1.8.0 : pour les enfants qui ne lisent pas encore

![Une main montre le bouton de saut ; le message a une image et il est lu à voix haute](release/apercu-aide-premiere-fois.png)

Les quatre premiers points de la revue du jeu. Aucun fichier du pipeline n'est modifié.

- **Chaque message a une image, une voix et un son.** Les 51 messages du jeu passent tous par une seule fonction (`notice` dans [`src/main.ts`](src/main.ts)), qui leur donne un genre parmi 22 ([`src/data/notices.json`](src/data/notices.json)) : cadeau 🎁, attrapé 🎉, nouveau ⭐, sac plein 🎒, rien ici 🔍, plus tard ⏳, raté 💨… Avant, 8 messages étaient lus à voix haute ; maintenant 47. Les 4 autres sont un ramassage (il montre l'objet lui-même et a déjà son son) et trois notes pour les parents (boutique, rapport technique).
- **La voix ne se coupe plus la parole** ([`src/core/narrator.ts`](src/core/narrator.ts)) : les phrases sont lues l'une après l'autre, deux au plus attendent leur tour (la plus ancienne cède sa place), et une même phrase n'est pas redite avant 6 à 20 secondes selon son genre. La voix se tait quand un ami parle.
- **Un seul son par message** : le message joue son petit son (4 moments ajoutés à la table `feel` de `sound.json`) seulement si le geste de l'enfant n'en a pas déjà fait un dans les 0,35 s.
- **Toucher un objectif, une page de l'album ou la règle d'un jeu de fête** le relit, autant de fois qu'on veut.
- **L'action est une image avant d'être un mot.** L'étiquette au milieu de l'écran (« Ramasser · Coquillage ») montre le dessin du geste dans un rond, puis l'image de l'objet, puis les mots. Le rond a la couleur du bouton à toucher : vert pour l'action, rose pour l'outil. Creuser et tirer la ligne ont leur propre dessin ([`src/ui/glyphs.ts`](src/ui/glyphs.ts)). Quand il n'y a rien à faire, le bouton d'action montre une main ouverte (avant : un dessin qui ressemblait à une horloge). Sur écran tactile, la touche du clavier n'est plus affichée.
- Précision sur la revue : le bouton d'action tactile avait déjà une icône par action. Ce qui n'avait que du texte, c'était l'étiquette au milieu de l'écran.
- **Le bouton d'outil bat doucement** devant une parcelle à creuser, quand la pelle est en main.
- **Cibles tactiles de 56 px au moins** : outil suivant (44 → 56, déplacé pour ne plus toucher ses voisins), boutons des jeux de fête (40 → 56), pastilles de couleur du vestiaire (34 → 56), bouton fermer (44 → 56), sac et album (54 → 56), cadeaux à offrir (52 → 56), boutons de choix et onglets (44 → 56 de haut), repli des objectifs (44 → 56).
- Ce qui ne change pas : les 5 outils de la barre restent à 52 px (taille choisie en 1.6.1) ; les lignes de la liste d'objectifs (environ 30 px, les toucher relit l'objectif) ; l'écran des réglages, réservé aux parents.
- **Aide à la première fois** ([`src/game/progress/coach.ts`](src/game/progress/coach.ts)). Après la leçon du début, le jeu montre un bouton à la fois, au moment où il sert : sauter, prendre un outil, s'en servir, ouvrir le sac (dès 3 trésors), plonger (dans l'eau), planer (avec la feuille-planeur). Une main se pose sur le bouton, la phrase s'affiche avec 👆 et elle est lue. Rien n'est bloqué. Si l'enfant fait le geste : une étoile et « Bravo ! ».
- Une aide ne revient plus dès que le geste a été fait, avec ou sans elle, ou après 3 propositions. Elle attend 8 s de calme, reste 9 s, et laisse 25 s avant la suivante (`hints` dans `notices.json`). Elle se retire dès qu'un ami parle ou qu'un écran s'ouvre. Elle n'existe que sur écran tactile. C'est enregistré dans la sauvegarde.
- **Critères d'acceptation** : aucun message du jeu sans image ; tout message destiné à l'enfant est lu ; jamais deux sons pour un même message ; l'action à faire se comprend sans lire ; rien de ce qu'un enfant touche ne fait moins de 56 px, hors barre d'outils ; chaque bouton du pavé est montré une fois, sans jamais bloquer le jeu.
- **Comment tester** : `npm test` (`narrator.test.ts`, `coach.test.ts`, `notices.test.ts` : 28 tests) et `tests/e2e/kids.spec.ts` (6 tests sur un écran de téléphone : tailles, image de l'action, image + voix + son d'un message, aide au saut et sa récompense). Sur l'APK : commencer une partie, finir la leçon et attendre, la main montre le saut ; utiliser l'arrosoir sur le sable (« Rien ici… » avec la loupe, lu à voix haute) ; ouvrir le vestiaire, onglet accessoires ; lancer un jeu de fête.
- **Mesures** : tests unitaires 290 → 318 ; tests dans le navigateur 61 → 67. Sur un écran de 844 × 390, plus rien sous 56 px sur l'écran de jeu, le sac, l'album, le vestiaire, le voyage, la photo, les dialogues et les jeux de fête, hors barre d'outils (52 px).
- **Limites** : les images des messages sont des émojis, leur dessin dépend du téléphone ; la voix dépend du moteur de synthèse du téléphone et du réglage « Lire les dialogues à voix haute » ; les aides sont aussi proposées aux parties déjà commencées ; rien n'a été vérifié sur un vrai téléphone.

## 1.7.0 : nouveau son et vibrations

Toute la bande sonore est refaite, et le jeu vibre. Aucun fichier du pipeline n'est modifié : les identifiants audio du manifeste restent les noms utilisés par le jeu, et [`src/data/sound.json`](src/data/sound.json) dit quel son fabriquer pour chacun.

- **Le son est fabriqué pendant le jeu** (Web Audio), il n'est plus lu depuis des fichiers. Les 53 sons de [`src/data/sound.json`](src/data/sound.json) sont décrits par des réglages (forme, hauteur, durée, écho), pas par des enregistrements.
- **Effets** : les anciens bips (une note pure, coupée net) sont remplacés par des sons à plusieurs couches avec une attaque et une fin douces : pas sur l'herbe, le sable, la pierre, le bois et dans l'eau, ramassage, outils, pêche, cuisine, portes, boutons, récompenses.
- **Jamais deux fois pareil** : hauteur, volume et position gauche-droite changent un peu à chaque fois. Les ramassages rapprochés montent la gamme. Un même son ne peut pas se répéter en rafale (`gap`).
- **Musique** : 8 airs (un de jour et un de nuit par île) composés en direct à partir de règles (tonalité, tempo, instrument, suites d'accords, cellules rythmiques). L'air revient, mais chaque passage est un peu différent, et la musique respire (des mesures sans mélodie). Les effets accordés suivent la tonalité de l'air en cours, donc ils ne sonnent jamais faux par-dessus.
- **Ambiances** : vagues, vent, oiseaux, grillons et pluie sont produits en continu, avec de vraies variations (une vague plus forte, une rafale, un silence), au lieu d'une courte boucle.
- **Mixage** : une réverbération douce commune, des envois par famille de sons, et un limiteur en sortie. Le jeu ne sature plus quand plusieurs sons tombent ensemble.
- **Pas, saut, atterrissage, planeur, entrée et sortie de l'eau, escalade** ont maintenant un son. Le sol décide du pas : sable, herbe, pierre, bois (ponts et pontons) ou eau peu profonde.
- **Chaque bouton répond** : un bouton qui ne joue aucun son de lui-même fait un petit « tic » ([`src/main.ts`](src/main.ts), écoute globale des clics).
- **Vibrations** : 7 vibrations nommées dans `haptics` de [`src/data/controls.json`](src/data/controls.json) (`tick`, `light`, `medium`, `heavy`, `splash`, `success`, `warn`). Règle : **ce qu'on entend est ce qu'on sent**. Chaque son peut porter une vibration (`haptic` dans `sound.json`) ; elle part même si le son est coupé. Les pas, le moulinet et les sons que le monde fait tout seul (ballon qui rebondit, invités) ne vibrent pas.
- Sur téléphone, les vibrations passent par le moteur natif (Capacitor Haptics : impact léger, moyen, fort, notification de réussite ou d'alerte). Deux vibrations à moins de 45 ms sont fondues en une seule (la plus forte gagne). Le réglage « Vibrations » existant les coupe toutes ; le rallumer donne une vibration de confirmation.
- **Moments sans son du pipeline** (saut, atterrissage, bouton, filet raté, poisson échappé, niveau gagné, parc terminé, arrivée sur une île, achat, bonne ou mauvaise réponse au contrôle parental) : table `feel` de `sound.json`, vérifiée par les tests (un moment oublié ou inconnu fait échouer `npm test`, et le jeu le signale dans la console au démarrage).
- **Correction** : le ballon posé au sol « rebondissait » sans fin quand le jeu ralentissait, et jouait son bruit à chaque image ([`src/game/toys/ball.ts`](src/game/toys/ball.ts)).
- **Mémoire** : plus aucune musique décodée en mémoire (avant : jusqu'à deux pistes à la fois, environ 45 Mo d'après l'ancien code). Les anciens fichiers audio ne sont plus téléchargés ni décodés, mais ils sont encore dans l'application (8,9 Mo) : les retirer touche au manifeste du pipeline, c'est donc à décider.
- **Retour en arrière** : `"enabled": false` dans `sound.json` remet les anciens fichiers. Les vibrations restent. (Depuis la 1.9.2, il n'y a plus de fichiers : `"enabled": false` coupe tout le son.)
- **Écouter sans lancer le jeu** : `npm run build`, puis `npm run sound:preview` écrit chaque son, chaque air, chaque ambiance et deux scènes complètes en WAV dans `sound-preview/` (dossier ignoré par git), avec leur niveau.
- **Critères d'acceptation** : chaque geste du joueur s'entend et se sent ; aucun son ne sature ; la musique ne tourne pas en boucle courte ; les effets restent dans la tonalité de la musique ; vibrations coupées = aucune vibration ; aucun identifiant audio inventé (chaque `.ogg` du manifeste a sa règle).
- **Comment tester** : `npm test` (`sound.test.ts`, 16 tests ; `comfort.test.ts` pour le ballon) et `tests/e2e/sound.spec.ts` (tous les sons sont produits et audibles sans saturer, les pas s'entendent sans vibrer, chaque bouton répond, rien ne vibre quand c'est coupé). Sur l'APK : marcher sur le sable puis sur le pont, sauter, ramasser cinq coquillages d'affilée, pêcher, ouvrir le sac, attendre la nuit, couper puis rallumer les vibrations.
- **Mesures** (rendu hors ligne, à travers le limiteur) : airs de -17,3 à -18,9 LUFS, crête de -5,3 à -7,3 dB (avant : -16,0 LUFS, crête de -1,7 à -2,4 dB) ; entre 1 et 4 kHz, là où l'oreille fatigue, 3 à 14 dB de moins qu'avant. Scènes de jeu complètes aux volumes par défaut : -21 LUFS, crête à -2,1 dB, aucune saturation. Récompenses vers -15 dB, ramassage -19, outils -20, boutons de -21 à -30, pas de -25 à -28.
- **Coût** : musique seule, environ 9 % d'un cœur de la machine de test ; musique, vagues, pas et ramassages, environ 19 %. La réverbération est coupée en qualité basse.
- **Limites** : les niveaux sont réglés par la mesure, pas à l'oreille ; le coût processeur et les vibrations n'ont pas été vérifiés sur un vrai téléphone ; dans un navigateur sur iPhone, il n'y a pas de vibration (l'application, elle, vibre).

## 1.6.1 : outils ronds à gauche, contour très fin

![La barre d'outils ronde, alignée à gauche](release/apercu-outils-ronds.png)
![Le joueur, sans et avec le contour fin](release/apercu-contour-fin.png)

- **Boutons d'outils ronds** : les emplacements de la barre d'outils sont des cercles, dans le même style que les boutons sac, album et actions (dégradé doux, bord crème, petite ombre de la même couleur). Chaque outil garde sa couleur pastel ; l'outil en main est blanc, cerclé de gris anthracite (2 px), et monte un peu. Les cases du sac restent carrées.
- **Plus de bouton pour le planeur** : la feuille-planeur marche toute seule dès qu'on la possède (sauter, puis appuyer de nouveau sur saut en l'air). Son bouton ne servait à rien : il est retiré de la barre et du changement d'outil. Elle reste dans le sac.
- **Boutons d'outils 10 % plus petits** (52 px au lieu de 58).
- **Alignés à gauche** : la barre d'outils part du bord gauche de l'écran, sur téléphone comme sur ordinateur (avant : centrée, ou collée au pavé de droite sur téléphone). En mode gaucher, elle part juste après le pavé.
- **Plus d'écran de chargement en passant d'une île à l'autre** par un pont, à la nage ou par la mer : la dernière image du jeu reste à l'écran pendant que l'île suivante se charge (avec seulement une petite roue dans le coin), puis elle s'efface en fondu dès que la nouvelle île est là. L'écran de chargement complet reste **uniquement pour le panneau de voyage**.
- **Préchargement discret** : à 30 m du milieu d'un chenal (`world.prefetch` dans `engine.json`), les fichiers de l'île suivante sont récupérés un par un, en basse priorité, pour que le passage soit plus court.
- Limite : chaque île est toujours chargée seule (le jeu recharge la page au passage, ce qui libère la mémoire de l'île quittée). Le passage reste donc une courte pause sur une image figée ; un monde sans aucune coupure demanderait de réécrire le chargement des îles.
- **Comment tester** (passage) : `tests/e2e/archipelago.spec.ts` (pas d'écran de chargement au départ, image figée à l'arrivée, fondu, préchargement). Sur l'APK : traverser le pont de la plage vers le parc, puis revenir à la nage.
- **Contour des personnages très fin** (remplace le trait épais essayé en 1.6.0) : **1 pixel** à l'écran, quelle que soit la distance, d'une teinte à peine plus foncée que le personnage. Le trait entoure la silhouette, pas le visage.
- Technique : l'effet `outline` du pipeline (coque inversée) sur une copie de chaque pièce qui partage sa géométrie, élargie à l'écran et non dans le monde ([`src/game/world/ink.ts`](src/game/world/ink.ts)). Aucun modèle modifié.
- Seuls les personnages proches de la caméra (moins de 16 m) ont un contour ; leur nombre dépend de la qualité graphique : **0 en basse, 6 en moyenne, 12 en haute**.
- Réglages dans `render.ink` de [`src/data/engine.json`](src/data/engine.json) : `pixels` (largeur), `shade` (1 = même couleur, plus bas = plus foncé), `distance`, `minPart`, et `ink` dans chaque préréglage de qualité.
- **Critères d'acceptation** : outils ronds, alignés à gauche, outil choisi bien visible ; contour de 1 pixel, pâle, absent du visage, absent en qualité basse.
- **Comment tester** : `npm test` (`ink.test.ts`) et `tests/e2e/festival.spec.ts`. Sur l'APK : toucher chaque outil ; regarder le joueur de près puis de loin ; passer en qualité basse.
- **Mesures** (rendu logiciel) : plage et forêt, pas de différence ; île des Fêtes avec 12 personnages, environ +8 % de temps par image.

## 1.5.3 : liste des objectifs repliable

![La liste repliée, puis dépliée](release/apercu-objectifs.png)

- La liste des objectifs (sous le nom du lieu) est maintenant **repliée** en un petit bouton : un parchemin et le nombre d'objectifs. Elle ne couvre plus la zone de l'écran qui sert à se déplacer, même quand elle grandit.
- Un appui sur le bouton **déplie** la liste ; elle se replie toute seule après 6 secondes, ou sur un second appui. Toucher une ligne la lit à voix haute et garde la liste ouverte 6 secondes de plus.
- Le bouton **rebondit** quand un objectif arrive ou avance, et passe au vert quand au moins un objectif est prêt à être rendu.
- Code : `QuestTracker` dans [`src/ui/dialogueUi.ts`](src/ui/dialogueUi.ts).
- **Critères d'acceptation** : liste repliée au lancement ; un appui la déplie, un second la replie ; le nombre du bouton est celui des lignes.
- **Comment tester** : test de bout en bout de `tests/e2e/npcs.spec.ts`. Sur l'APK : prendre plusieurs objectifs et vérifier qu'on peut toujours se déplacer du côté gauche de l'écran.

## 1.5.2 : la bouche du joueur

![Le visage du joueur, avant et après](release/apercu-bouche.png)

- Les modèles du joueur n'avaient pas de bouche de couleur propre : elle était du bleu nuit de la visière, donc invisible. Les amis (Mélo, Pibou…) ont une bouche corail avec une langue pêche ; le joueur a maintenant la même, un peu plus grande.
- **Deux expressions** : un sourire au sol, un « oh ! » rond en l'air, en planant ou en plongeant.
- Construite en code ([`src/game/player/face.ts`](src/game/player/face.ts)) et attachée à la tête : elle suit toutes les animations et toutes les tenues. Un seul petit objet de plus à l'écran ; aucun modèle modifié.
- Réglages dans [`src/data/engine.json`](src/data/engine.json), clé `player.face` (couleurs de la palette, largeur, hauteur, position).
- **Critères d'acceptation** : la bouche se voit de près comme à distance de jeu, sur les six tenues ; elle change en l'air et revient au sol.
- **Comment tester** : `npm test` (`face.test.ts`) et le test de bout en bout « wardrobe » de `smoke.spec.ts`. Sur l'APK : tourner la caméra face au personnage, sauter, changer de tenue.
- **Limites** : les yeux ne clignent pas et ne changent pas d'expression. Les amis gardent leur bouche d'origine.

Dans la même version :

- **Plus de sélection de texte** : on ne peut plus sélectionner le texte du jeu, et un appui long n'ouvre plus le menu du navigateur (Copier…), sur Android comme sur iOS. Les champs de saisie (contrôle parental) gardent leur comportement normal.
- **Écran de lancement** : le texte « Layjou World » au-dessus du bouton Jouer est retiré ; il ne reste que le bouton.

### Invités de l'île des Fêtes

- Les dix invités sont maintenant **solides**, comme les PNJ : le joueur les contourne au lieu de les traverser.
- Chaque invité a un cercle de collision qui le suit quand il bouge (`guestBody` dans `partyScene.ts`, synchronisé dans `updateParty`).
- Seule exception : pendant la chenille, les invités qui suivent le joueur ne bloquent pas, sinon la file se coincerait.

## 1.5.1 : rendu doux (étape 3 : eau, plantes, lucioles)

![Lucioles la nuit dans la forêt](release/apercu-lucioles.png)

- **Mer** : vue de biais, elle prend la couleur du ciel, et la crête des vagues scintille le jour.
- **Plantes qui bougent au vent** (herbes, fleurs, buissons, champignons) : pied un peu plus sombre, pointe un peu plus claire.
- **Lucioles** : par nuit claire, de petites lumières dorées errent près du sol autour de l'enfant. Pas sous la pluie, ni dans l'eau, ni sur le préréglage graphique « bas ».
- Réglages dans [`src/data/engine.json`](src/data/engine.json), clé `render.soft` : `water.reflection`, `water.sparkle`, `grassTip`, `fireflies` (0 coupe).
- **Performances** : les lucioles ajoutent un appel de rendu, la nuit seulement. Temps par image en rendu logiciel, sans puis avec l'étape 3 : plage 139 → 131 ms, forêt 109 → 105 ms, île des Fêtes 134 → 131 ms (écart dans le bruit de la mesure).
- **Étape 2 abandonnée** : mesure faite, les modèles ont déjà des surfaces arrondies ; recalculer leurs normales ne changeait rien à l'écran. Les ondulations du sable existaient déjà dans le shader du sol.
- **Comment tester** : `npm test` (`soft.test.ts`). En version web : `?zone=forest&hour=23&weather=clear` pour les lucioles, `?zone=beach&hour=11` pour la mer.
- **Limites** : mesuré en rendu logiciel, pas sur un vrai téléphone.

## 1.5.0 : rendu doux (étape 1 : lumière)

Mêmes modèles, mêmes textures, mêmes couleurs : seule la lumière change. Avant à gauche, après à droite.

![Forêt, avant et après](release/apercu-rendu-doux-foret.png)
![Île des Fêtes, avant et après](release/apercu-rendu-doux-fete.png)

- **Paliers adoucis** : les 4 tons de l'ombrage se fondent l'un dans l'autre sur une bande étroite. Les arbres, les rochers et les personnages paraissent ronds au lieu d'être à facettes.
- **Ambiance** : un soupçon de bleu ciel sur les faces tournées vers le haut, de pêche sur celles tournées vers le bas.
- **Liseré** : un fin contour crème sur les silhouettes. Les toits et dessus plats gardent leur couleur.
- **Profondeur** : les objets, les personnages et les plantes se fondent dans l'horizon avec la distance, comme le sol le faisait déjà.
- **Assise** : le pied des objets est un peu plus sombre, et les ombres rondes tirent sur le prune.
- **Image** : les tons les plus sombres tirent vers le prune de la palette, et une vignette très légère borde l'écran.
- Tout est dans [`src/shaders/soft.ts`](src/shaders/soft.ts) et se règle dans [`src/data/engine.json`](src/data/engine.json), clé `render.soft` (0 coupe un effet). Le préréglage graphique « bas » coupe le liseré et la brume des objets (`softDetail`).
- **Performances** : aucune texture, passe ou appel de rendu en plus (67 appels sur la plage, avant comme après). Temps moyen par image en rendu logiciel, avant → après : plage 126 à 144 ms → 137 à 139 ms, forêt 171 à 191 → 160 à 169, île des Fêtes 145 à 149 → 125 à 138. L'écart est dans le bruit de la mesure.
- **Critères d'acceptation** : les couleurs de la palette sont inchangées ; plus de marche nette entre deux tons sur une forme ronde ; même nombre d'appels de rendu ; aucun fichier `.glb` ni `tools/assets/` modifié.
- **Comment tester** : `npm test` (`soft.test.ts`), puis comparer à l'œil sur l'APK. Pour revenir à l'ancien rendu, mettre `bandSoftness`, `ambient`, `rim`, `haze`, `grounding`, `grade` et `vignette` à 0.
- **Limites** : mesuré en rendu logiciel seulement, pas sur un vrai téléphone. Les étapes suivantes sont décrites en 1.5.1.

## 1.4.1 : projecteurs de l'île des Fêtes

- **Quatre projecteurs de stade** entourent le terrain de fête. À la tombée de la nuit, ils s'allument l'un après l'autre et éclairent le sol, les invités, le stand et la piste de danse jusqu'au matin. Un faisceau doux montre où chacun pointe.
- Le jeu n'a pas de lumières Babylon : chaque shader (sol, décor, personnages, piste, eau) ajoute à son éclairage de nuit quatre « flaques » de lumière ([`src/shaders/lamps.ts`](src/shaders/lamps.ts)), sans jamais dépasser la lumière du jour. Coût : une petite boucle de 4 pas par pixel. On ne peut pas entrer dans les mâts.
- Les projecteurs sont construits en code à partir de formes simples, sans nouvel asset. Réglages dans [`src/data/story.json`](src/data/story.json), clé `party.floodlights` : position, cible, hauteur, rayon, force, couleurs (clés de la palette), seuil d'allumage, délai entre deux projecteurs, opacité des faisceaux.
- **Critères d'acceptation** : de jour, les quatre sont éteints. La nuit, ils s'allument un par un. La piste de danse, le stand et chaque invité sont dans la lumière. La mer et le reste de l'archipel restent dans la nuit.
- **Comment tester** : test unitaire `floodlights.test.ts` et test de bout en bout `festival.spec.ts` (« four floodlights »). Sur l'APK, aller sur l'île des Fêtes et attendre la nuit. On peut aussi l'ouvrir directement en version web : `?zone=festival&hour=22`.
- **Limites** : la lumière éclaire autant les faces tournées vers le projecteur que les autres (pas d'ombres portées). Vue depuis une autre île, l'île des Fêtes reste sombre.

## 1.4.0 : première minute, jeu sans fin, île des Fêtes

Cette version livre ensemble les points 1.1, 1.2 et 1.4 de l'audit ([`docs/GAME_AUDIT.md`](docs/GAME_AUDIT.md)). Le format des sauvegardes ne change pas.

### 1.1 Première minute

- **Écran-titre** : un seul gros bouton « Jouer », sans texte à lire. Il ne s'affiche pas quand on reprend une partie.
- **Leçon des gestes** en trois étapes (marcher, ramasser, parler) : une main animée montre le geste, une flèche flotte au-dessus de la cible, et un « bravo » fête chaque étape. La caméra se tourne vers la cible si elle est hors de l'écran.
- **Flèche-guide** : après la leçon, la même flèche montre le personnage ou l'objet de la quête en cours.
- **Outils** : cases plus grandes, une couleur par outil, l'outil en main est surélevé.
- **Voix partout** : les consignes de la leçon, les lignes du carnet de quêtes (au toucher), les autocollants et les jeux de la fête sont lus à voix haute.

### 1.2 Jeu sans fin

- **Demandes du jour** : chaque jour, trois personnages demandent un objet (réglages dans `story.json`, clé `requests`). On gagne un cadeau, et des autocollants « coup de main » à 1, 5, 15 et 30 demandes.
- **Jouets** : des pierres musicales (une note par pierre) et un champignon-trampoline sur chaque île, sauf l'île des Fêtes.
- **Mode photo** : bouton appareil photo, pose, cinq cadres, 12 photos gardées par sauvegarde dans un nouvel onglet de l'album.
- **Carnet d'autocollants** refait en pages (une page par thème), avec trois nouveaux groupes : coup de main, jeux, fête.

### 1.4 Île des Fêtes

- **Cinquième île**, reliée à la plage par un pont. La forêt et le parc restent de l'autre côté de la plage. Elle figure aussi sur le panneau de voyage.
- **Pibou tient le stand** ; dix invités animés sont sur la piste. Parler à Pibou ouvre le choix des jeux.
- **Quatre mini-jeux**, tous joués en marchant, sans rien à lire et sans défaite possible :
  - 🥤 **Goûter** : chaque invité veut une couleur de boisson ; on remplit le plateau à la bonne caisse et on le lui apporte.
  - 🙈 **Cache-cache** : six invités se cachent autour de l'île et se montrent par moments ; on s'approche pour les trouver.
  - 🎶 **Farandole** : chaque invité touché suit à la queue leu leu ; on mène tout le monde sur la piste de danse.
  - 🫧 **Bulles** : la machine de Pibou souffle des bulles ; on court et on saute dedans (une sur trois vole haut).
- **Lots** : un lot par jeu et par jour, une friandise en plus les jours de fête de saison, et un autocollant par jeu gagné.
- Réglages dans [`src/data/story.json`](src/data/story.json), clé `party`.

### Retouches

- **Ciel** : la caméra lève maintenant la vue jusqu'au ciel. Sous un certain angle, elle reste au-dessus du sol et seule la vue s'incline (`camera.pitchMin`, `pitchMax` et `armPitchMin` dans [`src/data/engine.json`](src/data/engine.json)).
- **Outils** : plus de contour ni d'ombre sur les icônes de la barre d'outils.

### Critères d'acceptation

- Une nouvelle partie commence par l'écran-titre, puis la leçon ; une partie reprise n'affiche ni l'un ni l'autre.
- Les trois demandes du jour changent chaque jour et ne se rendent qu'une fois.
- Une photo prise apparaît dans l'album et reste après un rechargement.
- On va de la plage à l'île des Fêtes à pied par le pont, et chacun des quatre jeux se gagne et donne son lot une fois par jour.
- En glissant le doigt vers le bas, on voit le ciel au-dessus du personnage, sans que la caméra passe sous le sol.

### Comment tester

- `npm test` : 253 tests unitaires passent.
- `npm run build && npm run test:e2e` : 57 tests de bout en bout passent (dont `firstminute`, `endless` et `festival`).
- Sur l'APK : nouvelle partie, suivre la main ; depuis la plage, prendre le pont aux fanions ou le panneau de voyage, puis parler à Pibou.

### Limites connues

- Pas d'APK séparé pour 1.1 et 1.2 : les trois points sont dans cette seule version.
- Les invités n'ont que deux animations (danse, discussion) : ils sautillent en se déplaçant.
- L'île des Fêtes n'a pas de végétation (non livrée) et Pibou est à la fois au parc et au stand.
- Non faits : nouvelles espèces (aucun modèle livré), jardin sur plusieurs jours, mesures sur de vrais téléphones.
- Les sources de pipeline du lot (`Integration/tools/assets`) n'ont pas été fusionnées : `tools/assets/` reste inchangé.

## 1.0.0 : version majeure

Même contenu que la 0.19.0 : seul le numéro change (1.0.0, `versionCode` 27, iOS synchronisé). Elle regroupe les trois versions de la feuille de route ci-dessous (0.17 réponse aux gestes, 0.18 contenu, 0.19 raisons de revenir).

- Tests : 219 tests unitaires et 48 tests de bout en bout passent.
- Restent à faire avant une mise en vente (voir [`docs/GAME_AUDIT.md`](docs/GAME_AUDIT.md)) : les étapes 0.15 (fondations) et 0.16 (première minute guidée), sautées volontairement, et une mesure sur de vrais téléphones (images par seconde, confort tactile, coût des ombres).

## 0.19.0 : des raisons de revenir

Troisième version de la feuille de route. Rien de tout cela ne change le format des sauvegardes : ce qui est déjà pris est noté par de courts repères dans le journal des quêtes.

- **Album d'autocollants** : un quatrième onglet dans l'album, avec 56 autocollants (poissons, papillons, plats, amis, grands amis, îles visitées, manèges réparés, histoire finie de chaque personnage). Le carnet se remplit tout seul à partir de ce que la sauvegarde sait déjà, et un message annonce chaque nouvel autocollant.
- **Cadeaux d'amitié** : à chaque niveau d'amitié atteint (1 à 4), le personnage offre un cadeau. Si le sac est plein, le cadeau attend la prochaine discussion.
- **Surprise du jour** : chaque jour, un paquet cadeau attend à un nouvel endroit de chaque île. Il suffit de marcher dessus pour l'ouvrir.
- **Fêtes de saison** : le premier jour de chaque saison est une fête. Elle est annoncée, l'horloge affiche 🎉, et chaque personnage offre une friandise ce jour-là.
- Le lot du stand du parc est maintenant bien limité à un par jour.
- Réglages dans [`src/data/story.json`](src/data/story.json) : `friendGifts`, `festivals`, `surprise`.

## 0.18.0 : contenu

Deuxième version de la feuille de route. Tout le contenu d'histoire vit dans un nouveau fichier tenu à la main, [`src/data/story.json`](src/data/story.json), que le pipeline d'assets n'écrit jamais.

- **25 quêtes en chaînes** (5 du pipeline + 20 nouvelles, 4 par personnage). Quand une quête est finie, le personnage propose la suivante. Trois sortes : apporter un objet, porter un message à un autre personnage (sur une autre île), réparer des manèges.
- **Suivi des quêtes en images** : chaque ligne montre l'objet demandé ou le visage de l'ami à voir, et un compteur « 1/3 ». Un enfant qui ne lit pas peut suivre.
- **Petites phrases** : 8 répliques par personnage (40 en tout), choisies selon l'heure, la saison, la météo et le niveau d'amitié. Un personnage ne répète jamais deux fois de suite la même phrase.
- **Faune par île et par saison** : les 6 poissons et les 4 papillons existants sont répartis sur les quatre îles et changent avec les saisons (par exemple le vairon lune ne vient à la plage qu'en hiver). Aucun nouveau modèle.
- **Four** : l'atelier de la plage a maintenant un four. Les 10 pâtisseries qui n'avaient pas de recette en ont une.
- **Arrosoir** : arroser un potager fait repousser tout de suite ce qui y a été déterré.
- **Manèges** : une fois réparés, on monte dessus. Grande roue, carrousel, tourniquet et montgolfière emmènent le joueur ; le stand offre une petite surprise par jour. Sauter fait descendre.
- Limite connue : les manèges sont de petits décors, le tour reste symbolique (le personnage tourne autour ou au-dessus). De vraies nacelles demandent de nouveaux modèles.

## 0.17.0 : réponse aux gestes et confort

Première des trois versions de la feuille de route de [`docs/GAME_AUDIT.md`](docs/GAME_AUDIT.md) (0.17, 0.18, 0.19).

- **Ombres rondes** sous le joueur, les personnages et le ballon : un disque doux qui suit la pente et rétrécit pendant un saut. Toutes les ombres tiennent en un seul appel de rendu.
- **Gestes** : le personnage se penche pour ramasser, lève le bras pour un coup d'outil (pelle, hache, filet, canne) et saute de joie pour un poisson, une quête ou un manège réparé. Il s'écrase un peu à l'atterrissage et s'étire au saut. Ces gestes sont calculés par le code (`src/game/player/actionPose.ts`), en attendant de vrais clips.
- **Personnages vivants** : ils font signe de la main quand on s'approche et sautent de joie quand l'amitié monte.
- **Toucher pour marcher** : un appui court sur le décor y envoie le personnage (anneau au sol) ; un appui sur un objet, un personnage ou un atelier y va et l'utilise. Le joystick reprend la main dès qu'on le touche.
- **Caméra automatique** (tactile) : après une seconde sans la toucher, la vue se replace derrière la marche.
- **Ballon** : un ballon de plage rayé attend près du départ de chaque île. On le pousse en marchant ou en courant dedans, il rebondit, roule dans les pentes et flotte.
- **Réglages** : caméra automatique, toucher pour marcher, mode gaucher (boutons à gauche, joystick à droite), grands boutons (+25 %).
- Non fait dans cette version : brouillard de distance et ombres portées du soleil (à mesurer d'abord sur de vrais téléphones). L'anticrénelage était déjà actif.

## 0.14.3 : animation « dive » dans les modèles

- **Clip `dive`** ajouté aux 12 personnages (les 6 tenues du joueur et les rigs chibi) par une nouvelle étape du pipeline : `tools/assets/dive.ts` (`npm run assets:dive`, incluse dans `assets:build`). C'est une brasse plus souple :
  - 49 poses par cycle de 1,6 s, sur une courbe lissée qui boucle sans à-coup ;
  - les bras tournent sur eux-mêmes pendant la traction ;
  - les jambes dépassent la position jointe avant de se poser ;
  - la tête se relève pendant la traction.
- Le jeu joue ce clip, à un rythme qui suit la vitesse. Le code ne fait plus qu'incliner le corps (selon la montée ou la descente). Le mouvement calculé de la 0.14.2 reste en secours pour un modèle sans clip.
- La validation des assets exige maintenant le clip `dive` sur les personnages.

## 0.14.2 : brasse sous l'eau

- **Plongée** : sous l'eau, le personnage ne « marche » plus. Il s'allonge (corps penché de 72°, la tête un peu relevée pour qu'on voie son visage) et nage la brasse : les bras partent devant, s'écartent, reviennent sous la poitrine, et les jambes font le mouvement de grenouille. Le corps s'incline quand on descend ou remonte. Le rythme suit la vitesse, plus calme quand on reste sur place. Les personnages n'ont pas d'animation de plongée : le mouvement est calculé dans `src/game/player/swimPose.ts` (angle réglable avec `DIVE_PITCH`). En surface, la nage ne change pas.

## 0.14.1 : palmiers et joystick

- **Plage** : bien plus de palmiers sur le sable (29 sur l'île au lieu de 4), en bosquets le long du rivage, de tailles variées (de 0,55 à 1,6 fois la taille normale). Réglage : `engine.json > vegetation.zones.beach` (règle « sand »).
- **Joystick tactile** : les deux cercles sont dessinés en CSS (anneau givré et pastille nacrée) au lieu d'images étirées. Ils restent nets sur tous les écrans.

## 0.14.0 : voix audibles, parties multiples, réglages mobiles

- **Voix des personnages** : la musique et l'ambiance baissent à 20 % pendant qu'un personnage parle (`gameplay.json > voice.duck`), puis remontent en douceur. La voix du téléphone n'est plus couverte par la musique.
- **Mes parties** : jusqu'à 6 parties enregistrées dans l'app (Capacitor Preferences, aucun fichier qui sort de l'appareil). Chaque carte montre une image de l'endroit où l'on s'est arrêté, l'île, le jour, la saison et la date. Au lancement, s'il y a au moins 2 parties, l'écran « Choisis une partie » s'affiche ; on y revient par Réglages → Parties → « Mes parties ». « Nouvelle partie » crée une partie de plus, sans effacer les autres. Effacer une partie passe par le contrôle parental. La sauvegarde d'avant la 0.14 devient « Partie 1 », sans rien perdre.
- **Export et import de fichiers retirés**, avec les plugins Filesystem et Share : la sauvegarde reste dans l'app.
- **Boutons fermer ronds** dans tous les panneaux (sac, fabrication, cuisine, album, boutique, vestiaire, voyage, manèges, réglages), dans le style des boutons ronds du jeu.
- **Réglages au format mobile** : plein écran sur téléphone, cartes groupées (Jeu, Son, Parties, Image, Commandes), choix segmentés, interrupteurs, grands curseurs, lignes d'au moins 52 px. Les touches du clavier ne s'affichent qu'avec une souris.
- **Âge** : fiches des stores pour les enfants dès 3 ans (tranche « 5 ans et moins » chez Apple et Google, classification Apple 4+, PEGI 3).

## 0.13.0 : préparation des stores (étape 10, première partie)

- **Dossier de soumission** (`docs/STORE_SUBMISSION.md`) : réponses pour la catégorie Kids d'Apple, la politique Familles de Google, App Privacy, Data safety, les classifications d'âge et les notes pour la revue Apple. Les décisions D6 à D8 sont à prendre.
- **Textes des fiches** en français et en anglais (`docs/store-listing.md`), avec les longueurs vérifiées automatiquement.
- **Captures des stores** générées par `npm run store:screenshots` : Google Play 1920×1080, iPhone 2622×1206 et 2868×1320, iPad 2752×2064, en français et en anglais. S'y ajoute l'image de présentation Google Play 1024×500 (`python3 scripts/feature-graphic.py`).
- **iOS** :
  - `PrivacyInfo.xcprivacy` : pas de suivi, historique d'achats seulement, UserDefaults avec le motif CA92.1 ;
  - déclaration de chiffrement (exemptée) ;
  - plein écran sur iPad ;
  - arm64 et Metal ;
  - langues française et anglaise ;
  - versions alignées sur Android.
- **Android** : la permission AD_ID est retirée explicitement (politique Familles).
- **`npm run release:check`**, aussi lancé en CI : versions, permissions, absence d'AD_ID, API cible 36, privacy manifest, absence de SDK de pub ou d'analytics, traductions complètes, textes des fiches.
- **Rapport technique** (Réglages → Parties, derrière le contrôle parental) : images par seconde, temps de calcul par image, saccades, palier de qualité, appareil. Il se copie pour être envoyé, sans aucun envoi réseau. La checklist appareils et ses objectifs sont dans `docs/DEVICE_CHECKLIST.md`.
- **Correction sur téléphone** : « Exporter la sauvegarde » ne faisait rien dans l'app, car les WebViews ne savent pas télécharger un fichier. L'export ouvre maintenant la feuille de partage du système (Fichiers, Drive, e-mail).

## 0.12.0 : la vie des îles (routines, visiteurs, saisons)

- **Les habitants se promènent** : le jour, chacun fait de petites balades autour de son coin, avec des pauses. La nuit, il rentre à son coin. Il s'arrête et se tourne vers l'enfant qui approche, pour qu'on puisse toujours lui parler.
- **Visiteurs de la cabane** : quand la cabane a au moins 3 meubles, un ami (au moins 1 cœur) vient la voir entre 9 h et 18 h.
  - Le choix dépend des couleurs des meubles et de l'amitié. C'est le même visiteur toute la journée.
  - Il attend devant la porte, on peut lui parler, et un petit mot dit qui est venu.
  - En mode décoration, il est dans la cabane et regarde les meubles.
- **Saisons** : printemps, été, automne et hiver durent chacune 3 jours de jeu. Elles se calculent à partir du jour sauvegardé.
  - L'herbe et les plantes changent de teinte.
  - La météo change : plus de soleil en été, plus de pluie à l'automne.
  - Des pétales, des feuilles ou des flocons tombent, et la pluie devient de la neige en hiver.
  - Un petit mot annonce chaque nouvelle saison.

![Automne](release/apercu-automne.png)
![Hiver](release/apercu-hiver.png)

## 0.11.0 : jeu gratuit, boutique d'accessoires, confort et accessibilité

- **Tout le jeu est gratuit** : toutes les îles et tous les habitants sont ouverts. L'achat du jeu complet et tous les verrous d'île ont été retirés.
- **Boutique d'accessoires uniquement** : un pack, « Collection Étoile » (`pack_star`, prix cible 1,99 €), avec six accessoires. La boutique reste derrière le contrôle parental, avec la restauration, Ask to Buy et les remboursements.
- **Accessoires dans la garde-robe** (onglet Accessoires) :
  - trois emplacements : tête, corps, pieds ;
  - huit teintures ;
  - les chaussons vont sur les deux pieds ;
  - tout est sauvegardé (sauvegarde v4) ;
  - un accessoire du pack porte un cadenas et ouvre la boutique.
- **Cycle de vie** : en arrière-plan, le jeu sauvegarde, met le rendu et le son en pause, puis reprend au retour.
- **Plafond à 30 images/s** (réglage) pour économiser la batterie.
- **Aide aux couleurs** : protanopie, deutéranopie, tritanopie (filtre plein écran, sans coût quand il est coupé).
- **Bus « ambiance »** avec son propre volume. La musique de nuit arrive en fondu au crépuscule et n'est décodée qu'à ce moment-là. Le chant des grillons monte la nuit et la pluie suit la météo.
- **Échap** ferme aussi la boutique et la carte de voyage.

![Boutique d'accessoires](release/apercu-boutique.png)
![Accessoires](release/apercu-accessoires.png)
![Aide aux couleurs](release/apercu-aide-couleurs.png)

## 0.10.0 : démo, boutique et contrôle parental

> Remplacé en 0.11.0 : la démo, le jeu complet et les verrous d'île ont été retirés.

- **Démo gratuite** : la plage et LayJou. La forêt, la montagne, le parc et leurs habitants font partie du **jeu complet** (achat unique, sans pub ni monnaie virtuelle).
- **Boutique** (bouton cadeau en haut) :
  - onglets Jeu complet / Packs / Cosmétiques ;
  - prix localisé venant du store, jamais écrit en dur ;
  - états « Possédé » et « En attente » ;
  - « Restaurer mes achats » ;
  - mention du droit de rétractation et lien de confidentialité.
- **Contrôle parental** avant tout achat, toute restauration, le lien externe et l'export, l'import ou l'effacement de la sauvegarde. C'est une multiplication écrite en lettres (« Combien font sept fois huit ? »), avec 30 s d'attente après trois erreurs.
- **Verrous doux** :
  - cadenas sur la carte de voyage ;
  - arrêt au milieu du pont avec un petit mot ;
  - retour à la plage si une île n'est plus possédée (remboursement), sans toucher à la progression ;
  - le chargeur refuse une île verrouillée.
- **Achats** : RevenueCat (StoreKit et Play Billing), sans compte, sans diagnostics ni identifiant d'appareil. Le cache local est signé pour jouer hors ligne. Les achats en attente, les remboursements et la restauration sont gérés.
- **L'APK de test utilise la boutique de test** (`VITE_STORE=mock`, bandeau rose « Boutique de test ») : on peut tout essayer sans payer.
- **Le web n'est plus publié** : plus de service worker ni de déploiement sur layjou.com. Le build web sert au développement et aux tests.

![Boutique](release/apercu-boutique.png)
![Contrôle parental](release/apercu-controle-parental.png)

## 0.9.5 : la cabane de Layjou

Cette version réunit les changements de Codex (écran de lancement illustré, repères des îles lointaines, logo, objets ramassés retirés du monde) et ceux de Claude (cabane, parcelles, barre d'outils).

### Ce qui marche
- **Bug corrigé : impossible de décorer la cabane sur téléphone.** Deux causes :
  - Un tapotement rapide sur une bulle (main, outil, saut) était perdu quand l'appui et le relâchement tombaient entre deux images. On n'entrait donc pas dans la cabane. Les bulles enregistrent maintenant chaque appui (`InputManager.press`).
  - Pendant la déco, les commandes tactiles réapparaissaient à chaque image et captaient les tapotements destinés au sol. Elles restent maintenant cachées jusqu'à « Terminé ».
  - Poser, tourner, changer la couleur, déplacer et ranger un meuble marchent au doigt comme à la souris.
- **Cabane plus grande** : 6 × 6 m au lieu de 4 × 4 m (cabane `layjou-home` dans `cabins.json`). Elle a trois fenêtres, la porte au milieu de la façade et la cheminée sur le toit. Les meubles d'une ancienne sauvegarde sont gardés.
- **Toit réparé** : l'ancien toit était fait de 4 pans inclinés côte à côte (des dents de scie avec des fentes). C'est maintenant un vrai toit à deux pentes, avec débord et pignons, aux couleurs des autres pièces de la cabane (`buildGableRoof` dans `cabin.ts`, réglages dans `gameplay.json > home.roof`). Il se cache comme avant en mode déco.
- **Cabane déplacée** de 7 m vers la gauche (vers le rivage, vu depuis le départ) : elle ne cache plus la vue au départ, et le banc de la plage n'est plus coincé dedans.
- La vue de déco vise un peu plus bas, pour que tout le sol de la cabane reste au-dessus de la barre des meubles.

### Critères d'acceptation
- Sur téléphone : un tapotement rapide sur la bulle main devant la porte ouvre la déco. On pose un meuble, on le tourne, on le déplace et on le range au doigt.
- La cabane a un toit à deux pentes propre, sans fente ni marche.
- La cabane fait 6 × 6 m et se trouve à gauche du point de départ, sans objet de la plage à l'intérieur.

### Comment tester
- `npm run e2e` : 28 scénarios. Nouveau dans `home.spec`, « on a phone » : tapotement rapide, déco au doigt (poser, tourner, déplacer).
- En jeu sur téléphone : marcher jusqu'à la porte de la cabane, toucher la bulle main, choisir un meuble, toucher le sol.

## 0.9.3 : pêche débloquée, parcelles de légumes, barre d'outils

### Ce qui marche
- **Bug corrigé : la pêche bloquait le jeu.** Dès qu'un poisson mordait (le « ! » au-dessus du personnage), plus rien ne répondait.
  - Cause : seule la plage a des poissons dans les données. Sur les autres îles, la canne tirait un poisson dans une liste vide, ce qui faisait planter la boucle de jeu.
  - Correctif : là où l'île n'a pas de poissons à elle, la canne pêche parmi toutes les espèces. Lancer dans une liste vide est refusé.
  - Filet de sécurité : une erreur dans une image n'arrête plus la boucle de jeu. La ligne de pêche est alors fermée proprement.
- **Parcelles de légumes** (`src/game/interaction/gardens.ts`, `src/game/world/gardenBeds.ts`, réglages dans `gameplay.json > gardens`) :
  - Chaque île a ses parcelles : 7 dans la forêt, 6 dans la montagne, 4 sur la plage et quelques-unes au parc. Elles sont placées toujours au même endroit, sur un sol sec et plat, à l'écart des maisons, des rochers, des ponts et des PNJ.
  - Chaque parcelle fait pousser un légume : carotte, navet, radis, betterave, igname, courge, poivron, poireau, oignon ou ail.
  - Aspect : un voile très léger sur le sol de l'île, qui garde sa couleur et son style, avec des sillons à peine marqués et de petites pousses de la couleur du légume. Toutes les parcelles d'une île tiennent en 1 draw call.
  - Devant une parcelle, l'invite indique le légume (« Creuser · Carotte »). La pelle y donne 1 ou 2 légumes : celui de la parcelle 85 % du temps, un autre sinon. Chaque coin de parcelle repousse au bout de 12 h de jeu.
  - Ailleurs, la pelle ne donne plus de légumes : sur le sable, on trouve des coquillages, des cailloux et des étoiles de mer.
- **Barre d'outils** : la liste des outils est tout en bas, et le texte d'aide au-dessus.
  - Sac et Album sont des boutons ronds, avec une icône, comme les boutons du haut : le Sac en rose indigo, l'Album en bleu ciel. Leur nom reste lu par les lecteurs d'écran.

### Critères d'acceptation
- La pêche ne bloque plus le jeu, sur aucune île : après la touche, le personnage bouge normalement.
- Dans la forêt et la montagne, on trouve au moins 5 parcelles. On les reconnaît à leurs pousses, et l'invite nomme le légume.
- La pelle dans une parcelle donne un légume, jamais un coquillage.
- En bas de l'écran : le texte d'aide, puis la liste des outils en dessous. Sac et Album sont des icônes rondes.
- Draw calls ≤ 150 : 71 sur la plage, 70 dans la forêt, 54 dans la montagne.

### Comment tester
- `npm test` : 136 tests unitaires, dont `tests/unit/gardens.test.ts` (nombre de parcelles par île, placement toujours identique, espacement, sol sec, légumes obtenus) et la pêche avec une liste de poissons vide.
- `npm run e2e` : 27 scénarios, dont « forest vegetable plot » dans `items.spec` (invite, pelle, légume reçu).
- En jeu : `?zone=forest`, prendre la pelle (outil 1), marcher sur les petites pousses et appuyer sur F.

## 0.9.2 : ciel peint, mer ronde, vestiaire de Layjou

### Ce qui marche
- **Ciel peint** (`src/game/world/skyDome.ts`, réglages dans `engine.json > sky`) : un seul draw call pour tout le ciel.
  - Le jour : dégradé lumineux, soleil avec halo, quelques nuages qui dérivent et s'éclairent du côté du soleil.
  - À l'aube et au crépuscule : l'horizon se réchauffe en orange et rose.
  - La nuit : bleu profond, étoiles qui scintillent, et un croissant de lune avec son halo, à l'opposé du soleil. La lune est assez basse pour qu'on la voie avec la caméra de jeu.
  - La couverture nuageuse suit la météo. Par temps de pluie, le ciel grisonne et les étoiles se cachent.
  - Les anciens nuages plats sont supprimés.
- **Mer ronde** : la mer est un disque de 300 m centré sur l'archipel, au lieu d'un carré.
  - Entre 110 et 285 m, elle se fond dans la couleur d'horizon du ciel : on ne voit ni bord ni pointe.
  - Cette couleur d'horizon sert aussi à la brume des îles lointaines et à la couleur de fond.
- **Bug corrigé** : le fond marin commun aux îles avait des hauteurs comptées deux fois, ce qui dressait un mur de sable jusqu'à 376 m autour de l'archipel (la bande brune en haut de l'écran). Il est maintenant à la bonne profondeur.
- **Barre du haut** :
  - Il ne reste que le nom de l'endroit, en police Marcellus, empaquetée avec le jeu, donc disponible hors ligne. L'heure et le mode de déplacement ne sont plus affichés ; le mode reste annoncé aux lecteurs d'écran.
  - Deux boutons ronds en icône : un cintre rose pour le vestiaire, un engrenage turquoise pour les réglages.
- **Vestiaire de Layjou** (`src/ui/wardrobeUi.ts`, données `player-skins.json`) : le personnage principal porte une des 6 tenues livrées, à la place de l'ancien modèle de base (la loutre).
  - Les 6 tenues : Fraise des bois (par défaut), Couronne solaire, Bonnet givré, Pixel minuit, DJ Corail, Courrier du lagon.
  - Changer de tenue se fait en direct : même position, même animation, l'outil reste en main.
  - La tenue est enregistrée : sauvegarde v3, avec migration depuis la v2.
- **PNJ** : Mélo s'appelle maintenant **LayJou**, avec une voix d'enfant (la plus aiguë des cinq PNJ).

### Critères d'acceptation
- Aucun bord carré à l'horizon : la mer se termine en douceur dans le ciel, quelle que soit la direction.
- Ciel bleu et nuageux le jour, soleil visible, croissant de lune et étoiles la nuit.
- En haut de l'écran : seulement le nom du lieu, plus les boutons vestiaire et réglages.
- Le vestiaire affiche 6 tenues ; en choisir une change le personnage aussitôt, et le choix revient après un rechargement.
- La bulle de dialogue affiche « LayJou ».
- Draw calls ≤ 150 (le ciel en fait 1, et les anciens nuages en faisaient jusqu'à 9).

### Comment tester
- `npm test` : 131 tests unitaires, dont les couleurs du ciel, la lune et le fondu de la mer (`tests/unit/sky.test.ts`), et la migration de sauvegarde v3.
- `npm run e2e` : 26 scénarios, dont deux nouveaux dans `smoke.spec` : le vestiaire (choix, outil en main, rechargement) et la mer ronde avec le ciel.
- En jeu : `?hour=18.5` pour le coucher de soleil, `?hour=22.5` pour la lune.

## 0.9.1 : outil en main, voix des PNJ, boutons

### Ce qui marche
- **Outil porté** (`src/game/player/heldTool.ts`) : l'outil équipé apparaît dans la main droite et suit l'animation du bras.
  - Les rigs de la pipeline sont rigides, sans os de main. L'outil s'accroche donc au bas du bras droit.
  - Taille, point de prise et inclinaison de chaque outil sont réglés dans `engine.json > player.heldTools`.
  - L'outil est rangé pendant la nage, la plongée et l'escalade.
  - Les modèles sont mis en cache : changer d'outil ne coûte rien.
- **Voix des PNJ** (`src/core/voice.ts`) : le texte des dialogues est lu par le moteur de synthèse vocale de la plateforme.
  - Web Speech dans le navigateur ; synthèse native sur Android et iOS via `@capacitor-community/text-to-speech`.
  - Chaque PNJ reçoit une voix différente parmi celles installées dans la langue du jeu. Les voix de femmes passent en premier, puis les voix locales (elles marchent hors ligne). Une voix d'homme n'est utilisée que s'il n'existe aucune autre voix.
  - Chaque PNJ a aussi sa hauteur et son débit (`gameplay.json > voice.profiles`) : aigus et un peu lents, pour un ton doux d'enfant. Les PNJ restent ainsi distincts même avec une seule voix installée.
  - La lecture s'arrête quand on ferme le dialogue. Réglage **Lire les dialogues à voix haute**, activé par défaut (réglages v4, migration depuis v3).
- **Boutons** : le bouton tactile « Sauter » est anthracite ; le bouton des réglages n'est plus qu'une icône d'engrenage (le nom reste lu par les lecteurs d'écran).

### Critères d'acceptation
- Choisir un outil dans la barre le montre aussitôt dans la main ; il disparaît dans l'eau et revient sur la terre.
- Parler à LayJou, Sivelle, Nuvin, Orlune ou Pibou lit la réplique avec une voix propre à chacun.
- Fermer le dialogue coupe la voix. Décocher le réglage rend les dialogues muets.
- Les draw calls restent ≤ 150 (un outil en main = 1 à 3 draw calls de plus).

### Comment tester
- `npm test` : 126 tests unitaires, dont l'attribution des voix (`tests/unit/voice.test.ts`).
- `npm run e2e` : 24 scénarios. `items.spec` vérifie l'outil en main, `npcs.spec` la voix de LayJou, `smoke.spec` le bouton engrenage.
- Sur téléphone : installer l'APK, équiper chaque outil, parler aux cinq PNJ.

## Étape 9 : optimisation mobile, PWA, builds et publication

![Icône de l'application](release/icone.png)

### Ce qui marche
- **Qualité graphique** (réglage « Qualité graphique ») : Automatique, Économe, Équilibrée ou Belle. Les préréglages sont dans `engine.json > render.quality` : définition maximale, rayon de la végétation, arbres des îles lointaines, nombre de bancs de poissons.
  - En mode Automatique, le niveau est choisi d'après l'appareil (mémoire, cœurs, écran tactile).
  - La **résolution est adaptative** : si le jeu passe sous 30 i/s pendant 3 s, la définition baisse par paliers de 0,25, jusqu'à 0,6 au minimum. Elle remonte après 12 s confortables.
- **Arrière-plan** : quand l'app passe en arrière-plan, le son se coupe. Le rendu s'arrête déjà de lui-même. La partie est sauvegardée.
- ~~PWA~~ : retirée en 0.10.0. Le jeu sort uniquement sur iOS et Android ; le build web ne sert qu'au développement et aux tests.
  - Le cache du code et celui des assets ont chacun leur version : une mise à jour du code ne fait pas retélécharger les 15 Mo d'assets.
- **Icône et écrans de démarrage** générés pour le web, Android (icône adaptative turquoise) et iOS.
- **Android release** signée par `android/keystore.properties`, que git ignore. `npm run android:release` produit l'AAB pour le Play Store et l'APK de release. La signature a été vérifiée avec `apksigner`.
- **iOS** : projet Xcode généré (`ios/`, Swift Package Manager, paysage uniquement). Il reste à l'ouvrir sur un Mac (voir `docs/DEPLOY.md`).
- **CI et déploiement** : le workflow `.github/workflows/layjou-world.yml` lance types, tests unitaires, build et e2e, puis construit l'APK et l'AAB. Il déploie aussi sur layjou.com à la demande, en rsync par SSH. Les règles de cache Apache sont dans `public/.htaccess`.

### Critères d'acceptation
- Le jeu se relance **sans réseau** après une première visite (e2e, mode hors ligne de Chromium).
- Le manifeste et toutes ses icônes sont servis, dont une icône « maskable » (e2e).
- La qualité choisie s'applique tout de suite et reste après un rechargement (e2e). Les anciens réglages v1 et v2 migrent vers v3 (test unitaire).
- La résolution adaptative baisse quand c'est lent, remonte quand c'est fluide, sans osciller autour de la cible, et respecte le plancher et le plafond (tests unitaires).
- L'AAB et l'APK de release se construisent et sont signés quand une clé est fournie.

### Comment tester
```bash
npm test
```

```bash
npm run build && npm run test:e2e
```


### Métriques

| Mesure | Valeur |
| --- | --- |
| JS principal | 439 ko (126 ko gzip) |
| Babylon | 3,0 Mo (700 ko gzip) |
| Assets | 15 Mo, chargés zone par zone |
| APK debug | 17,9 Mo |
| APK release | 16,7 Mo |
| AAB | 16,1 Mo |
| Draw calls (plage, plongée sur le récif) | 69 à 106, pour un budget de 150 |
| Tests | 120 unitaires, 24 e2e |

## Étape 8+ (suite) : récifs, son sous-marin, flore alpine, boutons groupés

| Récif | Plage | Forêt |
| --- | --- | --- |
| ![Récif](release/apercu-recif.png) | ![Coquillages](release/apercu-plage-coquillages.png) | ![Forêt](release/apercu-foret.png) |

- **Boutons tactiles regroupés** en un seul bouquet sous le pouce. « Outil suivant » est un badge accroché à la bulle outil, et l'outil vide montre une petite pelle.
- **Flore générée en code** (`flora.ts`) : algues avec flotteurs, herbiers, coraux en branches, éventails et coraux cerveaux, herbe alpine et fleurs (edelweiss, gentianes).
  - Les plantes ondulent avec le courant sous l'eau, avec le vent sur terre.
  - Elles sont instanciées : un draw call par espèce.
  - Les coraux varient de teinte d'un individu à l'autre.
  - Les plantes sous-marines poussent sur le fond marin autour de l'île (règles `depth` et `channel: "any"`).
- **Son sous-marin** synthétisé : grondement qui respire, nappe grave, bulles aléatoires. Sous l'eau, tous les autres sons sont étouffés (filtre passe-bas) et l'ambiance de la zone baisse.
- **Poissons au comportement aléatoire** : pauses, croisière, accélérations, virages brusques, changements de profondeur, et chaque poisson s'écarte un peu de son banc (`underwater.wander`).
- **Mer d'une couleur uniforme** : la pipeline lisait l'écume dans l'atlas de la zone via les UV du plan d'eau, ce qui imprimait des taches. Le shader est corrigé par un patch dans `pipelineAdapt.ts`.
- **Forêt plus dense** (2,5 fois plus d'arbres) avec au moins 3,6 m entre deux troncs. Plus de palmiers, et des coquillages et étoiles de mer sur le sable et au bord de l'eau.

## Étape 8+ : archipel, ponts, sols réalistes, poissons, commandes tactiles

![L'archipel vu du ciel : quatre îles reliées par des ponts de corde](release/apercu-archipel.png)

| Plongée et bancs de poissons | Commandes tactiles |
| --- | --- |
| ![Plongée](release/apercu-plongee.png) | ![Bulles tactiles](release/apercu-tactile.png) |

### Ce qui marche
- **Archipel** : les 4 biomes sont des îles sur une grille (`engine.json > world`, espacement 80 m). Les îles voisines sont reliées par un pont de corde généré (`bridge.ts`) : planches de 3 tons, poteaux plantés jusqu'au fond, cordes qui pendent, fanions colorés. Tout le pont = 1 draw call.
- Le pont est planifié à l'identique depuis les deux îles (traversée la plus courte entre les rivages). Passer le milieu du chenal, à pied sur le pont ou à la nage, emmène sur l'île voisine au même endroit.
- Les autres îles sont visibles à l'horizon (relief et arbres en versions allégées), et un fond marin relie les îles.
- **Sols** : grandes taches chaudes et fraîches, grain fin, falaises en strates, plaques de neige sur la montagne, eau qui verdit avec la profondeur, reflets de lumière animés au fond, brume au loin. Les couleurs de chaque biome sont dans `terrain.realism` et `zoneChannels`.
- **Végétation** : les plantes poussent en bosquets et en clairières (bruit de grappes), avec des contraintes de pente et d'altitude, et des nénuphars qui flottent.
- **Sous l'eau** : teinte turquoise, rayons de lumière, surface vue d'en dessous, bulles. Des bancs de poissons apparaissent autour du joueur. Il y a 6 espèces issues de `fish.json`, à leur taille réelle multipliée par `sizeScale`. Les petits nagent en banc, les gros (plus de 25 cm) seuls, et tous fuient quand on s'approche.
- **Commandes tactiles** : des « bulles » rondes comme des bonbons, en arc sous le pouce droit, avec des icônes au lieu du texte.
  - Bulle jaune : saut. Elle devient une feuille de planeur en l'air quand le planeur est obtenu.
  - Bulle verte : action. Elle montre ce qu'elle va faire (main, bulle de dialogue, outil, panneau, clé…) et pulse quand quelque chose est à portée.
  - Bulle rose : outil, avec l'icône de l'outil équipé.
  - Petite bulle violette : outil suivant.
  - Goutte turquoise : plonger. Elle n'apparaît que dans l'eau.
  - Les bulles s'enfoncent quand on appuie et font vibrer le téléphone. Elles respectent les zones sûres et les réglages d'animation réduite.

### Critères d'acceptation
- Les 4 zones sont reliées entre elles. Un test vérifie que les liens forment un seul archipel et que chaque lien relie deux îles côte à côte.
- On traverse le pont plage → parc à pied et on arrive dans le parc au même endroit du pont (e2e).
- En plongée, au moins 8 poissons d'au moins 2 espèces sont visibles (e2e). Ils n'apparaissent pas hors de l'eau.
- Les boutons tactiles font au moins 44 px, la goutte n'apparaît que dans l'eau, et l'icône d'outil suit l'outil équipé (e2e).
- Aucune valeur de jeu codée en dur : la grille, les ponts, le réalisme des sols, les poissons et les grappes de végétation sont dans `engine.json` et `gameplay.json`.

### Comment tester
- Sur ordinateur, marcher vers l'est depuis la cabane jusqu'au pont, puis le traverser : on arrive au parc.
- Plonger avec `C` dans l'eau profonde.
- Sur téléphone (ou en mode appareil mobile de Chrome), vérifier que les bulles changent selon le contexte.

```bash
npm test
```

```bash
npm run build && npx playwright test --trace off tests/e2e/archipelago.spec.ts
```

### Métriques (Chromium logiciel, plage)

| Situation | Draw calls |
| --- | --- |
| Plage avec les 3 îles à l'horizon | environ 88 à 100 |
| Forêt, montagne ou parc | environ 47 à 62 |
| En plongée avec 22 poissons | environ 100 |

Le budget de 150 draw calls est respecté partout.

Tests : 113 tests unitaires et 21 tests e2e.

## Étape 8 : sauvegarde, biomes, puzzle du parc

![Le parc avec la grande roue réparée](release/apercu-parc.png)

| Forêt | Montagne | Réparer un manège |
| --- | --- | --- |
| ![Forêt](release/apercu-foret.png) | ![Montagne](release/apercu-montagne.png) | ![Manège](release/apercu-manege.png) |

### Ce qui marche

- **Sauvegarde versionnée** (`src/core/save.ts`) : zone, position, heure et jour, inventaire, repousses, amitié, quêtes, album, cabane et puzzles. Elle est écrite dans Capacitor Preferences (SharedPreferences ou UserDefaults sur mobile, localStorage sur le web).
  - **Quand elle est écrite** : 2 s après chaque événement de progression, toutes les 30 s, et quand l'appli passe en arrière-plan (tout est dans `gameplay.json > save`).
  - **Copie de secours** : la sauvegarde précédente est gardée. Si la dernière est illisible, le jeu repart de la précédente.
  - **Migrations** : `MIGRATIONS[n]` fait passer une sauvegarde de la version n à n + 1, puis zod la valide. La v1 → v2 ajoute les puzzles ; elle est testée de bout en bout.
  - **Données retirées** : les objets, quêtes, meubles et zones qui n'existent plus dans les données sont retirés au chargement, sans planter.
- **Réglages > Partie** : Exporter (fichier JSON), Importer (le fichier est validé et migré, et refusé s'il est invalide), Nouvelle partie (il faut toucher deux fois pour confirmer, pensé pour les 4 ans et plus).
- **Quatre biomes** : Plage, Forêt, Montagne, Parc. On voyage depuis le panneau de sentier : celui de la plage existe déjà, et il est posé dans les autres zones (`gameplay.json > travel`). Sivelle et Orlune sont dans la forêt, Nuvin dans la montagne, Pibou au parc, chacun avec sa rencontre.
  - **Changer de zone** : le jeu sauvegarde puis recharge la page sur la nouvelle zone. Toute la mémoire GPU de l'ancienne zone est libérée d'un coup, ce qui est le plus sûr sur mobile. Dans une zone, la végétation reste chargée par morceaux.
  - **L'autre option**, non retenue : décharger la scène et en reconstruire une sans recharger la page. Ce serait plus rapide d'environ 0,5 s, mais une fuite de mémoire est plus probable.
- **Végétation et sol par biome** : arbres, buissons, fleurs et champignons en forêt, rochers et herbe en montagne, fleurs au parc (`engine.json > vegetation`). Chaque biome a ses propres couleurs de sol (`terrain.zoneChannels`) : forêt verte, prairie alpine.
- **Puzzle du parc** : les 7 manèges en ruine (`park-restoration.json`) se réparent avec des objets (`gameplay.json > park`, provisoire). Le panneau montre ce qu'il faut et ce qu'on a déjà. Une fois réparé, le manège prend son modèle restauré, joue son son, et le reste après une sauvegarde. Quand les 7 sont réparés, on reçoit un cadeau.
- **Correctif** : les props sont maintenant rangés par index. Avant, le chargement en parallèle pouvait associer un objet ramassable au mauvais modèle.

### Critères d'acceptation

- Recharger la page (ou rouvrir l'appli) remet le joueur au même endroit, avec le même sac, les mêmes quêtes, le même album et la même cabane.
- Une sauvegarde v1 se charge, est migrée en v2, puis réécrite en v2.
- Un fichier importé invalide ne touche pas à la sauvegarde.
- Chaque biome reste sous 50 draw calls (≈ 41 en forêt, 23 en montagne, 29 à 38 au parc).

### Comment tester

1. `npm test` : 102 tests unitaires, dont 8 pour la sauvegarde (`save.test.ts` : migration, aller-retour, rejets, nettoyage, copie de secours, stockage indisponible).
2. `npm run build && npm run test:e2e` : 18 scénarios, dont `progress.spec.ts` (rechargement, migration v1, import refusé, voyage vers le parc, réparation de la grande roue qui reste réparée, nouvelle partie).
3. Dans le jeu : aller au panneau de sentier près du départ, « Voyager », puis « Parc ». Approcher un manège en ruine. Pour aller directement à une zone (outil de dev) : `?zone=forest`.

### Métriques

| Zone | Draw calls | Végétation (instances / draw calls) | Chargement (swiftshader) |
| --- | --- | --- | --- |
| Plage | ≈ 67 | 283 / 4 | non mesuré ici |
| Forêt | ≈ 41 | 117 / 18 | ≈ 0,5 s |
| Montagne | ≈ 23 | 169 / 6 | ≈ 0,4 s |
| Parc | ≈ 29–38 | 48 / 10 | ≈ 0,4 s |

## Étape 7 : la cabane et la décoration

![Décoration de la cabane](release/apercu-cabane.png)

### Ce qui marche

- **Cabane** (`src/game/home/cabin.ts`) : la cabane `cloud-lodge` est posée sur la plage (`gameplay.json > home`, position provisoire `[-5, 0]`), avec collision. La porte, en haut des marches, est une cible « Entrer ».
- **Mode décoration** (`src/ui/decorUi.ts`) : vue « maison de poupée » vue de dessus ; le toit, la cheminée et les murs de façade sont masqués. Le HUD de jeu disparaît.
- **Placer, déplacer, tourner, changer de couleur, ranger** (`layout.ts`) : choisir un meuble dans le catalogue (`furniture.json`), toucher le sol. Grille de 0,5 m, pas de chevauchement, pas de sortie des murs ; si la case est prise, le meuble va à la place libre la plus proche. Clavier : R tourner, C couleur, flèches déplacer, Suppr ranger, Échap terminer.
- **Pas d'échec bloquant** : un emplacement impossible joue un petit son et ne fait rien d'autre.
- **Événements** : `home:enter`, `home:changed` (la sauvegarde de l'étape 8 s'y abonne).

### Critères d'acceptation

- Deux meubles ne se chevauchent jamais et restent dans la pièce, quelle que soit la rotation.
- Seuls les meubles et variantes de couleur de `furniture.json` sont proposés ; rien n'est inventé.
- Le mode décoration avec 7 meubles reste sous 50 draw calls (≈ 44 mesurés).
- Les clics de décoration ne capturent plus la souris (le pointer lock ne s'active que si les contrôles de jeu sont actifs).

### Comment tester

1. `npm test` : 94 tests unitaires, dont 5 pour l'étape 7 (`home.test.ts` : grille, collisions, rotation, place libre la plus proche).
2. `npm run build && npm run test:e2e` : 15 scénarios, dont `home.spec.ts` (entrer, poser une table, tourner, recolorer, déplacer, ranger, sortir).
3. Dans le jeu : aller à la cabane à gauche du départ, monter les marches, « Entrer ».

### Métriques

| Mesure | Valeur |
| --- | --- |
| Draw calls, plage de jour | ≈ 67 |
| Draw calls, décoration (7 meubles) | ≈ 44 |
| Tests unitaires / e2e | 94 / 15 |

Le test de pêche est maintenant stable : `__layjou.fishingSpeed(n)` accélère l'attente avant la touche (test uniquement), car le rendu logiciel de Playwright tourne à 1–2 FPS.

## Étape 6 : cuisine, pêche, collection

### Ce qui marche

- **Pêche** (`src/game/activities/fishing.ts`) : canne en main, face à l'eau profonde, « Outil » lance la ligne. Le bouchon frémit (`audio.nibble`, vibration), puis un grand « ! » apparaît : appuyer sur « Outil » ou « Action » à ce moment attrape le poisson. Trop tôt, il a peur ; trop tard, il s'échappe ; bouger rembobine. Les 6 poissons de la plage (`fish.json`) ont une taille tirée entre leur minimum et leur maximum.
- **Cuisine** (`cooking.ts`) : à l'atelier, les plats de la casserole lancent un mini-jeu en 3 étapes : appuyer sur « Remuer ! » (ou Espace / Entrée) quand le curseur est dans la zone verte. Le plat est toujours réussi (1 à 3 étoiles), jamais d'échec pour les 4 ans et plus.
- **Papillons et filet** (`bugs.ts`, `bugsSwarm.ts`) : apparition selon le biome et le moment de la journée (`bugs.json`), vol autour d'un point, capture au filet. Les 4 papillons vivent dans la forêt : le système est prêt et testé, il sera visible à l'étape 8.
- **Album** (`album.ts`) : poissons, papillons, plats ; silhouettes pour ce qui n'est pas encore trouvé, record de taille et meilleures étoiles. Bouton « Album » à côté du sac.

### Critères d'acceptation

- Un poisson n'est attrapé que pendant la touche ; il va dans le sac et dans l'album.
- Un plat cuisiné consomme les ingrédients, rejoint le sac, et l'album retient la meilleure note.
- Aucun poisson ni papillon inventé : seuls ceux de `fish.json` et `bugs.json`, filtrés par biome.

### Comment tester

1. `npm test` : 89 tests unitaires, dont 10 pour l'étape 6.
2. `npm run build && npm run test:e2e` : 14 scénarios, dont `activities.spec.ts` (pêche jusqu'à l'album, cuisine avec le mini-jeu).
3. Dans le jeu : prendre la canne, aller au bord de l'eau, « Outil », attendre le « ! ». Puis cuisiner à l'atelier avec un abricot et un navet.

## Étape 5 : PNJ, dialogues, amitié, quêtes

### Ce qui marche

- **Rencontre** : en approchant Mélo la première fois, le déclencheur `meet-melo` de la zone lance sa réplique (`dialogues/fr.json` ou `en.json`) et la quête « Première marée » (`events.json`, `quests.json`). Une rencontre ne se joue qu'une fois.
- **Dialogue** : portrait, nom, cœurs d'amitié, répliques et boutons de choix accessibles au clavier, à la souris et au toucher. Le PNJ se tourne vers le joueur. Sons `audio.<pnj>-blip`.
- **Quêtes de livraison** : suivi en haut à gauche (« Coquillage 2/3 »), qui passe au vert quand tout est réuni ; « Donner » échange les objets contre la récompense, de façon atomique.
- **Amitié** (`src/game/social/friendship.ts`) : 5 niveaux ; points en parlant (une fois par jour), en offrant un cadeau (préféré, aimé, neutre ; un par jour) et en terminant une quête. Gerbe de cœurs (`texture.heart`) et notification à chaque niveau.
- Sivelle, Nuvin, Orlune et Pibou ont leurs données (quêtes, répliques) mais vivent dans la forêt, la montagne et le parc, construits à l'étape 8.

### Critères d'acceptation

- La quête démarre à la rencontre, se termine avec 3 coquillages, rapporte une lanterne, et ne peut pas être refaite.
- Un cadeau préféré rapporte plus de points ; un 2e cadeau le même jour est refusé gentiment.
- Les textes suivent la langue choisie ; aucune réplique n'est inventée pour un PNJ (les répliques génériques sont signalées comme provisoires).

### Comment tester

1. `npm test` : 79 tests unitaires, dont 8 pour l'étape 5 (amitié, quêtes, conversation, cohérence rencontres / quêtes / répliques).
2. `npm run build && npm run test:e2e` : 12 scénarios, dont `npcs.spec.ts` (rencontre, quête, cadeau).
3. Dans le jeu : marcher vers Mélo, ramasser 3 coquillages (ou creuser), revenir lui parler avec E ou « Action ».

## Étape 4 : interactions, inventaire, outils, fabrication

### Ce qui marche

| Action | Clavier | Manette | Tactile |
| --- | --- | --- | --- |
| Interagir (ramasser, fabriquer, parler) | E ou Entrée | X | bouton « Action » |
| Utiliser l'outil en main | F | Y | bouton « Outil » |
| Outil suivant | R | LB | toucher un outil dans la barre |
| Ouvrir le sac | I ou B | Select | bouton « Sac » |

- **Ramassage** : les objets de la plage qui sont aussi des objets d'inventaire (coquillage, étoile de mer, seau, lanterne, caisse, galets) se ramassent ; ils réapparaissent après 24 h de jeu. L'invite affiche la touche du périphérique utilisé.
- **Inventaire** (`src/game/items/inventory.ts`) : 24 cases, piles de 30, outils et vêtements non empilables, opérations tout-ou-rien. Le sac affiche les icônes de la pipeline et permet de prendre un outil en main.
- **Outils** : la pelle creuse le sable (coquillages, galets, légumes), la hachette secoue les palmiers (fruits). Un même trou ou un même arbre ne redonne rien avant le délai. Le planeur feuille est maintenant un objet : sans lui, pas de vol plané. Filet, canne et arrosoir arrivent à l'étape 6.
- **Fabrication** (`crafting.ts`) : à l'atelier de la plage, la lanterne (établi) et les 10 plats (casserole). Les ingrédients manquants sont en rose ; le bouton se grise si le sac est plein.
- **Retours** : son (`audio.collect`, `audio.craft`, `audio.recipe-ready`…), petite gerbe de particules, notification avec icône, vibration légère.
- **Audio** (`src/core/audio.ts`) : Web Audio, ogg ou aac selon le navigateur, vagues en fond, pluie qui suit la météo, musique de la zone. Volumes musique et effets dans les réglages (réglages v2, migration depuis la v1 testée).
- Toutes les règles sont dans `src/data/gameplay.json` (provisoire, voir `MISSING_ASSETS.md`).

### Critères d'acceptation

- Ramasser un objet de la plage l'ajoute au sac, le fait disparaître et l'enlève des collisions.
- Creuser au même endroit deux fois de suite renvoie « Déjà fait ici ».
- Fabriquer une lanterne consomme 3 coquillages et 1 galet ; impossible s'il manque un ingrédient.
- Aucun identifiant inventé : un objet inconnu lève une erreur, et `gameplay.json` est vérifié contre `items.json`, `recipes.json`, les zones et le manifeste.
- Draw calls inchangés (≈ 32 de jour).

### Comment tester

1. `npm test` : 71 tests unitaires, dont 13 pour l'étape 4 (inventaire, fabrication, butin, réapparition, ciblage).
2. `npm run build && npm run test:e2e` : 11 scénarios, dont `items.spec.ts` (ramasser, creuser, secouer, fabriquer, sac).
3. Sur téléphone : marcher vers un coquillage, toucher « Action » ; choisir la pelle dans la barre puis « Outil » sur le sable ; entrer dans l'atelier pour fabriquer.

## Étape 3 : le monde de la Plage

### Ce qui marche

- **Sol** refait : sable clair à rides de vent, galets, herbe, sable mouillé et écume animée au bord de l'eau (`src/shaders/terrain.ts`, couleurs tirées de la palette).
- **PNJ** : les 5 nouveaux robots de l'archive remplacent les anciens modèles.
- **Jour et nuit** (`src/game/world/clock.ts`) : une journée dure 24 minutes réelles. Le soleil se déplace, la lumière baisse au crépuscule, la nuit est teintée de bleu. L'heure s'affiche dans le HUD.
- **Météo** (`src/game/world/weather.ts`) : beau temps, nuageux, pluie, tirés au hasard avec une graine fixe, pour 3 à 7 minutes, avec une transition douce. Nuages (effet `cloud` de la pipeline) et pluie (un seul système de particules qui suit la caméra).
- **Herbe au vent et palmiers** (`scatter.ts`, `vegetation.ts`) : placement déterministe selon la splat map, hors bâtiments, objets et points d'apparition. Rendu en *thin instances* : 283 plantes pour 4 draw calls, avec un tri par blocs de 16 m autour de la caméra. Le vent de la météo fait onduler l'herbe. Les palmiers bloquent le joueur.
- **Shaders de la pipeline** adaptés au chargement sans modifier `materials.js` (`src/shaders/pipelineAdapt.ts`).
- Paramètres de debug : `?hour=21&weather=rain&cam=yaw,pitch,distance`.

### Critères d'acceptation

- L'heure avance ; à 23 h, la scène est sombre et bleutée ; les événements `time:period` et `weather:changed` sont émis.
- La pluie démarre en douceur quand la météo passe à « pluie ».
- Plus de 100 plantes visibles pour au plus 12 draw calls de végétation ; moins de 150 draw calls au total (≈ 36 de jour, 45 sous la pluie).
- Même graine, même île (placements identiques à chaque lancement).

### Comment tester

1. `npm test` : 58 tests unitaires, dont 15 pour l'étape 3 (horloge, météo, placement, splat map, adaptation des shaders).
2. `npm run build && npm run test:e2e` : 8 scénarios, dont `world.spec.ts` (nuit, pluie, budget de draw calls). Capture dans `test-results/beach-night-rain.png`.
3. Dans le navigateur : `http://localhost:5173/?hour=18.5&weather=cloudy` pour voir le crépuscule.

### Métriques

| Métrique | Mesure | Cible |
| --- | --- | --- |
| Draw calls | 36 (jour), 45 (pluie) | ≤ 150 |
| Végétation | 283 instances, 4 draw calls | — |
| Particules de pluie | 900 au maximum, 1 draw call | — |
| Chargement de la Plage | ~360 ms (desktop) | < 3 s sur mobile |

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
