# LayJou Ball

Casse-briques roguelite (même genre que Punball) avec **Layjou**, le petit robot au cœur rose. Application **Flutter** pour Android et iOS.

Layjou vise, tire des volées de balles qui rebondissent sur les murs et les monstres, et doit éliminer chaque vague avant qu'elle n'atteigne la ligne rouge. À chaque niveau de partie, il choisit une compétence parmi trois.

| | |
|---|---|
| Identifiant | `com.layjou.ball` (Android et iOS) |
| Version | 1.0.0 |
| APK de démonstration | [`release/LayJouBall-1.0.0-demo.apk`](release/LayJouBall-1.0.0-demo.apk) |
| Sources (Android + iOS) | ce dossier, ou [`release/LayJouBall-sources.zip`](release/LayJouBall-sources.zip) |
| Langues | français, anglais (détection automatique) |

## Le jeu

- **Visée au doigt** avec trajectoire prévue (2 rebonds) ; bouton ⏩ pour accélérer les balles.
- **Grille de 7 × 9** : les monstres descendent d'une rangée par tour. S'ils franchissent la ligne, ils frappent Layjou.
- **6 familles de monstres** reprises de *Layjou Battle*, chacune avec un rôle :
  - Gloupy : basique ;
  - Pinz : bouclier de face, à toucher par les côtés ;
  - Bzzork et Tentakl : attaques à distance, signalées par un « ! » ;
  - Rokko et Drakito : grands (2 × 2) ;
  - monstres d'élite couronnés.
- **5 mondes × 10 niveaux** (Bonbon-Ville, Port Néon, Désert de Cristal, Lune Givrée, Cœur du Glitch). Il y a un mini-boss au niveau 5 et un boss au niveau 10 de chaque monde ; le boss final est **Anti-Jou**, le double maléfique de Layjou.
- **16 compétences roguelite** : multi-balle, éventail, feu, givre, éclair en chaîne, monstres explosifs, perce-blindage, trampoline, bulle d'amour, etc.
- **Objets sur la grille** : sac de pièces, cœur, +1 balle, caisse explosive.
- **Demi-tour de Layjou** : il se tourne de dos face aux monstres au début de la partie (vues de profil et de dos tirées de la planche), puis se retourne en fin de partie pour montrer son expression pendant quelques secondes avant le panneau de résultats.
- **Layjou réagit** : 8 expressions (joie, surprise, inquiétude, tristesse, fou rire…) remplacent son visage en jeu selon les événements.
- **Arène infinie** (ouverte après le niveau 5) avec record personnel.
- **Hangar** :
  - 7 skins ;
  - 7 accessoires dessinés (couronne, auréole, lunettes pixel…) avec bonus passifs légers ;
  - 8 balles, qui sont les « armes » de Layjou (Laser, Plasma, Foudre, Fusée…).
- **Labo** : 4 améliorations permanentes, plafonnées par le niveau du joueur.

## Ressources reprises de Layjou Battle

- **Monstres** : le dessin vectoriel procédural de `monsters.js` (branche `claude/layjou-battle-game-3y67of`) est porté en Dart dans `lib/game/monster_art.dart`, avec ses animations : respiration, clignement, paupières fâchées, attaque, étourdissement, yeux « touché ».
- **Données** : les 21 palettes de monstres, les 5 mondes et leurs boss, les décors et les noms d'objets.
- **Flow Engine** : l'algorithme de rétention, adapté au casse-briques.
- **Anti-Jou** : son sprite est généré à partir de Layjou, avec la palette maléfique de Battle.
- **Personnage** : les images viennent des illustrations fournies (planche + pose « coucou »). `tool/build_assets.py` détoure Layjou, produit les 7 skins par recoloration et découpe les 8 expressions.

## Monétisation

| Levier | Où | Détail |
|---|---|---|
| Vidéo récompensée AdMob | K.O. | continuer la partie (1 fois par partie) avec 60 % des PV et une onde de choc |
| | Choix de compétence | relancer les 3 compétences proposées |
| | Fin de niveau | doubler les pièces |
| | Boutique | +8 crédits, 5 fois par jour |
| | Hangar | débloquer le skin Cœur de Lave (5 vidéos), les Cornes et la Balle Givre |
| Crédits (achats intégrés) | Boutique | 5 packs consommables, de 80 à 6 000 crédits |
| | K.O. | continuer contre des crédits (25, puis 50, puis 100) |
| | Hangar | skins, accessoires et balles premium |
| Achats uniques | Boutique | *Pack de départ* (skin Galaxie, Balle Laser, crédits, pièces, sans pubs) et *Sans pubs* |
| Interstitiels | entre deux parties | rares : jamais avant 4 parties, 1 toutes les 3 au plus, jamais après 2 défaites d'affilée |

Le consentement RGPD est géré par le formulaire Google UMP (obligatoire pour AdMob en Europe). Le joueur peut revoir ses choix dans les réglages.

## L'algorithme de rétention (Flow Engine)

Fichier : [`lib/core/retention.dart`](lib/core/retention.dart).

1. **Difficulté dynamique** : un indice de maîtrise (−1 à +1) est mis à jour après chaque partie. Il module les PV, les dégâts et la densité des monstres pour viser des victoires serrées.
2. **Anti-frustration** :
   - clémence de −10 % par défaite sur un niveau, jusqu'à −30 % ;
   - premières parties plus douces ;
   - reprise facilitée après une absence ;
   - **rangées de répit** quand Layjou est en danger (nombre limité par partie).
