import type { Action, ButtonAction, Controls } from '../../data/schemas';
import { Bindings, clampUnit, deadzone } from './bindings';

export type Device = 'keyboard' | 'gamepad' | 'touch';

export interface FrameInput {
  /** Movement stick, x = right, y = forward, length <= 1. */
  stickX: number;
  stickY: number;
  run: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  dive: boolean;
  interactPressed: boolean;
  useToolPressed: boolean;
  nextToolPressed: boolean;
  inventoryPressed: boolean;
  menuPressed: boolean;
  /** Camera deltas in radians (already scaled by sensitivity) and zoom in meters. */
  lookYaw: number;
  lookPitch: number;
  zoom: number;
  device: Device;
}

export interface LookOptions {
  sensitivity: number;
  invertY: boolean;
}

/** Touch layer state, written by the on-screen controls. */
export interface TouchState {
  stickX: number;
  stickY: number;
  jump: boolean;
  dive: boolean;
  interact: boolean;
  useTool: boolean;
}

const EDGE_ACTIONS = ['jump', 'interact', 'useTool', 'nextTool', 'inventory', 'menu'] as const;

/**
 * Merges keyboard + mouse, gamepad and touch into one FrameInput per frame.
 * Edge-triggered actions ("pressed") are latched until the next frame() call, so short taps
 * between two frames are never lost.
 */
export class InputManager {
  readonly bindings: Bindings;
  readonly touch: TouchState = { stickX: 0, stickY: 0, jump: false, dive: false, interact: false, useTool: false };
  look: LookOptions = { sensitivity: 1, invertY: false };
  device: Device = 'keyboard';
  enabled = true;

  private readonly down = new Set<string>();
  private readonly latched = new Set<Action>();
  private lookDX = 0;
  private lookDY = 0;
  private zoom = 0;
  private prevPad = new Map<number, boolean>();
  private prevTouch = { jump: false, interact: false, useTool: false };
  private readonly cleanups: Array<() => void> = [];
  /** When set, the next key press is captured for remapping instead of being played. */
  captureKey: ((code: string) => void) | null = null;

  constructor(
    private readonly controls: Controls,
    private readonly canvas: HTMLCanvasElement,
    overrides = {},
  ) {
    this.bindings = new Bindings(controls, overrides);
    this.listen(window, 'keydown', (e) => this.onKey(e as KeyboardEvent, true));
    this.listen(window, 'keyup', (e) => this.onKey(e as KeyboardEvent, false));
    this.listen(window, 'blur', () => this.down.clear());
    this.listen(canvas, 'pointerdown', (e) => this.onPointerDown(e as PointerEvent));
    this.listen(window, 'pointermove', (e) => this.onPointerMove(e as PointerEvent));
    this.listen(window, 'pointerup', (e) => this.onPointerUp(e as PointerEvent));
    this.listen(canvas, 'wheel', (e) => {
      this.zoom += (e as WheelEvent).deltaY * 0.01;
      e.preventDefault();
    }, { passive: false });
    this.listen(canvas, 'contextmenu', (e) => e.preventDefault());
  }

  private listen(target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions): void {
    target.addEventListener(type, fn, opts);
    this.cleanups.push(() => target.removeEventListener(type, fn, opts));
  }

