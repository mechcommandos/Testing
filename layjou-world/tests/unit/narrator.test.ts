import { describe, expect, it } from 'vitest';
import { Narrator, type NarratorRules } from '../../src/core/narrator';

const rules: NarratorRules = { pending: 2, repeatAfter: 6, lead: 1.5, perChar: 0.09, gap: 0.25 };
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** A narrator with a hand-driven clock, a voice that ends when told to, and waits that end when told to. */
function setup() {
  const world = { time: 0, allowed: true };
  const spoken: string[] = [];
  const ends: (() => void)[] = [];
  const sleeps: { seconds: number; end: () => void }[] = [];
  const narrator = new Narrator(
    rules,
    (line) => {
      spoken.push(line);
      return new Promise<void>((resolve) => ends.push(resolve));
    },
    () => world.allowed,
    () => world.time,
    (seconds) => new Promise<void>((resolve) => sleeps.push({ seconds, end: resolve })),
  );
  /** The voice finishes the line it is reading, then the short silence passes. */
  const finish = async () => {
    ends.shift()!();
    await flush();
    sleeps.find((s) => s.seconds === rules.gap)!.end();
    sleeps.length = 0;
    await flush();
  };
  return { world, spoken, sleeps, narrator, finish };
}

describe('narrator', () => {
  it('reads lines one after the other instead of cutting them short', async () => {
    const { narrator, spoken, finish } = setup();
    expect(narrator.say('Tu as trouvé un cadeau !')).toBe(true);
    expect(narrator.say('Nouvelle mission !')).toBe(true);
    await flush();
    expect(spoken).toEqual(['Tu as trouvé un cadeau !']);
    expect(narrator.reading).toBe('Tu as trouvé un cadeau !');
    expect(narrator.pending).toEqual(['Nouvelle mission !']);
    await finish();
    expect(spoken).toEqual(['Tu as trouvé un cadeau !', 'Nouvelle mission !']);
    await finish();
    expect(narrator.reading).toBeNull();
    expect(narrator.pending).toEqual([]);
  });

  it('does not say the same thing again right away', async () => {
    const { narrator, world, spoken, finish } = setup();
    expect(narrator.say('Rien ici…')).toBe(true);
    await finish();
    world.time = 3;
    expect(narrator.say('rien ici…')).toBe(false);
    world.time = 7;
    expect(narrator.say('Rien ici…')).toBe(true);
    expect(spoken).toHaveLength(2);
  });

  it('a kind of message can ask for a longer rest', async () => {
    const { narrator, world, finish } = setup();
    narrator.say('Le sac est plein', 20);
    await finish();
    world.time = 12;
    expect(narrator.say('Le sac est plein', 20)).toBe(false);
    world.time = 21;
    expect(narrator.say('Le sac est plein', 20)).toBe(true);
  });

  it('a line touched to hear it again is read again, but not twice at once', async () => {
    const { narrator, spoken, finish } = setup();
    expect(narrator.say('Apporte trois pommes', 0)).toBe(true);
    expect(narrator.say('Apporte trois pommes', 0)).toBe(false);
    await finish();
    expect(narrator.say('Apporte trois pommes', 0)).toBe(true);
    expect(spoken).toHaveLength(2);
  });

  it('skips a line that is already inside the one being read', () => {
    const { narrator } = setup();
    narrator.say('Tu as attrapé : Poisson-lune');
    expect(narrator.say('Poisson-lune')).toBe(false);
  });

  it('keeps only the latest lines waiting', () => {
    const { narrator } = setup();
    for (const line of ['un', 'deux', 'trois', 'quatre']) narrator.say(line);
    expect(narrator.reading).toBe('un');
    expect(narrator.pending).toEqual(['trois', 'quatre']);
  });

  it('keeps quiet when the voice is off or a friend is talking', async () => {
    const { narrator, world, spoken, finish } = setup();
    world.allowed = false;
    expect(narrator.say('Bravo !')).toBe(false);
    expect(spoken).toEqual([]);
    world.allowed = true;
    narrator.say('un');
    narrator.say('deux');
    // A friend starts talking while "un" is read: "deux" is dropped, it would cut the friend short.
    world.allowed = false;
    await finish();
    expect(spoken).toEqual(['un']);
    expect(narrator.pending).toEqual([]);
  });

  it('gives a line up when the speech engine never answers', async () => {
    const { narrator, spoken, sleeps } = setup();
    const line = 'Touche le gros bouton pour sauter !';
    narrator.say(line);
    narrator.say('Bravo !');
    await flush();
    const limit = sleeps.find((s) => s.seconds !== rules.gap)!;
    expect(limit.seconds).toBeCloseTo(rules.lead + rules.perChar * line.length);
    limit.end();
    await flush();
    sleeps.find((s) => s.seconds === rules.gap)!.end();
    await flush();
    expect(spoken).toEqual([line, 'Bravo !']);
  });

  it('ignores empty lines', () => {
    const { narrator, spoken } = setup();
    expect(narrator.say('   ')).toBe(false);
    expect(spoken).toEqual([]);
  });
});
