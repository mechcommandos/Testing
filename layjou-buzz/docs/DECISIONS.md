# Layjou Buzz · Décisions

Format : contexte, options, choix, raison. « En attente » signifie que la décision revient à Hamza.

## D1. Monorepo ou fork (en attente)
- Contexte : World est dans `layjou-world/`, à côté de Layjou Blocks à la racine de sa branche. Buzz réutilise son code et ses 13 Mo d'assets.
- Options : A, monorepo npm workspaces (`layjou/packages/{core,ui,store,game}`, `layjou/apps/{world,buzz}`) ; B, fork `layjou-buzz/` sans toucher World.
- Recommandation : **A** (cf. docs/PLAN.md §1). Elle déplace `layjou-world/`, ce qui demande un accord explicite.

## D2. Base de la branche `feature/buzz`
- Contexte : la branche de la session (`ccr-f9ca9ef5-ioey8m`) contient Layjou Blocks, sans aucun code World.
- Options : partir de la branche de la session, ou de `origin/claude/keen-mccarthy-11mf6r` (World 0.14.1).
- Choix : **`claude/keen-mccarthy-11mf6r`**. Raison : Buzz doit cohabiter avec World, quelle que soit l'option de D1. Blocks n'est pas modifié.

## D3. Emplacement provisoire des livrables de l'Étape 0
- Choix : `layjou-buzz/` (audit, schémas zod, docs). Les fichiers rejoindront `apps/buzz` (A) ou resteront en place (B) à l'Étape 1.
- Raison : ne rien déplacer de World avant D1.

## D4. Amitié : 5 niveaux pour 3 paliers de dialogue
- Contexte : le cahier demande 5 niveaux. La bible et les données en ont 3 (`friendshipLevel` 0 à 2, 4 répliques chacun).
- Options : (a) 5 niveaux de jeu, chacun associé à un palier de dialogue (1 et 2 → rencontre, 3 et 4 → compagnie, 5 → complicité) ; (b) 3 niveaux seulement.
- Choix : **(a)**. Raison : on respecte le cahier sans inventer de réplique ni d'ID. Les cœurs 2 et 4 débloquent des réactions (animation `happy` ou `dance`) plutôt que du texte.

## D5. Réglages moteur par planète
- Contexte : gravité, météo et durée du jour sont absents des données de la pipeline.
- Choix : `layjou-buzz/src/data/engine.json`, propre au jeu, validé par zod, sans aucun ID d'asset. Valeurs initiales : Pastelia g = 0,8, Cristallis 1,0, Aquarion 0,9 (avec plongée), Nébuleuse 0,45 (planeur), Ferraille-Ville 1,0, Playora 0,85 (en multiples de la gravité World).
- Raison : ce sont des paramètres de game design, qui pourront être ajustés en test.

## D6. Version iOS minimale (proposée, à confirmer avant l'Étape 11)
- Contexte : les packs Buzz ne contiennent que de l'OGG Vorbis, et iOS ne lit l'Ogg qu'à partir de la version 18.4.
- Options : (a) demander les `.aac` à la pipeline et garder iOS 15.0 au minimum, comme World (IPHONEOS_DEPLOYMENT_TARGET = 15.0) ; (b) exiger iOS 18.4.
- Recommandation : **(a)**, pour ne pas exclure les iPad familiaux plus anciens. D'ici là, le code choisit le format le plus adapté : AAC s'il existe dans le manifeste, sinon OGG.

## D7. Prix du jeu complet (en attente, Étape 10)
- Recommandation : palier **6,99 €**. Il reste sous les 7 € tout en finançant un jeu complet à 6 planètes. Il pourra être ajusté au lancement, car il ne figure que dans les stores. Ce prix est configuré dans App Store Connect et la Play Console, jamais dans le code.

## D8. Identifiants (en attente, Étape 10)
- Proposition : bundle `com.layjou.buzz`, produits `com.layjou.buzz.full_game` et `com.layjou.buzz.dlc_<nom>`, entitlement RevenueCat `full_game`. Ces identifiants sont irréversibles une fois créés dans les stores.
