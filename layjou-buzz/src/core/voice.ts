/**
 * Spoken dialogues: the text of an NPC line is read aloud by the platform's speech engine
 * (Android / iOS text-to-speech through Capacitor, the Web Speech API in browsers).
 *
 * Each NPC gets its own voice: the installed voices of the current language are ranked, soft
 * female voices first, and handed out so that two NPCs share a voice only when there are not
 * enough of them. On top of that every NPC has its own pitch and rate (from gameplay.json), set
 * high and a little slow for a gentle, child-like tone, so they still sound different with a
 * single installed voice. The voice choice is pure and unit-tested; playback lives in SpeechVoice.
 */

export interface VoiceInfo {
  name: string;
  lang: string;
  /** Position in the platform list (what the speech engine expects). */
  index: number;
}

export interface VoiceRules {
  /** Words in a voice name that mark a female (or a male) voice; lower case. */
  femaleHints: string[];
  maleHints: string[];
  /** Per NPC: pitch (1 = normal, up to 2) and rate (1 = normal). */
  profiles: Record<string, { pitch: number; rate: number }>;
  /** For NPCs without a profile. */
  fallback: { pitch: number; rate: number };
}

/** > 0 likely female, < 0 likely male, 0 unknown. */
export function genderScore(name: string, rules: Pick<VoiceRules, 'femaleHints' | 'maleHints'>): number {
  const n = name.toLowerCase();
  const tokens = n.split(/[^a-z0-9àâäéèêëîïôöùûüç]+/).filter(Boolean);
  const has = (hint: string) => (hint.includes(' ') || hint.includes('-') ? n.includes(hint) : tokens.includes(hint));
  // "female" contains "male": check the female hints first and let them win.
  if (rules.femaleHints.some(has)) return 1;
  if (rules.maleHints.some(has)) return -1;
  return 0;
}

const langOf = (l: string) => l.toLowerCase().replace('_', '-').split('-')[0] ?? '';

/**
 * Picks one voice per NPC for `lang` ('fr' or 'en'). Female, then unknown, then male voices;
 * local voices before network ones (they work offline); distinct while possible.
 */
export function assignVoices(npcs: readonly string[], voices: readonly (VoiceInfo & { localService?: boolean })[], lang: string, rules: VoiceRules): Record<string, number | undefined> {
  const mine = voices.filter((v) => langOf(v.lang) === lang);
  const ranked = [...mine].sort((a, b) => {
    const g = genderScore(b.name, rules) - genderScore(a.name, rules);
    if (g) return g;
    const l = Number(b.localService ?? true) - Number(a.localService ?? true);
    if (l) return l;
    return a.index - b.index;
  });
  // Male voices only if nothing else exists.
  const pool = ranked.some((v) => genderScore(v.name, rules) >= 0) ? ranked.filter((v) => genderScore(v.name, rules) >= 0) : ranked;
  const out: Record<string, number | undefined> = {};
  npcs.forEach((id, i) => (out[id] = pool.length ? pool[i % pool.length]!.index : undefined));
  return out;
}

/** Text as it should be spoken: no markup, emoji or stage symbols, collapsed spaces. */
export function speakable(text: string): string {
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/\s*×\s*/g, ' ')
    .replace(/\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|[*_~#♪♫]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

type Tts = typeof import('@capacitor-community/text-to-speech').TextToSpeech;

export class SpeechVoice {
  private tts: Tts | null = null;
  private voices: Array<VoiceInfo & { localService?: boolean }> = [];
  private assigned: Record<string, number | undefined> = {};
  private assignedLang = '';
  enabled = true;
  /** Last spoken line (tests and debugging). */
  last: { npc: string; text: string; voice: number | undefined; pitch: number; rate: number } | null = null;

  /** Called with true when a line starts and false when it ends (music ducking). */
  onSpeaking: (speaking: boolean) => void = () => undefined;
  private turn = 0;
  private speaking = 0;
  /** Some engines never report the end of a line: a line is not counted as running for ever. */
  private until = 0;

  /** A line is being read. */
  get busy(): boolean {
    return this.speaking > 0 && performance.now() < this.until;
  }

  constructor(
    private readonly rules: VoiceRules,
    private readonly npcs: readonly string[],
  ) {}

  /**
   * Loads the speech engine once. Returns a boolean, never the plugin: a Capacitor plugin is a
   * proxy, and resolving a promise with it would call its (missing) `then` method.
   */
  private async engine(): Promise<boolean> {
    if (this.tts) return true;
    try {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      this.tts = TextToSpeech;
      // Browsers fill their voice list asynchronously.
      if (typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices().length === 0) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          speechSynthesis.addEventListener('voiceschanged', done, { once: true });
          setTimeout(done, 1500);
        });
      }
      const { voices } = await TextToSpeech.getSupportedVoices();
      this.voices = voices.map((v, index) => ({ name: v.name, lang: v.lang, index, localService: v.localService }));
    } catch {
      this.tts = null;
    }
    return this.tts !== null;
  }

  /** Voices found on this device (for the settings screen and tests). */
  get available(): number {
    return this.voices.length;
  }

  async speak(npc: string, text: string, lang: string): Promise<void> {
    if (!this.enabled) return;
    const line = speakable(text);
    if (!line) return;
    const ready = await this.engine();
    const tts = this.tts;
    if (this.assignedLang !== lang) {
      this.assigned = assignVoices(this.npcs, this.voices, lang, this.rules);
      this.assignedLang = lang;
    }
    const p = this.rules.profiles[npc] ?? this.rules.fallback;
    const voice = this.assigned[npc];
    this.last = { npc, text: line, voice, pitch: p.pitch, rate: p.rate };
    if (!ready || !tts) return;
    const turn = ++this.turn;
    this.onSpeaking(true);
    this.speaking++;
    this.until = performance.now() + 2000 + line.length * 90;
    try {
      await tts.stop();
      await tts.speak({ text: line, lang: lang === 'fr' ? 'fr-FR' : 'en-US', pitch: p.pitch, rate: p.rate, volume: 1, voice, category: 'playback' });
    } catch {
      /* no speech engine, or interrupted by the next line */
    } finally {
      this.speaking--;
      // A newer line keeps the ducking on; the last one to finish lifts it.
      if (turn === this.turn) this.onSpeaking(false);
    }
  }

  stop(): void {
    this.turn++;
    this.onSpeaking(false);
    void this.tts?.stop().catch(() => undefined);
  }
}
