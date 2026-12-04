import type { z } from 'zod';
import * as S from '../data/buzzSchemas';
import { parseData } from '../data/parse';

/**
 * Layjou Buzz game data: every file under src/data/buzz (Codex pipeline output, never edited by hand).
 * Root files are the "buzz" pack (Pastelia slice: ship, Bulbine, Tournelle); each sub-folder is a pack
 * (prairie, cristallis, aquarion, nebuleuse, ferraille, playora). Arrays of the same kind are merged.
 */
const files = import.meta.glob<unknown>('../data/buzz/**/*.json', { eager: true, import: 'default' });

export interface RawFile {
  pack: string;
  /** Kind of record: file name without extension, or "zones" / "dialogues/fr" / "dialogues/en". */
  kind: string;
  path: string;
  value: unknown;
}

export function listFiles(source: Record<string, unknown> = files): RawFile[] {
  return Object.entries(source).map(([path, value]) => {
    const rel = path.replace(/^.*\/data\/buzz\//, '').replace(/\.json$/, '');
    const parts = rel.split('/');
    const top = parts[0]!;
    const inPack = !['zones', 'dialogues'].includes(top) && parts.length > 1;
    const pack = inPack ? top : 'buzz';
    const rest = inPack ? parts.slice(1) : parts;
    const kind = rest[0] === 'zones' ? 'zones' : rest.join('/');
    return { pack, kind, path: `src/data/buzz/${rel}.json`, value };
  });
}

function merged<E>(list: RawFile[], kind: string, schema: z.ZodType<E[]>): E[] {
  const out: E[] = [];
  for (const f of list.filter((x) => x.kind === kind)) out.push(...parseData(f.path, schema, f.value));
  return out;
}

function single<T extends z.ZodType>(list: RawFile[], kind: string, schema: T): z.infer<T> {
  const f = list.find((x) => x.kind === kind);
  if (!f) throw new Error(`src/data/buzz: missing ${kind}.json`);
  return parseData(f.path, schema, f.value);
}

export function loadBuzzData(source?: Record<string, unknown>) {
  const list = listFiles(source);
  const zones = new Map<string, S.Zone>();
  for (const f of list.filter((x) => x.kind === 'zones')) {
    const zone = parseData(f.path, S.Zone, f.value);
    zones.set(zone.planet, zone);
  }
  const data = {
    universe: single(list, 'universe', S.Universe),
    planets: merged(list, 'planets', S.Planets),
    aliens: merged(list, 'aliens', S.Aliens),
    creatures: merged(list, 'creatures', S.Creatures),
    items: merged(list, 'items', S.BuzzItems),
    recipes: merged(list, 'recipes', S.BuzzRecipes),
    quests: merged(list, 'quests', S.BuzzQuests),
    events: merged(list, 'events', S.BuzzEvents),
    puzzles: merged(list, 'puzzles', S.Puzzles),
    rides: merged(list, 'rides', S.Rides),
    minigames: merged(list, 'minigames', S.Minigames),
    cosmetics: merged(list, 'cosmetics', S.Cosmetics),
    music: merged(list, 'music', S.MusicTracks),
    clothes: merged(list, 'clothes', S.SpaceClothes),
    wardrobe: single(list, 'wardrobe', S.Wardrobe),
    pilot: single(list, 'pilot', S.Pilot),
    cabins: single(list, 'cabins', S.ShipCabins),
    interface: single(list, 'interface', S.SpaceInterface),
    extensions: merged(list, 'extensions', S.Extensions),
    dialogues: {
      fr: merged(list, 'dialogues/fr', S.DialogueLines),
      en: merged(list, 'dialogues/en', S.DialogueLines),
    },
    zones,
  };
  return data;
}

export type BuzzData = ReturnType<typeof loadBuzzData>;

/** Cross-file references inside the Buzz data, plus asset ids against the given set. */
export function buzzReferenceErrors(d: BuzzData, assetIds: ReadonlySet<string>): string[] {
  const ids = (rows: readonly { id: string }[]) => new Set(rows.map((r) => r.id));
  const errors = S.references({
    assetIds: new Set(assetIds),
    planets: d.planets,
    aliens: d.aliens,
    minigames: d.minigames,
    cosmetics: d.cosmetics,
    rides: d.rides,
    questIds: ids(d.quests),
    itemIds: ids(d.items),
    eventIds: ids(d.events),
    zoneIds: new Set([...d.zones.values()].map((z) => z.id)),
    lineIds: ids(d.dialogues.fr),
  });
  const need = (ok: boolean, msg: string) => { if (!ok) errors.push(msg); };
  const items = ids(d.items);
  const npcs = ids(d.aliens);
  for (const z of d.zones.values()) {
    for (const id of [z.terrain, z.atlas, z.heightmap, z.splat, z.sky, z.particle, z.music, z.map, z.nightMusic, z.ambience]) {
      if (id) need(assetIds.has(id), `${z.id} asset ${id}`);
    }
    for (const p of z.props) need(assetIds.has(p.model), `${z.id} prop ${p.model}`);
    for (const c of z.characters) need(npcs.has(c.speaker), `${z.id} character ${c.speaker}`);
    for (const s of z.wildlife ?? []) need(d.creatures.some((c) => c.id === s), `${z.id} wildlife ${s}`);
  }
  for (const q of d.quests) {
    need(npcs.has(q.giver), `${q.id}.giver ${q.giver}`);
    need(items.has(q.item), `${q.id}.item ${q.item}`);
    need(items.has(q.reward) || assetIds.has(q.reward), `${q.id}.reward ${q.reward}`);
  }
  for (const r of d.recipes) {
    need(items.has(r.result), `${r.id}.result ${r.result}`);
    for (const i of r.inputs) need(items.has(i.item), `${r.id}.input ${i.item}`);
  }
  for (const c of d.creatures) need(assetIds.has(c.model) && assetIds.has(c.icon), `${c.id} model/icon`);
  const fr = new Map(d.dialogues.fr.map((l) => [l.id, l]));
  for (const l of d.dialogues.en) {
    const twin = fr.get(l.id);
    need(!!twin && twin.speaker === l.speaker && twin.friendshipLevel === l.friendshipLevel, `dialogue ${l.id} fr/en mismatch`);
  }
  need(d.dialogues.fr.length === d.dialogues.en.length, 'dialogues fr/en count');
  return errors;
}
