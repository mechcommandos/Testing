import type { KeyValueStore } from '../../core/save';

/**
 * Photo album (1.2): small pictures the child takes in photo mode. They live next to the save,
 * one list per game, and never leave the device.
 */
export interface Photo {
  /** JPEG data URL (small: a few tens of kilobytes). */
  src: string;
  zone: string;
  day: number;
}

export const MAX_PHOTOS = 12;

/** Newest first; the oldest ones make room. */
export function addPhoto(list: readonly Photo[], photo: Photo, max = MAX_PHOTOS): Photo[] {
  return [photo, ...list].slice(0, max);
}

export function removePhoto(list: readonly Photo[], index: number): Photo[] {
  return list.filter((_, i) => i !== index);
}

function parse(text: string | null): Photo[] {
  if (!text) return [];
  try {
    const raw: unknown = JSON.parse(text);
    if (!Array.isArray(raw)) return [];
    return (raw as Array<Record<string, unknown>>).filter((p): p is Record<string, unknown> & Photo => !!p && typeof p.src === 'string' && p.src.startsWith('data:image/') && typeof p.zone === 'string' && typeof p.day === 'number').slice(0, MAX_PHOTOS);
  } catch {
    return [];
  }
}

export class PhotoStore {
  list: Photo[] = [];

  constructor(
    private readonly store: () => Promise<KeyValueStore>,
    private readonly key: string,
  ) {}

  async load(): Promise<Photo[]> {
    try {
      this.list = parse((await (await this.store()).get({ key: this.key })).value);
    } catch {
      this.list = [];
    }
    return this.list;
  }

  private async write(): Promise<void> {
    try {
      await (await this.store()).set({ key: this.key, value: JSON.stringify(this.list) });
    } catch {
      /* storage full: the picture stays for this session only */
    }
  }

  add(photo: Photo): Promise<void> {
    this.list = addPhoto(this.list, photo);
    return this.write();
  }

  remove(index: number): Promise<void> {
    this.list = removePhoto(this.list, index);
    return this.write();
  }
}
