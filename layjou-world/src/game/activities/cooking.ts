import type { Gameplay } from '../../data/schemas';

/**
 * Cooking mini-game (pure): a cursor sweeps 0..1 back and forth; each press scores a hit if the
 * cursor is inside the target zone. Every round moves the zone. Quality = hits (0..rounds), never
 * a failure: a 4-year-old always gets the dish.
 */
export class CookingGame {
  cursor = 0;
  private dir = 1;
  round = 0;
  hits = 0;
  zone = { start: 0, end: 0 };

  constructor(
    private readonly s: Gameplay['cooking'],
    private readonly random: () => number,
  ) {
    this.placeZone();
  }

  private placeZone(): void {
    const start = 0.1 + this.random() * (0.9 - this.s.zoneWidth - 0.1);
    this.zone = { start, end: start + this.s.zoneWidth };
  }

  get done(): boolean {
    return this.round >= this.s.rounds;
  }

  get stars(): number {
    return Math.max(1, Math.round((this.hits / this.s.rounds) * 3));
  }

  update(dt: number): void {
    if (this.done) return;
    this.cursor += this.dir * this.s.cursorSpeed * dt;
    if (this.cursor >= 1) {
      this.cursor = 2 - this.cursor;
      this.dir = -1;
    } else if (this.cursor <= 0) {
      this.cursor = -this.cursor;
      this.dir = 1;
    }
  }

  press(): 'hit' | 'miss' | null {
    if (this.done) return null;
    const hit = this.cursor >= this.zone.start && this.cursor <= this.zone.end;
    if (hit) this.hits++;
    this.round++;
    if (!this.done) this.placeZone();
    return hit ? 'hit' : 'miss';
  }
}
