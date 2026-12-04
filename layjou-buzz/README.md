# Layjou Buzz

Suite spatiale de Layjou World, pour iOS et Android via Capacitor (le build web sert au développement). Public famille 4+.

État : **Étape 0 terminée** (audit et plan). Le code du jeu commence à l'Étape 1, une fois la décision D1 (monorepo ou fork) prise.

- Avancement : [`docs/PROGRESS.md`](docs/PROGRESS.md)
- Décisions : [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Plan technique et risques : [`docs/PLAN.md`](docs/PLAN.md)
- Audit des assets : [`ASSETS_AUDIT.md`](ASSETS_AUDIT.md)
- Manques et placeholders : [`MISSING_ASSETS.md`](MISSING_ASSETS.md)
- Schémas zod : [`schemas/buzz.ts`](schemas/buzz.ts)

Valider un lot d'assets (Node ≥ 22.18, zod installé) :

```bash
node layjou-buzz/schemas/validate.ts <dossier du lot>
```