3. **Courbe de tension dans chaque niveau** : vagues denses et respirations, puis montée vers le boss.
4. **Roguelite** : 3 compétences au choix à chaque niveau de partie. Au moins une est offensive, et les soins sont favorisés quand Layjou est blessé.
5. **Boucles de récompense** :
   - série de session (pièces jusqu'à ×1,5) ;
   - coffre de session toutes les 3 victoires ;
   - cadeau quotidien sur 7 jours ;
   - 3 missions par jour, avec un bonus ;
   - coffre gratuit toutes les 3 h ;
   - cadeau de retour après 2 jours d'absence.
6. **Prochain objectif** : l'accueil et l'écran de fin affichent le but le plus proche d'être atteint (amélioration, objet, mission, boss).
7. **Conseil adapté** après une défaite.

Ces mécaniques restent loyales : pas de faux compte à rebours et pas de difficulté gonflée pour pousser à l'achat.

`test/engine_test.dart` simule des parties complètes. Résultats :

- niveau 1 : gagné à chaque fois, même en visant au hasard ;
- niveaux 10 à 50 : environ 75 % de victoires pour un joueur « correct » équipé selon sa progression, souvent avec peu de PV restants et environ une reprise sur trois.

## À faire avant publication

| Quoi | Où |
|---|---|
| `app-ads.txt` | publier `store/app-ads.txt` à la racine du site déclaré comme site du développeur sur les stores |
| Produits intégrés | créer dans Play Console et App Store Connect les 7 produits de `Iap.products` (`lib/core/config.dart`) : 5 consommables, 2 non consommables |
| Signature Android | créer une clé, puis `android/key.properties` (voir ci-dessous) |
| Équipe de signature iOS | Xcode → Runner → *Signing & Capabilities* ; ajouter la capacité *In-App Purchase* |
| Public enfant | si le jeu vise les enfants : `AppConfig.childDirected = true` et programme Familles |
| Prix, récompenses, difficulté | `lib/core/config.dart` (`Economy`) et `lib/data/catalog.dart` |

**AdMob** : les identifiants réels de LayJou Ball sont configurés (compte `pub-6003645213510535`).

| | Identifiant |
|---|---|
| Application | `ca-app-pub-6003645213510535~2918642412` (Android `strings.xml`, iOS `Info.plist`) |
| Vidéo récompensée | `ca-app-pub-6003645213510535/9619782138` |
| Interstitiel | `ca-app-pub-6003645213510535/8833314079` |

Les mêmes identifiants servent sur Android et iOS. Si AdMob t'a créé une application iOS distincte, remplacer `GADApplicationIdentifier` et les blocs iOS dans `AdIds`.

Pour tester sans risque pour le compte, construire avec `--dart-define=TEST_ADS=true` : le jeu affiche alors les annonces de test de Google. Ne jamais cliquer sur ses propres vraies annonces.

## Construire

Prérequis : Flutter 3.50 ou plus récent, JDK 17 ou plus récent, SDK Android 36 ; pour iOS, un Mac avec Xcode 16 ou plus récent.

```bash
flutter pub get
flutter test                      # logique et simulations de parties
flutter run                       # sur un téléphone branché
```

**APK de démonstration** (achats simulés, pubs de test) :

```bash
flutter build apk --release --dart-define=SANDBOX_IAP=true --dart-define=TEST_ADS=true
```

**Production Android** (Play Store) :

```bash
keytool -genkey -v -keystore ~/layjou-ball.jks -keyalg RSA -keysize 2048 -validity 10000 -alias layjou
```

Écrire ensuite `android/key.properties` :

```
storeFile=/chemin/vers/layjou-ball.jks
storePassword=…
keyAlias=layjou
keyPassword=…
```

Puis construire l'AAB :

```bash
flutter build appbundle --release
```

**iOS** (sur un Mac) :

```bash
flutter build ipa --release
```

Ou bien ouvrir `ios/Runner.xcworkspace` dans Xcode, puis *Product → Archive*.

**Régénérer les images, sons et icônes** (Python 3 avec numpy, pillow et scipy) :

```bash
python3 tool/build_assets.py
```

```bash
python3 tool/build_sfx.py
```

```bash
python3 tool/build_icons.py
```

Options de développement (captures, tests ; désactivées par défaut) : `--dart-define=DEV_STAGE=n`, `DEV_PLAY=n`, `DEV_TAB=n`, `DEV_SHORT=true`.

## Organisation du code

```
lib/
  main.dart               démarrage (sauvegarde, sons, pubs, achats)
  core/                   config, sauvegarde, Flow Engine, AdMob, achats, sons, i18n
  data/catalog.dart       skins, accessoires, balles, labo, mondes, monstres, missions
  game/engine.dart        moteur : grille, physique des balles, tours, compétences
  game/monster_art.dart   monstres de Layjou Battle (dessin procédural)
  game/board_painter.dart rendu du plateau
  game/game_screen.dart   écran de jeu, HUD, choix de compétence, K.O., résultats
  ui/                     accueil, hangar, labo, boutique, mondes, dialogues, thème
tool/                     génération des images, des sons et des icônes
store/                    icône 512, bannière 1024 × 500, captures Play Store et App Store
```

## Limites connues

- L'APK n'a pas été testé sur un vrai téléphone (pas d'émulateur dans l'environnement de développement). Le jeu a été vérifié par les tests et par des captures de la version web.
- Le projet iOS n'a pas pu être compilé ici (pas de Mac).
- Les achats sont validés côté client uniquement (pas de serveur de vérification des reçus).
- Pas de musique : uniquement des effets sonores synthétisés.
- Sur iOS, la demande de suivi (ATT) n'est pas affichée : les annonces y sont donc non personnalisées.
