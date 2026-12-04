import type { AnimationKey, EngineSettings } from '../../data/schemas';
import type { CharacterRig } from './rig';
import { createPlayer, stepPlayer, type PlayerEnv, type PlayerEvent, type PlayerInput, type PlayerState, type Vec3 } from './controller';
import { animationKey, playbackSpeed, resolveClips } from './animation';
import { DIVE_CLIP_SECONDS, DIVE_PITCH, breaststroke, strokeRate } from './swimPose';

const FIXED_DT = 1 / 60;
const MAX_STEPS = 5;

/** Binds the pure controller to the Babylon rig: fixed-step simulation, visual sync, animation choice. */
export class PlayerAvatar {
  readonly state: PlayerState;
  missingClips: AnimationKey[];
  private clips: Map<AnimationKey, string>;
  private accumulator = 0;
  key: AnimationKey = 'idle';
  /** Underwater: 0 standing → 1 lying flat doing the breaststroke (eased in and out). */
  diveBlend = 0;
  private strokePhase = 0;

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
    this.rig.standUp();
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
    this.sync(dt);
    return events;
  }

  private sync(dt = 0): void {
    const { pos, yaw } = this.state;
    this.rig.root.position.set(pos.x, pos.y, pos.z);
    this.rig.root.rotationQuaternion = null;
    this.rig.root.rotation.y = yaw;
    this.key = animationKey(this.state, this.settings.movement);
    const diving = this.key === 'dive';
    const was = this.diveBlend;
    this.diveBlend = Math.min(1, Math.max(0, this.diveBlend + (diving ? dt : -dt) / 0.35));
    if (diving) {
      // Underwater: no walking clip. The body lies flat (tilting with the climb or descent)
      // and the limbs do a breaststroke paced by the swimming speed.
      const v = this.state.vel;
      const speed = Math.hypot(v.x, v.y, v.z);
      const rate = strokeRate(speed, this.settings.movement.swim.diveSpeed);
      this.strokePhase = (this.strokePhase + dt * rate) % 1;
      const climb = Math.max(-0.5, Math.min(0.5, -v.y * 0.35));
      const clip = this.clips.get('dive');
      if (clip === 'dive') {
        // The rig's own breaststroke clip (tools/assets/dive.ts), paced by the speed; the code only leans the body.
        this.rig.play(clip, true, rate * DIVE_CLIP_SECONDS);
        const bob = Math.sin(this.strokePhase * Math.PI * 2) * 0.04;
        this.rig.lean((DIVE_PITCH + climb) * this.diveBlend, (0.12 + bob) * this.diveBlend, null, 0);
        return;
      }
      // Older rigs without the clip: the same stroke computed here.
      const pose = breaststroke(this.strokePhase);
      this.rig.stopClip();
      this.rig.lean((DIVE_PITCH + climb) * this.diveBlend, (0.12 + pose.bob) * this.diveBlend, pose, this.diveBlend);
      return;
    }
    if (this.diveBlend > 0) this.rig.lean(DIVE_PITCH * this.diveBlend, 0.12 * this.diveBlend, null, 0);
    else if (was > 0) this.rig.standUp();
    const clip = this.clips.get(this.key) ?? this.clips.get('idle');
    if (clip) this.rig.play(clip, this.key !== 'jump', playbackSpeed(this.key, this.state, this.settings.movement));
  }
}
