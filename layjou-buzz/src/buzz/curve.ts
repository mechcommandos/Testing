import type { Scene } from '@babylonjs/core/scene';
import type { Material } from '@babylonjs/core/Materials/material';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Effect } from '@babylonjs/core/Materials/effect';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import { Matrix } from '@babylonjs/core/Maths/math.vector';
import type { Observer } from '@babylonjs/core/Misc/observable';

/**
 * The round planet (D28). Gameplay happens on a flat ground that repeats every `period` metres (surface.ts):
 * walking straight ahead brings the player back where they started. At draw time every vertex shader bends
 * that ground into a sphere of radius `radius` around the player, and brings each point to its copy nearest
 * to the player: the horizon curves, far things sink behind it and lean outwards, and the world wraps with
 * no seam to see (the seam is half a period away, on the far side of the sphere).
 *
 * It works on any material without touching its shader: the bend is appended to the end of the vertex
 * shader, where it reads the clip position back into world space, moves it, and projects the move.
 * Sky materials (sky dome, sky bodies) opt out with `metadata.flat`.
 */
export const CURVE_UNIFORMS = ['curveInvView', 'curveViewProj', 'curveA', 'curveB'];

const GLSL = `
uniform mat4 curveInvView;
uniform mat4 curveViewProj;
// x: sphere radius (0: no bend), y: period (0: no wrap), zw: centre (x, z).
uniform vec4 curveA;
// x: centre height, yzw: projection terms (x scale, y scale, w from view z).
uniform vec4 curveB;
float curveFold() { return curveA.y > 0.0 ? min(0.42 * curveA.y, 1.7 * curveA.x) : 1.7 * curveA.x; }
void curveApply(inout vec4 c) {
  if (curveA.x <= 0.0 && curveA.y <= 0.0) return;
  vec3 w = (curveInvView * vec4(c.x / curveB.y, c.y / curveB.z, c.w / curveB.w, 1.0)).xyz;
  vec2 d = w.xz - curveA.zw;
  if (curveA.y > 0.0) d -= curveA.y * floor(d / curveA.y + 0.5);
  vec3 n = vec3(curveA.z + d.x, w.y, curveA.w + d.y);
  if (curveA.x > 0.0) {
    float r = length(d);
    // Far behind the planet (and across the seam, half a period away): fold into the antipode, so that
    // nothing torn by the wrap can show.
    if (r > curveFold()) { c += curveViewProj * vec4(vec3(curveA.z, curveB.x - 2.0 * curveA.x, curveA.w) - w, 0.0); return; }
    float t = min(r / curveA.x, 3.0);
    float h = max(curveA.x + w.y - curveB.x, 0.0);
    float s = r > 1e-4 ? h * sin(t) / r : 1.0;
    n = vec3(curveA.z + d.x * s, curveB.x + h * cos(t) - curveA.x, curveA.w + d.y * s);
  }
  c += curveViewProj * vec4(n - w, 0.0);
}
`;

