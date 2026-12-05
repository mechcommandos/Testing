/**
 * Local night lights (1.4: the floodlights of the festival island).
 *
 * The game has no Babylon lights: every shader darkens itself at night with `nightTint`. A lamp
 * here is a pool of light on the ground: a centre (x, y, z), a radius, a colour and a strength.
 * Shaders add the pools to their night lighting, never past full daylight, so a lit area looks
 * like the day with a warm tint and nothing burns out. Strength 0 (the default) costs nothing visible.
 */
export const LAMP_COUNT = 4;
export const LAMP_UNIFORMS = ['lampPool', 'lampTint'] as const;

/** GLSL: declare once in a fragment shader, then `lit = withLamps(lit, vWorld);`. */
export const LAMP_GLSL = `
uniform vec4 lampPool[${LAMP_COUNT}];
uniform vec4 lampTint[${LAMP_COUNT}];
vec3 lampLight(vec3 p){
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${LAMP_COUNT}; i++) {
    vec2 d = (p.xz - lampPool[i].xz) / max(lampPool[i].w, 0.01);
    float f = max(0.0, 1.0 - dot(d, d));
    // Only near the ground of the pool: high things (the sky, far cliffs) stay dark.
    float h = 1.0 - smoothstep(6.0, 12.0, abs(p.y - lampPool[i].y));
    s += lampTint[i].rgb * (lampTint[i].a * f * f * h);
  }
  return s;
}
vec3 withLamps(vec3 lit, vec3 p){ return min(lit + lampLight(p), max(lit, vec3(1.0))); }
`;

export interface LampPool {
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Linear RGB, 0..1. */
  color: { r: number; g: number; b: number };
  strength: number;
}

/** Packs up to LAMP_COUNT pools into the two uniform arrays (missing pools are off). */
export function packLamps(pools: readonly LampPool[]): { pool: number[]; tint: number[] } {
  const pool: number[] = [];
  const tint: number[] = [];
  for (let i = 0; i < LAMP_COUNT; i++) {
    const p = pools[i];
    pool.push(p?.x ?? 0, p?.y ?? 0, p?.z ?? 0, p?.radius ?? 1);
    tint.push(p?.color.r ?? 0, p?.color.g ?? 0, p?.color.b ?? 0, p ? Math.max(0, p.strength) : 0);
  }
  return { pool, tint };
}

/** Same falloff as the shader, for tests and gameplay checks: light added at (x, z) by one pool. */
export function poolLight(p: LampPool, x: number, z: number): number {
  const dx = (x - p.x) / Math.max(p.radius, 0.01);
  const dz = (z - p.z) / Math.max(p.radius, 0.01);
  const f = Math.max(0, 1 - (dx * dx + dz * dz));
  return Math.max(0, p.strength) * f * f;
}
