# Layjou Buzz · Avancement

À la reprise d'une session : relire ce fichier et DECISIONS.md, faire `git status`, puis reprendre à la première étape non terminée.

## Étape 0 : audit, choix d'architecture, schémas, plan (terminée)

**Fait**
- Audit du repo : World 0.14.1 trouvé sur `claude/keen-mccarthy-11mf6r` (`layjou-world/`). La branche de la session ne contient que Layjou Blocks. `feature/buzz` est créée depuis World (D2).
- Audit des assets (`ASSETS_AUDIT.md`) : 1 466 IDs, 0 fichier manquant, 0 hash faux, 0 référence pendante. 14 écarts d'organisation sont documentés (A-01 à A-14).
- Schémas zod : `schemas/buzz.ts` (Universe, PackManifest, Planet, Alien, DialogueLine, Creature, Ride, Minigame, Cosmetic, Zone, plus la vérification des références croisées). `schemas/validate.ts` contrôle tout le lot.
- Plan technique, comparaison monorepo/fork et risques : `docs/PLAN.md`. Décisions D1 à D8 : `docs/DECISIONS.md`. Manques : `MISSING_ASSETS.md` (M-01 à M-10).

**Testé**
- `node layjou-buzz/schemas/validate.ts <lot>` (Node 22, zod 4.6.7) : OK sur 7 catalogues, 6 zones, 6 planètes, 8 aliens et 5 mini-jeux. Test négatif : une clé inconnue et `paidRandomness: true` sont rejetées. `tsc --strict` OK.
- Base World : `npm ci`, `typecheck` et `build` OK, **177/177 tests**.

**Métriques**
- `public/assets` complet : 20,26 Mo, sous les 25 Mo. JS principal de World : 542 ko (160 ko gzip).
- Triangles : aliens ≤ 5 911 (plafond 6 000). Atlas ≤ 1 024 px.

Décisions de Hamza (4 décembre) : **D1 = fork**, **D7 = jeu gratuit et boutique d'accessoires seulement**.

## Étape 1 : projet, chargeur par planète, scène de test (terminée)

**Fait**
- Fork : `layjou-buzz/` reprend `src/core`, `game`, `ui`, `i18n`, les données World et les 22 fichiers de tests unitaires de World. `layjou-world/` n'est pas modifié. ESLint 10 est ajouté (`npm run lint`).
- Lot Codex importé : `public/assets` (World + 6 packs), `src/data/buzz`, `design`, `assets_ai`, `CREDITS.md`.
- Données Buzz : `src/buzz/data.ts` (fichiers de `src/data/buzz/**` validés par zod et fusionnés par type) et `buzzReferenceErrors` (0 référence pendante).
- Chargement par planète : `planetAssets()` (liste des assets d'une planète), `PlanetStreamer` (indexe les manifestes de packs après contrôle de taille et de sha256, précharge, puis libère la planète précédente), `ManifestIndex.addPack` et `defineZone`.
- Scène : `planetScene.ts` (terrain, ciel `planet_sky`, 50 props, aliens, faune, effets `materialOverrides`, placeholders signalés) et `GroundSampler` (hauteur du sol lue sur le maillage du terrain).
- Capacitor : plateformes Android et iOS ajoutées, `npx cap sync` OK (bundle provisoire `com.layjou.buzz`).

**Testé**
- `npm run typecheck` OK, `npm run lint` OK, `npm test` : **186/186** (177 World + 9 Buzz), `npm run build` OK, `npx cap sync` OK.
- e2e `tests/e2e/smoke.spec.ts` (Chromium avec SwiftShader) : Pastelia se charge sans placeholder, puis le voyage vers Cristallis réussit et libère 77 ressources.

**Métriques** (scène de test, rendu logiciel SwiftShader : FPS non représentatif)
- Pastelia : **49 draw calls**, 25 010 triangles actifs, 4 matériaux, 8 textures, 81 entrées en cache.
- Cristallis : 41 draw calls, 18 665 triangles, 68 entrées en cache après libération.
- Bundle : 336 ko de JS de jeu (77 ko gzip) et 2,93 Mo de Babylon (674 ko gzip). World : 542 ko et 3,04 Mo.

**Limites connues**
- Le ciel `planet_sky` est un dégradé plat, sans étoiles visibles de jour.
- Pas encore de contrôles : la caméra orbitale sert de test.
- Le manifeste n'a pas changé depuis le lot du 4 décembre : aucun nouvel asset Codex.

**Prochaines tâches (Étape 2)** : contrôleur du joueur (réutilisé de World) avec la gravité de `engine.json` par planète, caméra suiveuse, contrôles tactiles, HUD.
