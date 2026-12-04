# Plan technique (cahier des charges v2)

Point de départ : la version 0.9.5. Les étapes 1 à 8 de l'ancien plan sont faites : moteur, joueur, monde, interactions, PNJ, activités, cabane, biomes, sauvegarde. Ce plan liste ce que le cahier v2 change ou ajoute, dans l'ordre proposé.

## 1. Écarts entre le cahier v2 et le code actuel

| Exigence v2 | État en 0.9.5 | Travail |
| --- | --- | --- |
| Cible stores uniquement, pas de web public | PWA complète : service worker, `manifest.webmanifest`, job CI `deploy` vers layjou.com, section Web dans `DEPLOY.md` | Retirer la publication web (décision D2) |
| Démo plage + jeu complet à 6,99 € | Aucun verrou : on voyage librement entre les 4 îles | Étape 9 : verrous de zone et de PNJ, boutique |
| RevenueCat, entitlements, restauration, parental gate | Rien (ni dépendance ni code) | Étape 9 |
| Aucune pub ni analytics avec identifiant | Respecté : aucun SDK de ce type dans `package.json` | Garder une vérification en CI |
| ECS léger, machines à états | Bus d'événements typé (`core/events.ts`) et systèmes data-driven. Pas d'ECS ; `main.ts` fait 1 602 lignes | Décision D6 |
| Sauvegarde Preferences + export JSON, versionnée | Fait : Capacitor Preferences, copie de secours, migrations, jusqu'à 6 parties dans l'app (0.14, sans export de fichier) | Ajouter les droits d'achat au cache (pas à la sauvegarde) |
| Pause et reprise en arrière-plan | Sauvegarde et coupure du son sur `visibilitychange`. Pas d'écoute `appStateChange`, pas d'arrêt explicite de la boucle de rendu | Étape 8b |
| Option 30 FPS (chauffe, batterie) | Presets de qualité et résolution adaptative (cible 30 FPS), mais pas de plafond de FPS | Étape 8b |
| Texte réglable, remappage | Faits (taille du texte de 0,8 à 1,6, remappage clavier et manette) | — |
| Mode daltonien | Absent | Étape 8b |
| PNJ : navmesh, routines horaires | PNJ fixes, qui se tournent vers le joueur | Étape 8b (routines simples sur points de passage) |
| Amitié 5 niveaux, cadeaux, quêtes | Faits | — |
| Cabane : visiteurs selon le style | Absent | Étape 8b, selon les données de style |
| Vêtements teintables | 30 vêtements dans les données, jamais branchés ; vestiaire de 6 tenues complètes | Étape 8b |
| Audio : bus musique, SFX, ambiance ; fondu par zone et par heure | Deux bus (musique, SFX), ambiance sur le bus SFX, `nightMusic` inutilisé | Étape 8b |
| Événements saisonniers (`events.json`) | `events.json` = rencontres | Étape 8b, selon le format de saison choisi avec Codex |
| Tests Vitest, Playwright, checklist appareils | 18 fichiers unitaires (140 tests), 10 scénarios e2e. La CI échoue sur l'e2e (délais) | Stabiliser la CI ; checklist à l'étape 10 |

## 2. Étapes proposées

