import type { Scene } from '@babylonjs/core/scene';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { AssetLoader } from '../../core/loader';
import type { Fish, Gameplay } from '../../data/schemas';
import type { WorldMaterials } from './materials';
import { toonForModel } from './zone';

const css = `
.lw-underwater{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .35s;
  background:radial-gradient(ellipse at 50% -10%,#87e4de55,#16c3c633 40%,#12639477 100%)}
.lw-underwater.on{opacity:1}
.lw-underwater::before{content:'';position:absolute;inset:-20% -10% 0 -10%;opacity:.35;mix-blend-mode:screen;
  background:repeating-linear-gradient(100deg,#ffffff00 0 34px,#ffffff40 40px,#ffffff00 58px 120px);
  animation:lw-rays 9s ease-in-out infinite alternate;transform-origin:50% 0}
@keyframes lw-rays{from{transform:skewX(-6deg) translateX(-3%)}to{transform:skewX(6deg) translateX(3%)}}
@media (prefers-reduced-motion: reduce){.lw-underwater::before{animation:none}}
`;

/** Surface seen from below: a bright, rippling turquoise ceiling (visible only from under the water). */
const ceilingVertex = `
precision highp float;
attribute vec3 position;
uniform mat4 world, worldViewProjection;
varying vec3 vWorld;
void main(){ vWorld = (world * vec4(position, 1.0)).xyz; gl_Position = worldViewProjection * vec4(position, 1.0); }`;
const ceilingFragment = `
precision highp float;
varying vec3 vWorld;
uniform vec3 shallow, bright;
uniform float time, daylight;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 p = vWorld.xz * 0.35;
  float w = n(p + time * 0.2) * 0.6 + n(p * 2.3 - time * 0.27) * 0.4;
  vec3 c = mix(shallow, bright, smoothstep(0.55, 0.85, w));
  gl_FragColor = vec4(c * mix(0.35, 1.0, daylight), 0.82);
}`;

/**
 * Everything that makes diving feel like diving: the camera's turquoise veil with light rays (DOM,
 * free on the GPU), the rippling surface from below, and bubbles from the player while under.
 */
export class UnderwaterView {
  private readonly overlay = document.createElement('div');
  private readonly ceiling: Mesh;
  private readonly material: ShaderMaterial;
  private readonly bubbles: ParticleSystem;
  active = false;

  constructor(scene: Scene, waterLevel: number, size: number, colors: { shallow: string; bright: string }, bubbleTexture: Texture | null) {
    if (!document.getElementById('lw-underwater-css')) {
      const s = document.createElement('style');
      s.id = 'lw-underwater-css';
      s.textContent = css;
      document.head.append(s);
    }
    this.overlay.className = 'lw-underwater';
    this.overlay.setAttribute('aria-hidden', 'true');
    document.body.append(this.overlay);

    this.ceiling = CreateGround('water-ceiling', { width: size, height: size, subdivisions: 1 }, scene);
    this.ceiling.position.y = waterLevel - 0.02;
    this.ceiling.isPickable = false;
    this.material = new ShaderMaterial('water-ceiling', scene, { vertexSource: ceilingVertex, fragmentSource: ceilingFragment }, {
      attributes: ['position'],
      uniforms: ['world', 'worldViewProjection', 'shallow', 'bright', 'time', 'daylight'],
      needAlphaBlending: true,
    });
    this.material.setColor3('shallow', Color3.FromHexString(colors.shallow));
    this.material.setColor3('bright', Color3.FromHexString(colors.bright));
    this.material.backFaceCulling = false;
    this.ceiling.material = this.material;
    this.ceiling.setEnabled(false);

    this.bubbles = new ParticleSystem('bubbles', 40, scene);
    if (bubbleTexture) this.bubbles.particleTexture = bubbleTexture;
    this.bubbles.emitter = new Vector3();
    this.bubbles.minEmitBox = new Vector3(-0.15, 0, -0.15);
    this.bubbles.maxEmitBox = new Vector3(0.15, 0.2, 0.15);
    this.bubbles.direction1 = new Vector3(-0.15, 1, -0.15);
    this.bubbles.direction2 = new Vector3(0.15, 1.6, 0.15);
    this.bubbles.gravity = new Vector3(0, 0.6, 0);
    this.bubbles.minSize = 0.05;
    this.bubbles.maxSize = 0.16;
    this.bubbles.minLifeTime = 0.8;
    this.bubbles.maxLifeTime = 1.8;
    this.bubbles.emitRate = 0;
    this.bubbles.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.bubbles.color1 = new Color4(1, 1, 1, 0.9);
    this.bubbles.color2 = new Color4(0.85, 1, 1, 0.7);
    this.bubbles.colorDead = new Color4(1, 1, 1, 0);
    this.bubbles.start();
  }

