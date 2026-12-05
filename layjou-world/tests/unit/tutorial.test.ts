import { describe, expect, it } from 'vitest';
import { SPOT_REACH, TUTORIAL_STEPS, stepDone, tutorialFlag, tutorialStep, walkSpot } from '../../src/game/progress/tutorial';

describe('first-minute lesson', () => {
  it('teaches the steps in order and never comes back', () => {
    const seen: string[] = [];
    for (const step of TUTORIAL_STEPS) {
      expect(tutorialStep(seen)).toBe(step);
      seen.push(tutorialFlag(step));
    }
    expect(tutorialStep(seen)).toBeNull();
  });

  it('resumes at the first step still missing', () => {
    expect(tutorialStep(['tutorial:move'])).toBe('pick');
    expect(tutorialStep(['tutorial:pick', 'tutorial:move', 'visited:beach'])).toBe('talk');
  });

  it('a step is done only by its own gesture', () => {
    const none = { toSpot: 9, picked: false, talked: false };
    expect(stepDone('move', none)).toBe(false);
    expect(stepDone('move', { ...none, toSpot: SPOT_REACH })).toBe(true);
    expect(stepDone('pick', { ...none, toSpot: 0, talked: true })).toBe(false);
    expect(stepDone('pick', { ...none, picked: true })).toBe(true);
    expect(stepDone('talk', { ...none, picked: true })).toBe(false);
    expect(stepDone('talk', { ...none, talked: true })).toBe(true);
  });

  it('sends the child towards the next thing when the way is free', () => {
    const spot = walkSpot({ x: 0, z: 0 }, { x: 0, z: 20 }, 5, () => true)!;
    expect(spot.x).toBeCloseTo(0);
    expect(spot.z).toBeCloseTo(5);
  });

  it('turns away from water or walls, and gives up when nothing is free', () => {
    // Only the +x half is dry.
    const spot = walkSpot({ x: 0, z: 0 }, { x: -10, z: 0 }, 5, (x) => x > 1)!;
    expect(spot.x).toBeGreaterThan(1);
    expect(Math.hypot(spot.x, spot.z)).toBeCloseTo(5);
    expect(walkSpot({ x: 0, z: 0 }, null, 5, () => false)).toBeNull();
  });
});
