/**
 * Validates an asset drop against src/data/buzzSchemas.ts.
 * Usage: npm run validate:data  (or: npx vite-node scripts/validate-data.ts <drop root>)
 * <drop root> contains public/assets/manifest.json and public/assets/buzz/.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as S from '../src/data/buzzSchemas';

const root = process.argv[2];
if (!root) throw new Error('usage: validate.ts <drop root>');
const pub = join(root, 'public', 'assets');
const json = (p: string): unknown => JSON.parse(readFileSync(p, 'utf8'));
const problems: string[] = [];
const check = <T>(label: string, schema: { safeParse(v: unknown): { success: boolean; data?: T; error?: { issues: unknown[] } } }, value: unknown): T | undefined => {
  const r = schema.safeParse(value);
  if (!r.success) problems.push(`${label}: ${JSON.stringify(r.error?.issues.slice(0, 3))}`);
  return r.data;
};

const universe = check('universe.json', S.Universe, json(join(pub, 'buzz', 'universe.json')));
const assetIds = new Set<string>((json(join(pub, 'manifest.json')) as { assets: { id: string }[] }).assets.map((a) => a.id));
for (const [name, ref] of Object.entries(universe?.manifests ?? {})) {
  const m = check(`${name}/manifest.json`, S.PackManifest, json(join(pub, ref.path)));
  for (const a of m?.assets ?? []) assetIds.add(a.id);
}

const catalogPaths = [join(pub, 'buzz', 'catalog.json')];
for (const d of readdirSync(join(pub, 'buzz'), { withFileTypes: true })) {
  const p = join(pub, 'buzz', d.name, 'catalog.json');
  if (d.isDirectory() && existsSync(p)) catalogPaths.push(p);
}

const all = { planets: [] as S.Planet[], aliens: [] as S.Alien[], minigames: [] as S.Minigame[], cosmetics: [] as never[], rides: [] as never[] };
const ids = { quest: new Set<string>(), item: new Set<string>(), event: new Set<string>(), zone: new Set<string>(), line: new Set<string>() };
for (const p of catalogPaths) {
  const raw = json(p) as Record<string, unknown>;
  const c = check(p.slice(pub.length + 1), S.CatalogSlice, raw);
  if (!c) continue;
  all.planets.push(...(c.planets ?? []));
  all.aliens.push(...(c.aliens ?? []));
  all.minigames.push(...(c.minigames ?? []));
  all.cosmetics.push(...((c.cosmetics ?? []) as never[]));
  all.rides.push(...((c.rides ?? []) as never[]));
  for (const [key, value] of Object.entries(raw)) {
    if (key.startsWith('zones/')) {
      const z = check(`${p.slice(pub.length + 1)}:${key}`, S.Zone, value);
      if (z) ids.zone.add(z.id);
    }
    const rows = Array.isArray(value) ? value : [];
    for (const row of rows as { id?: string }[]) {
      if (!row.id) continue;
      if (key === 'quests') ids.quest.add(row.id);
      if (key === 'items') ids.item.add(row.id);
      if (key === 'events') ids.event.add(row.id);
      if (key.startsWith('dialogues/')) ids.line.add(row.id);
    }
  }
}

problems.push(...S.references({
  assetIds, planets: all.planets, aliens: all.aliens, minigames: all.minigames, cosmetics: all.cosmetics, rides: all.rides,
  questIds: ids.quest, itemIds: ids.item, eventIds: ids.event, zoneIds: ids.zone, lineIds: ids.line,
}).map((e) => `dangling reference: ${e}`));

const planetIds = new Set(all.planets.map((p) => p.id));
for (const p of universe?.planets ?? []) if (!planetIds.has(p.id)) problems.push(`universe planet ${p.id} has no catalog entry`);

console.log(`catalogs ${catalogPaths.length}, assets ${assetIds.size}, planets ${all.planets.length}, aliens ${all.aliens.length}, minigames ${all.minigames.length}, zones ${ids.zone.size}`);
if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log('OK: schemas and references valid');
