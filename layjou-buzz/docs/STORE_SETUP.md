# Configurer les stores et RevenueCat

Ces étapes se font une seule fois, dans les consoles. Aucune clé secrète n'entre dans le dépôt. Les noms de menus changent souvent : en cas de doute, suivre la documentation à jour de chaque console.

## 1. Identifiants produits (à garder identiques partout)

| Produit | iOS (App Store Connect) | Android (Play Console) | Entitlement RevenueCat |
| --- | --- | --- | --- |
| Collection Étoile (accessoires) | **à créer** (proposition D8 : `com.layjou.buzz.pack_star`, à confirmer) | **à créer** (même proposition) | `pack_star` |
| Collection Comète (accessoires, D25) | **à créer** (proposition : `com.layjou.buzz.pack_comet`, à confirmer) | **à créer** (même proposition) | `pack_comet` |

Les ids ne sont pas dans le dépôt tant que tu ne les as pas créés et confirmés (D22). Une fois créés, ils deviennent irréversibles.

Une fois les produits créés, recopier les ids dans `src/data/store.json` (`storeProductIds`). Un test vérifie qu'ils commencent par `com.layjou.buzz.`.

## 2. App Store Connect (iOS)

1. Accords, taxes et banque : signer l'accord « Paid Apps ». Sans lui, aucun produit ne se charge.
2. App → Monétisation → Achats intégrés : créer le produit (id confirmé), de type **Non-Consumable**.
   - Prix : à choisir par toi dans la console (aucun prix n'est écrit dans le jeu). Apple convertit vers les autres pays.
   - Nom et description en français et en anglais. Ajouter une capture de la boutique pour la revue.
3. Catégorie **Kids**, tranche d'âge 5 ans et moins. Cette catégorie entraîne les règles 1.3 et 5.1.4 : contrôle parental avant achat et lien externe, pas de publicité, pas d'analytics tiers.
4. Activer **Family Sharing** sur le produit si on le souhaite. RevenueCat le gère.
5. Clé In-App Purchase (Utilisateurs et accès → Intégrations → In-App Purchase) : la générer et la téléverser **dans RevenueCat**, jamais dans le dépôt.
6. Testeurs sandbox : Utilisateurs et accès → Sandbox. Tester Ask to Buy avec un compte enfant de test.

## 3. Google Play Console (Android)

1. Profil de paiement marchand actif.
2. Téléverser au moins un AAB sur une piste de test (test interne ou fermé). Sinon, les produits ne peuvent pas être créés.
3. Monétiser → Produits → Produits intégrés : créer le produit (même id), en le rendant actif. Prix : à choisir par toi ; la console propose les prix locaux.
4. Règlement → Contenu de l'application :
   - public cible : 5 ans et moins (et 6-8 ans en option), donc programme Familles ;
   - Data safety, voir `PRIVACY_CHECKLIST.md` ;
   - annonces : **Non**.
5. Compte de service pour RevenueCat : suivre le guide RevenueCat « Google Play service credentials ». Le JSON va **dans RevenueCat** uniquement.
6. Testeurs de licence : Paramètres → Test de licence. Ils paient avec des cartes de test.

## 4. RevenueCat

1. Créer un projet, puis deux apps : App Store (bundle `com.layjou.buzz`) et Play Store (package `com.layjou.buzz`).
2. Entitlements `pack_star` et `pack_comet` (un par pack) : y attacher les deux produits.
3. Offering `default` (la valeur de `revenueCat.offering` dans `store.json`) avec un package qui contient le produit. Le jeu charge les produits par identifiant ; l'offering sert au tableau de bord.
4. Clés : Project settings → API keys. Copier les deux clés **publiques** (`appl_…`, `goog_…`).
   - En local, dans `.env.local` (voir `.env.example`) : `VITE_REVENUECAT_IOS_KEY` et `VITE_REVENUECAT_ANDROID_KEY`.
   - Pour la CI, dans les variables du dépôt (Settings → Secrets and variables → Actions → **Variables**) : `REVENUECAT_IOS_KEY` et `REVENUECAT_ANDROID_KEY`.
   - Jamais une clé secrète `sk_…` dans le client.
5. Le SDK est configuré sans diagnostics ni collecte d'identifiants d'appareil (`nativePurchases.ts`). L'identifiant RevenueCat est anonyme : il n'y a ni compte ni e-mail.

## 5. Builds

| Build | Commande | Boutique |
| --- | --- | --- |
| APK de test (revue interne) | `VITE_STORE=mock npm run build && npx cap sync android && cd android && ./gradlew assembleDebug` | boutique de test, sans paiement réel |
| AAB pour Play | `npm run build && npx cap sync android && cd android && ./gradlew bundleRelease`, avec les clés dans `.env.local` | RevenueCat |
| iOS | `npm run build && npx cap sync ios`, puis Archive dans Xcode | RevenueCat |

Sans clé, une build de store affiche « La boutique n'est pas disponible sur cet appareil » : rien n'est vendu et rien n'est débloqué par erreur.

## 6. Recette avant soumission

- [ ] Achat du pack : ses six accessoires se déverrouillent dans le vestiaire et se portent.
- [ ] Prix affiché dans la devise du compte de test (aucun prix n'est écrit dans le jeu).
- [ ] Annulation : rien ne change.
- [ ] Ask to Buy (iOS) ou paiement différé (Android) : « En attente », puis déblocage après approbation.
- [ ] Désinstaller, réinstaller, puis « Restaurer mes achats » : tout revient.
- [ ] Remboursement de test (Play : commandes → rembourser) : les accessoires du pack se reverrouillent au lancement suivant et la sauvegarde reste intacte.
- [ ] Mode avion après achat : le jeu reste débloqué.
- [ ] Le contrôle parental apparaît avant chaque achat, chaque restauration, et le lien de confidentialité.