  /** Call each frame. `diving`: the player is under water (bubbles); the camera height decides the view. */
  update(cameraY: number, waterLevel: number, player: { x: number; y: number; z: number }, diving: boolean, time: number, daylight: number): void {
    const under = cameraY < waterLevel - 0.05;
    if (under !== this.active) {
      this.active = under;
      this.overlay.classList.toggle('on', under);
      this.ceiling.setEnabled(under);
    }
    this.material.setFloat('time', time);
    this.material.setFloat('daylight', daylight);
    (this.bubbles.emitter as Vector3).set(player.x, player.y + 0.9, player.z);
    // Bubbles stop at the surface: lifetime is short and the rate drops near it.
    this.bubbles.emitRate = diving && player.y < waterLevel - 0.6 ? 14 : 0;
  }
}

interface Swimmer {
  node: TransformNode;
  /** Offset around the school center, and its own phase. */
  ox: number;
  oy: number;
  oz: number;
  phase: number;
  /** Personal wander target around its slot, re-drawn every few seconds. */
  wx: number;
  wy: number;
  wz: number;
  wanderIn: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface School {
  fish: Fish;
  cx: number;
  cz: number;
  cy: number;
  heading: number;
  turn: number;
  /** Speed multiplier easing toward `paceTarget`: pauses, cruising, sudden bursts. */
  pace: number;
  paceTarget: number;
  paceIn: number;
  /** Depth the school drifts toward, and when it next changes its mind. */
  cyTarget: number;
  moodIn: number;
  members: Swimmer[];
}

/**
 * Schools of the pipeline's fish (fish.json) around a swimming player: small species in bigger
 * schools, big ones alone or in pairs, each fish scaled from its real length range. They glide,
 * sway their bodies, and dart away when the player comes close. Instanced (one draw call per species).
 */
export class FishSchools {
  readonly schools: School[] = [];
  private pending = 0;
  private cooldown = 0;
  /** Schools kept around the diver (quality preset; defaults to the gameplay rule). */
  maxSchools: number;

  constructor(
    private readonly loader: AssetLoader,
    private readonly materials: WorldMaterials,
    private readonly rules: Gameplay['underwater'],
    private readonly species: readonly Fish[],
    private readonly random: () => number,
    private readonly ground: (x: number, z: number) => number,
    private readonly waterLevel: number,
  ) {
    this.maxSchools = rules.schools;
  }

  get count(): number {
    return this.schools.reduce((n, s) => n + s.members.length, 0);
  }

  private readonly protos = new Map<string, Promise<{ meshes: Mesh[]; length: number }>>();

  /** One hidden source per species (its meshes flattened, in model space); fish are instances of it. */
  private prototype(fish: Fish): Promise<{ meshes: Mesh[]; length: number }> {
    let p = this.protos.get(fish.id);
    if (!p) {
      p = (async () => {
        const container = await this.loader.model(fish.model);
        const material = await toonForModel(this.loader, this.materials, fish.model);
        const entries = container.instantiateModelsToScene((n) => `fish-proto-${fish.id}:${n}`, false, { doNotInstantiate: true });
        const root = new TransformNode(`fish-proto-${fish.id}`, this.loader.scene);
        for (const r of entries.rootNodes) r.parent = root;
        const { min, max } = root.getHierarchyBoundingVectors(true);
        const meshes: Mesh[] = [];
        for (const m of root.getChildMeshes(false)) {
          if (!(m instanceof Mesh) || !m.geometry) continue;
          // Bake the hierarchy into the vertices so instances only need the fish node's transform.
          m.setParent(null);
          m.bakeCurrentTransformIntoVertices();
          m.material = material;
          m.isPickable = false;
          m.alwaysSelectAsActiveMesh = false;
          m.position.set(0, -1000, 0); // the source itself stays out of sight
          meshes.push(m);
        }
        root.dispose(true, false);
        return { meshes, length: Math.max(0.01, max.x - min.x, max.z - min.z) };
      })();
      this.protos.set(fish.id, p);
    }
    return p;
  }

