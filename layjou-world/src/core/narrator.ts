export interface NarratorRules {
  /** Lines that may wait behind the one being read; when there are more, the oldest waiting line gives way. */
  pending: number;
  /** Seconds before the same line may be read again. */
  repeatAfter: number;
  /** A line is given up after `lead + perChar × its length` seconds (a speech engine that never answers). */
  lead: number;
  perChar: number;
  /** Silence between two lines, in seconds. */
  gap: number;
}

/**
 * The narrator's turn-taking. Lines are read one after the other instead of cutting each other
 * short, a line is not repeated right away, and only the latest lines wait: a small child is
 * told one thing at a time.
 */
export class Narrator {
  private readonly waiting: string[] = [];
  private readonly saidAt = new Map<string, number>();
  private busy = false;
  /** The line being read now. */
  reading: string | null = null;

  constructor(
    private readonly rules: NarratorRules,
    private readonly speak: (line: string) => Promise<void>,
    /** False while the narrator must keep quiet (voice turned off, a friend is talking). */
    private readonly allowed: () => boolean,
    private readonly now: () => number = () => performance.now() / 1000,
    private readonly sleep: (seconds: number) => Promise<void> = (s) => new Promise((resolve) => setTimeout(resolve, s * 1000)),
  ) {}

  /** Lines waiting for their turn. */
  get pending(): readonly string[] {
    return this.waiting;
  }

  /** Asks for a line to be read. False when it is not needed: said a moment ago, or already on its way. */
  say(line: string, repeatAfter = this.rules.repeatAfter): boolean {
    const text = line.trim();
    if (!text || !this.allowed()) return false;
    const key = text.toLowerCase();
    const at = this.now();
    const last = this.saidAt.get(key);
    if (last !== undefined && at - last < repeatAfter) return false;
    // Already being said, alone or inside a longer line (a fish's name right after "You caught: …").
    if ([this.reading, ...this.waiting].some((l) => l?.toLowerCase().includes(key))) return false;
    if (this.saidAt.size > 60) for (const [k, t] of this.saidAt) if (at - t > 120) this.saidAt.delete(k);
    this.saidAt.set(key, at);
    this.waiting.push(text);
    while (this.waiting.length > this.rules.pending) this.waiting.shift();
    if (!this.busy) void this.run();
    return true;
  }

  /** Forgets the lines that were waiting. */
  clear(): void {
    this.waiting.length = 0;
  }

  private async run(): Promise<void> {
    this.busy = true;
    for (;;) {
      const line = this.waiting.shift();
      if (line === undefined) break;
      if (!this.allowed()) {
        this.clear();
        break;
      }
      this.reading = line;
      await Promise.race([this.speak(line).catch(() => undefined), this.sleep(this.rules.lead + this.rules.perChar * line.length)]);
      this.reading = null;
      await this.sleep(this.rules.gap);
    }
    this.busy = false;
  }
}
