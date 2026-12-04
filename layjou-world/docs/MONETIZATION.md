# Monétisation de Layjou World

## Modèle

**Tout le jeu est gratuit** : les quatre îles, tous les habitants, les quêtes, la cabane et les activités. La boutique vend seulement des **packs d'accessoires**, des achats uniques non consommables. Il n'y a plus de jeu complet payant ; cette décision a été prise en 0.11.0.

| Offre | Type | Contenu | Prix |
| --- | --- | --- | --- |
| Jeu | gratuit | Tout le jeu | 0 |
| `pack_star` (Collection Étoile) | `cosmetic_pack`, non consommable | Six accessoires à teindre : `cap-5`, `bow-5`, `bag-5`, `apron-5`, `scarf-5`, `slipper-5` | palier cible 1,99 € |

- Les 24 autres accessoires de `clothes.json` et les 6 tenues du vestiaire sont gratuits.
- Pas de publicité, pas de monnaie premium, pas d'abonnement, pas d'analytics tiers avec identifiant.
- Pas de compte joueur. Les achats appartiennent au compte Apple ou Google de l'appareil. Il n'y a pas de synchronisation iOS ↔ Android, et la boutique le dit.

## Où sont les données

- Catalogue : `src/data/store.json`, validé par zod (`StoreCatalog` dans `src/data/schemas.ts`).
  - Seul le type `cosmetic_pack` existe. Un pack ne peut débloquer que des accessoires (`clothes`), des meubles (`furniture`) ou des tenues (`skins`), et au moins un. Le schéma refuse donc qu'on vende une île ou un habitant.
  - `src/data/references.ts` vérifie que chaque identifiant existe.
- `targetPrice` sert uniquement de repère pour choisir le palier dans les consoles, et de prix affiché par la boutique de test. **Le jeu n'affiche jamais un prix codé en dur** : en production, le prix vient du store (`priceString`, localisé dans la devise de l'acheteur).
- Pour ajouter un pack : une entrée dans `store.json`, puis le produit dans App Store Connect, Play Console et RevenueCat (voir `STORE_SETUP.md`).

## Architecture

```
StorePanel / ParentalGate (src/ui/storeUi.ts)
        │
EntitlementService (src/core/store/entitlements.ts)  ← verrou : accessoires vendus dans un pack
        │  cache local signé (somme de contrôle), resynchronisation au démarrage et au retour au premier plan
PurchaseService (src/core/store/purchases.ts)
   ├─ NativePurchaseService : RevenueCat → StoreKit / Play Billing
   ├─ MockPurchaseService : boutique de test (navigateur, APK de debug, e2e)
   └─ UnavailablePurchaseService : appareil sans clé, rien à acheter, rien débloqué par erreur
```

Choix du service (`createEntitlements`) :
- `VITE_STORE=mock` ou navigateur → boutique de test ;
- iOS ou Android avec sa clé publique → RevenueCat ;
- appareil sans clé → indisponible.

## Cas particuliers

| Cas | Comportement |
| --- | --- |
| Hors ligne au démarrage | Le cache local décide. Il est signé : un cache modifié à la main est ignoré. |
| Achat en attente (Ask to Buy, paiement différé Google) | « En attente » s'affiche et rien n'est débloqué. Le déblocage arrive par le listener RevenueCat ou au retour au premier plan. |
| Remboursement | Les accessoires du pack sont reverrouillés à la vérification suivante, et ceux qui étaient portés sont retirés. Le reste de la sauvegarde n'est jamais modifié. |
| Nouvel appareil, réinstallation | « Restaurer mes achats », derrière le contrôle parental. |
| Partage familial (Apple), bibliothèque familiale (Google) | À activer dans les consoles. RevenueCat renvoie l'entitlement au membre de la famille. |
| Plantage pendant un achat | Le store garde la transaction. RevenueCat la termine au lancement suivant, et le listener met à jour les droits. |
| Annulation, échec, réseau | Un message court. Rien ne change. |

## Contrôle parental

Avant tout achat, toute restauration, tout lien externe ou toute action sur les données (effacement d'une partie, rapport technique), le jeu pose une multiplication écrite en lettres, avec des facteurs de 3 à 9 (« Combien font sept fois huit ? »). La réponse se tape en chiffres.
- Une erreur fait tirer une nouvelle question.
- Après trois erreurs, le contrôle se ferme 30 s.

Le code se trouve dans `src/core/store/parentalGate.ts` (logique testée) et `ParentalGate` dans `src/ui/storeUi.ts`.

## Verrous

- **Vestiaire, onglet Accessoires** : un accessoire d'un pack non possédé porte un cadenas. Un tap ouvre la boutique ; l'achat reste derrière le contrôle parental.
- **Remboursement** : un accessoire vendu qui n'est plus possédé est retiré du personnage, au démarrage comme en cours de partie.
- Les îles, les habitants et le reste du contenu ne sont jamais verrouillés.

## Tester sans store

- Navigateur ou `VITE_STORE=mock` : bandeau « Boutique de test ».
- Paramètres d'URL :
  - `?owned=pack_star` : compte de test qui possède déjà le pack ;
  - `?store=pending|cancel|fail|offline` : simule ces cas.
- Crochets de développement :
  - `__layjou.store()`, `storeOpen(zone)`, `mockStore(behavior)` ;
  - `approvePending()`, `refund(entitlement)`, `gateAnswer()` (ce dernier n'existe que dans la boutique de test).
