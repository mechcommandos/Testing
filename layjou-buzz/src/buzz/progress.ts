import type { Universe } from '../data/buzzSchemas';

export type PlanetStatus = 'open' | 'locked';

export interface StarMapEntry {
  planet: string;
  name: string;
  status: PlanetStatus;
  /** Event that opens the planet (null for the first one). */
  requiresEvent: string | null;
}

/** Pure: the star map, in universe order. A planet opens once its `requiresEvent` has happened. */
export function starMap(universe: Universe, events: ReadonlySet<string>): StarMapEntry[] {
  return universe.planets.map((p) => ({
    planet: p.id,
    name: p.name,
    requiresEvent: p.requiresEvent ?? null,
    status: !p.requiresEvent || events.has(p.requiresEvent) ? 'open' : 'locked',
  }));
}

export function canTravel(universe: Universe, events: ReadonlySet<string>, planetId: string): boolean {
  return starMap(universe, events).some((e) => e.planet === planetId && e.status === 'open');
}
