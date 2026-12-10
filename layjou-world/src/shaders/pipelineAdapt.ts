import { LAMP_GLSL, LAMP_UNIFORMS } from './lamps';
import { SOFT_GLSL, SOFT_UNIFORMS } from './soft';

/**
 * Load-time adaptation of the pipeline shaders (src/shaders/materials.js stays untouched).
 *
 * The pipeline effects are written for single meshes with a fixed light. The game needs:
 *  - instancing (thin instances for vegetation, instances for repeated props): world -> finalWorld;
 *  - a moving sun (day/night): fixed light vector -> `sunDir`;
 *  - night and weather darkening: `nightTint`, `weatherLight` applied to every effect but the sky,
 *    whose gradient already follows `daylight`;
 *  - local night lights (floodlights): pools of light added to the night tint, see lamps.ts;
 *  - the soft look (melted ramp bands, sky/ground tint, rim light, distance haze), see soft.ts;
 *  - coloured ink outlines on characters (the pipeline's `outline` effect), see world/ink.ts;
 *  - wind strength for the grass sway: `wind`;
 *  - a round sea: the water melts into the sky's horizon color between `seaFade.x` and `seaFade.y`
 *    meters from the archipelago center, so its edge is never seen (no square corners on the horizon).
 * Every patch must apply exactly once; a pipeline change that breaks one fails loudly (and in tests).
 */
export const ADAPTED_UNIFORMS = ['viewProjection', 'sunDir', 'nightTint', 'weatherLight', 'wind', 'horizonColor', 'seaFade', 'eye', 'inkShade', 'inkPush', 'inkPixels', 'inkScreen', ...LAMP_UNIFORMS, ...SOFT_UNIFORMS] as const;

interface Patch {
  find: string;
  replace: string;
}

const VERTEX_PATCHES: Patch[] = [
  {
    find: 'uniform mat4 world, worldViewProjection;',
    replace: '#include<instancesDeclaration>\nuniform mat4 viewProjection;\nuniform float wind, inkPush, inkPixels;\nuniform vec2 inkScreen;\nuniform vec3 eye;\nvarying float vFoot;',
  },
  // Height above the model's own origin: the foot of a prop is shaded a little darker.
  { find: 'void main(){', replace: 'void main(){\n#include<instancesVertex>\n  vFoot=position.y;' },
  { find: 'world[3].z)*min(max(p.y,0.0),1.0)*0.07;', replace: 'finalWorld[3].z+finalWorld[3].x)*min(max(p.y,0.0),1.0)*0.07*wind;' },
  { find: 'vWorld=(world*vec4(p,1.0)).xyz;', replace: 'vWorld=(finalWorld*vec4(p,1.0)).xyz;' },
  { find: 'vNormal=normalize(mat3(world)*normal);', replace: 'vNormal=normalize(mat3(finalWorld)*normal);' },
  // Ink hulls are pushed a little away from the camera: they still show around the silhouette, but no
  // longer peek out around the bumps of a face (eyes, cheeks) that belong to the same part. They are
  // widened on screen, not in the world: the line is `inkPixels` CSS pixels wide at any distance.
  {
    find: 'gl_Position=worldViewProjection*vec4(p,1.0);',
    replace: 'gl_Position=viewProjection*vec4(vWorld,1.0);\n#ifdef OUTLINE\n  vec4 inkPos=viewProjection*vec4(vWorld+normalize(vWorld-eye)*inkPush,1.0);\n  vec2 inkDir=(viewProjection*vec4(vNormal,0.0)).xy;\n  inkPos.xy+=inkDir*inversesqrt(max(dot(inkDir,inkDir),1e-8))*inkPixels*2.0/inkScreen*inkPos.w;\n  gl_Position=inkPos;\n#endif',
  },
];

const FRAGMENT_PATCHES: Patch[] = [
  // Sea: one even color. The pipeline reads foam from the zone atlas through the plane's UVs, which
  // on the archipelago-wide water plane printed random light patches; shore foam is drawn by the
  // terrain shader instead. The wave glints stay, softer.
  { find: 'float edge=smoothstep(.72,.93,texture2D(atlas,vUV).r);', replace: 'float edge=0.0;' },
  { find: 'c=mix(lagoon,foam,clamp(.17*w+', replace: 'c=mix(lagoon,foam,clamp(.06*w+' },
  { find: 'uniform float time, daylight;', replace: `uniform float time, daylight, weatherLight;\nuniform vec3 sunDir, nightTint, horizonColor;\nuniform vec2 seaFade;\nuniform vec3 eye;\nuniform vec2 inkShade;\nvarying float vFoot;\n${LAMP_GLSL}${SOFT_GLSL}` },
  { find: 'vec3 tone=texture2D(ramp,vec2((floor(l*4.0)+.5)/4.0,.5)).rgb;', replace: 'vec3 tone=softTone(ramp,l);' },
  {
    find: 'c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.36);',
    replace: 'c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.36);\n  c=softShade(c,normalize(vNormal),eye-vWorld,vFoot);\n#ifdef GRASS\n  c*=softTip(vFoot);\n#endif',
  },
  { find: 'normalize(vec3(-.4,.85,.35))', replace: 'normalize(sunDir)' },
  // Ink outlines (1.6): a dark shade of the surface's own colour rather than flat ink, so the line
  // reads as a soft edge. inkShade.x: how dark, inkShade.y: how much of the surface colour.
  { find: 'c=ink;', replace: 'c=mix(ink,texture2D(atlas,vUV).rgb*inkShade.x,inkShade.y);' },
  {
    find: 'gl_FragColor=vec4(c,alpha);',
    replace:
      'vec3 lit=vec3(weatherLight);\n#ifndef SKY\n  lit*=withLamps(mix(nightTint,vec3(1.0),daylight),vWorld);\n#endif\n  c*=lit;\n#if !defined(WATER)&&!defined(SKY)&&!defined(CLOUD)&&!defined(MIST)\n  c=softGrade(softHaze(c,horizonColor*lit,eye-vWorld));\n#endif\n#ifdef WATER\n  c=softWater(c,horizonColor,foam*lit,eye-vWorld,w,daylight);\n  c=mix(c,horizonColor,smoothstep(seaFade.x,seaFade.y,length(vWorld.xz)));\n#endif\n  gl_FragColor=vec4(c,alpha);',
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
