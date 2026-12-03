import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { checkReferences } from '../../src/data/references';
import { Manifest, Zone } from '../../src/data/schemas';

const manifest = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));

describe('pipeline data', () => {
  it('validates every data file against its zod schema', () => {
    expect(() => loadGameData()).not.toThrow();
  });

  it('has no broken cross-file references', () => {
    const errors = checkReferences(loadGameData(), manifest).filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);
  });

  it('lists every manifest file on disk with the declared size', () => {
    for (const a of manifest.assets) {
      const bytes = readFileSync(`public/assets/${a.path}`);
      expect(bytes.length, a.id).toBe(a.bytes);
    }
  });

  it('rejects an unknown key (pipeline drift must be reviewed)', () => {
    const zone = JSON.parse(readFileSync('src/data/zones/beach.json', 'utf8'));
    expect(Zone.safeParse({ ...zone, surprise: 1 }).success).toBe(false);
  });

  it('reports an asset id that is not in the manifest', () => {
    const data = loadGameData();
    const broken = { ...data, items: [...data.items, { id: 'ghost', model: 'model.ghost', icon: 'icon.ghost', sound: 'audio.collect.ogg' }] };
    const issues = checkReferences(broken, manifest);
    expect(issues.some((i) => i.message.includes('model.ghost'))).toBe(true);
  });
});
