import { describe, expect, it } from 'vitest';
import { breaststroke, strokeRate } from '../../src/game/player/swimPose';

describe('underwater breaststroke', () => {
  it('reaches ahead, sweeps the arms out, tucks, then kicks the legs together', () => {
    const reach = breaststroke(0.9);
    const pull = breaststroke(0.35);
    const tuck = breaststroke(0.55);
    // Arms above the head at the glide, wide during the pull.
    expect(reach.armLeft[0]).toBeGreaterThan(2.8);
    expect(Math.abs(pull.armLeft[2])).toBeGreaterThan(1);
    // Knees out at the tuck, legs together at the glide.
    expect(Math.abs(tuck.legLeft[2])).toBeGreaterThan(0.5);
    expect(Math.abs(reach.legLeft[2])).toBeLessThan(0.1);
  });

  it('mirrors left and right, and loops without a jump', () => {
    for (const ph of [0, 0.2, 0.45, 0.6, 0.8]) {
      const p = breaststroke(ph);
      expect(p.armRight[2]).toBeCloseTo(-p.armLeft[2]);
      expect(p.legRight[2]).toBeCloseTo(-p.legLeft[2]);
    }
    const end = breaststroke(0.9999);
    const start = breaststroke(0);
    expect(end.armLeft[0]).toBeCloseTo(start.armLeft[0], 3);
    expect(end.legLeft[2]).toBeCloseTo(start.legLeft[2], 3);
  });

  it('strokes calmly when hovering and faster when swimming, never frantic', () => {
    expect(strokeRate(0, 2)).toBeCloseTo(0.45);
    expect(strokeRate(2, 2)).toBeCloseTo(1.05);
    expect(strokeRate(10, 2)).toBeCloseTo(1.05);
  });
});
