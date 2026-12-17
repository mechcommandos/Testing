import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CALM_CSS, bindCalm, isCalm } from '../../src/ui/motion';

/** The tests run without a browser: a page with just what motion.ts touches. */
function fakePage(deviceWantsCalm: boolean) {
  const classes = new Set<string>();
  const listeners: Array<() => void> = [];
  const media = { matches: deviceWantsCalm, addEventListener: (_: string, fn: () => void) => listeners.push(fn) };
  vi.stubGlobal('window', { matchMedia: () => media });
  vi.stubGlobal('document', {
    createElement: () => ({ dataset: {}, textContent: '' }),
    head: { append: () => undefined },
    documentElement: {
      classList: {
        contains: (c: string) => classes.has(c),
        toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)),
      },
    },
  });
  return { media, listeners };
}

describe('calm animations', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  it('turns calm on and off with the setting', () => {
    fakePage(false);
    const set = bindCalm(false);
    expect(isCalm()).toBe(false);
    set(true);
    expect(isCalm()).toBe(true);
    set(false);
    expect(isCalm()).toBe(false);
  });

  it('starts calm when the setting was saved on', () => {
    fakePage(false);
    bindCalm(true);
    expect(isCalm()).toBe(true);
  });

  it('follows the device choice, also when it changes while the game runs', () => {
    const { media, listeners } = fakePage(true);
    const set = bindCalm(false);
    expect(isCalm()).toBe(true);
    set(false);
    expect(isCalm()).toBe(true);
    media.matches = false;
    for (const fn of listeners) fn();
    expect(isCalm()).toBe(false);
  });

  it('keeps messages visible (fade in and out), softens the photo flash, stops the rest', () => {
    for (const part of [
      'transition:none !important',
      '.lw-calm .lw-toast{animation-name:lw-calm-fade}',
      '.lw-calm .lw-bravo{animation-name:lw-calm-fade}',
      '@keyframes lw-calm-fade',
      '@keyframes lw-calm-flash',
    ]) {
      expect(CALM_CSS, part).toContain(part);
    }
    for (const name of ['.lw-play', '.lw-tuto-hand', '.lw-gate-box.lw-shake', '.lw-bite', '.lw-spinner']) expect(CALM_CSS, name).toContain(name);
  });
});
