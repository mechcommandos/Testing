import type { AnimationKey, EngineSettings } from '../../data/schemas';
import type { CharacterRig } from './rig';
import { createPlayer, stepPlayer, type PlayerEnv, type PlayerEvent, type PlayerInput, type PlayerState, type Vec3 } from './controller';
import { animationKey, playbackSpeed, resolveClips } from './animation';

const FIXED_DT = 1 / 60;
const MAX_STEPS = 5;

/** Binds the pure controller to the Babylon rig: fixed-step simulation, visual sync, animation choice. */
export class PlayerAvatar {
  readonly state: PlayerState;
  missingClips: AnimationKey[];
  private clips: Map<AnimationKey, string>;
  private accumulator = 0;
  key: AnimationKey = 'idle';

  constructor(
    public rig: CharacterRig,
    private readonly settings: EngineSettings,
    spawn: Vec3,
    yaw: number,
  ) {
    this.state = createPlayer(spawn, yaw);
    const resolved = resolveClips(settings.player.animationMap, new Set(rig.animations.keys()));
    this.clips = resolved.clips;
    this.missingClips = resolved.missing;
    this.sync();
  }

  /** Swaps the character model (wardrobe): same position, pose and current animation. */
  setRig(rig: CharacterRig): void {
    this.rig = rig;
    const resolved = resolveClips(this.settings.player.animationMap, new Set(rig.animations.keys()));
    this.clips = resolved.clips;
    this.missingClips = resolved.missing;
    this.sync();
  }

  /** Runs as many fixed steps as needed; "pressed" inputs are only applied on the first step. */
  update(input: PlayerInput, env: PlayerEnv, dt: number): PlayerEvent[] {
    const events: PlayerEvent[] = [];
    this.accumulator = Math.min(this.accumulator + dt, FIXED_DT * MAX_STEPS);
    let first = true;
    while (this.accumulator >= FIXED_DT) {
      const stepInput = first ? input : { ...input, jumpPressed: false };
      events.push(...stepPlayer(this.state, stepInput, env, this.settings.movement, FIXED_DT));
      this.accumulator -= FIXED_DT;
      first = false;
    }
    if (first && input.jumpPressed) this.state.jumpBuffer = this.settings.movement.jumpBuffer; // keep the tap for next step
    this.sync();
    return events;
  }

  private sync(): void {
    const { pos, yaw } = this.state;
    this.rig.root.position.set(pos.x, pos.y, pos.z);
    this.rig.root.rotationQuaternion = null;
    this.rig.root.rotation.y = yaw;
    this.key = animationKey(this.state, this.settings.movement);
    const clip = this.clips.get(this.key) ?? this.clips.get('idle');
    if (clip) this.rig.play(clip, this.key !== 'jump', playbackSpeed(this.key, this.state, this.settings.movement));
  }
}
