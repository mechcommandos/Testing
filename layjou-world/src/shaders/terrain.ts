/**
 * Splat-map terrain shader. Not provided by the asset pipeline (src/shaders/materials.js has no terrain effect),
 * so it is written here with the same toon-ramp lighting as the pipeline's toon effect.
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
uniform vec3 c0, c1, c2, c3;
uniform vec3 lightDir;
uniform float daylight;
void main(){
  vec4 w = texture2D(splat, vUV);
  float sum = max(w.r + w.g + w.b + w.a, 0.001);
  vec3 base = (c0 * w.r + c1 * w.g + c2 * w.b + c3 * w.a) / sum;
  float l = clamp(dot(normalize(vNormal), normalize(lightDir)) * 0.5 + 0.5, 0.0, 0.999);
  vec3 tone = texture2D(ramp, vec2((floor(l * 4.0) + 0.5) / 4.0, 0.5)).rgb;
  vec3 c = base * mix(vec3(1.0), tone, 0.36);
  gl_FragColor = vec4(c * mix(0.45, 1.0, daylight), 1.0);
}`;
