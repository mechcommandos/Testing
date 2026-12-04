# Soumission aux stores (étape 11, repris de Layjou World)

Ce document donne les réponses à saisir dans App Store Connect et la Play Console pour Layjou Galaxy 0.1.0 (package `com.layjou.buzz`). Il complète `STORE_SETUP.md` (produits et RevenueCat), `PRIVACY_CHECKLIST.md`, `DEPLOY.md` (signature et builds), `DEVICE_CHECKLIST.md` (tests sur appareils) et `store-listing.md` (textes).

Les règles citées ont été vérifiées le 4 décembre 2026 sur developer.apple.com et developer.android.com. Les pages d'aide Google Play (support.google.com) et RevenueCat n'étaient pas accessibles depuis l'environnement de travail. Les points qui en dépendent sont marqués **à vérifier**.

## 0. Avant de commencer

```bash
npm run release:sync
```

```bash
npm run android:release && npm run release:check
```

```bash
npm run build && npm run store:screenshots && STORE_LANG=en npm run store:screenshots   # 6 scènes × 4 formats, dans release/store/
```

Le contrôle `release:check` vérifie :
- les versions Android et iOS ;
- les permissions Android, sans AD_ID ;
- l'API cible 36 ;
- le privacy manifest et les clés de l'`Info.plist` ;
- l'absence de SDK de pub ou d'analytics ;
- les traductions ;
- la longueur des textes des fiches.

## 1. Ce qu'il te faut (comptes et secrets)

| Quoi | Où | Note |
| --- | --- | --- |
| Compte Apple Developer (99 $/an) | developer.apple.com | Accord « Paid Apps » signé, coordonnées bancaires et fiscales (nécessaires pour vendre le pack) |
| Compte Google Play Console | play.google.com/console | Profil de paiement pour vendre le pack |
| Clé de signature Android | `android/release.jks` + `android/keystore.properties` (jamais commités) | Voir `DEPLOY.md`. Activer **Play App Signing** |
| Mac avec Xcode | — | Pour archiver iOS et l'envoyer sur TestFlight |
| Clés publiques RevenueCat | variables du dépôt `REVENUECAT_IOS_KEY` et `REVENUECAT_ANDROID_KEY` | Jamais la clé secrète `sk_…` |
| URL de politique de confidentialité | par exemple `https://layjou.com/privacy` | Une page statique suffit, à partir de `docs/legal/privacy-policy.fr.md`. Le jeu lui-même n'est pas publié sur le web |
| Adresse de contact et site | — | Demandés par les deux stores |

## 2. Apple (App Store Connect)

