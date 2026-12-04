import { describe, expect, it, vi } from 'vitest';
import { SpeechVoice, assignVoices, genderScore, speakable, type VoiceRules } from '../../src/core/voice';
import gameplay from '../../src/data/gameplay.json';
import npcs from '../../src/data/npcs.json';

const rules = gameplay.voice as VoiceRules;
const v = (name: string, lang: string, index: number, localService = true) => ({ name, lang, index, localService });

describe('dialogue voices', () => {
  it('recognizes female and male voices by name', () => {
    expect(genderScore('Microsoft Denise Online (Natural) - French (France)', rules)).toBe(1);
    expect(genderScore('Google UK English Female', rules)).toBe(1);
    expect(genderScore('Google UK English Male', rules)).toBe(-1);
    expect(genderScore('Thomas', rules)).toBe(-1);
    expect(genderScore('Amélie', rules)).toBe(1);
    expect(genderScore('fr-fr-x-frc-local', rules)).toBe(1);
    expect(genderScore('fr-fr-x-frd-local', rules)).toBe(-1);
    expect(genderScore('Some Voice', rules)).toBe(0);
  });

  it('gives each NPC its own voice, female voices first, in the right language', () => {
    const voices = [v('Thomas', 'fr-FR', 0), v('Amélie', 'fr-CA', 1), v('Audrey', 'fr-FR', 2), v('Samantha', 'en-US', 3), v('Marie', 'fr-FR', 4, false), v('Daniel', 'fr-FR', 5)];
    const a = assignVoices(['a', 'b', 'c', 'd'], voices, 'fr', rules);
    // Local female voices, then the network one; never Thomas or Daniel, never the English voice.
    expect([a.a, a.b, a.c]).toEqual([1, 2, 4]);
    expect(a.d).toBe(1);
    expect(Object.values(a)).not.toContain(0);
    expect(Object.values(a)).not.toContain(3);
  });

  it('falls back to any voice, or the default one, when there is no female voice', () => {
    expect(assignVoices(['a'], [v('Thomas', 'fr-FR', 7)], 'fr', rules).a).toBe(7);
    expect(assignVoices(['a'], [], 'fr', rules).a).toBeUndefined();
  });

  it('every NPC has a distinct gentle profile (high pitch, calm rate)', () => {
    const ids = npcs.map((n) => n.id);
    const seen = new Set<string>();
    for (const id of ids) {
      const p = rules.profiles[id as keyof typeof rules.profiles];
      expect(p, id).toBeTruthy();
      expect(p!.pitch).toBeGreaterThan(1.1);
      expect(p!.rate).toBeLessThanOrEqual(1.05);
      const key = `${p!.pitch}/${p!.rate}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it('speaks only the words', () => {
    expect(speakable('Bonjour <b>toi</b> ! 🌊✨  On  y va ?')).toBe('Bonjour toi ! On y va ?');
    expect(speakable('{player}, ♪ la la')).toBe(', la la');
  });
  it('reads item counts naturally', () => {
    expect(speakable('Shell × 3.')).toBe('Shell 3.');
  });
});

describe('music ducking while an NPC speaks', () => {
  it('ducks during a line, keeps it across an interrupting line, and lifts it at the end', async () => {
    let finish: (() => void)[] = [];
    vi.doMock('@capacitor-community/text-to-speech', () => ({
      TextToSpeech: {
        stop: async () => undefined,
        getSupportedVoices: async () => ({ voices: [] }),
        speak: () => new Promise<void>((resolve) => finish.push(resolve)),
      },
    }));
    const v = new SpeechVoice(rules, ['layjou']);
    const states: boolean[] = [];
    v.onSpeaking = (on) => states.push(on);
    const first = v.speak('layjou', 'Bonjour !', 'fr');
    await vi.waitFor(() => expect(finish.length).toBe(1));
    expect(states).toEqual([true]);
    const second = v.speak('layjou', 'Encore !', 'fr');
    await vi.waitFor(() => expect(finish.length).toBe(2));
    finish[0]!();
    await first;
    expect(states).toEqual([true, true]); // the first line ending does not lift the ducking
    finish[1]!();
    await second;
    expect(states).toEqual([true, true, false]);
    v.stop();
    expect(states.at(-1)).toBe(false);
    finish = [];
    vi.doUnmock('@capacitor-community/text-to-speech');
  });
});
