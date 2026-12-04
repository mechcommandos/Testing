import type { Action, ButtonAction, Controls } from '../../data/schemas';

export type KeyOverrides = Partial<Record<Action, string[]>>;

/**
 * Keyboard bindings use KeyboardEvent.code (physical position), so the default WASD bindings
 * are ZQSD on an AZERTY keyboard without any special case.
 */
export class Bindings {
  private keys: Record<Action, string[]>;

  constructor(
    private readonly defaults: Controls,
    overrides: KeyOverrides = {},
  ) {
    this.keys = { ...(defaults.keyboard as Record<Action, string[]>) };
    for (const [action, codes] of Object.entries(overrides) as Array<[Action, string[]]>) {
      if (action in this.keys && Array.isArray(codes)) this.keys[action] = [...codes];
    }
  }

  keysFor(action: Action): readonly string[] {
    return this.keys[action] ?? [];
  }

  actionsForKey(code: string): Action[] {
    return (Object.keys(this.keys) as Action[]).filter((a) => this.keys[a].includes(code));
  }

  buttonsFor(action: ButtonAction): readonly number[] {
    return this.defaults.gamepad[action] ?? [];
  }

  /**
   * Sets the primary key of an action. A key already used by another action is removed from it
   * (the other action keeps its secondary keys), so one key never triggers two actions.
   * Returns the actions that lost the key.
   */
  rebind(action: Action, code: string): Action[] {
    const stolen: Action[] = [];
    for (const other of Object.keys(this.keys) as Action[]) {
      if (other === action) continue;
      if (this.keys[other].includes(code)) {
        this.keys[other] = this.keys[other].filter((c) => c !== code);
        stolen.push(other);
      }
    }
    const rest = this.keys[action].slice(1).filter((c) => c !== code);
    this.keys[action] = [code, ...rest];
    return stolen;
  }

  reset(): void {
    this.keys = { ...(this.defaults.keyboard as Record<Action, string[]>) };
  }

  /** Only the actions that differ from the defaults (what gets saved). */
  overrides(): KeyOverrides {
    const out: KeyOverrides = {};
    for (const a of Object.keys(this.keys) as Action[]) {
      const d = this.defaults.keyboard[a] ?? [];
      if (d.join() !== this.keys[a].join()) out[a] = [...this.keys[a]];
    }
    return out;
  }
}

/** Radial dead zone with rescale, so the stick reaches full range right after the dead zone. */
export function deadzone(x: number, y: number, dz: number): { x: number; y: number } {
  const m = Math.hypot(x, y);
  if (m <= dz) return { x: 0, y: 0 };
  const scaled = Math.min(1, (m - dz) / (1 - dz));
  return { x: (x / m) * scaled, y: (y / m) * scaled };
}

/** Clamps a 2D vector to unit length (diagonal keyboard input is not faster). */
export function clampUnit(x: number, y: number): { x: number; y: number } {
  const m = Math.hypot(x, y);
  return m > 1 ? { x: x / m, y: y / m } : { x, y };
}
