/**
 * Load-time adaptation of the pipeline shaders (src/shaders/materials.js stays untouched).
 *
 * The pipeline effects are written for single meshes with a fixed light. The game needs:
 *  - instancing (thin instances for vegetation, instances for repeated props): world -> finalWorld;
 *  - a moving sun (day/night): fixed light vector -> `sunDir`;
 *  - night and weather darkening: `nightTint`, `weatherLight` applied to every effect but the sky,
 *    whose gradient already follows `daylight`;
 *  - wind strength for the grass sway: `wind`;
 *  - a round sea: the water melts into the sky's horizon color between `seaFade.x` and `seaFade.y`
 *    meters from the archipelago center, so its edge is never seen (no square corners on the horizon).
 * Every patch must apply exactly once; a pipeline change that breaks one fails loudly (and in tests).
 */
export const ADAPTED_UNIFORMS = ['viewProjection', 'sunDir', 'nightTint', 'weatherLight', 'wind', 'horizonColor', 'seaFade', 'eyePos'] as const;

interface Patch {
  find: string;
  replace: string;
}

const VERTEX_PATCHES: Patch[] = [
  {
    find: 'uniform mat4 world, worldViewProjection;',
    replace: '#include<instancesDeclaration>\nuniform mat4 viewProjection;\nuniform float wind;',
  },
  { find: 'void main(){', replace: 'void main(){\n#include<instancesVertex>' },
  { find: 'world[3].z)*min(max(p.y,0.0),1.0)*0.07;', replace: 'finalWorld[3].z+finalWorld[3].x)*min(max(p.y,0.0),1.0)*0.07*wind;' },
  { find: 'vWorld=(world*vec4(p,1.0)).xyz;', replace: 'vWorld=(finalWorld*vec4(p,1.0)).xyz;' },
  { find: 'vNormal=normalize(mat3(world)*normal);', replace: 'vNormal=normalize(mat3(finalWorld)*normal);' },
  { find: 'gl_Position=worldViewProjection*vec4(p,1.0);', replace: 'gl_Position=viewProjection*vec4(vWorld,1.0);' },
  // Buzz pipeline (2026-12-04): floating dust offsets by the instance origin.
  { find: 'sin(time*.45+world[3].x);', replace: 'sin(time*.45+finalWorld[3].x);' },
  { find: 'cos(time*.32+world[3].z);', replace: 'cos(time*.32+finalWorld[3].z);' },
];

const FRAGMENT_PATCHES: Patch[] = [
  // Sea: one even color. The pipeline reads foam from the zone atlas through the plane's UVs, which
  // on the archipelago-wide water plane printed random light patches; shore foam is drawn by the
  // terrain shader instead. The wave glints stay, softer.
  { find: 'float edge=smoothstep(.72,.93,texture2D(atlas,vUV).r);', replace: 'float edge=0.0;' },
  { find: 'c=mix(lagoon,foam,clamp(.17*w+', replace: 'c=mix(lagoon,foam,clamp(.06*w+' },
  { find: 'uniform float time, daylight;', replace: 'uniform float time, daylight, weatherLight;\nuniform vec3 sunDir, nightTint, horizonColor, eyePos;\nuniform vec2 seaFade;' },
  { find: 'normalize(vec3(-.4,.85,.35))', replace: 'normalize(sunDir)' },
  // Toon: deeper shade bands and a soft rim of light facing the camera, so shapes read against the ground.
  {
    find: 'c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.36);',
    replace:
      'c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.5);\n  float rim=pow(1.0-max(dot(normalize(vNormal),normalize(eyePos-vWorld)),0.0),3.0);\n  c+=rim*.22*smoothstep(-.3,.5,normalize(vNormal).y)*mix(vec3(1.0),foam,.5);',
  },
  {
    find: 'gl_FragColor=vec4(c,alpha);',
    replace:
      '#if !defined(SKY) && !defined(PLANET_SKY) && !defined(HYPERSPACE)\n  c*=mix(nightTint,vec3(1.0),daylight);\n#endif\n  c*=weatherLight;\n#ifdef WATER\n  c=mix(c,horizonColor,smoothstep(seaFade.x,seaFade.y,length(vWorld.xz)));\n#endif\n  gl_FragColor=vec4(c,alpha);',
  },
];

function apply(source: string, patches: Patch[], stage: string): string {
  let out = source;
  for (const p of patches) {
    const count = out.split(p.find).length - 1;
    if (count !== 1) throw new Error(`Pipeline shader changed: ${stage} patch "${p.find}" matched ${count} times`);
    out = out.replace(p.find, p.replace);
  }
  return out;
}

export function adaptSource(src: { vertexSource: string; fragmentSource: string }): { vertexSource: string; fragmentSource: string } {
  return {
    vertexSource: apply(src.vertexSource, VERTEX_PATCHES, 'vertex'),
    fragmentSource: apply(src.fragmentSource, FRAGMENT_PATCHES, 'fragment'),
  };
}
