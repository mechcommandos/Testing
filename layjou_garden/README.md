# LayJou Garden

Jeu de jardin « arcade-gestion » (même genre que les niveaux jardin de Gardenscapes) avec **Layjou** comme jardinier. Application **Capacitor 8** pour Android et iOS (Vite + JavaScript, rendu Canvas).

| | |
|---|---|
| Identifiant | `com.layjou.garden` (Android et iOS) |
| Version | 1.0.0 |
| APK de démonstration | [`release/LayJouGarden-1.0.0-demo.apk`](release/LayJouGarden-1.0.0-demo.apk) (annonces de test Google) |
| Sources iOS | `ios/App/App.xcodeproj` (Swift Package Manager, à ouvrir dans Xcode sur un Mac) |
| Langues | français, anglais (détection automatique) |

## Le jeu

On dirige Layjou avec un joystick (on pose le doigt n'importe où et on glisse). Tout se fait en passant à côté des choses :

1. **Cueillir** : Layjou fauche les fleurs mûres et les porte en pile au-dessus de sa tête. La taille de la pile est limitée par le panier.
2. **Préparer des bouquets** : on dépose les fleurs sur une table ; 3 fleurs donnent un bouquet, qui vaut bien plus cher.
3. **Vendre** : on garnit l'étal. Des clients-robots arrivent, choisissent un article, montrent leur joie et paient.
4. **Ramasser les billets** à la caisse.
5. **Débloquer** : on marche sur la dalle de paiement suivante. L'argent s'y vide et débloque la suite :
   - nouveaux parterres (tulipes, roses, hortensias, tournesols, lavande, lys) ;
   - tables à bouquets ;
   - robots jardiniers, qui cueillent et livrent tout seuls ;
   - le camion de commandes ;
   - enfin la **fontaine**, qui termine le niveau.

Autres éléments :
- **Camion de commandes** : il demande des fleurs et des bouquets avant la fin d'un minuteur, puis paie ×1,6 et fait apparaître un trésor.
- **Trésors** : des coffres apparaissent dans le jardin et donnent des pièces ou des crédits.
- **Flèche d'aide** : elle montre toujours la prochaine chose utile à faire (fleurs, étal, billets, dalle).
- **5 jardins × 5 niveaux** : Jardin des Tulipes, Roseraie, Grande Serre, Champs de Soleil, Domaine Lavande. Le 5e niveau de chaque jardin est une **grande fête** (fontaine plus chère).
- **Jardin infini** : statues à débloquer sans fin, avec record personnel.
- **Partie sauvegardée** : on quitte et on reprend le même jardin. Les robots jardiniers ont « travaillé » pendant l'absence (gains hors-ligne, jusqu'à 2 h).
- **Hangar** : 10 skins et 10 accessoires de Layjou Battle (couronne, cape, ailes…). Chaque accessoire donne un bonus de jardinier : prix de vente, panier, vitesse, pousse.
- **Atelier** (améliorations permanentes) : Étal de luxe (prix), Grand panier (capacité), Bottes à ressort (vitesse), Pouce vert (pousse).

## Monétisation

| Levier | Où | Détail |
|---|---|---|
| Vidéo récompensée AdMob | camion en retard | **continuer** : +30 s pour finir la commande |
| | en jeu | **Gains ×2** pendant 90 s, et tout va plus vite (recharge 150 s) |
| | en jeu | **Coup de pouce** quand on est bloqué : 50 % du prix de la prochaine dalle (3 par niveau) |
| | retour au jardin | doubler les gains hors-ligne |
| | fin de niveau / boutique / roue | doubler les pièces, +8 crédits (5 par jour), tours de roue bonus |
| | Hangar | objets à débloquer en vidéos |
| Crédits (achats intégrés) | Boutique | 5 packs consommables, de 80 à 6 000 crédits |
| | camion en retard | +45 s contre 25, puis 50, puis 100 crédits |
| | Hangar | skins et accessoires premium |
| | Boutique | packs de pièces contre crédits |
| Achats uniques | Boutique | *Pack de départ* (skin Galaxie, Couronne Cosmique, crédits, pièces, sans pubs) et *Sans pubs* |
| Interstitiels | entre deux niveaux | rares, jamais pendant une série de défaites, supprimés par *Sans pubs* |

Le consentement RGPD (UMP) et la demande de suivi iOS (ATT) sont gérés.

## Rétention

Le Flow Engine est repris de Layjou Battle et adapté au jardin ([`src/core/retention.js`](src/core/retention.js)).

- **Objectif toujours proche** : une seule dalle est visible à la fois, et son prix est calé sur les gains récents (chaque achat arrive en 30 à 90 s). La flèche d'aide évite de rester perdu.
- **Revenus dynamiques** :
  - le jardin rapporte un peu plus aux débutants et aux joueurs en difficulté ;
  - plus le jardin s'agrandit, plus les clients viennent et achètent plusieurs articles ;
  - après une longue pause, les clients laissent un pourboire.
- **Boucle de session** : partie sauvegardée, gains hors-ligne des robots, série de session (pièces jusqu'à ×1,5), coffre de session.
- **Boucle quotidienne** : cadeau sur 7 jours, roue, coffre gratuit toutes les 3 h, 3 missions par jour (fleurs cueillies, bouquets, clients, camions, trésors, emplacements…), cadeau de retour.
- **Prochain objectif** affiché à l'accueil et sur l'écran de fin.
- **Rappels locaux** sur demande.

## AdMob

| | Android | iOS |
|---|---|---|
| Application | `ca-app-pub-6003645213510535~7331017379` (`strings.xml`) | test Google (à remplacer dans `Info.plist`) |
| Vidéo récompensée | `ca-app-pub-6003645213510535/3030091543` | test Google |
| Interstitiel | `ca-app-pub-6003645213510535/7275177050` | test Google |

Les builds de production utilisent ces identifiants. L'APK de démo (`npm run android`) est construit avec `VITE_TEST_ADS=1` et n'affiche que des annonces de test Google. Pour iOS, il faudra créer l'application AdMob iOS et renseigner ses blocs dans `src/core/config.js` (`ads.ios`) et son App ID dans `ios/App/App/Info.plist`.

Pense aussi à créer les produits intégrés de `CONFIG.iap.products` dans Play Console et App Store Connect.

## Commandes

```bash
npm install
```

```bash
npm run dev
```

Le jeu s'ouvre dans le navigateur : pubs et achats y sont simulés. Au clavier : flèches ou ZQSD.

APK de démonstration :

```bash
npm run android
```

App Bundle signé (même clé d'envoi que les autres jeux Layjou, via `android/keystore.properties` ou les variables `LAYJOU_KEYSTORE`…) :

```bash
npm run android:bundle
```

Projet Xcode :

```bash
npm run ios
```

Régénérer l'icône et le splash (avec `npm run dev` lancé) :

```bash
npm run assets
```

## Limites connues

- L'APK n'a pas été testé sur un vrai téléphone : pas d'émulateur dans l'environnement de développement. Le jeu a été vérifié en jouant des niveaux complets dans le navigateur avec un joueur automatique.
- Le projet iOS n'a pas été compilé ici (pas de Mac).
- Les achats sont validés côté client uniquement.