/** Pure: a vertex shader with the bend appended (declarations before main, the call at its end). */
export function bendVertex(code: string): string {
  if (code.includes('curveApply(')) return code;
  const main = code.search(/void\s+main\s*\(/);
  const end = code.lastIndexOf('}');
  if (main < 0 || end < main) return code;
  return code.slice(0, main) + GLSL + code.slice(main, end) + '  curveApply(gl_Position);\n' + code.slice(end);
}

interface CurveState {
  radius: number;
  period: number;
  x: number;
  y: number;
  z: number;
}

/** Bends every material of a scene; `set` turns the planet on (or off with radius and period 0). */
export class Curve {
  private readonly state: CurveState = { radius: 0, period: 0, x: 0, y: 0, z: 0 };
  private readonly invView = new Matrix();
  private readonly viewProj = new Matrix();
  private readonly proj = [1, 1, -1];
  private readonly a = [0, 0, 0, 0];
  private readonly b = [0, 1, 1, -1];
  private readonly done = new WeakSet<Material>();
  private readonly observers: Observer<unknown>[] = [];
  private restore: () => void = () => undefined;

  constructor(scene: Scene) {
    for (const m of scene.materials) this.bend(m);
    // A material joins the scene from inside its constructor, before its own fields are set; the scene's
    // announcement comes later still, often after its shader is built. So the bend is attached right after
    // the constructor returns (a microtask), before any frame can build the shader.
    const add = scene.addMaterial.bind(scene);
    this.restore = () => (scene.addMaterial = add);
    scene.addMaterial = (m: Material) => {
      add(m);
      queueMicrotask(() => this.bend(m));
    };
    this.observers.push(scene.onBeforeCameraRenderObservable.add((c) => this.camera(c)) as Observer<unknown>);
  }

  /** The sphere radius, the period, and the centre (the player's feet). */
  set(radius: number, period: number, x = 0, y = 0, z = 0): void {
    Object.assign(this.state, { radius, period, x, y, z });
  }

  get active(): boolean {
    return this.state.radius > 0 || this.state.period > 0;
  }

  /** Pure maths of the shader, for gameplay that needs to know where something is drawn (and tests). */
  bendPoint(x: number, y: number, z: number): [number, number, number] {
    return bendPoint(this.state, x, y, z);
  }

  private camera(c: Camera): void {
    const view = c.getViewMatrix();
    const p = c.getProjectionMatrix().m;
    view.invertToRef(this.invView);
    view.multiplyToRef(c.getProjectionMatrix(), this.viewProj);
    this.proj[0] = p[0]!;
    this.proj[1] = p[5]!;
    this.proj[2] = p[11]!;
    const s = this.state;
    this.a[0] = s.radius;
    this.a[1] = s.period;
    this.a[2] = s.x;
    this.a[3] = s.z;
    this.b[0] = s.y;
    this.b[1] = this.proj[0]!;
    this.b[2] = this.proj[1]!;
    this.b[3] = this.proj[2]!;
  }

  private bend(m: Material): void {
    if (this.done.has(m)) return;
    this.done.add(m);
    // Read when the shader is built: a material may be marked flat right after its creation.
    const flat = () => !!(m.metadata as { flat?: boolean } | null)?.flat;
    if (m instanceof ShaderMaterial) {
      type Path = string | { vertex?: string; vertexSource?: string; fragment?: string; fragmentSource?: string };
      let resolved: { vertexSource: string; fragmentSource: string } | null = null;
      const source = () => {
        if (resolved) return resolved;
        // Read late: the material is announced before its constructor has stored the shader path.
        const path = m.shaderPath as Path | undefined;
        if (!path) return null;
        const name = typeof path === 'string' ? { vertex: path, fragment: path } : path;
        const vertex = name.vertexSource ?? Effect.ShadersStore[`${name.vertex}VertexShader`];
        const fragment = name.fragmentSource ?? Effect.ShadersStore[`${name.fragment}FragmentShader`] ?? Effect.ShadersStore[`${name.fragment}PixelShader`];
        if (!vertex || !fragment) return null;
        resolved = { vertexSource: bendVertex(vertex), fragmentSource: fragment };
        return resolved;
      };
      const previous = m.customShaderNameResolve;
      m.customShaderNameResolve = (shaderName, uniforms, uniformBuffers, samplers, defines, attributes, options) => {
        // ShaderMaterial passes its name here, not its shader path: hand the path back when not bending.
        const base = previous ? previous(shaderName, uniforms, uniformBuffers, samplers, defines, attributes, options) : (m.shaderPath as string);
        const src = flat() ? null : source();
        if (!src) return base;
        uniforms.push(...CURVE_UNIFORMS);
        return src as unknown as string;
      };
    } else {
      const previous = m.customShaderNameResolve;
      m.customShaderNameResolve = (shaderName, uniforms, uniformBuffers, samplers, defines, attributes, options) => {
        const base = previous ? previous(shaderName, uniforms, uniformBuffers, samplers, defines, attributes, options) : shaderName;
        if (flat()) return base;
        uniforms.push(...CURVE_UNIFORMS);
        if (options) {
          const before = options.processFinalCode;
          options.processFinalCode = (type, code) => {
            const out = before ? before(type, code) : code;
            return type === 'vertex' ? bendVertex(out) : out;
          };
        }
        return base;
      };
    }
    m.onBindObservable.add(() => {
      const effect = m.getEffect();
      if (!effect || flat()) return;
      effect.setMatrix('curveInvView', this.invView);
      effect.setMatrix('curveViewProj', this.viewProj);
      effect.setFloat4('curveA', this.a[0]!, this.a[1]!, this.a[2]!, this.a[3]!);
      effect.setFloat4('curveB', this.b[0]!, this.b[1]!, this.b[2]!, this.b[3]!);
    });
  }

  dispose(): void {
    for (const o of this.observers) o.remove();
    this.restore();
  }
}

/** Pure: beyond this distance from the player everything is behind the planet (folded into the antipode). */
export function foldDistance(s: { radius: number; period: number }): number {
  return s.period > 0 ? Math.min(0.42 * s.period, 1.7 * s.radius) : 1.7 * s.radius;
}

/** Pure: where the shader draws a ground point (centre, radius and period of `s`). */
export function bendPoint(s: CurveState, x: number, y: number, z: number): [number, number, number] {
  let dx = x - s.x;
  let dz = z - s.z;
  if (s.period > 0) {
    dx -= s.period * Math.floor(dx / s.period + 0.5);
    dz -= s.period * Math.floor(dz / s.period + 0.5);
  }
  if (s.radius <= 0) return [s.x + dx, y, s.z + dz];
  const r = Math.hypot(dx, dz);
  if (r > foldDistance(s)) return [s.x, s.y - 2 * s.radius, s.z];
  const t = Math.min(r / s.radius, 3);
  const h = Math.max(s.radius + y - s.y, 0);
  const k = r > 1e-4 ? (h * Math.sin(t)) / r : 1;
  return [s.x + dx * k, s.y + h * Math.cos(t) - s.radius, s.z + dz * k];
}
