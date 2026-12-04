import { describe, expect, it } from 'vitest';
import { dyeColors, familyOf, fitOnSocket, slotOf } from '../../src/game/player/accessories';
import { cappedFps, frameDue } from '../../src/core/quality';
import { LazyLoop, soundMix } from '../../src/core/soundMix';
import { daltonize } from '../../src/game/world/colorVision';
import { parseSave, pruneSave } from '../../src/core/save';
import { loadGameData } from '../../src/data/index';

describe('accessories', () => {
  const data = loadGameData();

  it('every garment of clothes.json has a wardrobe slot', () => {
    for (const g of data.clothes) expect(slotOf(g), g.id).not.toBeNull();
    expect(familyOf('slipper-4')).toBe('slipper');
  });

  it('dyes by multiplying the vertex colours, alpha untouched', () => {
    expect(Array.from(dyeColors([1, 0.5, 1, 0.5], '#ff0000'))).toEqual([1, 0, 0, 0.5]);
  });

  // Real bounds of the berry outfit (skin-berry.glb) and of the garments.
  const head = { min: [-0.45, -0.04, -0.28], max: [0.45, 0.79, 0.34] } as const;
  const body = { min: [-0.26, -0.11, -0.2], max: [0.26, 0.53, 0.22] } as const;
  const leg = { min: [-0.12, -0.35, -0.12], max: [0.12, 0.07, 0.19] } as const;
  const box = (b: { min: readonly number[]; max: readonly number[] }) => ({ min: [...b.min] as [number, number, number], max: [...b.max] as [number, number, number] });

  it('fits garments outside the body (the pipeline offsets left them inside)', () => {
    const cap = fitOnSocket('cap', box(head), box({ min: [-0.3, 0, -0.3], max: [0.3, 0.26, 0.3] }));
    expect(cap.position[1] + 0.26 * cap.scale).toBeGreaterThan(head.max[1]); // the top shows above the head
    const scarf = fitOnSocket('scarf', box(body), box({ min: [-0.22, 0, -0.22], max: [0.22, 0.18, 0.22] }));
    expect(0.22 * scarf.scale).toBeGreaterThan(body.max[0]); // wider than the chest
    const apron = fitOnSocket('apron', box(body), box({ min: [-0.18, 0, -0.03], max: [0.18, 0.29, 0.03] }));
    expect(apron.position[2] - 0.03 * apron.scale).toBeGreaterThan(body.max[2]); // in front of it
    const slipper = fitOnSocket('slipper', box(leg), box({ min: [-0.14, 0, -0.18], max: [0.14, 0.14, 0.18] }));
    expect(slipper.position[1]).toBeLessThan(leg.min[1]); // under the foot
    expect(0.14 * slipper.scale).toBeGreaterThan(leg.max[0]);
  });

  it('a v3 save gets empty accessories; unknown accessories are pruned', () => {
    const r = parseSave({ version: 3, savedAt: 'x', zone: 'beach', player: null, clock: { day: 1, hour: 8 }, inventory: { slots: [], equipped: null }, respawns: {}, friendship: { points: {}, lastTalkDay: {}, lastGiftDay: {} }, quests: { active: [], done: [], seen: [] }, album: { fish: {}, bugs: {}, dishes: {} }, layout: null, puzzles: { solved: [], progress: {} }, skin: null });
    if (!r.ok) throw new Error(JSON.stringify(r));
    expect(r.save.accessories).toEqual({ head: null, body: null, feet: null });
    r.save.accessories.head = { id: 'top-hat', dye: '#ffffff' };
    r.save.accessories.feet = { id: 'slipper-1', dye: '#ffffff' };
    const p = pruneSave(r.save, { items: new Set(), quests: new Set(), furniture: new Set(), zones: new Set(['beach']), fallbackZone: 'beach', clothes: new Set(['slipper-1']) });
    expect(p.accessories).toEqual({ head: null, body: null, feet: { id: 'slipper-1', dye: '#ffffff' } });
  });
});

describe('frame-rate cap', () => {
  it('draws one frame out of two at 30 i/s on a 60 Hz screen', () => {
    let last = 0;
    let drawn = 0;
    for (let i = 1; i <= 120; i++) {
      const now = i * (1000 / 60);
      if (frameDue(now, last, 30)) {
        drawn++;
        last = now;
      }
    }
    expect(drawn).toBe(60);
  });

  it('adaptive resolution stays put at a steady 30 i/s and only steps down below it', () => {
    const rules = { targetFps: 30, headroom: 18 };
    expect(cappedFps(29.5, 30, rules)).toBe(31);
    expect(cappedFps(20, 30, rules)).toBeLessThan(30);
    expect(cappedFps(55, 60, rules)).toBe(55);
  });
});

describe('sound mix', () => {
  it('cross-fades day and night music with the light', () => {
    expect(soundMix({ daylight: 1, underwater: false, rain: 0 })).toMatchObject({ dayMusic: 1, nightMusic: 0, night: 0 });
    const night = soundMix({ daylight: 0, underwater: false, rain: 0.5 });
    expect(night).toMatchObject({ dayMusic: 0, nightMusic: 1, rain: 0.4 });
    expect(night.night).toBeGreaterThan(0);
    const dusk = soundMix({ daylight: 0.45, underwater: false, rain: 0 });
    expect(dusk.dayMusic).toBeGreaterThan(0.2);
    expect(dusk.nightMusic).toBeGreaterThan(0.2);
    expect(soundMix({ daylight: 0, underwater: true, rain: 0 }).night).toBe(0);
  });

  it('decodes a track only while it is audible and releases it after a silence', () => {
    const calls: string[] = [];
    const port = { loop: (id: string) => void calls.push(`loop:${id}`), setLoopLevel: () => undefined, stopLoop: (id: string) => void calls.push(`stop:${id}`) };
    const l = new LazyLoop(port, 'night', 'music', 10);
    l.update(0, 1);
    expect(calls).toEqual([]);
    l.update(0.5, 1);
    expect(l.active).toBe(true);
    for (let i = 0; i < 9; i++) l.update(0, 1);
    expect(l.active).toBe(true);
    l.update(0, 1);
    expect(calls).toEqual(['loop:night', 'stop:night']);
    expect(l.active).toBe(false);
  });
});

describe('colour aid', () => {
  const dist = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  it('leaves colours alone when off, and separates red from green for red-green blindness', () => {
    expect(daltonize([0.2, 0.4, 0.6], 'off')).toEqual([0.2, 0.4, 0.6]);
    const red = [0.8, 0.25, 0.2] as const;
    const green = [0.3, 0.6, 0.2] as const;
    for (const mode of ['protanopia', 'deuteranopia'] as const) {
      const r = daltonize(red, mode);
      const g = daltonize(green, mode);
      // The red gets a blue tint the green does not: their blue channels now differ clearly.
      expect(Math.abs(r[2] - g[2])).toBeGreaterThan(Math.abs(red[2] - green[2]) + 0.1);
      expect(dist(r, g)).toBeGreaterThan(0.3);
    }
    // Grey stays (almost) grey.
    const grey = daltonize([0.5, 0.5, 0.5], 'deuteranopia');
    expect(dist(grey, [0.5, 0.5, 0.5])).toBeLessThan(0.05);
  });
});
