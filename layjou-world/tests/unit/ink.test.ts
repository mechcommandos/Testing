import { describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { InkOutlines, inkParts } from '../../src/game/world/ink';
import { WorldMaterials } from '../../src/game/world/materials';
import { adaptSource } from '../../src/shaders/pipelineAdapt';
import { shaderSource } from '../../src/shaders/materials.js';
import { loadGameData } from '../../src/data';

const RULES = { width: 0.014, push: 0.12, shade: 0.45, mix: 0.8, distance: 16, minPart: 0.3 };

function world() {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const tex = () => RawTexture.CreateRGBATexture(new Uint8Array(16).fill(255), 2, 2, scene);
  const materials = new WorldMaterials(scene, tex(), { ink: '#123c61', foam: '#ffffff', lagoon: '#16c3c6', sky: '#8fd3ff', plum: '#6b4c8a', mint: '#9be3c5' });
  const toon = materials.toonFor('texture.atlas', tex());
  const character = (name: string, x: number) => {
    const root = new TransformNode(name, scene);
    root.position.x = x;
    for (const [part, size] of [['body', 1], ['head', 1.4], ['eye', 0.2]] as const) {
      const m = CreateSphere(`${name}-${part}`, { diameter: size }, scene);
      m.parent = root;
      m.material = toon;
    }
    return root;
  };
  return { scene, materials, character };
}

describe('ink outlines (1.6)', () => {
  it('small parts (eyes, badges) get no line', () => {
    expect(inkParts([0.5, 0.7, 0.1], 0.3)).toEqual([true, true, false]);
    expect(inkParts([0, 0.4], 0.3)).toEqual([false, true]);
  });

  it('one hull per big part, sharing the geometry, off until updated', () => {
    const { materials, character } = world();
    const ink = new InkOutlines(materials, RULES);
    const a = character('a', 0);
    ink.add(a);
    expect(ink.hulls).toBe(2);
    const hull = a.getChildMeshes(false).find((m) => m.name.endsWith(':ink'))!;
    expect(hull.material?.name).toContain('outline');
    expect(hull.isEnabled()).toBe(false);
    // Same vertex buffers as the part it outlines: no copied geometry.
    expect((hull as unknown as { geometry: unknown }).geometry).toBe((hull.parent as unknown as { geometry: unknown }).geometry);
  });

  it('outlines the nearest characters, as many as the preset allows', () => {
    const { materials, character } = world();
    const ink = new InkOutlines(materials, RULES);
    const roots = [character('far', 12), character('near', 2), character('mid', 6), character('away', 40)];
    for (const r of roots) ink.add(r);
    const eye = Vector3.Zero();
    ink.update(eye);
    expect(ink.outlined).toBe(0);
    ink.setMax(2);
    ink.update(eye);
    expect(ink.outlined).toBe(2);
    const lit = (r: TransformNode) => r.getChildMeshes(false).some((m) => m.name.endsWith(':ink') && m.isEnabled());
    expect(roots.map(lit)).toEqual([false, true, true, false]);
    // Beyond `distance`, never, even with room left.
    ink.setMax(10);
    ink.update(eye);
    expect(lit(roots[3]!)).toBe(false);
    // A removed character is forgotten.
    roots[1]!.dispose();
    ink.update(eye);
    expect(ink.outlined).toBe(2);
  });

  it('the outline shader keeps the pipeline effect and adds the soft colour and the push', () => {
    const src = adaptSource(shaderSource('outline'));
    expect(src.vertexSource).toContain('inkPush');
    expect(src.fragmentSource).toContain('inkShade');
    // The line fades into the haze like the characters it outlines.
    expect(src.fragmentSource).toContain('#if !defined(WATER)');
  });

  it('presets: none on low, more on high', async () => {
    const data = await loadGameData();
    const p = data.engine.render.quality.presets;
    expect(p.low.ink).toBe(0);
    expect(p.medium.ink).toBeGreaterThan(0);
    expect(p.high.ink).toBeGreaterThanOrEqual(p.medium.ink);
  });
});
