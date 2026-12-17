import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { RestTimer } from '../../src/game/progress/rest';

const data = loadGameData();
const rules = { options: [0, 15, 30], warnSeconds: 120 };

describe('break reminder', () => {
  it('does nothing when it is off (0 minutes)', () => {
    const timer = new RestTimer(rules);
    expect(timer.update(10 * 3600, 0)).toBeNull();
    expect(timer.seconds).toBe(10 * 3600);
  });

  it('warns once, two minutes before the break, then asks for the break', () => {
    const timer = new RestTimer(rules);
    expect(timer.update(15 * 60 - 121, 15)).toBeNull();
    expect(timer.update(1, 15)).toBe('soon');
    expect(timer.update(30, 15)).toBeNull();
    expect(timer.update(89, 15)).toBeNull();
    expect(timer.update(1, 15)).toBe('now');
    expect(timer.update(1, 15)).toBe('now');
  });

  it('starts again after reset: new warning, new break', () => {
    const timer = new RestTimer(rules);
    timer.update(15 * 60, 15);
    timer.reset();
    expect(timer.seconds).toBe(0);
    expect(timer.update(15 * 60 - 120, 15)).toBe('soon');
  });

  it('gives no warning when the limit is shorter than twice the warning time', () => {
    const timer = new RestTimer({ options: [0, 3], warnSeconds: 120 });
    expect(timer.update(60, 3)).toBeNull();
    expect(timer.update(119, 3)).toBeNull();
    expect(timer.update(1, 3)).toBe('now');
  });

  it('the data offers "off" first and sensible limits for a child', () => {
    const { options, warnSeconds } = data.notices.rest;
    expect(options[0]).toBe(0);
    expect(options.every((m) => m === 0 || (m >= 10 && m <= 120))).toBe(true);
    expect([...options].sort((a, b) => a - b)).toEqual([...options]);
    expect(warnSeconds).toBeGreaterThanOrEqual(30);
  });
});