  private onKey(e: KeyboardEvent, pressed: boolean): void {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return;
    if (pressed && this.captureKey) {
      e.preventDefault();
      const cb = this.captureKey;
      this.captureKey = null;
      cb(e.code);
      return;
    }
    const actions = this.bindings.actionsForKey(e.code);
    if (actions.length === 0) return;
    if (target?.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
    e.preventDefault();
    this.device = 'keyboard';
    if (pressed) {
      if (!this.down.has(e.code)) for (const a of actions) this.latched.add(a);
      this.down.add(e.code);
    } else {
      this.down.delete(e.code);
    }
  }

  // ----- mouse look: pointer lock when available, drag otherwise -----
  private dragId: number | null = null;
  private lastX = 0;
  private lastY = 0;

  private onPointerDown(e: PointerEvent): void {
    if (e.pointerType === 'touch') return; // touch look is handled by the touch layer
    this.device = 'keyboard';
    if (this.enabled && document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock && e.button === 0) {
      try {
        const r = this.canvas.requestPointerLock() as unknown;
        if (r instanceof Promise) r.catch(() => undefined);
      } catch {
        /* unsupported: fall back to drag */
      }
    }
    this.dragId = e.pointerId;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  }

  private onPointerMove(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    if (document.pointerLockElement === this.canvas) {
      this.addLook(e.movementX, e.movementY, this.controls.lookSpeed.mouse);
    } else if (this.dragId === e.pointerId) {
      this.addLook(e.clientX - this.lastX, e.clientY - this.lastY, this.controls.lookSpeed.mouse);
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.dragId === e.pointerId) this.dragId = null;
  }

  /** Raw pixel deltas from any source (the touch layer calls this for its look area). */
  addLook(dxPixels: number, dyPixels: number, speed = this.controls.lookSpeed.touch): void {
    this.lookDX += dxPixels * speed;
    this.lookDY += dyPixels * speed;
  }

  addZoom(meters: number): void {
    this.zoom += meters;
  }

  markTouch(): void {
    this.device = 'touch';
  }

  /**
   * Latches a press from an on-screen button. A quick tap (down and up between two frames)
   * would otherwise be missed by the held-state edge check in frame().
   */
  press(action: 'jump' | 'interact' | 'useTool'): void {
    this.latched.add(action);
  }

  private held(action: Action): boolean {
    return this.bindings.keysFor(action).some((c) => this.down.has(c));
  }

  /** Reads and resets the per-frame state. */
  frame(dt: number): FrameInput {
    let sx = (this.held('moveRight') ? 1 : 0) - (this.held('moveLeft') ? 1 : 0);
    let sy = (this.held('moveForward') ? 1 : 0) - (this.held('moveBack') ? 1 : 0);
    ({ x: sx, y: sy } = clampUnit(sx, sy));
    let run = this.held('run');
    let jumpHeld = this.held('jump');
    let dive = this.held('dive');
    const pressed = new Set(this.latched);
    this.latched.clear();

    // Gamepad (standard mapping).
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const ax = this.controls.gamepadAxes;
      const move = deadzone(pad.axes[ax.moveX] ?? 0, -(pad.axes[ax.moveY] ?? 0), this.controls.deadzone);
      const look = deadzone(pad.axes[ax.lookX] ?? 0, pad.axes[ax.lookY] ?? 0, this.controls.deadzone);
      const btn = (i: number) => pad.buttons[i]?.pressed ?? false;
      const anyButton = (a: ButtonAction) => this.bindings.buttonsFor(a).some(btn);
      if (Math.hypot(move.x, move.y) > 0 || Math.hypot(look.x, look.y) > 0 || pad.buttons.some((b) => b.pressed)) this.device = 'gamepad';
      if (Math.hypot(move.x, move.y) > Math.hypot(sx, sy)) {
        sx = move.x;
        sy = move.y;
        if (Math.hypot(move.x, move.y) >= this.controls.runThreshold) run = true;
      }
      // lookSpeed.gamepad is in radians per second at full deflection.
      this.lookDX += look.x * this.controls.lookSpeed.gamepad * dt;
      this.lookDY += look.y * this.controls.lookSpeed.gamepad * dt;
      run ||= anyButton('run');
      dive ||= anyButton('dive');
      jumpHeld ||= anyButton('jump');
      for (const a of EDGE_ACTIONS) {
        const now = anyButton(a);
        const key = pad.index * 100 + EDGE_ACTIONS.indexOf(a);
        if (now && !this.prevPad.get(key)) pressed.add(a);
        this.prevPad.set(key, now);
      }
    }

    // Touch layer.
    const t = this.touch;
    if (Math.hypot(t.stickX, t.stickY) > Math.hypot(sx, sy)) {
      sx = t.stickX;
      sy = t.stickY;
      if (Math.hypot(t.stickX, t.stickY) >= this.controls.runThreshold) run = true;
    }
    if (t.jump && !this.prevTouch.jump) pressed.add('jump');
    if (t.interact && !this.prevTouch.interact) pressed.add('interact');
    if (t.useTool && !this.prevTouch.useTool) pressed.add('useTool');
    this.prevTouch = { jump: t.jump, interact: t.interact, useTool: t.useTool };
    jumpHeld ||= t.jump;
    dive ||= t.dive;

    const k = this.look.sensitivity;
    const out: FrameInput = {
      stickX: sx,
      stickY: sy,
      run,
      jumpPressed: pressed.has('jump'),
      jumpHeld,
      dive,
      interactPressed: pressed.has('interact'),
      useToolPressed: pressed.has('useTool'),
      nextToolPressed: pressed.has('nextTool'),
      inventoryPressed: pressed.has('inventory'),
      menuPressed: pressed.has('menu'),
      lookYaw: -this.lookDX * k,
      lookPitch: this.lookDY * k * (this.look.invertY ? -1 : 1),
      zoom: this.zoom,
      device: this.device,
    };
    this.lookDX = 0;
    this.lookDY = 0;
    this.zoom = 0;
    if (!this.enabled) return { ...out, stickX: 0, stickY: 0, run: false, jumpPressed: false, jumpHeld: false, dive: false, interactPressed: false, useToolPressed: false, nextToolPressed: false, inventoryPressed: false, lookYaw: 0, lookPitch: 0, zoom: 0 };
    return out;
  }

  releasePointer(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  dispose(): void {
    for (const c of this.cleanups) c();
  }
}
