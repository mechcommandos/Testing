/**
 * Splat-map terrain shader (the pipeline's materials.js has no terrain effect).
 *
 * Each of the 4 splat channels gets a base / shade / accent palette color and two pattern amounts
 * (ripple = wind ripples for sand, speckle = pebbles, flowers, shells). Channel borders are
 * perturbed by noise and sharpened so zones read as organic patches instead of blurry gradients.
 * A wet band and an animated foam line follow the water level. Lighting uses the shared toon ramp.
 * Cost: ~7 value-noise lookups per pixel, no texture other than splat + ramp.
 */
export const terrainVertex = `
precision highp float;
attribute vec3 position, normal;
attribute vec2 uv;
uniform mat4 world, worldViewProjection;
varying vec2 vUV;
varying vec3 vNormal, vWorld;
void main(){
  vUV = uv;
  vNormal = normalize(mat3(world) * normal);
  vWorld = (world * vec4(position, 1.0)).xyz;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`;

export const terrainFragment = `
precision highp float;
varying vec2 vUV;
varying vec3 vNormal, vWorld;
uniform sampler2D splat, ramp;
uniform vec3 base0, base1, base2, base3;
uniform vec3 shade0, shade1, shade2, shade3;
uniform vec3 accent0, accent1, accent2, accent3;
uniform vec4 ripple, speckle;
uniform vec3 wetColor, foamColor;
uniform vec3 lightDir, nightTint;
uniform float daylight, weatherLight, time, waterLevel, wetHeight, foamWidth, sharpness, patternScale;
uniform vec2 origin;
uniform vec3 cliffColor, cliffShade, warmColor, coolColor, snowColor, deepColor, hazeColor, underwaterColor, eye;
uniform float macroStrength, snowLine, caustics, hazeDensity, underwater;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){ return vnoise(p) * 0.55 + vnoise(p * 2.03 + 7.1) * 0.3 + vnoise(p * 4.1 + 3.7) * 0.15; }

vec3 channel(vec3 b, vec3 s, vec3 a, float rip, float spk, float tone, float rippleLine, float dots){
  float t = clamp(tone + rippleLine * rip, 0.0, 1.0);
  vec3 c = mix(b, s, smoothstep(0.42, 0.78, t));
  return mix(c, a, dots * spk * 3.0);
}

// Animated caustics: two drifting noise layers, bright where they meet.
float caustic(vec2 p, float t){
  vec2 q = p + vec2(t * 0.22, t * 0.15);
  float a = vnoise(q * 1.4);
  float b = vnoise(q * 2.3 - vec2(t * 0.31, -t * 0.12) + 5.0);
  return pow(clamp(1.0 - abs(a - b) * 3.5, 0.0, 1.0), 5.0);
}
void main(){
  vec2 P = (vWorld.xz - origin) * patternScale;
  float large = fbm(P * 0.18);
  float detail = vnoise(P * 1.7);
  float tone = large * 0.75 + detail * 0.25;
  // Wind ripples: wavy parallel lines bent by the large noise.
  float rippleLine = smoothstep(0.55, 1.0, sin(P.x * 2.6 + P.y * 1.1 + large * 7.0) * 0.5 + 0.5);
  // Speckles: sparse round dots on a jittered grid (pebbles, shells, flowers).
  vec2 cell = floor(P * 2.5);
  vec2 local = fract(P * 2.5) - 0.5 - (vec2(hash(cell), hash(cell + 9.3)) - 0.5) * 0.5;
  float dots = step(0.82, hash(cell + 3.1)) * (1.0 - smoothstep(0.08, 0.14, length(local)));

  // Organic borders: perturb the splat weights with noise, then sharpen.
  vec4 w = texture2D(splat, vUV);
  vec4 jitter = vec4(vnoise(P * 0.9), vnoise(P * 0.9 + 11.0), vnoise(P * 0.9 + 23.0), vnoise(P * 0.9 + 37.0));
  w = pow(max(w * (0.55 + jitter * 0.9), 0.0), vec4(sharpness));
  w /= max(w.r + w.g + w.b + w.a, 0.0001);

  vec3 c =
    channel(base0, shade0, accent0, ripple.x, speckle.x, tone, rippleLine, dots) * w.r +
    channel(base1, shade1, accent1, ripple.y, speckle.y, tone, rippleLine, dots) * w.g +
    channel(base2, shade2, accent2, ripple.z, speckle.z, tone, rippleLine, dots) * w.b +
    channel(base3, shade3, accent3, ripple.w, speckle.w, tone, rippleLine, dots) * w.a;

  vec3 n = normalize(vNormal);
  // Macro variation: warm sunny patches and cool damp hollows, tens of meters wide.
  float macro = fbm(P * 0.05 + 3.3);
  c = mix(c, mix(c, warmColor, 0.45), smoothstep(0.58, 0.82, macro) * macroStrength);
  c = mix(c, mix(c, coolColor, 0.5), smoothstep(0.42, 0.18, macro) * macroStrength);
  // Fine grain (blades, grit) so close ground never looks flat.
  c *= 0.965 + 0.05 * vnoise(P * 6.0);
  // Cliffs: steep slopes show layered rock.
  float cliff = 1.0 - smoothstep(0.6, 0.8, n.y + (detail - 0.5) * 0.12);
  vec3 rock = mix(cliffColor, cliffShade, smoothstep(0.35, 0.7, fbm(P * 0.7 + 9.0)));
  rock *= 1.0 - 0.12 * step(0.55, fract((vWorld.y + large * 0.7) * 1.8));
  c = mix(c, rock, cliff);
  // Snow above the snow line (mountain), only where it can settle.
  float snow = smoothstep(snowLine - 0.5, snowLine + 0.3, vWorld.y + (large - 0.5) * 1.6) * smoothstep(0.5, 0.78, n.y);
  // Snowfields, not a white sheet: patches that thin out toward their edges.
  snow *= smoothstep(0.6, 0.72, fbm(P * 0.09 + 21.0));
  c = mix(c, snowColor, snow);
  // Shoreline: wet sand just above the water, plus a soft animated foam line.
  float above = vWorld.y - waterLevel;
  // Under the water: sand turns turquoise with depth, caustics dance on the seabed.
  float depth = max(0.0, -above);
  c = mix(c, deepColor, clamp(depth / 5.0, 0.0, 0.75));
  c += caustic(P * 0.8, time) * caustics * exp(-depth * 0.3) * step(0.02, depth);
  float wet = 1.0 - smoothstep(0.0, wetHeight, above);
  c = mix(c, wetColor * 0.92, wet * 0.6);
  float surge = 0.5 + 0.5 * sin(time * 0.9 + large * 6.0);
  float foam = (1.0 - smoothstep(0.0, foamWidth, abs(above - foamWidth * surge))) * step(-0.05, above);
  c = mix(c, foamColor, foam * 0.75);

  // Toon lighting (shared ramp) and a gentle slope shade.
  float l = clamp(dot(n, normalize(lightDir)) * 0.5 + 0.5, 0.0, 0.999);
  // Soft bands: each shade band melts into the next over its last third.
  float band = floor(l * 4.0);
  vec3 toneRamp = mix(texture2D(ramp, vec2((band + 0.5) / 4.0, 0.5)).rgb, texture2D(ramp, vec2((min(band + 1.0, 3.0) + 0.5) / 4.0, 0.5)).rgb, smoothstep(0.6, 1.0, fract(l * 4.0)));
  c *= mix(vec3(1.0), toneRamp, 0.28);
  c *= mix(0.86, 1.0, smoothstep(0.55, 0.95, n.y));
  vec3 lit = mix(nightTint, vec3(1.0), daylight) * weatherLight;
  c *= lit;
  // Aerial perspective: far islands fade into the sky; under water, into turquoise.
  float dist = length(vWorld - eye);
  float k = mix((1.0 - exp(-dist * hazeDensity)) * 0.85, 1.0 - exp(-dist * 0.045), underwater);
  c = mix(c, mix(hazeColor, underwaterColor, underwater) * lit, k);
  gl_FragColor = vec4(c, 1.0);
}`;
