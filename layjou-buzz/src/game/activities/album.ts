/** Collection album (plain JSON, saved at step 8): first catch day, count, and best fish length. */
export interface AlbumEntry {
  count: number;
  firstDay: number;
  bestCm?: number;
  bestStars?: number;
}
export type AlbumState = Record<'fish' | 'bugs' | 'dishes', Record<string, AlbumEntry>>;

export class Album {
  readonly state: AlbumState;

  constructor(state?: AlbumState) {
    this.state = state ?? { fish: {}, bugs: {}, dishes: {} };
  }

  /** Records a catch or a dish; returns true for a new species / recipe or a new record. */
  record(section: keyof AlbumState, id: string, day: number, extra: { cm?: number; stars?: number } = {}): { isNew: boolean; isRecord: boolean } {
    const book = this.state[section];
    const e = book[id];
    if (!e) {
      book[id] = { count: 1, firstDay: day, ...(extra.cm !== undefined ? { bestCm: extra.cm } : {}), ...(extra.stars !== undefined ? { bestStars: extra.stars } : {}) };
      return { isNew: true, isRecord: false };
    }
    e.count++;
    let isRecord = false;
    if (extra.cm !== undefined && extra.cm > (e.bestCm ?? 0)) {
      e.bestCm = extra.cm;
      isRecord = true;
    }
    if (extra.stars !== undefined && extra.stars > (e.bestStars ?? 0)) {
      e.bestStars = extra.stars;
      isRecord = true;
    }
    return { isNew: false, isRecord };
  }

  has(section: keyof AlbumState, id: string): boolean {
    return id in this.state[section];
  }

  progress(section: keyof AlbumState, total: number): { found: number; total: number } {
    return { found: Object.keys(this.state[section]).length, total };
  }
}
