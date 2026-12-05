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
 *  - a soft look (D30): shade bands that melt into each other, a touch of sky light from above, a darker
 *    foot that anchors each object on the ground (`vLift`, the height above the model's origin), and a
 *    light haze toward the horizon colour with the distance (`haze`: near, far, strength);
 * Every patch must apply exactly once; a pipeline change that breaks one fails loudly (and in tests).
 */
export const ADAPTED_UNIFORMS = ['viewProjection', 'sunDir', 'nightTint', 'weatherLight', 'wind', 'horizonColor', 'seaFade', 'eyePos', 'haze'] as const;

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
  { find: 'varying vec3 vWorld, vNormal;', replace: 'varying vec3 vWorld, vNormal;\nvarying float vLift;' },
  { find: 'vUV=uv;', replace: 'vUV=uv;\n  vLift=position.y;' },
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
  { find: 'uniform float time, daylight;', replace: 'uniform float time, daylight, weatherLight;\nuniform vec3 sunDir, nightTint, horizonColor, eyePos;\nuniform vec2 seaFade;\nuniform vec3 haze;' },
  { find: 'normalize(vec3(-.4,.85,.35))', replace: 'normalize(sunDir)' },
  // Planet sky (D30): round stars drawn by the shader, sharp at any angle, each with its own slow twinkle.
  // They sit on a grid over the upper half of the sky and fade toward the horizon.
  {
    find: 'c=texture2D(atlas,vUV).rgb*mix(.58,1.0,daylight);',
    replace:
      'c=texture2D(atlas,vUV).rgb*mix(.58,1.0,daylight);\n  vec3 sd=-normalize(vNormal);\n  vec2 sp=sd.xz/(1.0+abs(sd.y))*34.0;\n  vec2 sc=floor(sp);\n  vec2 sf=fract(sp)-.5-(vec2(hash(sc),hash(sc+7.3))-.5)*.6;\n  float star=step(.86,hash(sc+3.7))*(1.0-smoothstep(.03,.11,length(sf)))*(.55+.45*sin(time*1.3+hash(sc)*40.0));\n  c+=star*smoothstep(.08,.45,sd.y)*mix(1.0,.55,daylight)*vec3(1.0,.96,.86);',
  },
  { find: 'varying vec3 vWorld,vNormal;', replace: 'varying vec3 vWorld,vNormal;\nvarying float vLift;' },
  // Soft bands: each shade band melts into the next one over its last third instead of a hard step.
  {
    find: 'vec3 tone=texture2D(ramp,vec2((floor(l*4.0)+.5)/4.0,.5)).rgb;',
    replace:
      'float band=floor(l*4.0);\n  vec3 tone=mix(texture2D(ramp,vec2((band+.5)/4.0,.5)).rgb,texture2D(ramp,vec2((min(band+1.0,3.0)+.5)/4.0,.5)).rgb,smoothstep(.6,1.0,fract(l*4.0)));',
  },
  // Toon: deeper shade bands and a soft rim of light facing the camera, so shapes read against the ground.
  {
    find: 'c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.36);',
    replace:
      'c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.5);\n  float rim=pow(1.0-max(dot(normalize(vNormal),normalize(eyePos-vWorld)),0.0),3.0);\n  c+=rim*.22*smoothstep(-.3,.5,normalize(vNormal).y)*mix(vec3(1.0),foam,.5);\n  c*=.94+.06*normalize(vNormal).y;\n  c+=horizonColor*.05*max(normalize(vNormal).y,0.0)*step(.001,haze.z);\n  c*=mix(.86,1.0,smoothstep(0.0,.55,vLift));',
  },
  {
    find: 'gl_FragColor=vec4(c,alpha);',
    replace:
      '#if !defined(SKY) && !defined(PLANET_SKY) && !defined(HYPERSPACE)\n  c=mix(c,horizonColor,smoothstep(haze.x,haze.y,distance(eyePos,vWorld))*haze.z);\n  c*=mix(nightTint,vec3(1.0),daylight);\n#endif\n  c*=weatherLight;\n#ifdef WATER\n  c=mix(c,horizonColor,smoothstep(seaFade.x,seaFade.y,length(vWorld.xz)));\n#endif\n  gl_FragColor=vec4(c,alpha);',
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