### Fiche
- **Catégorie principale** : Jeux, avec les sous-catégories Famille et Aventure.
- **Catégorie Kids** : oui, tranche **5 ans et moins** (décision D6 prise : le jeu doit être accessible dès 3–4 ans). Les tranches proposées par Apple sont 5 ans et moins, 6–8 ans et 9–11 ans.
- **Textes** : `docs/store-listing.md`. Limites : nom et sous-titre 30 caractères, mots-clés 100 octets, texte promotionnel 170, description 4000.
- **Captures** (jusqu'à 10 par taille, JPEG accepté) :
  - iPhone, Dynamic Island écran moyen, 2622×1206 (**exigé**) : `release/store/<langue>/iphone-6.3/` ;
  - iPhone, Dynamic Island grand écran, 2868×1320 (facultatif) : `release/store/<langue>/iphone-6.9/` ;
  - iPad 13 pouces, 2752×2064 (exigé, car le jeu tourne sur iPad) : `release/store/<langue>/ipad-13/`.

### Classification d'âge (nouveau questionnaire)
Réponses : aucune violence, aucune peur, aucun contenu sexuel, aucun langage grossier, aucun jeu d'argent, aucun contenu généré par les joueurs, aucune discussion entre joueurs, aucun navigateur web. Il y a des achats intégrés. Résultat attendu : **4+**, la classe la plus basse d'Apple (il n'existe pas de « 3+ » sur l'App Store ; 4+ veut dire « pas de contenu gênant », pas « interdit avant 4 ans »).

### Confidentialité (App Privacy)
- Suivi (tracking) : **non**.
- Données collectées : **Achats → Historique d'achats**.
  - Usage : fonctionnement de l'app.
  - Liée à l'identité : non.
  - Suivi : non.
  - Cette réponse correspond au privacy manifest du SDK RevenueCat et au nôtre (`ios/App/App/PrivacyInfo.xcprivacy`).
- Aucune autre donnée : pas de contact, de localisation, d'identifiant, d'usage ni de diagnostic.

### Règles Kids (Guidelines 1.3 et 5.1.4)
- Aucun lien sortant, achat ou distraction hors d'une zone protégée par un contrôle parental. Chez nous, le contrôle parental précède l'achat, la restauration et le lien de confidentialité. La sauvegarde reste dans l'app (aucun fichier exporté).
- Pas d'analytics ni de publicité tiers, et aucune information sur l'enfant ou l'appareil envoyée à un tiers. RevenueCat est configuré sans diagnostics et sans collecte d'identifiants d'appareil.
- Politique de confidentialité obligatoire.

### Export (chiffrement)
`ITSAppUsesNonExemptEncryption = false` est dans l'`Info.plist`. Le jeu n'utilise que le HTTPS du système, donc aucun document n'est à fournir.

### Notes pour la revue (à coller)
> Layjou Galaxy is a free, offline game for young children. No account, no ads, no analytics. The only purchase is an optional accessory pack ("Star collection", non-consumable) sold through StoreKit via RevenueCat.
> Parental gate: every purchase, restore, external link and data setting first asks a multiplication written in words (e.g. "What is seven times eight?"); the answer is typed in digits. After three wrong answers the gate waits 30 seconds.
> To test the purchase: open the gift button (top right) → "Buy" → answer the gate → sandbox purchase. The accessories then appear unlocked in the wardrobe (hanger button) → Accessories.

### TestFlight
1. `npm run ios:sync`, puis `npx cap open ios`.
2. Dans Xcode : choisir l'équipe, *Product → Archive*, puis *Distribute → App Store Connect*.
3. Dans App Store Connect : TestFlight, groupe de testeurs internes (jusqu'à 100), puis externes après une revue bêta.
4. Tester l'achat avec un compte sandbox (Réglages → App Store → Compte sandbox).

## 3. Google Play (Play Console)

### Création et test fermé
- Créer l'app : jeu gratuit, avec achats intégrés.
- **Comptes personnels récents : test fermé obligatoire avant la production** (**à vérifier** : 12 testeurs inscrits pendant 14 jours d'affilée, selon la règle publiée fin 2023). Pour un compte d'organisation, la production est ouverte directement.
- Envoyer `app-release.aab` dans un canal de test fermé. Ajouter les testeurs (liste d'e-mails ou Google Group) et les **testeurs de licence**, qui achètent sans être débités.
- API cible : 36 (exigée depuis le 31 août 2026), ce qui est déjà le cas.

### Public cible et contenu (programme Familles)
- Tranches d'âge cibles : **« 5 ans et moins »** (décision D6). Cocher aussi « 6 à 8 ans » est possible si l'on veut toucher les plus grands, sans changer l'âge minimum.
- Le jeu est uniquement destiné aux enfants, donc la **politique Familles** s'applique :
  - pas d'identifiant publicitaire : la permission AD_ID est retirée dans le manifeste et vérifiée par `release:check` ;
  - pas de publicité ;
  - seulement des SDK conformes.
- **À vérifier** : la liste des SDK acceptés pour les apps Familles au moment de l'envoi. RevenueCat n'y figure pas forcément. Un développeur a signalé en 2022-2023 un refus lié à l'identifiant publicitaire, ce que notre retrait d'AD_ID et `automaticDeviceIdentifierCollectionEnabled: false` couvrent normalement.
- Annonces : **non**.
- Questionnaire de classification (IARC) : aucune violence, peur, sexualité, grossièreté ou drogue, pas de jeu d'argent, pas d'échange entre joueurs, pas de partage de localisation. Il y a des achats numériques. Résultat attendu : PEGI 3 et ESRB Everyone.

### Sécurité des données (Data safety)
- Collecte : **Achats intégrés → Historique d'achats**.
  - Pour le fonctionnement de l'app, non partagée, pas facultative (nécessaire à l'achat).
  - Traitement éphémère : non.
- Chiffrement en transit : oui.
- Suppression des données : sur demande, via l'adresse de contact de la politique de confidentialité.
- Aucune autre donnée : pas d'identifiants d'appareil, de localisation, de contacts, d'activité ni de diagnostics.

### Fiche
- Textes : `docs/store-listing.md`. Limites : titre 30, description courte 80, description complète 4000.
- Captures téléphone 1920×1080 : `release/store/<langue>/play/`.
- Icône 512×512 à bords pleins : **icône Buzz à fournir (M-02)** ; les icônes actuelles sont celles de World.
- Image de présentation 1024×500 : à créer (le script de World n'est pas repris : il compose le titre de World).

## 4. Décisions à prendre (étape 10)

**D6. Tranche d'âge**
- **Décidé : 5 ans et moins** chez Apple (Kids) et chez Google (Familles), pour que le jeu soit proposé aux enfants dès 3–4 ans. Classifications : Apple 4+, PEGI 3, ESRB Everyone.
- Ce que cela implique pour la revue : tout ce qui sort du jeu ou touche aux données est derrière le contrôle parental (déjà le cas), et le jeu se joue sans savoir lire : dialogues lus à voix haute, icônes sur tous les boutons d'action, cartes de parties avec une image.
- Google permet d'ajouter la tranche « 6 à 8 ans » en plus, sans changer l'âge minimum.

**D7. Type de compte Google Play**
- Option A (recommandée si tu as une structure) : compte **organisation**. La production est ouverte sans test fermé imposé, et ton adresse personnelle n'est pas affichée.
- Option B : compte **personnel**. Il faut un test fermé de 14 jours avec des testeurs réels (à vérifier). Prévoir des familles testeuses.

**Prix du pack**
- À choisir par toi, directement dans App Store Connect et la Play Console. Le jeu n'écrit aucun prix : il affiche celui du store (D7, D22).
