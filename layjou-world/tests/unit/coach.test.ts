import { describe, expect, it } from 'vitest';
import { Coach, HINTS, hintFlag, hintOpen, hintTries, nextHint, type CoachFacts, type CoachRules } from '../../src/game/progress/coach';

const rules: CoachRules = { firstDelay: 8, gap: 25, show: 9, tries: 3, bagItems: 3 };
const ground: CoachFacts = { calm: true, onGround: true, inWater: false, hasTools: false, toolInHand: false, bagItems: 0, canGlide: false };

describe('first-time help: what to show', () => {
  it('starts with the jump, then follows what the child has', () => {
    const seen: string[] = [];
    expect(nextHint(seen, ground, rules)).toBe('jump');
    seen.push(hintFlag('jump'));
    expect(nextHint(seen, ground, rules)).toBeNull();
    expect(nextHint(seen, { ...ground, hasTools: true }, rules)).toBe('tool');
    expect(nextHint(seen, { ...ground, hasTools: true, toolInHand: true }, rules)).toBe('use');
    seen.push(hintFlag('tool'), hintFlag('use'));
    expect(nextHint(seen, { ...ground, hasTools: true, toolInHand: true, bagItems: 2 }, rules)).toBeNull();
    expect(nextHint(seen, { ...ground, bagItems: 3 }, rules)).toBe('bag');
    seen.push(hintFlag('bag'));
    expect(nextHint(seen, { ...ground, bagItems: 9, canGlide: true }, rules)).toBe('glide');
    seen.push(hintFlag('glide'));
    expect(nextHint(seen, { ...ground, hasTools: true, bagItems: 9, canGlide: true }, rules)).toBeNull();
  });

  it('in the water only the dive is shown, in the air nothing', () => {
    const swim = { ...ground, onGround: false, inWater: true, hasTools: true };
    expect(nextHint([], swim, rules)).toBe('swim');
    expect(nextHint([hintFlag('swim')], swim, rules)).toBeNull();
    expect(nextHint([], { ...ground, onGround: false }, rules)).toBeNull();
  });

  it('never talks over something else', () => {
    expect(nextHint([], { ...ground, calm: false }, rules)).toBeNull();
  });

  it('a hint is dropped once done, or after it was offered a few times', () => {
    expect(hintOpen([], 'jump', 3)).toBe(true);
    expect(hintOpen(['hint:jump'], 'jump', 3)).toBe(false);
    const offered = ['hint:jump#1', 'hint:jump#2'];
    expect(hintTries(offered, 'jump')).toBe(2);
    expect(hintOpen(offered, 'jump', 3)).toBe(true);
    expect(hintOpen([...offered, 'hint:jump#3'], 'jump', 3)).toBe(false);
    // Another hint's count does not leak.
    expect(hintTries(offered, 'use')).toBe(0);
  });

  it('every hint has its own flag', () => {
    expect(new Set(HINTS.map(hintFlag)).size).toBe(HINTS.length);
  });
});

describe('first-time help: when', () => {
  it('waits for a calm moment, stays a while, then leaves and comes back later', () => {
    const coach = new Coach(rules);
    const seen: string[] = [];
    expect(coach.update(7.9, seen, ground)).toEqual({});
    expect(coach.update(0.2, seen, ground)).toEqual({ show: 'jump' });
    expect(coach.current).toBe('jump');
    expect(coach.update(8.9, seen, ground)).toEqual({});
    expect(coach.update(0.2, seen, ground)).toEqual({ hide: 'jump', offered: true });
    expect(coach.current).toBeNull();
    expect(coach.update(24.9, seen, ground)).toEqual({});
    expect(coach.update(0.2, seen, ground)).toEqual({ show: 'jump' });
  });

  it('time does not run while the child is busy', () => {
    const coach = new Coach(rules);
    const busy = { ...ground, calm: false };
    expect(coach.update(60, [], busy)).toEqual({});
    expect(coach.update(7, [], ground)).toEqual({});
    expect(coach.update(1.1, [], ground)).toEqual({ show: 'jump' });
  });

  it('steps aside when a friend talks, and that time is not held against the hint', () => {
    const coach = new Coach(rules);
    coach.update(8, [], ground);
    expect(coach.current).toBe('jump');
    expect(coach.update(1, [], { ...ground, calm: false })).toEqual({ hide: 'jump' });
    expect(coach.update(6.1, [], ground)).toEqual({ show: 'jump' });
  });

  it('says well done only when its hint was on screen', () => {
    const coach = new Coach(rules);
    expect(coach.did('jump')).toBe(false);
    coach.update(8, [], ground);
    expect(coach.did('use')).toBe(false);
    expect(coach.current).toBe('jump');
    expect(coach.did('jump')).toBe(true);
    expect(coach.current).toBeNull();
    // The next hint waits its turn.
    expect(coach.update(24, [hintFlag('jump')], { ...ground, hasTools: true })).toEqual({});
    expect(coach.update(1.1, [hintFlag('jump')], { ...ground, hasTools: true })).toEqual({ show: 'tool' });
  });

  it('shows nothing when there is nothing left to learn', () => {
    const coach = new Coach(rules);
    expect(coach.update(100, HINTS.map(hintFlag), { ...ground, hasTools: true, toolInHand: true, bagItems: 9, canGlide: true })).toEqual({});
    expect(coach.current).toBeNull();
  });
});
