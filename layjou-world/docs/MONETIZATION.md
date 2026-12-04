# Monétisation de Layjou World

## Modèle

| Offre | Type | Contenu | Prix |
| --- | --- | --- | --- |
| Démo | gratuite | La plage et LayJou (`melo`) | 0 |
| `full_game` | non consommable | Forêt, montagne, parc, avec Sivelle, Orlune, Nuvin et Pibou | palier cible 6,99 € |
| DLC (`dlc`) | non consommable | Packs de contenu, plus tard | à définir |
| Cosmétiques (`cosmetic_pack`) | non consommable | Tenues, meubles, apparences, plus tard | à définir |

- Pas de publicité, pas de monnaie premium, pas d'abonnement, pas d'analytics tiers avec identifiant.
- Pas de compte joueur. Les achats appartiennent au compte Apple ou Google de l'appareil. Il n'y a pas de synchronisation iOS ↔ Android, et la boutique le dit.
- La progression de la démo est gardée après l'achat : c'est la même sauvegarde.

## Où sont les données

- Catalogue : `src/data/store.json`, validé par zod (`StoreCatalog` dans `src/data/schemas.ts`). On y trouve :
  - un seul `full_game` ;
  - des identifiants uniques ;
  - des `unlocks` vérifiés par `src/data/references.ts` ;
  - une démo qui, avec le jeu complet, couvre toutes les îles et tous les amis.
- `targetPrice` sert uniquement de repère pour choisir le palier dans les consoles, et de prix affiché par la boutique de test. **Le jeu n'affiche jamais un prix codé en dur** : en production, le prix vient du store (`priceString`, localisé dans la devise de l'acheteur).

## Architecture

```
StorePanel / ParentalGate (src/ui/storeUi.ts)
        │
EntitlementService (src/core/store/entitlements.ts)  ← verrous : zones, amis, chargeur d'assets, ponts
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
| Remboursement | L'île est reverrouillée à la vérification suivante. La sauvegarde n'est jamais modifiée. Si le joueur était sur une île reverrouillée, il revient sur la plage avec un message doux. |
| Nouvel appareil, réinstallation | « Restaurer mes achats », derrière le contrôle parental. |
| Partage familial (Apple), bibliothèque familiale (Google) | À activer dans les consoles. RevenueCat renvoie l'entitlement au membre de la famille. |
| Plantage pendant un achat | Le store garde la transaction. RevenueCat la termine au lancement suivant, et le listener met à jour les droits. |
| Annulation, échec, réseau | Un message court. Rien ne change. |

## Contrôle parental

Avant tout achat, toute restauration, tout lien externe ou tout réglage de données (export, import, effacement de la sauvegarde), le jeu pose une multiplication écrite en lettres, avec des facteurs de 3 à 9 (« Combien font sept fois huit ? »). La réponse se tape en chiffres.
- Une erreur fait tirer une nouvelle question.
- Après trois erreurs, le contrôle se ferme 30 s.

Le code se trouve dans `src/core/store/parentalGate.ts` (logique testée) et `ParentalGate` dans `src/ui/storeUi.ts`.

## Verrous

- **Carte de voyage** : les îles non possédées portent un cadenas. Un tap ouvre la boutique avec « La forêt t'attend dans le jeu complet. »
- **Ponts et nage** : le joueur s'arrête doucement au milieu du pont, avec un message au plus toutes les 6 s.
- **Démarrage** : si l'île sauvegardée est verrouillée (remboursement, nouvel appareil), le jeu démarre sur la plage avec un message.
- **Chargeur** : `AssetLoader.zoneAllowed` refuse de charger une île verrouillée, quel que soit le chemin.
- **Amis** : un ami vendu avec le jeu complet n'apparaît pas tant qu'il n'est pas possédé.

## Tester sans store

- Navigateur ou `VITE_STORE=mock` : bandeau « Boutique de test ».
- Paramètres d'URL :
  - `?owned=full_game` : compte de test qui possède déjà le jeu ;
  - `?store=pending|cancel|fail|offline` : simule ces cas.
- Crochets de développement :
  - `__layjou.store()`, `storeOpen(zone)`, `mockStore(behavior)` ;
  - `approvePending()`, `refund(entitlement)`, `gateAnswer()` (ce dernier n'existe que dans la boutique de test).
