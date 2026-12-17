import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { FrameGuard } from '../../src/core/safety';

const data = loadGameData();
const rules = { seconds: 3, frames: 20, contextLostSeconds: 6 };

describe('a game that is stuck is told from a game that has a bad moment', () => {
  it('a few failed frames, then a good one: not stuck', () => {
    const guard = new FrameGuard(rules);
    for (let i = 0; i < 100; i++) {
      expect(guard.fail(i * 16)).toBe(false);
      if (i % 10 === 9) guard.ok();
    }
    expect(guard.stuck).toBe(false);
  });

  it('many failures in a row for long enough: stuck, said once', () => {
    const guard = new FrameGuard(rules);
    let trips = 0;
    for (let i = 0; i < 400; i++) if (guard.fail(i * 16)) trips++;
    expect(trips).toBe(1);
    expect(guard.stuck).toBe(true);
  });

  it('needs both the number of frames and the time (a slow phone draws few frames)', () => {
    const slow = new FrameGuard(rules);
    for (let i = 0; i < 10; i++) expect(slow.fail(i * 1000)).toBe(false);
    const fast = new FrameGuard(rules);
    for (let i = 0; i < 100; i++) expect(fast.fail(i)).toBe(false);
  });

  it('a good frame starts the count again', () => {
    const guard = new FrameGuard(rules);
    for (let i = 0; i < 100; i++) guard.fail(i * 16);
    guard.ok();
    for (let i = 0; i < 100; i++) expect(guard.fail(10_000 + i * 16)).toBe(false);
  });

  it('the data keeps the limits in a safe range', () => {
    const { seconds, frames, contextLostSeconds } = data.notices.safety;
    expect(seconds).toBeGreaterThanOrEqual(2);
    expect(seconds).toBeLessThanOrEqual(10);
    expect(frames).toBeGreaterThanOrEqual(5);
    expect(contextLostSeconds).toBeGreaterThanOrEqual(seconds);
  });
});
