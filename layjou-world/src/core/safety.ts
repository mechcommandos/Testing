export interface SafetyRules {
  /** Seconds a game must keep failing before it is called stuck. */
  seconds: number;
  /** ... and the number of failed frames in a row (a slow phone draws few frames per second). */
  frames: number;
  /** Seconds the graphics may stay lost (a phone short of memory) before the game is called stuck. */
  contextLostSeconds: number;
}

/**
 * Tells a game that has a bad moment from a game that is stuck. A frame that fails now and then
 * costs nothing (it is drawn anyway). A game whose frames all fail for several seconds is stuck:
 * the child sees a card with a button instead of a frozen picture.
 */
export class FrameGuard {
  private since: number | null = null;
  private failed = 0;
  private tripped = false;

  constructor(private readonly rules: SafetyRules) {}

  get stuck(): boolean {
    return this.tripped;
  }

  /** A frame went well: the run of failures ends. */
  ok(): void {
    this.since = null;
    this.failed = 0;
  }

  /** A frame failed at `now` (ms). True once, when the failures have lasted long enough. */
  fail(now: number): boolean {
    this.since ??= now;
    this.failed++;
    if (this.tripped || this.failed < this.rules.frames || now - this.since < this.rules.seconds * 1000) return false;
    this.tripped = true;
    return true;
  }
}
