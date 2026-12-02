# LayJou Snake

Roguelite « serpent » (même genre que Sssnaker) pour Android et iOS, construit avec **Capacitor 8** (Vite + JavaScript, rendu Canvas, sans moteur tiers).

Layjou devient un **serpent-robot** :
- sa tête est celle de Layjou (casque, visière, yeux expressifs, antenne) ;
- chaque segment de son corps porte un **module d'arme qui tire tout seul**.

On dirige le serpent du bout du doigt. En ramassant les gemmes, on monte de niveau et le serpent s'allonge de nouveaux segments armés, jusqu'au gardien ou au boss du niveau.

| | |
|---|---|
| Identifiant | `com.layjou.snake` (Android et iOS) |
| Version | 1.0.0 |
| APK de démonstration | [`release/LayJouSnake-1.0.0-demo.apk`](release/LayJouSnake-1.0.0-demo.apk) (annonces de test Google) |
| Sources iOS | `ios/App/App.xcodeproj` (Swift Package Manager, à ouvrir dans Xcode sur un Mac) |
| Langues | français, anglais (détection automatique) |

## Le jeu

- **Contrôle** :
  - joystick virtuel : on pose le doigt n'importe où et on glisse ;
  - bouton **Turbo** : vitesse ×1,9, invincibilité, et les monstres sur le passage sont écrasés.
- **7 modules d'arme** (les armes de Layjou Battle), un par segment :
  - Blaster Cœur : tirs de cœurs ;
  - Sabre Laser : lames qui tournent autour du segment ;
  - Étoile Boomerang : revient après le lancer ;
  - Méga Marteau : onde de choc ;
  - Canon Plasma : flaque brûlante ;
  - Lance-Fusées : roquette à tête chercheuse ;
  - Sceptre Foudre : éclair en chaîne.

  Chaque module monte jusqu'au niveau 5.
- **Roguelite** : à chaque niveau de partie, 3 choix au hasard :
  - un nouveau segment armé (garanti tant que le serpent est court) ;
  - l'amélioration d'un module ;
  - un bonus passif (Gros cœur, Cadence, Moteur, Aimant, Blindage, Auto-réparation, Œil de lynx, Réparation).
- **Monstres de Layjou Battle**, avec leur dessin et leurs animations. Chacun a un comportement :
  - Gloupy fonce ;
  - Pinz charge ;
  - Bzzork est rapide ;
  - Rokko est massif ;
  - Tentakl et Drakito tirent à distance en gardant leurs distances.

  Il y a aussi des monstres d'élite et un **gardien** géant à la fin de chaque niveau. Les **boss** de Battle (Méga-Pinz, Krakenox, Titan Quartz, Drakonis, Anti-Jou) invoquent des sbires et lancent des anneaux de tirs.
- **5 mondes × 5 niveaux**, avec leurs décors en écailles hexagonales : Bonbon-Ville, Port Néon, Désert de Cristal, Lune Givrée, Cœur du Glitch.
- **Arène infinie** (ouverte après le boss du monde 1) : vagues sans fin, un mini-boss toutes les 5 vagues, record personnel.
- **Hangar** :
  - 10 skins (couleurs du serpent) ;
  - 7 accessoires portés sur la tête (bonus passifs légers) ;
  - 7 armes, qui sont les modules débloqués : l'arme équipée forme le premier segment.
- **Labo** : Puissance, Blindage, Réacteur Turbo, Précision.

## Ressources reprises de Layjou Battle

Le jeu réutilise la base de code de Battle (branche `claude/layjou-battle-game-3y67of`) :
- `src/game/monsters.js` : dessin et animations des 7 monstres ;
- `src/game/layjou.js` : Layjou. Une fonction `drawLayjouHead` a été ajoutée pour la tête du serpent ;
- `src/game/data.js` : skins, accessoires, armes, mondes, niveaux, palettes ;
- les décors, effets, sons synthétisés et musique générative ;
- les modules AdMob, achats intégrés, sauvegarde et notifications ;
- le Flow Engine de rétention ;
- l'interface (boutique, hangar, labo, carte, cadeau, roue, missions).

Le moteur du serpent (`src/game/snake.js`) et l'écran de partie (`src/ui/battle-ui.js`) sont nouveaux.

## Monétisation

