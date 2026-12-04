# Layjou Buzz

Suite spatiale de Layjou World, pour iOS et Android via Capacitor (le build web sert au développement). Public famille 4+.

Fork de Layjou World (décision D1). Jeu gratuit, boutique d'accessoires seulement (D7). État détaillé : `docs/PROGRESS.md`.

```bash
cd layjou-buzz
npm install
npm run dev
npm run typecheck && npm run lint && npm test
npm run build && npm run test:e2e
npx cap sync
npx cap open android
npx cap open ios
```

- Avancement : [`docs/PROGRESS.md`](docs/PROGRESS.md)
- Décisions : [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Plan technique et risques : [`docs/PLAN.md`](docs/PLAN.md)
- Audit des assets : [`ASSETS_AUDIT.md`](ASSETS_AUDIT.md)
- Manques et placeholders : [`MISSING_ASSETS.md`](MISSING_ASSETS.md)
- Schémas zod : [`src/data/buzzSchemas.ts`](src/data/buzzSchemas.ts)

Valider un lot d'assets Codex (`<dossier>` contient `public/assets`) :

```bash
npx vite-node scripts/validate-data.ts <dossier>
```
