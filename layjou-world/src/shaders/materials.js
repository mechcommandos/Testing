/** Babylon ShaderMaterial factory. Supply the application's Babylon namespace. */
export const effects = ['toon','outline','water','grass','sky','cloud','mist'];
const vertex = `
precision highp float;
attribute vec3 position, normal;
attribute vec2 uv;
uniform mat4 world, worldViewProjection;
uniform float time, outlineWidth;
varying vec2 vUV;
varying vec3 vWorld, vNormal;
void main(){
  vec3 p=position;
  #ifdef OUTLINE
  p+=normal*outlineWidth;
  #endif
  #ifdef GRASS
  p.x+=sin(time*1.7+p.x*2.7+world[3].z)*min(max(p.y,0.0),1.0)*0.07;
  #endif
  #ifdef WATER
  p.y+=0.035*sin(p.x*2.0+time)+0.018*cos(p.z*3.1-time);
  #endif
  vUV=uv;
  vWorld=(world*vec4(p,1.0)).xyz;
  vNormal=normalize(mat3(world)*normal);
  gl_Position=worldViewProjection*vec4(p,1.0);
}`;
const fragment = `
precision highp float;
varying vec2 vUV;
varying vec3 vWorld,vNormal;
uniform sampler2D atlas,ramp;
uniform vec3 ink,foam,lagoon,sky,plum,mint;
uniform float time, daylight;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}
float field(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main(){
  vec3 c; float alpha=1.0;
  #if defined(OUTLINE)
  c=ink;
  #elif defined(WATER)
  float w=sin(vWorld.x*4.0+time+sin(vWorld.z*2.7))*0.5+0.5;
  float edge=smoothstep(.72,.93,texture2D(atlas,vUV).r);
  c=mix(lagoon,foam,clamp(.17*w+edge*(.40+.58*smoothstep(.76,.97,w)),0.0,1.0));
  #elif defined(SKY)
  c=mix(mix(ink,plum,vUV.y),mix(foam,sky,vUV.y),daylight);
  #elif defined(CLOUD)
  float n=field(vUV*5.0+vec2(time*.025,0.0))*.65+field(vUV*13.0)*.35;
  alpha=smoothstep(.38,.60,n)*smoothstep(0.0,.13,min(min(vUV.x,1.0-vUV.x),min(vUV.y,1.0-vUV.y)));
  c=mix(sky,foam,n);
  #elif defined(MIST)
  alpha=(.10+.32*field(vUV*6.0+time*.018))*sin(vUV.y*3.14159);
  c=mix(plum,foam,daylight);
  #else
  float l=clamp(dot(normalize(vNormal),normalize(vec3(-.4,.85,.35)))*.5+.5,0.0,.999);
  vec3 tone=texture2D(ramp,vec2((floor(l*4.0)+.5)/4.0,.5)).rgb;
  c=texture2D(atlas,vUV).rgb*mix(vec3(1.0),tone,.36);
  #endif
  gl_FragColor=vec4(c,alpha);
}`;
export function shaderSource(effect){
  if(!effects.includes(effect))throw new Error('Unknown world shader '+effect);
  const define='#define '+effect.toUpperCase()+'\n';
  return {vertexSource:define+vertex,fragmentSource:define+fragment};
}
export function createWorldMaterial(B,scene,effect,{atlas,ramp,palette}){
  const transparent=['mist','cloud'].includes(effect);
  const material=new B.ShaderMaterial('world-'+effect,scene,shaderSource(effect),{
    attributes:['position','normal','uv'],
    uniforms:['world','worldViewProjection','time','outlineWidth','daylight','ink','foam','lagoon','sky','plum','mint'],
    samplers:['atlas','ramp'],needAlphaBlending:transparent
  });
  for(const key of ['ink','foam','lagoon','sky','plum','mint'])material.setColor3(key,B.Color3.FromHexString(palette[key]));
  material.setFloat('outlineWidth',.015);material.setFloat('time',0);material.setFloat('daylight',1);
  if(atlas)material.setTexture('atlas',atlas);
  if(ramp)material.setTexture('ramp',ramp);
  if(effect==='outline'){material.backFaceCulling=true;material.cullBackFaces=false;}
  if(transparent)material.disableDepthWrite=true;
  return material;
}