  private depthAt(x: number, z: number): number {
    return this.waterLevel - this.ground(x, z);
  }

  private async spawnSchool(px: number, pz: number): Promise<void> {
    const fish = this.species[Math.floor(this.random() * this.species.length)];
    if (!fish) return;
    let cx = 0;
    let cz = 0;
    let found = false;
    for (let t = 0; t < 10 && !found; t++) {
      const a = this.random() * Math.PI * 2;
      const r = this.rules.spawnRadius[0] + this.random() * (this.rules.spawnRadius[1] - this.rules.spawnRadius[0]);
      cx = px + Math.cos(a) * r;
      cz = pz + Math.sin(a) * r;
      found = this.depthAt(cx, cz) >= this.rules.minDepth;
    }
    if (!found) return;
    const proto = await this.prototype(fish);
    // Big species swim alone or in pairs, small ones in schools.
    const big = fish.maxLengthCm >= this.rules.bigFishCm;
    const [n0, n1] = big ? [1, 2] : this.rules.schoolSize;
    const size = n0 + Math.floor(this.random() * (n1 - n0 + 1));
    const depth = this.depthAt(cx, cz);
    const school: School = { fish, cx, cz, cy: this.waterLevel - Math.min(depth - 0.4, 0.6 + this.random() * (depth - 0.8)), heading: this.random() * Math.PI * 2, turn: 0, pace: 1, paceTarget: 1, paceIn: 0, cyTarget: 0, moodIn: 0, members: [] };
    school.cyTarget = school.cy;
    for (let i = 0; i < size; i++) {
      const node = new TransformNode(`fish-${fish.id}`, this.loader.scene);
      for (const m of proto.meshes) {
        const inst = m.createInstance(`fish-${fish.id}-${i}`);
        inst.parent = node; // identity local transform: the source geometry is already baked
        inst.position.setAll(0);
        inst.isPickable = false;
      }
      const cm = fish.minLengthCm + this.random() * (fish.maxLengthCm - fish.minLengthCm);
      node.scaling.setAll(((cm / 100) * this.rules.sizeScale) / proto.length);
      const spread = big ? 0.8 : 0.35 + size * 0.12;
      school.members.push({ node, ox: (this.random() - 0.5) * 2 * spread, oy: (this.random() - 0.5) * 0.6, oz: (this.random() - 0.5) * 2 * spread, phase: this.random() * 10, wx: 0, wy: 0, wz: 0, wanderIn: this.random() * 2, x: cx, y: school.cy, z: cz, yaw: school.heading });
    }
    this.schools.push(school);
  }

