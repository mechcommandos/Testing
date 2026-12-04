# Layjou Buzz · Avancement

À la reprise d'une session : relire ce fichier et DECISIONS.md, faire `git status`, puis reprendre à la première étape non terminée.

## Étape 0 : audit, choix d'architecture, schémas, plan (terminée, en attente de D1)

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

**Limites connues**
- Les schémas ne sont pas encore branchés sur un `package.json` : ils sont exécutés à part, en attendant D1.
- L'archive d'assets n'est pas encore copiée dans le repo. Son emplacement dépend de D1.

**Prochaines tâches (Étape 1, après D1)**
1. Mettre en place les workspaces (A) ou la copie (B), et ajouter ESLint.
2. Copier les packs `public/assets/buzz/` et `src/data/buzz/`, puis rebrancher les schémas dans Vitest.
3. PlanetStreamer, puis scène de test (rig de Layjou + Pastelia), puis `npx cap sync`.