> **État (0.12.0)** :
> - L'étape 9 est faite (0.10.0). Elle a été révisée en 0.11.0 : **le jeu est entièrement gratuit**, et la boutique ne vend que des packs d'accessoires. Il n'y a plus ni démo ni jeu complet payant.
> - L'étape 8b est faite :
>   - 0.11.0 : cycle de vie de l'app, plafond de 30 i/s, aide aux couleurs, bus d'ambiance avec fondu jour et nuit, accessoires teintables ;
>   - 0.12.0 : routines des PNJ (balades sur points de passage, retour au coin la nuit), visiteurs de cabane (choisis par la couleur des meubles et l'amitié), saisons (calculées sur le jour sauvegardé).
> - Les événements saisonniers avec du contenu (objets, décors, musiques) attendent un format de Codex (`MISSING_ASSETS.md`).
> - L'étape 10 est faite en partie (0.13.0) : dossier de soumission, textes et captures des fiches, privacy manifest iOS, contrôle `release:check`, rapport technique pour les tests sur appareils. Reste à faire : les builds signés, TestFlight, le test fermé Google Play, les mesures sur appareils réels et la soumission. Ces étapes demandent tes comptes, ta clé de signature et un Mac (`docs/STORE_SUBMISSION.md`).

- **Étape 9 : boutique et achats** (prochaine, après ton « go »)
  - `src/core/store/` : `PurchaseService` (interface), `NativePurchaseService` (RevenueCat), `MockPurchaseService` (dev et tests), `EntitlementService` (droits, cache local, resynchro au démarrage).
  - Verrous : le loader refuse le préchargement d'une zone verrouillée ; le panneau de voyage et les ponts affichent un cadenas et un message doux. La progression de la démo est gardée.
  - Parental gate avant tout achat, restauration, lien externe ou réglage de données.
  - Boutique : onglets Jeu complet / Packs / Cosmétiques, prix localisés venant du store, état « possédé », « Restaurer mes achats », explication « pas de synchro iOS ↔ Android ».
  - Cas à gérer : en attente (Ask to Buy, paiement différé Google), remboursement (droit retiré à la resynchro), Family Sharing, reprise après crash.
  - Docs : `MONETIZATION.md`, `STORE_SETUP.md`, `PRIVACY_CHECKLIST.md`, politique de confidentialité type, `.env.example` (clés publiques RevenueCat seulement).
- **Étape 8b : écarts du cahier v2**
  - Cycle de vie de l'app, plafond de 30 FPS.
  - Mode daltonien.
  - Bus d'ambiance et fondu par heure.
  - Vêtements teintables.
  - Routines des PNJ.
  - Visiteurs de cabane.
  - Saisons.
- **Étape 10 : stores**
  - Optimisation sur appareils réels.
  - Builds signés iOS et Android, TestFlight, test fermé Google Play.
  - Formulaires de conformité (Kids, Families, Data safety, Privacy Nutrition Label), soumission.

## 3. Décisions à prendre

**D1. Branche de travail.**
- Option A (recommandée) : je reste sur `claude/keen-mccarthy-11mf6r`, la seule branche où cette session peut pousser. Codex travaille sur sa propre branche (par exemple `codex/assets`), et on fusionne par pull request. C'est ce qui évite un nouveau `push --force` comme celui du 4 décembre.
- Option B : une branche `feature/game-engine` partagée. La session ne peut pas y pousser sans ton autorisation explicite à chaque fois.

**D2. Le build web.**
- Option A (recommandée) : supprimer le job CI `deploy` et la section Web de `DEPLOY.md`, et désactiver le service worker. Le build web reste pour `npm run dev`, les tests Playwright et le build Capacitor.
- Option B : garder la PWA en privé (protégée par mot de passe) pour des testeurs. Ce serait une surface à maintenir et à sécuriser, contraire à « aucune version web publique ».

**D3. Contenu de la démo.**
- Option A (recommandée) : la plage complète avec LayJou, sa quête, la cabane, l'atelier, la pêche et les parcelles. Les ponts et le panneau de voyage montrent les autres îles avec un cadenas. C'est le brouillon actuel de `store.json`.
- Option B : 2 PNJ, en faisant venir un PNJ de la forêt sur la plage (Sivelle ou Orlune). Cela demande de modifier `zones/beach.json` (données de Codex) et la quête de ce PNJ.

**D4. Le « cache local signé » des droits.**
- Option A (recommandée) : s'appuyer sur le cache de RevenueCat (`CustomerInfo`, valable hors ligne), plus une copie locale avec somme de contrôle pour détecter une corruption. Un secret embarqué dans l'app ne protège pas réellement : une vraie signature demande un serveur.
- Option B : un petit serveur qui signe les droits (clé privée côté serveur). C'est plus sûr, mais il faut un backend, ce que le cahier exclut par défaut.

**D5. Le parental gate.**
- Option A (recommandée) : une question écrite en toutes lettres (« Combien font sept fois huit ? »), avec des réponses en chiffres, tirée au hasard et à renouveler après une erreur. C'est le modèle courant accepté par Apple (catégorie Kids).
- Option B : un geste (maintenir 3 s, puis taper un code). C'est plus facile pour un enfant de 4 ans, donc plus risqué en revue.

**D6. ECS et machines à états.**
- Option A (recommandée) : refactor progressif. Je sors de `main.ts` les systèmes que je touche (boutique, cycle de vie, PNJ), j'ajoute un `StateMachine` générique pour le joueur et les PNJ, et un petit registre de systèmes appelé à chaque image. Pas de régression, et `main.ts` maigrit à chaque étape.
- Option B : réécrire le cœur en ECS complet avant l'étape 9, soit 1 à 2 étapes sans nouveauté visible et un gros risque de régressions.

## 4. Risques

| Risque | Impact | Parade |
| --- | --- | --- |
| Revue Apple (catégorie Kids, guideline 1.3) : achats, liens externes, collecte de données | Rejet | Parental gate partout, aucun SDK tiers avec identifiant, Privacy Label « aucune donnée collectée » hors RevenueCat (identifiant anonyme d'achat, à déclarer) |
| Programme Familles de Google Play | Rejet ou retrait | Pas de pub, déclaration Data safety, RevenueCat seul SDK réseau |
| Achats en attente et remboursements mal gérés | Contenu bloqué ou débloqué à tort | `EntitlementService` à états testés (mock), resynchro au démarrage et au retour au premier plan |
| Pas de synchro iOS ↔ Android | Plaintes de parents | Message clair dans la boutique et dans la fiche store |
| Concurrence de branche avec Codex | Travail effacé (déjà arrivé) | D1 option A |
| CI rouge (e2e trop lents sur le runner) | On ne voit plus les vraies régressions | Augmenter les délais des scénarios de voyage, ou les lancer un par un |
| Chauffe et batterie sur mobile milieu de gamme | Mauvaise expérience, mauvaises notes | Option 30 FPS, preset bas par défaut sur appareils modestes, pause réelle en arrière-plan |
| `main.ts` trop gros | Lenteur et bugs à chaque changement | D6 option A |
| Prix ou disponibilité codés en dur | Rejet, erreurs de devise | Le prix affiché vient toujours du store ; `targetPrice` ne sert qu'à configurer les produits |

## 5. Commandes

```bash
npm install
npm test
npm run e2e
npm run build && npx cap sync
npx cap open android
npx cap open ios
```