  /** `inWater`: the player swims or dives; schools appear around them and fade out once they leave. */
  update(dt: number, time: number, player: { x: number; y: number; z: number }, inWater: boolean): void {
    const r = this.rules;
    this.cooldown -= dt;
    if (inWater && this.schools.length + this.pending < this.maxSchools && this.cooldown <= 0) {
      this.cooldown = 0.6;
      this.pending++;
      void this.spawnSchool(player.x, player.z)
        .catch(() => undefined)
        .finally(() => this.pending--);
    }
    for (let si = this.schools.length - 1; si >= 0; si--) {
      const s = this.schools[si]!;
      const far = Math.hypot(s.cx - player.x, s.cz - player.z) > r.spawnRadius[1] * 1.6;
      if (far || (!inWater && this.random() < dt * 0.5)) {
        for (const m of s.members) m.node.dispose(false, false);
        this.schools.splice(si, 1);
        continue;
      }
      // Random moods: drift, pause, cruise or burst; sometimes a sharp turn or a change of depth.
      const w = r.wander;
      s.paceIn -= dt;
      if (s.paceIn <= 0) {
        const roll = this.random();
        s.paceTarget = roll < w.pauseChance ? 0.15 : roll < w.pauseChance + w.burstChance ? w.burstSpeed : 0.6 + this.random() * 0.7;
        s.paceIn = w.moodSeconds[0] + this.random() * (w.moodSeconds[1] - w.moodSeconds[0]);
      }
      s.pace += (s.paceTarget - s.pace) * Math.min(1, dt * 2);
      s.moodIn -= dt;
      if (s.moodIn <= 0) {
        s.moodIn = w.moodSeconds[0] + this.random() * (w.moodSeconds[1] - w.moodSeconds[0]);
        if (this.random() < w.sharpTurnChance) s.turn += (this.random() < 0.5 ? -1 : 1) * (1.5 + this.random() * 2);
        const depth = this.depthAt(s.cx, s.cz);
        s.cyTarget = this.waterLevel - Math.min(Math.max(0.5, depth - 0.4), 0.5 + this.random() * Math.max(0.1, depth - 0.8));
      }
      s.cy += (s.cyTarget - s.cy) * Math.min(1, dt * 0.6);
      // The school wanders, turning away from shallow water.
      s.turn += (this.random() - 0.5) * dt * w.turnJitter;
      s.turn *= 1 - Math.min(1, dt * 1.2);
      const speed = r.speed * s.pace * (s.fish.maxLengthCm >= r.bigFishCm ? 0.7 : 1);
      let nx = s.cx + Math.sin(s.heading) * speed * dt;
      let nz = s.cz + Math.cos(s.heading) * speed * dt;
      if (this.depthAt(nx + Math.sin(s.heading) * 2, nz + Math.cos(s.heading) * 2) < r.minDepth) {
        s.heading += Math.PI * 0.75 * dt * 3;
        nx = s.cx;
        nz = s.cz;
      } else s.heading += s.turn * dt;
      s.cx = nx;
      s.cz = nz;
      for (const m of s.members) {
        // Each fish picks its own little detour now and then, so the school never moves as a block.
        m.wanderIn -= dt;
        if (m.wanderIn <= 0) {
          m.wanderIn = 0.8 + this.random() * 2.5;
          m.wx = (this.random() - 0.5) * 2 * w.individual;
          m.wz = (this.random() - 0.5) * 2 * w.individual;
          m.wy = (this.random() - 0.5) * w.individual * 0.5;
        }
        const sway = Math.sin(time * 1.3 + m.phase);
        let tx = s.cx + m.ox + m.wx + Math.cos(time * 0.7 + m.phase) * 0.25;
        let tz = s.cz + m.oz + m.wz + sway * 0.25;
        let ty = s.cy + m.oy + m.wy + Math.sin(time * 0.9 + m.phase) * 0.12;
        // Dart away from the player.
        const dx = m.x - player.x;
        const dy = m.y - player.y;
        const dz = m.z - player.z;
        const d = Math.hypot(dx, dy, dz);
        let k = 1.2 + s.pace * 1.6;
        if (d < r.fleeRadius) {
          const push = (r.fleeRadius - d) * 2.2;
          tx = m.x + (dx / (d || 1)) * push;
          tz = m.z + (dz / (d || 1)) * push;
          ty = m.y + (dy / (d || 1)) * push * 0.3;
          k = 6;
        }
        ty = Math.min(ty, this.waterLevel - 0.25);
        ty = Math.max(ty, this.ground(tx, tz) + 0.2);
        const f = 1 - Math.exp(-k * dt);
        const vx = (tx - m.x) * f;
        const vz = (tz - m.z) * f;
        m.x += vx;
        m.y += (ty - m.y) * f;
        m.z += vz;
        if (Math.hypot(vx, vz) > 1e-4) {
          const want = Math.atan2(vx, vz);
          let diff = want - m.yaw;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          m.yaw += diff * Math.min(1, dt * 6);
        }
        m.node.position.set(m.x, m.y, m.z);
        // Body sway: a fast little wiggle on top of the heading.
        m.node.rotation.set(0, m.yaw + this.rules.modelYaw + Math.sin(time * 9 + m.phase) * 0.12, 0);
      }
    }
  }
}
