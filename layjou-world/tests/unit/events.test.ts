import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../src/core/events';
import { detectLang, setLang, t } from '../../src/core/i18n';

describe('EventBus', () => {
  it('delivers, unsubscribes and supports once', () => {
    const bus = new EventBus<{ ping: number }>();
    const a = vi.fn();
    const b = vi.fn();
    const off = bus.on('ping', a);
    bus.once('ping', b);
    bus.emit('ping', 1);
    off();
    bus.emit('ping', 2);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });
});

describe('i18n', () => {
  it('detects language and interpolates', () => {
    expect(detectLang(['en-GB'])).toBe('en');
    expect(detectLang(['de'])).toBe('fr');
    setLang('en');
    expect(t('loading.assets', { zone: 'X', done: 1, total: 2 })).toBe('Loading X… 1/2');
    setLang('fr');
  });
});
