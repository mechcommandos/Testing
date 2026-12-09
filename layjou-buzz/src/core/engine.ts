import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation';
import type { EngineSettings } from '../data/schemas';

export interface GameEngine {
  engine: Engine;
  scene: Scene;
  stats: () => { fps: number; drawCalls: number; meshes: number; materials: number; textures: number };
}

export function createEngine(canvas: HTMLCanvasElement, settings: EngineSettings, clearHex: string): GameEngine {
  const engine = new Engine(canvas, true, {
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
    doNotHandleContextLost: false,
  }, false);
  const ratio = Math.min(globalThis.devicePixelRatio || 1, settings.render.maxDevicePixelRatio);
  engine.setHardwareScalingLevel(1 / ratio);

  const scene = new Scene(engine);
  // The pipeline exports right-handed glTF and authors zone coordinates in that frame.
  scene.useRightHandedSystem = true;
  scene.clearColor = Color4.FromHexString(`${clearHex}ff`);
  scene.skipPointerMovePicking = true;
  scene.autoClear = true;
  scene.autoClearDepthAndStencil = true;
  // The sky is drawn after everything solid (D36): the depth test then skips every pixel of it the ground
  // hides, which is most of the screen. The order of the other meshes is unchanged (the sort is stable).
  const isSky = (m: { getMesh(): { name: string } }) => (m.getMesh().name.startsWith('sky-') ? 1 : 0);
  scene.setRenderingOrder(0, (a, b) => isSky(a) - isSky(b));

  const instrumentation = new SceneInstrumentation(scene);
  instrumentation.captureFrameTime = false;
  globalThis.addEventListener('resize', () => engine.resize());

  return {
    engine,
    scene,
    stats: () => ({
      fps: Math.round(engine.getFps()),
      drawCalls: instrumentation.drawCallsCounter.current,
      meshes: scene.getActiveMeshes().length,
      materials: scene.materials.length,
      textures: scene.textures.length,
    }),
  };
}
