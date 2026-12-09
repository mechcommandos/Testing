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
 *  - a gradient in each atlas tile (D31): the tile's colour is a little lighter toward its top and darker
 *    toward its bottom, so shapes mapped over a tile are no longer one flat colour (its centre is unchanged);
 *  - the planet sky's neighbours and shooting stars (D31): `skyBodies` (direction, angular radius),
 *    `skyTints` (colour, ring), `skyBands`, `skyFx` (shooting stars on);
 * Every patch must apply exactly once; a pipeline change that breaks one fails loudly (and in tests).
 */
export const ADAPTED_UNIFORMS = ['viewProjection', 'sunDir', 'nightTint', 'weatherLight', 'wind', 'horizonColor', 'seaFade', 'eyePos', 'haze', 'skyBodies', 'skyTints', 'skyBands', 'skyFx'] as const;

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
  { find: 'uniform float time, daylight;', replace: 'uniform float time, daylight, weatherLight;\nuniform vec3 sunDir, nightTint, horizonColor, eyePos;\nuniform vec2 seaFade;\nuniform vec3 haze;\nuniform vec4 skyBodies[5];\nuniform vec4 skyTints[5];\nuniform vec3 skyBands[5];\nuniform float skyFx;' },
  { find: 'normalize(vec3(-.4,.85,.35))', replace: 'normalize(sunDir)' },
  // Planet sky (D30): round stars drawn by the shader, sharp at any angle, each with its own slow twinkle.
  // D33: the sky turns night blue toward the top (the planet's own hue stays near the horizon), with two
  // layers of stars and a few that sparkle. Nothing is drawn well below the horizon, where the ground hides the sky
  // (a quarter of the frame time in software rendering otherwise).
  // They sit on a grid over the upper half of the sky and fade toward the horizon.
  {
    find: 'c=texture2D(atlas,vUV).rgb*mix(.58,1.0,daylight);',
    replace:
      'c=texture2D(atlas,vUV).rgb*mix(.58,1.0,daylight);\n  vec3 sd=-normalize(vNormal);\n  c=mix(c,vec3(.07,.09,.26),mix(.7,.93,smoothstep(-.05,.5,sd.y)));\n  vec3 air=c;\n  if(sd.y>-.34){\n  vec2 sp=sd.xz/(1.0+abs(sd.y))*34.0;\n  vec2 sc=floor(sp);\n  vec2 sf=fract(sp)-.5-(vec2(hash(sc),hash(sc+7.3))-.5)*.6;\n  float star=step(.72,hash(sc+3.7))*(1.0-smoothstep(.03,.1,length(sf)))*(.6+.4*sin(time*1.3+hash(sc)*40.0));\n  vec2 tp=sp*2.3+11.0;\n  vec2 tc=floor(tp);\n  vec2 tf=fract(tp)-.5-(vec2(hash(tc),hash(tc+7.3))-.5)*.6;\n  star+=.55*step(.66,hash(tc+1.9))*(1.0-smoothstep(.04,.12,length(tf)));\n  // A few stars sparkle now and then: a short flash with four thin rays.\n  float sph=fract(time*.11+hash(sc+5.5));\n  float flash=step(.5,skyFx)*step(.93,hash(sc+3.7))*smoothstep(0.0,.05,sph)*(1.0-smoothstep(.05,.2,sph));\n  vec2 sa=abs(sf);\n  star+=flash*(max(0.0,1.0-min(sa.x,sa.y)*45.0)*(1.0-smoothstep(.05,.3,max(sa.x,sa.y)))+1.0-smoothstep(.03,.15,length(sf)));\n  c+=star*smoothstep(-.32,-.14,sd.y)*mix(1.0,.85,daylight)*vec3(1.0,.96,.86);\n  // Neighbour planets (D31): plain discs with a soft day side, a pale band and sometimes a ring.\n  for(int i=0;i<5;i++){\n    vec4 pb=skyBodies[i];\n    if(pb.w<=0.0)continue;\n    vec3 po=(sd-pb.xyz)/pb.w;\n    float pa=length(po);\n    if(pa>2.2)continue;\n    vec3 px=normalize(cross(vec3(0.0,1.0,0.0),pb.xyz));\n    vec3 py=cross(pb.xyz,px);\n    vec2 pq=vec2(dot(po,px),dot(po,py));\n    float disc=1.0-smoothstep(.93,1.0,pa);\n    vec3 pn=normalize(po-pb.xyz*sqrt(max(0.0,1.0-pa*pa)));\n    float lit=.66+.34*smoothstep(-.4,.6,dot(pn,normalize(sunDir)));\n    float stripe=smoothstep(.5,.72,.5+.5*sin(pq.y*4.6+float(i)*1.7));\n    vec3 pc=mix(skyTints[i].rgb,skyBands[i],stripe*.55)*lit*mix(.74,1.0,daylight);\n    vec2 rq=vec2(pq.x*.93+pq.y*.37,(pq.y*.93-pq.x*.37)/.3);\n    float rr=length(rq);\n    float ring=skyTints[i].a*smoothstep(1.32,1.4,rr)*(1.0-smoothstep(1.86,1.94,rr))*(1.0-disc*step(0.0,rq.y));\n    c=mix(c,mix(pc,air,.26),disc);\n    c=mix(c,mix(skyBands[i]*mix(.62,1.0,daylight),air,.3),ring*.85);\n  }\n  // A shooting star now and then: a short bright streak that fades behind its head.\n  float slot=floor(time/5.0);\n  float su=fract(time/5.0)*5.0/.85;\n  if(skyFx>.5&&su<1.0&&hash(vec2(slot,2.2))>.45){\n    float saz=hash(vec2(slot,1.7))*6.2832;\n    float sel=.02+.6*hash(vec2(slot,5.1));\n    vec3 s0=vec3(cos(saz)*cos(sel),sin(sel),sin(saz)*cos(sel));\n    vec3 sx=normalize(cross(s0,vec3(0.0,1.0,0.0)));\n    vec3 sv=normalize(sx*(hash(vec2(slot,9.4))-.5)*2.4+cross(s0,sx)*.8);\n    vec3 sh=normalize(s0+sv*su*.42);\n    sv=normalize(sv-sh*dot(sv,sh));\n    vec3 sq=sd-sh;\n    sq-=sh*dot(sq,sh);\n    float along=dot(sq,-sv);\n    float across=length(sq+sv*along);\n    float streak=step(.9,dot(sd,sh))*(1.0-smoothstep(.0014,.0055,across))*smoothstep(-.005,0.0,along)*(1.0-smoothstep(0.0,.16,along))*sin(su*3.14159);\n    c+=streak*mix(1.0,.6,daylight)*vec3(1.0,.97,.9);\n  }\n  }',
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
      'c=texture2D(atlas,vUV).rgb*(1.0+.2*(fract(vUV.y*8.0)-.5))*mix(vec3(1.0),tone,.5);\n  float rim=pow(1.0-max(dot(normalize(vNormal),normalize(eyePos-vWorld)),0.0),3.0);\n  c+=rim*.22*smoothstep(-.3,.5,normalize(vNormal).y)*mix(vec3(1.0),foam,.5);\n  c*=.94+.06*normalize(vNormal).y;\n  c+=horizonColor*.05*max(normalize(vNormal).y,0.0)*step(.001,haze.z);\n  c*=mix(.86,1.0,smoothstep(0.0,.55,vLift));',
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
