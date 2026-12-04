import type { BuzzData } from './data';

export interface PlanetAssets {
  planet: string;
  zone: string;
  /** Every asset id the planet scene needs (before dependency closure), deduplicated. */
  ids: string[];
  models: string[];
  textures: string[];
  audio: string[];
  /** Heightmaps are read as raw bytes (16-bit precision). */
  bytes: string[];
  /** Packs whose manifests must be indexed first. */
  packs: string[];
}

/**
 * Pure: the asset list of one planet, from its zone (terrain, surfaces, sky, props, characters, wildlife),
 * the Pastelia extension (map, night music, ambience, wildlife) and the ship / ride preview on Pastelia.
 */
export function planetAssets(data: BuzzData, planetId: string): PlanetAssets {
  const zone = data.zones.get(planetId);
  const entry = data.universe.planets.find((p) => p.id === planetId);
  if (!zone || !entry) throw new Error(`Unknown planet ${planetId}`);
  const ext = data.extensions.find((e) => e.zone === zone.id);
  const models = new Set<string>([zone.terrain]);
  const textures = new Set<string>([zone.atlas, zone.splat, zone.sky, zone.particle]);
  const audio = new Set<string>([zone.music]);
  for (const id of [zone.map, ext?.map]) if (id) textures.add(id);
  for (const id of [zone.nightMusic, zone.ambience, ext?.nightMusic, ext?.ambience]) if (id) audio.add(id);
  for (const p of zone.props) models.add(p.model);
  for (const c of zone.characters) {
    const alien = data.aliens.find((a) => a.id === c.speaker);
    const model = c.model ?? alien?.model;
    if (model) models.add(model);
    if (alien) audio.add(alien.sound);
  }
  for (const s of [...(zone.wildlife ?? []), ...(ext?.wildlife ?? [])]) {
    const creature = data.creatures.find((c) => c.id === s);
    if (creature) models.add(creature.model);
  }
  if (zone.ship) {
    const cabin = data.cabins.find((c) => c.id === zone.ship);
    if (cabin) {
      models.add(cabin.dormant);
      models.add(cabin.restored);
      for (const part of cabin.parts) models.add(part.model);
    }
  }
  if (zone.preview) {
    const ride = data.rides.find((r) => r.id === zone.preview);
    if (ride) {
      models.add('ruin' in ride ? ride.ruin : ride.dormant);
      models.add(ride.restored);
    }
  }
  const bytes = [zone.heightmap];
  const ids = [...models, ...textures, ...bytes, ...audio];
  return { planet: planetId, zone: zone.id, ids: [...new Set(ids)], models: [...models], textures: [...textures], audio: [...audio], bytes, packs: entry.packs };
}
