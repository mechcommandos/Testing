/**
 * What the game exposes on `window.__layjou` for the browser tests and the preview tools: the
 * shape of every hook. The hooks themselves are filled in by `boot()` in main.ts.
 */
import type { PartyIsland } from './game/activities/partyScene';
import type { DeviceInfo, PerfSnapshot } from './core/perfReport';
import type { SaveData, SlotIndex } from './core/save';

export type PerfReport = PerfSnapshot & { version: string; zone: string; quality: string; level: string; resolution: number; fpsCap: number; drawCalls: number; loadMs: number; device: DeviceInfo };

declare global {
  interface Window {
    __layjou?: {
      ready: boolean;
      error?: string;
      stats?: () => Record<string, number>;
      /** Debug: meshes in view (name, enabled) to diagnose rendering. */
      renderedOrigins?: (model: string) => Array<[number, number]>;
      meshes?: () => Array<{ name: string; enabled: boolean; material: string; box: number[] }>;
      showMesh?: (name: string, on: boolean) => void;
      sky?: () => { horizon: number[]; moon: number[] };
      gardens?: () => Array<{ x: number; z: number; radius: number; rot: number; crop: string }>;
      missing: string[];
      dataIssues: number;
      player?: () => { mode: string; x: number; y: number; z: number; anim: string; yaw: number; diveBlend: number };
      teleport?: (x: number, z: number) => void;
      boxes?: () => Array<{ id: string; minX: number; maxX: number; minZ: number; maxZ: number; maxY: number; climbable: boolean }>;
      world?: () => { zone: string; hour: number; day: number; daylight: number; weather: string; vegetation: number; vegetationDrawCalls: number; raining: boolean };
      bridges?: () => Array<{ a: string; b: string; axis: 'x' | 'z'; lateral: number; start: number; end: number; walkable: boolean }>;
      setHour?: (hour: number) => void;
      setWeather?: (state: string) => void;
      inventory?: () => { slots: Array<{ item: string; count: number } | null>; equipped: string | null };
      give?: (item: string, count: number) => boolean;
      equip?: (tool: string | null) => boolean;
      heldTool?: () => { item: string | null; visible: boolean };
      skin?: () => { skin: string; model: string };
      wear?: (skin: string) => Promise<void>;
      voice?: () => { npc: string; text: string; voice: number | undefined; pitch: number; rate: number } | null;
      focus?: () => { id: string; kind: string } | null;
      targets?: () => Array<{ id: string; kind: string; x: number; z: number; enabled: boolean }>;
      face?: (x: number, z: number) => void;
      sounds?: () => string[];
      trees?: () => Array<{ x: number; z: number }>;
      quests?: () => { active: string[]; done: string[]; seen: string[] };
      friendship?: (npc: string) => { points: number; level: number };
      species?: () => { fish: string[]; bugs: string[] };
      stickers?: () => string[];
      festival?: () => string | null;
      surprise?: () => { x: number; z: number } | null;
      riding?: () => string | null;
      /** The park's Ferris wheel (null elsewhere): turn, state, how lit its bulbs are. */
      wheel?: () => { angle: number; restored: boolean; riding: boolean; glow: number; cars: number } | null;
      /** The park's balloon and its rope (null elsewhere): lift in meters, height, rope length, size. */
      balloon?: () => { lift: number; y: number; rope: number; scale: number } | null;
      npcs?: () => Array<{ id: string; x: number; z: number }>;
      life?: () => { season: string; visitor: string | null; visitorShown: boolean; snowing: boolean; walkable: (x: number, z: number) => boolean; talking: string | null; npcs: Array<{ id: string; x: number; z: number; moving: boolean; home: { x: number; z: number } }> };
      setDay?: (day: number) => void;
      perf?: () => PerfReport;
      ducking?: () => number | null;
      perfClear?: () => void;
      skipEncounters?: () => void;
      party?: () => ReturnType<PartyIsland['snapshot']> | null;
      partyStart?: (game: string) => void;
      fireflyRate?: number;
      guestCircles?: () => Array<{ x: number; z: number; radius: number }>;
      mouth?: () => { mood: string; visible: boolean };
      ink?: () => { outlined: number; hulls: number; parts: Array<{ root: string; part: string; radius: number; inked: boolean }> };
      floodlights?: () => { power: number[]; pools: Array<{ x: number; z: number; strength: number }>; colliders: number } | null;
      partyCrates?: () => Record<string, readonly number[]> | null;
      requests?: () => Array<{ npc: string; item: string; count: number; reward: string; done: boolean }>;
      toys?: () => { stones: Array<{ x: number; z: number }>; mushroom: { x: number; y: number; z: number } | null };
      photos?: () => number;
      narration?: () => string | null;
      notices?: () => { kinds: string[]; reading: string | null; waiting: string[]; sounds: number };
      tutorial?: () => { on: boolean; step: string | null; spot: { x: number; z: number } | null };
      endTutorial?: () => void;
      /** The Android back button: true when it closed a panel, false when the app would go to the background. */
      back?: () => boolean;
      /** The break reminder: seconds played since the last break, whether the card is up, and a way to play time forward. */
      rest?: { seconds: () => number; card: () => boolean; play: (seconds: number) => void };
      /** True when the animations are calm (the setting, or the device's own choice). */
      calm?: () => boolean;
      /** Test hook: makes the next frames fail, tells whether the "stuck" card is shown. */
      safety?: { failFrames: (n: number) => void; stuck: () => boolean };
      hints?: { state: () => { current: string | null; done: string[]; hand: boolean }; restart: () => void };
      guide?: () => { x: number; z: number; npc: string | null } | null;
      fishing?: () => { phase: string };
      /** Test hook: speeds up the wait before a bite (slow headless renderers). */
      fishingSpeed?: (factor: number) => void;
      /** Dev aid for screenshots: [x, y, z, targetX, targetY, targetZ], or null for the follow camera. */
      freeCam?: (c: number[] | null) => void;
      store?: () => { kind: string; synced: boolean; active: string[]; pending: string[] };
      storeOpen?: () => void;
      sound?: {
        names: () => { cues: string[]; scores: string[]; beds: string[] };
        source: (id: string) => 'cue' | 'score' | 'bed' | 'none';
        tonic: () => number;
        /** Sounds asked since the start. */
        count: () => number;
        render: (kind: 'cue' | 'score' | 'bed', id: string, seconds: number, pcm?: boolean) => Promise<{ peak: number; rms: number; crossingsPerSecond: number; sampleRate: number; samples?: string }>;
        scene: (scene: { score?: string; bed?: string; events?: Array<{ at: number; cue: string; volume?: number }> }, seconds: number, pcm?: boolean) => Promise<{ peak: number; rms: number; crossingsPerSecond: number; sampleRate: number; samples?: string }>;
      };
      haptics?: () => string[];
      music?: () => { day: { id: string; active: boolean; level: number | null } | null; night: { id: string; active: boolean; level: number | null } | null; buses: { music: number; sfx: number; ambience: number } };
      colorVision?: () => string;
      lifecycle?: () => { paused: boolean; pauses: number; loops: number; fps: number; cap: number };
      accessories?: () => { outfit: Record<string, { id: string; dye: string } | null>; meshes: number };
      mockStore?: (behavior: string) => void;
      approvePending?: () => Promise<void>;
      refund?: (entitlement: string) => Promise<void>;
      gateAnswer?: () => number | null;
      quality?: () => { setting: string; level: string; ratio: number };
      underwater?: () => { view: boolean; fish: number; species: string[]; sound: number };
      saveInfo?: { loaded: boolean; migratedFrom: number | null; fromBackup: boolean };
      snapshot?: () => SaveData;
      save?: () => Promise<boolean>;
      slots?: () => Promise<SlotIndex>;
      slot?: () => string;
      openSaves?: () => Promise<void>;
      importSave?: (text: string) => Promise<boolean>;
      newGame?: () => Promise<void>;
      ground?: (x: number, z: number) => number;
      waterLevel?: number;
      album?: () => unknown;
      decor?: () => { active: boolean; items: Array<{ uid: number; furniture: string; variant: number; x: number; z: number; rot: number }>; selected: number | null };
      enterDecor?: () => void;
      decorTap?: (x: number, z: number) => Promise<boolean>;
      decorTool?: (tool: 'rotate' | 'color' | 'store' | 'done') => Promise<void>;
      decorPick?: (furniture: string) => void;
      cooking?: () => { cursor: number; zone: { start: number; end: number }; round: number; done: boolean } | null;
      /** 0.17: tap-to-walk goal, the toy ball, round shadows, gestures. */
      tap?: (clientX: number, clientY: number) => void;
      tapGoal?: (x: number, z: number, plain?: boolean) => void;
      goal?: () => { x: number; z: number; target: string | null } | null;
      ball?: () => { x: number; y: number; z: number; speed: number } | null;
      shadows?: () => number;
      gesture?: () => string | null;
      camera?: () => { yaw: number; pitch: number };
      events: string[];
    };
  }
}
