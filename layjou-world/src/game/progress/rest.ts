/**
 * The break reminder an adult can turn on (settings, behind the parental gate). It counts the
 * time the game is really played: not in the background, not on the title screen, not while the
 * break card is up. Nothing is stored or sent anywhere; the count starts again when the app opens.
 */
export interface RestRules {
  /** Choices offered to the adult, in minutes (0 = no reminder). */
  options: readonly number[];
  /** Seconds before the break at which the child is told it is coming. */
  warnSeconds: number;
}

export type RestSignal = 'soon' | 'now' | null;

export class RestTimer {
  private played = 0;
  private warned = false;

  constructor(private readonly rules: RestRules) {}

  /** Seconds played since the last break. */
  get seconds(): number {
    return this.played;
  }

  /** Counts `dt` seconds of play. 'soon' once before the break, 'now' when it is due, null otherwise. */
  update(dt: number, minutes: number): RestSignal {
    this.played += dt;
    if (minutes <= 0) return null;
    const limit = minutes * 60;
    if (this.played >= limit) return 'now';
    // A short limit has no warning: it would come right at the start.
    if (!this.warned && limit >= this.rules.warnSeconds * 2 && this.played >= limit - this.rules.warnSeconds) {
      this.warned = true;
      return 'soon';
    }
    return null;
  }

  /** A new period starts (the adult let the child go on, or changed the setting). */
  reset(): void {
    this.played = 0;
    this.warned = false;
  }
}
