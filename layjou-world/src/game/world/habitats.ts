import type { Season } from './seasons';

export interface Habitat {
  zone: string;
  /** Missing = all year. */
  seasons?: readonly Season[];
}

/**
 * Species (fish or butterflies) found on an island in a season. A species with no habitat entry
 * keeps its pipeline biome, all year.
 */
export function speciesHere<T extends { id: string; biome: string }>(species: readonly T[], habitats: Readonly<Record<string, readonly Habitat[]>>, zone: string, season: Season): T[] {
  return species.filter((s) => {
    const h = habitats[s.id];
    if (!h) return s.biome === zone;
    return h.some((x) => x.zone === zone && (!x.seasons || x.seasons.includes(season)));
  });
}
