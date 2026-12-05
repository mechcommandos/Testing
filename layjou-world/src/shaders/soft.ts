/**
 * Soft look (1.5): the same colours, a gentler light.
 *
 *  - softTone: the 4 bands of the toon ramp melt into each other over a narrow edge, so round
 *    shapes read as round instead of faceted;
 *  - softShade: a hint of sky on faces looking up and of warm ground on faces looking down, a
 *    thin cream rim light around silhouettes, and a slightly darker foot that sits props on the ground;
 *  - softHaze: props and characters fade into the horizon with distance, like the terrain already does;
 *  - softGrade: the darkest tones lean towards the palette's plum instead of grey;
 *  - step 3: the sea mirrors the sky where it is seen at a low angle and glints in the sun (softWater),
 *    and grass, flowers and bushes are darker at the foot and lighter at the tip (softTip).
 *
 * Everything is a few instructions per pixel in shaders that already run: no extra texture, pass
 * or draw call. Strengths are uniforms (engine.json → render.soft), so 0 switches an effect off.
 */
export const SOFT_UNIFORMS = ['softA', 'softB', 'softC', 'softSky', 'softBounce', 'softRim', 'softDeep'] as const;

export const SOFT_GLSL = `
uniform vec4 softA; // x band softness, y ambient tint, z rim light, w haze density
uniform vec4 softB; // x grounding, y grade
uniform vec4 softC; // x water sky reflection, y water sparkle, z grass tip
uniform vec3 softSky, softBounce, softRim, softDeep;
vec3 softTone(sampler2D r, float l){
  // One bilinear fetch between the centres of two neighbouring bands (the ramp is 4 texels, clamped).
  float b = clamp(l, 0.0, 0.999) * 4.0 - 0.5;
  float i = floor(b);
  float t = smoothstep(0.5 - softA.x, 0.5 + softA.x, b - i);
  return texture2D(r, vec2((i + 0.5 + t) * 0.25, 0.5)).rgb;
}
// d: from the surface to the camera, not normalized.
vec3 softShade(vec3 c, vec3 n, vec3 d, float footY){
  float up = n.y * 0.5 + 0.5;
  c *= mix(vec3(1.0), mix(softBounce, softSky, up), softA.y);
  c *= mix(1.0 - softB.x, 1.0, smoothstep(0.0, 0.4, footY));
  // Silhouettes only: flat tops seen at a low angle (roofs, crates, parasols) keep their colour.
  float f = 1.0 - max(dot(n, d) * inversesqrt(dot(d, d)), 0.0);
  f *= f;
  float rim = f * f * softA.z * (1.0 - 0.85 * n.y * n.y);
  // Towards the rim colour, never past it: pale surfaces do not burn out.
  return c + (softRim - c) * rim;
}
vec3 softHaze(vec3 c, vec3 haze, vec3 d){
  return mix(c, haze, (1.0 - exp(-length(d) * softA.w)) * 0.85);
}
// d: from the water to the camera; wave: the 0..1 swell the water shader already computes.
// The sea takes the sky's colour at a low angle; the crests glint by day.
vec3 softWater(vec3 c, vec3 skyColor, vec3 glint, vec3 d, float wave, float daylight){
  float f = 1.0 - abs(d.y) * inversesqrt(dot(d, d));
  f *= f;
  c = mix(c, skyColor, f * f * softC.x);
  return c + (glint - c) * smoothstep(0.9, 1.0, wave) * (softC.y * daylight);
}
float softTip(float footY){
  return mix(1.0 - softC.z, 1.0 + softC.z * 0.5, smoothstep(0.0, 0.5, footY));
}
vec3 softGrade(vec3 c){
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(c, c * softDeep, softB.y * (1.0 - smoothstep(0.0, 0.45, lum)));
}
`;

export interface SoftRules {
  /** Half-width of the melt between two ramp bands, in bands (0 = hard steps, 0.5 = fully smooth). */
  bandSoftness: number;
  /** Strength of the sky / ground tint on faces looking up / down (0..1). */
  ambient: number;
  /** Strength of the rim light (0..1). */
  rim: number;
  /** Props fade with distance: multiplier of the terrain haze density (1 = same as the ground). */
  haze: number;
  /** How much darker the foot of a prop is (0..1). */
  grounding: number;
  /** How much the darkest tones lean towards the `deep` colour (0..1). */
  grade: number;
  /** Palette keys. */
  colors: { sky: string; bounce: string; rim: string; deep: string };
  /** Screen vignette: opacity at the corners (0 = none). */
  vignette: number;
  /** Step 3. Sea: how much it mirrors the sky at a low angle, and the strength of the sun glints. */
  water: { reflection: number; sparkle: number };
  /** Plants that sway: how much darker the foot and lighter the tip are. */
  grassTip: number;
  /** Fireflies on clear nights: how many at once, palette colour, size in meters. */
  fireflies: { count: number; color: string; size: number };
}

export interface SoftUniforms {
  a: [number, number, number, number];
  b: [number, number, number, number];
  c: [number, number, number, number];
  sky: [number, number, number];
  bounce: [number, number, number];
  rim: [number, number, number];
  deep: [number, number, number];
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** A colour as a pure tint: same hue, brightness 1, so multiplying by it shifts the hue only. */
export function tintOf(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex);
  const lum = Math.max(0.01, 0.299 * r + 0.587 * g + 0.114 * b);
  return [r / lum, g / lum, b / lum];
}

/**
 * Uniform values for the rules. `detail` false (low graphics preset) drops the rim light, the
 * distance haze on props and the sea glints; `hazeDensity` is the terrain's, so props and ground fade alike.
 */
export function softUniforms(rules: SoftRules, color: (key: string) => string, hazeDensity: number, detail = true): SoftUniforms {
  return {
    a: [Math.max(0.001, Math.min(0.5, rules.bandSoftness)), rules.ambient, detail ? rules.rim : 0, detail ? hazeDensity * rules.haze : 0],
    b: [rules.grounding, rules.grade, 0, 0],
    c: [rules.water.reflection, detail ? rules.water.sparkle : 0, rules.grassTip, 0],
    sky: tintOf(color(rules.colors.sky)),
    bounce: tintOf(color(rules.colors.bounce)),
    rim: rgb(color(rules.colors.rim)),
    deep: tintOf(color(rules.colors.deep)),
  };
}

/** CPU twin of softTone's blend factor, for tests: 0 = lower band, 1 = upper band. */
export function bandBlend(l: number, softness: number): { band: number; t: number } {
  const b = Math.min(0.999, Math.max(0, l)) * 4 - 0.5;
  const i = Math.floor(b);
  const s = Math.max(0.001, softness);
  const x = Math.min(1, Math.max(0, (b - i - (0.5 - s)) / (2 * s)));
  return { band: i, t: x * x * (3 - 2 * x) };
}