| Levier | Où | Détail |
|---|---|---|
| Vidéo récompensée AdMob | « Continuer ? » | 1 reprise gratuite par partie : 60 % des PV et une onde de choc qui repousse les monstres |
| | Montée de niveau | relancer les 3 choix (2 relances par partie) |
| | Fin de partie | doubler les pièces |
| | Boutique / roue / hangar | +8 crédits (5 fois par jour), tours de roue bonus, objets « à débloquer en vidéos » |
| Crédits (achats intégrés) | Boutique | 5 packs consommables, de 80 à 6 000 crédits |
| | « Continuer ? » | reprise payante : 25, puis 50, puis 100 crédits |
| | Montée de niveau | relance contre 10 crédits |
| | Hangar | skins, accessoires et armes premium |
| Achats uniques | Boutique | *Pack de départ* et *Sans pubs* |
| Interstitiels | entre deux parties | rares, jamais après 2 défaites d'affilée, supprimés par *Sans pubs* |

Le consentement RGPD (UMP) et la demande de suivi iOS (ATT) sont gérés.

## Rétention (Flow Engine)

Fichier : [`src/core/retention.js`](src/core/retention.js).

- **Difficulté dynamique** : un indice de maîtrise ajuste les PV, les dégâts et la **densité des vagues**.
- **Courbe de tension** : montée, pic, puis respiration d'une vague à l'autre.
- **Anti-frustration** : clémence après les défaites, démarrage en douceur, reprise facilitée après une absence.
- **Plaisir de grandir** : un nouveau segment est garanti tant que le serpent est court.
- **Boucles de récompense** :
  - série de session (pièces jusqu'à ×1,5) ;
  - coffre de session ;
  - cadeau quotidien sur 7 jours ;
  - roue de la chance ;
  - coffre gratuit toutes les 3 h ;
  - 3 missions par jour (monstres, longueur du serpent, Turbo, gardiens…) ;
  - cadeau de retour.
- **Prochain objectif** affiché à l'accueil et sur l'écran de résultat.
- **Conseil adapté** après une défaite.
- **Rappels locaux** sur demande.

## AdMob

| | Android | iOS |
|---|---|---|
| Application | `ca-app-pub-6003645213510535~5369847258` (`strings.xml`) | `ca-app-pub-6003645213510535~5345796529` (`Info.plist`) |
| Vidéo récompensée | `ca-app-pub-6003645213510535/6738769243` | `ca-app-pub-6003645213510535/5017212204` |
| Interstitiel | `ca-app-pub-6003645213510535/4224286549` | `ca-app-pub-6003645213510535/2514959910` |

Les builds de production utilisent ces identifiants. L'APK de démo (`npm run android`) est construit avec `VITE_TEST_ADS=1` et n'affiche que des annonces de test Google.

## À faire avant publication

| Quoi | Où |
|---|---|
| `app-ads.txt` | publier `store/app-ads.txt` à la racine du site du développeur déclaré sur les stores |
| Produits intégrés | créer dans Play Console et App Store Connect les produits de `CONFIG.iap.products` |
| Signature Android | `android/keystore.properties` ou variables `LAYJOU_KEYSTORE`… (même clé d'envoi que les autres jeux Layjou) |
| Équipe de signature iOS | Xcode → *Signing & Capabilities*, plus la capacité *In-App Purchase* |

## Commandes

```bash
npm install
```

```bash
npm run dev
```

Le jeu s'ouvre dans le navigateur : pubs et achats y sont simulés. Ajouter `?fast=1` à l'adresse raccourcit les vagues pour tester. Au clavier : flèches ou ZQSD pour diriger, Espace pour le Turbo.

APK de démonstration :

```bash
npm run android
```

App Bundle signé pour Google Play :

```bash
npm run android:bundle
```

Projet Xcode :

```bash
npm run ios
```

Régénérer icônes et splash (avec `npm run dev` lancé) :

```bash
npm run assets
```

Prérequis : Node 20+, JDK 21 et SDK Android 36 ; pour iOS, macOS avec Xcode 16+.

## Limites connues

- L'APK n'a pas été testé sur un vrai téléphone : pas d'émulateur dans l'environnement de développement. Le jeu a été vérifié en jouant des parties complètes dans le navigateur.
- Le projet iOS n'a pas été compilé ici (pas de Mac).
- Les achats sont validés côté client uniquement.
