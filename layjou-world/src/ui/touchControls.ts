import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import { t } from '../core/i18n';
import { nineSlice } from './hud';

/**
 * On-screen controls: a floating joystick on the left 40 % of the screen, camera drag on the
 * rest, and action buttons. Multi-touch safe (each pointer is tracked by id).
 */
export class TouchControls {
  readonly root: HTMLDivElement;
  private readonly base: HTMLDivElement;
  private readonly thumb: HTMLDivElement;
  private stickId: number | null = null;
  private lookId: number | null = null;
  private origin = { x: 0, y: 0 };
  private last = { x: 0, y: 0 };
  private readonly radius = 56;

  constructor(host: HTMLElement, ui: Interface, manifest: ManifestIndex, private readonly input: InputManager) {
    this.root = document.createElement('div');
    this.root.className = 'lw-touch';
    const zone = document.createElement('div');
    zone.className = 'lw-touch-zone';
    this.base = document.createElement('div');
    this.base.className = 'lw-stick';
    this.base.style.backgroundImage = `url("${manifest.get(ui.joystick).url}")`;
    this.thumb = document.createElement('div');
    this.thumb.className = 'lw-thumb';
    this.thumb.style.backgroundImage = `url("${manifest.get(ui.thumb).url}")`;
    this.base.append(this.thumb);
    zone.append(this.base);

    const buttons = document.createElement('div');
    buttons.className = 'lw-buttons';
    const button = (key: 'jump' | 'dive' | 'interact' | 'useTool', big = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lw-btn lw-touch-btn${big ? ' big' : ''}`;
      b.textContent = t(key === 'useTool' ? 'button.tool' : `button.${key}`);
      b.dataset.action = key;
      b.setAttribute('style', nineSlice(ui.button, manifest));
      const set = (v: boolean) => (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        this.input.markTouch();
        this.input.touch[key] = v;
        b.setAttribute('aria-pressed', String(v));
        if (v) capture(b, e.pointerId);
      };
      b.addEventListener('pointerdown', set(true));
      b.addEventListener('pointerup', set(false));
      b.addEventListener('pointercancel', set(false));
      buttons.append(b);
    };
    button('useTool');
    button('interact');
    button('dive');
    button('jump', true);
    this.root.append(zone, buttons);
    host.append(this.root);

    this.root.addEventListener('pointerdown', (e) => this.down(e));
    this.root.addEventListener('pointermove', (e) => this.move(e));
    this.root.addEventListener('pointerup', (e) => this.up(e));
    this.root.addEventListener('pointercancel', (e) => this.up(e));
    this.hideStick();
  }

  set visible(v: boolean) {
    this.root.hidden = !v;
  }

  private down(e: PointerEvent): void {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    this.input.markTouch();
    capture(this.root, e.pointerId);
    const leftSide = e.clientX < window.innerWidth * 0.4;
    if (leftSide && this.stickId === null) {
      this.stickId = e.pointerId;
      this.origin = { x: e.clientX, y: e.clientY };
      this.base.style.left = `${e.clientX - this.radius}px`;
      this.base.style.top = `${e.clientY - this.radius}px`;
      this.base.hidden = false;
      this.updateStick(e.clientX, e.clientY);
    } else if (this.lookId === null) {
      this.lookId = e.pointerId;
      this.last = { x: e.clientX, y: e.clientY };
    }
  }

  private move(e: PointerEvent): void {
    if (e.pointerId === this.stickId) this.updateStick(e.clientX, e.clientY);
    else if (e.pointerId === this.lookId) {
      this.input.addLook(e.clientX - this.last.x, e.clientY - this.last.y);
      this.last = { x: e.clientX, y: e.clientY };
    }
  }

  private up(e: PointerEvent): void {
    if (e.pointerId === this.stickId) {
      this.stickId = null;
      this.input.touch.stickX = 0;
      this.input.touch.stickY = 0;
      this.hideStick();
    } else if (e.pointerId === this.lookId) this.lookId = null;
  }

  private updateStick(x: number, y: number): void {
    let dx = x - this.origin.x;
    let dy = y - this.origin.y;
    const m = Math.hypot(dx, dy);
    if (m > this.radius) {
      dx = (dx / m) * this.radius;
      dy = (dy / m) * this.radius;
    }
    this.thumb.style.transform = `translate(${dx}px, ${dy}px)`;
    this.input.touch.stickX = dx / this.radius;
    this.input.touch.stickY = -dy / this.radius;
  }

  private hideStick(): void {
    this.base.hidden = true;
    this.thumb.style.transform = 'translate(0, 0)';
  }
}

/** Pointer capture keeps a drag alive when the finger leaves the element; harmless if unsupported. */
function capture(el: Element, pointerId: number): void {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    /* synthetic or already-released pointer */
  }
}
