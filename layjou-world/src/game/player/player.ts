import type { AnimationKey, EngineSettings } from '../../data/schemas';
import type { CharacterRig } from './rig';
import { createPlayer, stepPlayer, type PlayerEnv, type PlayerEvent, type PlayerInput, type PlayerState, type Vec3 } from './controller';
import { animationKey, playbackSpeed, resolveClips } from './animation';
import { ACTION_SECONDS, actionPose, squashAt, type ActionKind } from './actionPose';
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
  /** One-shot gesture playing over the clips (pick up, tool swing, cheer). */
  private action: { kind: ActionKind; t: number } | null = null;
  private bounce: { amount: number; t: number } | null = null;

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
    for (const e of events) {
      // Squash on landing, stretch on take-off: the character feels soft and alive.
      if (e.type === 'land') this.bounce = { amount: 0.14, t: 0 };
      else if (e.type === 'hardLand') this.bounce = { amount: 0.24, t: 0 };
      else if (e.type === 'jump') this.bounce = { amount: -0.12, t: 0 };
    }
    this.sync(dt);
    return events;
  }

  /** Plays a short gesture (ignored in the air and in the water). */
  act(kind: ActionKind): void {
    if (this.state.mode === 'ground') this.action = { kind, t: 0 };
  }

  get acting(): ActionKind | null {
    return this.action?.kind ?? null;
  }

  /** Holds the character at a fixed place (a ride): no physics, idle clip. */
  hold(pos: Vec3, yaw: number): void {
    this.state.pos = { ...pos };
    this.state.vel = { x: 0, y: 0, z: 0 };
    this.state.yaw = yaw;
    this.state.mode = 'ground';
    this.state.climb = null;
    this.accumulator = 0;
    this.rig.root.position.set(pos.x, pos.y, pos.z);
    this.rig.root.rotationQuaternion = null;
    this.rig.root.rotation.y = yaw;
    this.key = 'idle';
    const clip = this.clips.get('idle');
    if (clip && !this.action) this.rig.play(clip);
  }

  private sync(dt = 0): void {
    const { pos, yaw } = this.state;
    this.rig.root.position.set(pos.x, pos.y, pos.z);
    this.rig.root.rotationQuaternion = null;
    this.rig.root.rotation.y = yaw;
    this.key = animationKey(this.state, this.settings.movement);
    if (this.bounce) {
      this.bounce.t += dt;
      const k = squashAt(this.bounce.amount, this.bounce.t);
      if (this.bounce.t > 0.6) {
        this.bounce = null;
        this.rig.squash(0);
      } else this.rig.squash(k);
    }
    if (this.action) {
      const a = this.action;
      a.t += dt;
      const done = a.t >= ACTION_SECONDS[a.kind];
      if (done || this.state.mode !== 'ground') {
        this.action = null;
        this.rig.resetLimbs();
        this.rig.standUp();
      } else {
        const f = actionPose(a.kind, a.t / ACTION_SECONDS[a.kind]);
        this.rig.stopClip();
        this.rig.lean(f.pitch, f.lift, f.pose, 1);
        return;
      }
    }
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
