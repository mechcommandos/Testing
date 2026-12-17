import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOTICE_KINDS } from '../../src/core/notices';
import { loadGameData } from '../../src/data/index';
import { HINTS } from '../../src/game/progress/coach';
import { hasGlyph, verbGlyph } from '../../src/ui/glyphs';

const data = loadGameData();
const main = readFileSync('src/main.ts', 'utf8');
const texts = { fr: JSON.parse(readFileSync('src/i18n/ui.fr.json', 'utf8')), en: JSON.parse(readFileSync('src/i18n/ui.en.json', 'utf8')) } as Record<string, Record<string, string>>;

describe('messages a child who cannot read understands', () => {
  it('every kind of message is described', () => {
    expect(Object.keys(data.notices.kinds).sort()).toEqual([...NOTICE_KINDS].sort());
  });

  it('every kind has a picture (a pickup shows the thing itself)', () => {
    for (const kind of NOTICE_KINDS) {
      if (kind === 'got') continue;
      expect(data.notices.kinds[kind]!.picture, kind).not.toBe('');
    }
  });

  it('every message for the child is read aloud; only pickups and notes for parents are not', () => {
    const silent = NOTICE_KINDS.filter((kind) => !data.notices.kinds[kind]!.say);
    expect(silent.sort()).toEqual(['got', 'parent']);
  });

  it('a message sound exists for every kind that has one', () => {
    for (const kind of NOTICE_KINDS) {
      const moment = data.notices.kinds[kind]!.feel;
      if (moment) expect(data.sound.feel[moment], `${kind} > ${moment}`).toBeDefined();
    }
  });

  it('the game shows no message without its kind', () => {
    // One call is left: the one inside notice(), which adds the picture, the voice and the sound.
    expect(main.match(/itemsHud\.toast\(/g)).toHaveLength(1);
    // The kind is the first argument, sometimes chosen between two ('full' or 'missing').
    const calls = [...main.matchAll(/\bnotice\(([^,]+),/g)].map((m) => m[1]!);
    expect(calls.length).toBeGreaterThanOrEqual(52);
    for (const call of calls) {
      const kinds = [...call.matchAll(/'([a-zA-Z]+)'/g)].map((m) => m[1]!).filter((word) => !call.includes(`=== '${word}'`));
      expect(kinds.length, call).toBeGreaterThan(0);
      for (const kind of kinds) expect(NOTICE_KINDS, call).toContain(kind);
    }
  });

  it('a hint stays on screen longer than its message, and rests between two hints', () => {
    const { hints, toast } = data.notices;
    expect(hints.show).toBeGreaterThan(toast.seconds);
    expect(hints.gap).toBeGreaterThan(hints.show);
  });
});

describe('first-time help texts', () => {
  it.each(['fr', 'en'])('every hint has its sentence in %s', (lang) => {
    for (const hint of HINTS) expect(texts[lang]![`coach.${hint}`], hint).toBeTruthy();
  });
});

describe('action pictures', () => {
  it('every action of the game has its own picture', () => {
    const verbs = ['prompt.pickup', 'prompt.npc', 'prompt.station', 'prompt.home', 'prompt.travel', 'prompt.ride', 'prompt.rideDone', 'prompt.pull', 'prompt.dig'];
    const used = [...new Set([...main.matchAll(/'(prompt\.[a-zA-Z]+)'/g)].map((m) => m[1]!))];
    for (const verb of [...verbs, ...used]) {
      expect(hasGlyph(verbGlyph(verb)), verb).toBe(true);
      if (verb !== 'prompt.rideDone') expect(verbGlyph(verb), verb).not.toBe('sparkle');
    }
    // Nothing to do: an open hand, not a clock.
    expect(verbGlyph(null)).toBe('pickup');
  });
});
