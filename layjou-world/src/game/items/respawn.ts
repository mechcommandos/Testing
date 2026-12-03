/** Remembers what was taken and when, in absolute game hours (day * 24 + hour). Plain JSON for the save. */
export class Respawns {
  constructor(readonly taken: Record<string, number> = {}) {}

  take(key: string, nowHours: number): void {
    this.taken[key] = nowHours;
  }

  available(key: string, nowHours: number, respawnHours: number): boolean {
    const at = this.taken[key];
    return at === undefined || nowHours - at >= respawnHours;
  }

  /** Keys whose respawn delay has elapsed; they are forgotten. */
  due(nowHours: number, delayFor: (key: string) => number): string[] {
    const out: string[] = [];
    for (const [k, at] of Object.entries(this.taken)) {
      if (nowHours - at >= delayFor(k)) {
        out.push(k);
        delete this.taken[k];
      }
    }
    return out;
  }
}
