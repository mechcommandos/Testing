import type { MovementSettings } from '../data/schemas';
import type { PlanetPhysics } from '../data/buzzSchemas';

/**
 * World movement tuned for a planet: gravity scales the fall and the jump speed follows g^0.25, so a
 * low-gravity jump goes higher (apex ~ 1/sqrt(g)) and lasts longer (air time ~ g^-0.75) without leaving the
 * 24 m planet: on Nébuleuse (g = 0.45) about 1.35x higher and 1.8x longer than in World.
 */
export function movementFor(base: MovementSettings, planet: Pick<PlanetPhysics, 'gravity' | 'jumpScale'>): MovementSettings {
  const g = planet.gravity;
  return {
    ...base,
    gravity: base.gravity * g,
    jumpSpeed: base.jumpSpeed * Math.pow(g, 0.25) * planet.jumpScale,
    maxFallSpeed: base.maxFallSpeed * Math.sqrt(g),
    glide: { ...base.glide, fallSpeed: base.glide.fallSpeed * Math.sqrt(g) },
  };
}

/** Apex height and air time of a standing jump, for the HUD hint and the tests. */
export function jumpProfile(m: Pick<MovementSettings, 'gravity' | 'jumpSpeed'>): { height: number; airTime: number } {
  return { height: (m.jumpSpeed * m.jumpSpeed) / (2 * m.gravity), airTime: (2 * m.jumpSpeed) / m.gravity };
}
