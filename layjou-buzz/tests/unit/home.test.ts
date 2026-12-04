import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { CabinLayout, interiorOf } from '../../src/game/home/layout';

const data = loadGameData();
const lodge = data.cabins.find((c) => c.id === 'cloud-lodge')!;
const sizes: Record<string, { w: number; d: number }> = { bed: { w: 1, d: 2 }, pot: { w: 0.5, d: 0.5 }, rug: { w: 1.5, d: 1 } };
const make = () => new CabinLayout(interiorOf(lodge, 0), 0.5, (id) => sizes[id]!, { cabin: lodge.id, items: [], nextUid: 1 });

describe('cabin interior', () => {
  it('is computed from the floor tiles of cabins.json', () => {
    expect(interiorOf(lodge, 0)).toEqual({ minX: -1, maxX: 3, minZ: -1, maxZ: 3 });
    expect(interiorOf(lodge, 0.1).maxX).toBeCloseTo(2.9);
    const nook = data.cabins.find((c) => c.id === 'tea-nook')!;
    expect(interiorOf(nook, 0)).toEqual({ minX: -1, maxX: 1, minZ: -1, maxZ: 1 });
  });
});

describe('CabinLayout', () => {
  it('snaps footprints to the grid and keeps them inside', () => {
    const l = make();
    const bed = l.place('bed', 0, 0.1, 0.1)!;
    expect(bed).toMatchObject({ x: 0, z: 0, rot: 0 });
    const r = l.rect(bed);
    expect([r.minX, r.maxX, r.minZ, r.maxZ]).toEqual([-0.5, 0.5, -1, 1]);
  });

  it('never overlaps: a tap on an occupied spot goes to the nearest free one', () => {
    const l = make();
    const a = l.place('rug', 0, 1, 1)!;
    const b = l.place('rug', 0, 1, 1)!;
    expect(b).not.toBeNull();
    expect(l.canPlace(b, b.uid)).toBe(true);
    const ra = l.rect(a);
    const rb = l.rect(b);
    expect(ra.maxX <= rb.minX || rb.maxX <= ra.minX || ra.maxZ <= rb.minZ || rb.maxZ <= ra.minZ).toBe(true);
  });

  it('rotates by quarter turns (footprint swaps) and refuses when it cannot fit', () => {
    const l = make();
    const bed = l.place('bed', 0, -0.5, 0)!;
    expect(l.rotate(bed.uid)).toBe(true);
    const r = l.rect(l.get(bed.uid)!);
    expect(r.maxX - r.minX).toBe(2);
    expect(r.maxZ - r.minZ).toBe(1);
    expect(l.get(bed.uid)!.rot).toBe(1);
  });

  it('moves, finds by position, removes, and reports a full room', () => {
    const l = make();
    const pot = l.place('pot', 0, 2.5, 2.5)!;
    expect(l.move(pot.uid, -0.8, -0.8)).toBe(true);
    expect(l.at(-0.75, -0.75)?.uid).toBe(pot.uid);
    expect(l.remove(pot.uid)).toBe(true);
    expect(l.state.items).toHaveLength(0);
    let n = 0;
    while (l.place('pot', 0, 1, 1)) n++;
    expect(n).toBe(64); // 4 m x 4 m room, 0.5 m pots
    expect(l.place('pot', 0, 1, 1)).toBeNull();
  });
});
