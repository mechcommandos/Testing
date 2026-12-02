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
| Signature Android | clé d'envoi Layjou des autres jeux, voir « Production Android » ci-dessous |
| Équipe de signature iOS | Xcode → Runner → *Signing & Capabilities* ; ajouter la capacité *In-App Purchase* |
| Public enfant | si le jeu vise les enfants : `AppConfig.childDirected = true` et programme Familles |
| Prix, récompenses, difficulté | `lib/core/config.dart` (`Economy`) et `lib/data/catalog.dart` |

**AdMob** : les identifiants réels de LayJou Ball sont configurés (compte `pub-6003645213510535`).

| | Android | iOS |
|---|---|---|
| Application | `ca-app-pub-6003645213510535~2918642412` (`strings.xml`) | `ca-app-pub-6003645213510535~2206169854` (`Info.plist`) |
| Vidéo récompensée | `ca-app-pub-6003645213510535/9619782138` | `ca-app-pub-6003645213510535/4992949442` |
| Interstitiel | `ca-app-pub-6003645213510535/8833314079` | `ca-app-pub-6003645213510535/2028533893` |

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

**Production Android** (Play Store) : App Bundle signé avec **la même clé d'envoi que les autres jeux Layjou** (`layjou-upload-key.jks`, alias `layjou-upload`, certificat `CN=Layjou`). La clé et ses mots de passe ne sont jamais dans ce dépôt.

Sur macOS ou Linux, depuis `layjou_ball/` :

```bash
export LAYJOU_KEYSTORE=/chemin/absolu/layjou-upload-key.jks
```

```bash
./tool/build_aab.sh
```

Le script demande les mots de passe sans les afficher, construit l'AAB de production (vraies annonces, vrais achats) et vérifie que la signature est bien celle de Layjou (SHA-256 `BC:77:3C:53:…:42:FA`). Si c'est le cas, il copie le fichier dans `release/LayJouBall-1.0.0-release.aab`.

Sur Windows (PowerShell), depuis `layjou_ball\` :

```powershell
$env:LAYJOU_KEYSTORE="C:\chemin\layjou-upload-key.jks"; $env:LAYJOU_KEYSTORE_PASSWORD="…"; $env:LAYJOU_KEY_PASSWORD="…"; flutter build appbundle --release
```

Le fichier est alors dans `build\app\outputs\bundle\release\app-release.aab`.

On peut aussi créer `android/keystore.properties` (ignoré par Git), comme dans les autres jeux : `storeFile`, `storePassword`, `keyAlias=layjou-upload`, `keyPassword`. Sans clé, `bundleRelease` s'arrête avec un message : un AAB ne part jamais signé avec la clé de debug.

À chaque mise à jour, augmenter le nombre après `+` dans `pubspec.yaml` (`version: 1.0.0+2`, `+3`…).

**Publier sur Google Play** (nouvelle application `com.layjou.ball`) :

1. Play Console → *Créer une application* → LayJou Ball, jeu, gratuit.
2. *Signature d'application* : laisser Google gérer la clé de signature (Play App Signing) ; le premier AAB envoyé enregistre la clé d'envoi Layjou.
3. *Produits intégrés* : créer les 7 identifiants de `Iap.products` (`lj_credits_80` … `lj_credits_6000` en consommables, `lj_starter_pack` et `lj_remove_ads` non consommables).
4. Formulaires :
   - *Contient des annonces* : oui ;
   - *Sécurité des données* : identifiant publicitaire collecté par AdMob, aucun compte, progression stockée sur l'appareil ;
   - classification du contenu, public cible (13 ans et plus, sinon passer `AppConfig.childDirected` à `true`).
5. Fiche : textes de `store/fiche.md`, icône `store/icon-512.png`, bannière `store/feature-graphic-1024x500.png`, captures `store/screenshots/google-play/`.
6. Publier `store/app-ads.txt` sur le site du développeur.
7. Envoyer l'AAB en *Test interne* d'abord, vérifier pubs et achats, puis passer en production.

**iOS** (sur un Mac avec Xcode 16+ et Flutter 3.50+), depuis `layjou_ball/` : IPA signé (signature automatique Xcode) et envoi sur App Store Connect avec une clé API.

```bash
export APPLE_TEAM_ID=XXXXXXXXXX ASC_KEY_ID=XXXXXXXXXX ASC_ISSUER_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

```bash
./tool/build_ipa.sh
```

- La clé `AuthKey_<ASC_KEY_ID>.p8` (App Store Connect › Utilisateurs et accès › Intégrations › Clés) doit être dans `~/.appstoreconnect/private_keys/`.
- `./tool/build_ipa.sh --no-upload` construit seulement `release/LayJouBall-1.0.0.ipa`.
- L'application est en iPhone seul (`TARGETED_DEVICE_FAMILY = 1`) : seules les captures iPhone 6,9" de `store/screenshots/app-store/` (1290 × 2796) sont demandées.
- Dans Xcode, ajouter la capacité *In-App Purchase* à la cible Runner si l'équipe ne l'active pas automatiquement.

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
