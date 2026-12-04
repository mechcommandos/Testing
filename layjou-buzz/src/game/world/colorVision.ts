import { Effect } from '@babylonjs/core/Materials/effect';
import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess';
import type { Camera } from '@babylonjs/core/Cameras/camera';

export type ColorVisionMode = 'off' | 'protanopia' | 'deuteranopia' | 'tritanopia';

/**
 * Colour aid (daltonization, Fidaner et al.): the colours a type of colour blindness confuses are
 * simulated in LMS space, and the lost difference is moved to channels that remain visible. Reds
 * and greens (ripe fruit, rare fish, flowers, flags) separate again by brightness and blue.
 * The same maths runs in the shader and here (unit tests).
 */
export function daltonize(rgb: readonly [number, number, number], mode: ColorVisionMode): [number, number, number] {
  const [r, g, b] = rgb;
  if (mode === 'off') return [r, g, b];
  const L = 17.8824 * r + 43.5161 * g + 4.11935 * b;
  const M = 3.45565 * r + 27.1554 * g + 3.86714 * b;
  const S = 0.0299566 * r + 0.184309 * g + 1.46709 * b;
  let l = L;
  let m = M;
  let s = S;
  if (mode === 'protanopia') l = 2.02344 * M - 2.52581 * S;
  else if (mode === 'deuteranopia') m = 0.494207 * L + 1.24827 * S;
  else s = -0.395913 * L + 0.801109 * M;
  const sim = [
    0.0809444479 * l - 0.130504409 * m + 0.116721066 * s,
    -0.0102485335 * l + 0.0540193266 * m - 0.113614708 * s,
    -0.000365296938 * l - 0.00412161469 * m + 0.693511405 * s,
  ] as const;
  const er = r - sim[0];
  const eg = g - sim[1];
  const eb = b - sim[2];
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return [clamp(r), clamp(g + 0.7 * er + eg), clamp(b + 0.7 * er + eb)];
}

const fragment = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
void main(void){
  vec4 c=texture2D(textureSampler,vUV);
  float L=17.8824*c.r+43.5161*c.g+4.11935*c.b;
  float M=3.45565*c.r+27.1554*c.g+3.86714*c.b;
  float S=0.0299566*c.r+0.184309*c.g+1.46709*c.b;
  float l=L;float m=M;float s=S;
#ifdef PROTANOPIA
  l=2.02344*M-2.52581*S;
#endif
#ifdef DEUTERANOPIA
  m=0.494207*L+1.24827*S;
#endif
#ifdef TRITANOPIA
  s=-0.395913*L+0.801109*M;
#endif
  vec3 sim=vec3(0.0809444479*l-0.130504409*m+0.116721066*s,-0.0102485335*l+0.0540193266*m-0.113614708*s,-0.000365296938*l-0.00412161469*m+0.693511405*s);
  vec3 e=c.rgb-sim;
  gl_FragColor=vec4(clamp(c.rgb+vec3(0.0,0.7*e.r+e.g,0.7*e.r+e.b),0.0,1.0),c.a);
}`;

/** The full-screen pass, only while a mode is chosen (no cost when off). */
export class ColorVisionFilter {
  private pass: PostProcess | null = null;
  mode: ColorVisionMode = 'off';

  constructor(private readonly camera: Camera) {
    Effect.ShadersStore['layjouColorVisionFragmentShader'] ??= fragment;
  }

  set(mode: ColorVisionMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.pass?.dispose(this.camera);
    this.pass = null;
    if (mode === 'off') return;
    this.pass = new PostProcess('color-vision', 'layjouColorVision', [], ['textureSampler'], 1, this.camera, undefined, this.camera.getEngine(), false, `#define ${mode.toUpperCase()}`);
  }
}
