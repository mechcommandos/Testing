import type { BuzzData } from './data';

export interface SpeciesEntry {
  /** Times observed. */
  count: number;
  /** In-game day of the first sighting. */
  firstDay: number;
}
export type SpeciesAlbumState = Record<string, SpeciesEntry>;

/** The album of the 40 species: observed (never caught), by planet. */
export class SpeciesAlbum {
  readonly state: SpeciesAlbumState;

  constructor(state: SpeciesAlbumState = {}) {
    this.state = { ...state };
  }

  /** Returns true the first time a species is observed. */
  observe(species: string, day: number): boolean {
    const e = this.state[species];
    if (e) {
      e.count += 1;
      return false;
    }
    this.state[species] = { count: 1, firstDay: day };
    return true;
  }

  has(species: string): boolean {
    return !!this.state[species];
  }

  progress(data: BuzzData, planet?: string): { found: number; total: number } {
    const list = data.creatures.filter((c) => !planet || c.planet === planet);
    return { found: list.filter((c) => this.has(c.id)).length, total: list.length };
  }
}
