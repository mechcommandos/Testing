import { describe, expect, it } from 'vitest';
import { MIGRATIONS, SAVE_BACKUP_KEY, SAVE_KEY, SAVE_VERSION, SaveStore, exportName, parseSave, pruneSave, type KeyValueStore, type SaveData } from '../../src/core/save';

const v1 = {
  version: 1,
  savedAt: '2026-12-03T10:00:00.000Z',
  zone: 'beach',
  player: { x: 1, z: 2, yaw: 0.5 },
  clock: { day: 3, hour: 9.5 },
  inventory: { slots: [{ item: 'shell', count: 2 }, null, { item: 'tool-rod', count: 1 }], equipped: 'tool-rod' },
  respawns: { 'pickup:beach:3': 30 },
  friendship: { points: { melo: 4 }, lastTalkDay: { melo: 3 }, lastGiftDay: {} },
  quests: { active: ['first-tide'], done: [], seen: ['meet-melo'] },
  album: { fish: { 'ribbon-fin': { count: 1, firstDay: 2, bestCm: 12 } }, bugs: {}, dishes: {} },
  layout: { cabin: 'cloud-lodge', items: [{ uid: 1, furniture: 'tea-table', variant: 0, x: 1, z: 1, rot: 0 }], nextUid: 2 },
};

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: async ({ key }) => ({ value: data.get(key) ?? null }),
    set: async ({ key, value }) => void data.set(key, value),
    remove: async ({ key }) => void data.delete(key),
  };
}

describe('save: parse and migrate', () => {
  it('upgrades a v1 save step by step and keeps every field', () => {
    const r = parseSave(JSON.stringify(v1));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.migratedFrom).toBe(1);
    expect(r.save.version).toBe(SAVE_VERSION);
    expect(r.save.puzzles).toEqual({ solved: [], progress: {} });
    expect(r.save.skin).toBeNull(); // v3: default outfit
    expect(r.save.accessories).toEqual({ head: null, body: null, feet: null }); // v4: no accessory
    expect(r.save.inventory.slots[0]).toEqual({ item: 'shell', count: 2 });
    expect(r.save.layout?.items).toHaveLength(1);
  });

  it('has one migration per older version', () => {
    for (let v = 1; v < SAVE_VERSION; v++) expect(MIGRATIONS[v]).toBeTypeOf('function');
  });

  it('a current save round-trips unchanged', () => {
    const r = parseSave(v1);
    if (!r.ok) throw new Error('v1 should parse');
    const again = parseSave(JSON.stringify(r.save));
    expect(again).toEqual({ ok: true, save: r.save, migratedFrom: null });
  });

  it('rejects empty, broken JSON, unknown versions and bad shapes', () => {
    expect(parseSave(null)).toMatchObject({ ok: false, reason: 'empty' });
    expect(parseSave('{oops')).toMatchObject({ ok: false, reason: 'json' });
    expect(parseSave({ ...v1, version: 99 })).toMatchObject({ ok: false, reason: 'version' });
    expect(parseSave({ ...v1, clock: { day: 0, hour: 30 } })).toMatchObject({ ok: false, reason: 'invalid' });
  });

  it('prunes ids the data no longer knows', () => {
    const r = parseSave(v1);
    if (!r.ok) throw new Error();
    const pruned = pruneSave(r.save, {
      items: new Set(['shell']),
      quests: new Set(),
      furniture: new Set(),
      zones: new Set(['forest']),
      fallbackZone: 'forest',
    });
    expect(pruned.inventory.slots).toEqual([{ item: 'shell', count: 2 }, null, null]);
    expect(pruned.inventory.equipped).toBeNull();
    expect(pruned.quests.active).toEqual([]);
    expect(pruned.layout?.items).toEqual([]);
    expect(pruned.zone).toBe('forest');
    expect(pruned.player).toBeNull();
    expect(r.save.inventory.slots[2]).not.toBeNull(); // the original is untouched
    // An outfit removed from the wardrobe falls back to the default one.
    expect(pruneSave({ ...r.save, skin: 'skin-gone' }, { items: new Set(), quests: new Set(), furniture: new Set(), zones: new Set(['beach']), fallbackZone: 'beach', skins: new Set(['skin-berry']) }).skin).toBeNull();
    expect(pruneSave({ ...r.save, skin: 'skin-berry' }, { items: new Set(), quests: new Set(), furniture: new Set(), zones: new Set(['beach']), fallbackZone: 'beach', skins: new Set(['skin-berry']) }).skin).toBe('skin-berry');
  });

  it('names exports after the save date', () => {
    const r = parseSave(v1);
    if (!r.ok) throw new Error();
    expect(exportName(r.save)).toBe('layjou-world-2026-12-03.json');
  });
});

describe('save: store with backup', () => {
  it('writes, keeps the previous save as a backup, and falls back to it when the latest is corrupt', async () => {
    const kv = memory();
    const store = new SaveStore(async () => kv);
    expect(await store.load()).toMatchObject({ ok: false, reason: 'empty' });
    const first = parseSave(v1);
    if (!first.ok) throw new Error();
    await store.write(first.save);
    const second: SaveData = { ...first.save, clock: { day: 4, hour: 8 } };
    await store.write(second);
    expect(JSON.parse(kv.data.get(SAVE_BACKUP_KEY)!).clock.day).toBe(3);
    expect(await store.load()).toMatchObject({ ok: true, save: { clock: { day: 4 } } });
    kv.data.set(SAVE_KEY, '{"version": 2, "broken"');
    expect(await store.load()).toMatchObject({ ok: true, fromBackup: true, save: { clock: { day: 3 } } });
    await store.clear();
    expect(kv.data.size).toBe(0);
  });

  it('reports a failure instead of throwing when storage is unavailable', async () => {
    const store = new SaveStore(async () => {
      throw new Error('private mode');
    });
    const r = parseSave(v1);
    if (!r.ok) throw new Error();
    expect(await store.write(r.save)).toBe(false);
    expect((await store.load()).ok).toBe(false);
  });
});
