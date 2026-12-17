import { describe, expect, it } from 'vitest';
import { closeTop, type Closable } from '../../src/ui/closeTop';

const layer = (open: boolean, log: string[], name: string): Closable & { isOpen: boolean } => ({
  isOpen: open,
  close() {
    this.isOpen = false;
    log.push(name);
  },
});

describe('Android back button closes the panel on top first', () => {
  it('closes only the first open layer, from the top down', () => {
    const log: string[] = [];
    const layers = [layer(false, log, 'gate'), layer(true, log, 'bag'), layer(true, log, 'settings')];
    expect(closeTop(layers)).toBe(true);
    expect(log).toEqual(['bag']);
    expect(closeTop(layers)).toBe(true);
    expect(log).toEqual(['bag', 'settings']);
  });

  it('says false when nothing is open, so the app may leave', () => {
    const log: string[] = [];
    expect(closeTop([layer(false, log, 'a'), layer(false, log, 'b')])).toBe(false);
    expect(closeTop([])).toBe(false);
    expect(log).toEqual([]);
  });
});
