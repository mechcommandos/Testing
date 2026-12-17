import { describe, expect, it } from 'vitest';
import { PerfRecorder, percentile } from '../../src/core/perfReport';

describe('step 10: technical report', () => {
  it('percentiles of sorted values', () => {
    expect(percentile([], 50)).toBe(0);
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3);
    expect(percentile([1, 2, 3, 4, 5], 100)).toBe(5);
  });

  it('turns frame timings into fps, CPU time and hitches; a pause is not a frame', () => {
    const r = new PerfRecorder(100);
    let t = 0;
    for (let i = 0; i < 50; i++) r.record((t += 1000 / 60), 4);
    r.record((t += 80), 30); // one hitch
    r.reset();
    t += 60_000; // back from the background: no 60 s frame
    r.record(t, 4);
    t += 1000 / 60;
    r.record(t, 4);
    const s = r.snapshot();
    expect(s.frames).toBe(51);
    expect(s.fpsMedian).toBeCloseTo(60, 0);
    expect(s.hitches).toBe(1);
    expect(s.cpuMedian).toBe(4);
    expect(s.cpu99).toBeGreaterThanOrEqual(4);
  });

  it('keeps only the last frames (ring buffer)', () => {
    const r = new PerfRecorder(10);
    let t = 0;
    for (let i = 0; i < 50; i++) r.record((t += i < 40 ? 100 : 1000 / 30), 1);
    const s = r.snapshot();
    expect(s.frames).toBe(10);
    expect(s.fpsMedian).toBeCloseTo(30, 0);
  });
});
