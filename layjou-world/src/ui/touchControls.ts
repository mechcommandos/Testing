import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import { t } from '../core/i18n';
import { impact } from '../core/haptics';
import { glyph, verbGlyph } from './glyphs';

const css = `
.lw-touch{position:fixed;inset:0;z-index:8;touch-action:none;user-select:none;-webkit-user-select:none}
.lw-touch-zone{position:absolute;inset:0}
.lw-stick{position:absolute;box-sizing:border-box;width:120px;height:120px;border-radius:50%;pointer-events:none;
  border:2px solid #ffffffb3;background:radial-gradient(circle at 50% 50%,#ffffff00 0 52%,#ffffff26 53% 100%),radial-gradient(circle,#fff8eb38,#fff8eb1f);
  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);box-shadow:0 4px 16px #123c6129,inset 0 0 0 7px #ffffff14;transition:opacity .2s}
.lw-stick::before{content:'';position:absolute;inset:26px;border-radius:50%;border:1.5px dashed #ffffff73}
.lw-thumb{position:absolute;box-sizing:border-box;left:31px;top:31px;width:54px;height:54px;border-radius:50%;pointer-events:none;
  background:radial-gradient(circle at 36% 30%,#ffffff 0 18%,#f3fbfa 40%,#d4efec 100%);border:2px solid #ffffff;
  box-shadow:0 4px 10px #123c6140,inset 0 -3px 6px #16c3c633;transition:transform .04s linear}
.lw-pad{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));width:184px;height:184px;pointer-events:none;
  transform:scale(calc(var(--lw-pad-flip,1)*var(--lw-pad-scale,1)),var(--lw-pad-scale,1));transform-origin:bottom right}
body.lw-big-buttons{--lw-pad-scale:1.25}
body.lw-left-handed{--lw-pad-flip:-1}
body.lw-left-handed .lw-pad{right:auto;left:max(12px,env(safe-area-inset-left));transform-origin:bottom left}
body.lw-left-handed .lw-bubble>*{transform:scaleX(-1)}
body.lw-left-handed .lw-bubble .lbl{transform:translateX(-50%) scaleX(-1)}
.lw-bubble{position:absolute;pointer-events:auto;border:3px solid #fff8eb;border-radius:50%;padding:0;display:grid;place-items:center;
  color:#fff;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;
  background:radial-gradient(circle at 32% 28%,#ffffffcc 0 9%,#ffffff00 24%),radial-gradient(circle at 50% 60%,var(--c1),var(--c2));
  box-shadow:0 6px 0 var(--c3),0 10px 18px #123c6140;transition:transform .08s ease-out,box-shadow .08s ease-out,opacity .25s,visibility .25s,filter .2s}
.lw-bubble svg{width:52%;height:52%;filter:drop-shadow(0 2px 0 #123c6140)}
.lw-bubble img{width:62%;height:62%;object-fit:contain;filter:drop-shadow(0 2px 0 #123c6140)}
.lw-bubble[aria-pressed=true]{transform:translateY(4px) scale(.92);box-shadow:0 2px 0 var(--c3),0 4px 8px #123c6140}
.lw-bubble .lbl{position:absolute;bottom:-20px;left:50%;transform:translateX(-50%);white-space:nowrap;font:800 calc(11px*var(--lw-scale)) system-ui,sans-serif;
  color:#123c61;background:#fff8ebdd;border-radius:8px;padding:1px 6px;pointer-events:none}
.lw-bubble[data-action=jump]{right:0;bottom:0;width:96px;height:96px;--c1:#6b7078;--c2:#3d4248;--c3:#22262a}
.lw-bubble[data-action=interact]{right:102px;bottom:2px;width:74px;height:74px;--c1:#a8e8c2;--c2:#5fc493;--c3:#3c8f68}
.lw-bubble[data-action=useTool]{right:4px;bottom:102px;width:74px;height:74px;--c1:#ffc2d6;--c2:#f27fa9;--c3:#b94f78}
.lw-bubble[data-action=dive]{right:88px;bottom:84px;width:60px;height:60px;--c1:#8fe9f0;--c2:#16c3c6;--c3:#0f8c97}
.lw-bubble[data-action=nextTool]{right:72px;bottom:146px;width:56px;height:56px;border-width:2px;z-index:2;--c1:#e1d3f4;--c2:#b49ae0;--c3:#7f65ad}
.lw-bubble[hidden]{display:grid;opacity:0;visibility:hidden;transform:scale(.4);pointer-events:none}
.lw-bubble.dim{filter:saturate(.35) brightness(.95)}
.lw-bubble.ready::after{content:'';position:absolute;inset:-9px;border-radius:50%;border:3px solid #fff8eb;animation:lw-ready 1.1s ease-out infinite}
@keyframes lw-ready{from{transform:scale(.9);opacity:.95}to{transform:scale(1.25);opacity:0}}
.lw-bubble .pop{animation:lw-pop .25s ease-out}
@keyframes lw-pop{0%{transform:scale(.6)}70%{transform:scale(1.12)}100%{transform:scale(1)}}
body.lw-touch-on .lw-hotbar{left:max(8px,env(safe-area-inset-left));right:calc(max(12px,env(safe-area-inset-right)) + 196px*var(--lw-pad-scale,1));transform:none;justify-content:flex-start;flex-wrap:wrap-reverse}
body.lw-touch-on.lw-left-handed .lw-hotbar{right:max(8px,env(safe-area-inset-right));left:calc(max(12px,env(safe-area-inset-left)) + 196px*var(--lw-pad-scale,1));justify-content:flex-start}
@media (prefers-reduced-motion: reduce){.lw-bubble.ready::after{animation:none;opacity:.8}.lw-bubble .pop{animation:none}}
`;

type ButtonKey = 'jump' | 'dive' | 'interact' | 'useTool';

export interface TouchContext {
  /** i18n key of the focused target's verb (prompt.*), or null. */
  verb: string | null;
  inWater: boolean;
  airborne: boolean;
  canGlide: boolean;
  /** Icon URL of the equipped tool, or null. */
  toolIcon: string | null;
  /** The tool in hand has something to do right here (a vegetable plot ahead): its button pulses. */
  toolReady: boolean;
}

/**
 * On-screen controls: a floating joystick (soft CSS circles, sharp at any screen density) on the left 40 % of the screen, camera drag on the
 * rest, and round candy "bubble" buttons in an arc under the right thumb. Buttons follow the
 * context: the action button shows what it will do and pulses when something is in reach, the
 * dive button only appears in the water, jump turns into a leaf when gliding is possible.
 * Multi-touch safe (each pointer is tracked by id).
 */
export class TouchControls {
  readonly root: HTMLDivElement;
  private readonly base: HTMLDivElement;
  private readonly thumb: HTMLDivElement;
  private readonly buttons = new Map<ButtonKey | 'nextTool', HTMLButtonElement>();
  private stickId: number | null = null;
  private lookId: number | null = null;
  private origin = { x: 0, y: 0 };
  private last = { x: 0, y: 0 };
  private readonly radius = 60;
  private ctx: TouchContext = { verb: null, inWater: false, airborne: false, canGlide: false, toolIcon: null, toolReady: false };
  onNextTool: () => void = () => undefined;
  /** A short tap on the world (not a drag, not a button): screen coordinates. */
  onTap: (clientX: number, clientY: number) => void = () => undefined;
  private leftHanded = false;
  private readonly taps = new Map<number, { x: number; y: number; at: number; moved: boolean }>();

  constructor(host: HTMLElement, _ui: Interface, _manifest: ManifestIndex, private readonly input: InputManager) {
    if (!document.getElementById('lw-touch-css')) {
      const s = document.createElement('style');
      s.id = 'lw-touch-css';
      s.textContent = css;
      document.head.append(s);
    }
    this.root = document.createElement('div');
    this.root.className = 'lw-touch';
    const zone = document.createElement('div');
    zone.className = 'lw-touch-zone';
    this.base = document.createElement('div');
    this.base.className = 'lw-stick';
    this.thumb = document.createElement('div');
    this.thumb.className = 'lw-thumb';
    this.base.append(this.thumb);
    zone.append(this.base);

    const pad = document.createElement('div');
    pad.className = 'lw-pad';
    const make = (key: ButtonKey | 'nextTool', labelKey: string, icon: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-bubble lw-touch-btn';
      b.dataset.action = key;
      b.setAttribute('aria-label', t(labelKey));
      b.innerHTML = glyph(icon);
      pad.append(b);
      this.buttons.set(key, b);
      return b;
    };
    const hold = (key: ButtonKey, b: HTMLButtonElement) => {
      const set = (v: boolean) => (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        this.input.markTouch();
        this.input.touch[key] = v;
        b.setAttribute('aria-pressed', String(v));
        if (v) {
          if (key !== 'dive') this.input.press(key);
          impact('light');
          capture(b, e.pointerId);
        }
      };
      b.addEventListener('pointerdown', set(true));
      b.addEventListener('pointerup', set(false));
      b.addEventListener('pointercancel', set(false));
    };
    hold('jump', make('jump', 'button.jump', 'jump'));
    hold('interact', make('interact', 'button.interact', verbGlyph(null)));
    hold('useTool', make('useTool', 'button.tool', 'shovel'));
    const dive = make('dive', 'button.dive', 'dive');
    hold('dive', dive);
    dive.hidden = true;
    const next = make('nextTool', 'action.nextTool', 'cycle');
    next.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.input.markTouch();
      next.setAttribute('aria-pressed', 'true');
      impact('light');
      this.onNextTool();
    });
    next.addEventListener('pointerup', () => next.setAttribute('aria-pressed', 'false'));
    next.addEventListener('pointercancel', () => next.setAttribute('aria-pressed', 'false'));
    this.root.append(zone, pad);
    host.append(this.root);

    this.root.addEventListener('pointerdown', (e) => this.down(e));
    this.root.addEventListener('pointermove', (e) => this.move(e));
    this.root.addEventListener('pointerup', (e) => this.up(e));
    this.root.addEventListener('pointercancel', (e) => this.up(e));
    this.hideStick();
    this.render(true);
  }

  set visible(v: boolean) {
    this.root.hidden = !v;
    document.body.classList.toggle('lw-touch-on', v);
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  /** Comfort options: the buttons under the left thumb (joystick on the right), bigger buttons. */
  setLayout(o: { leftHanded: boolean; bigButtons: boolean }): void {
    this.leftHanded = o.leftHanded;
    document.body.classList.toggle('lw-left-handed', o.leftHanded);
    document.body.classList.toggle('lw-big-buttons', o.bigButtons);
  }

  /** Call every frame; the DOM is only touched when something changed. */
  setContext(next: TouchContext): void {
    const p = this.ctx;
    if (p.verb === next.verb && p.inWater === next.inWater && p.airborne === next.airborne && p.canGlide === next.canGlide && p.toolIcon === next.toolIcon && p.toolReady === next.toolReady) return;
    this.ctx = { ...next };
    this.render(false, p);
  }

  private render(first: boolean, prev?: TouchContext): void {
    const c = this.ctx;
    const interact = this.buttons.get('interact')!;
    if (first || prev?.verb !== c.verb) {
      interact.innerHTML = glyph(verbGlyph(c.verb));
      interact.classList.toggle('ready', !!c.verb);
      interact.classList.toggle('dim', !c.verb);
      interact.setAttribute('aria-label', c.verb ? t(c.verb) : t('button.interact'));
      interact.firstElementChild?.classList.add('pop');
    }
    const jump = this.buttons.get('jump')!;
    const glide = c.airborne && c.canGlide;
    if (first || (prev && prev.airborne && prev.canGlide) !== glide) {
      jump.innerHTML = glyph(glide ? 'glide' : 'jump');
      jump.setAttribute('aria-label', t(glide ? 'button.glide' : 'button.jump'));
    }
    this.buttons.get('dive')!.hidden = !c.inWater;
    const tool = this.buttons.get('useTool')!;
    if (first || prev?.toolIcon !== c.toolIcon) {
      if (c.toolIcon) {
        const img = document.createElement('img');
        img.src = c.toolIcon;
        img.alt = '';
        img.className = 'pop';
        tool.replaceChildren(img);
      } else tool.innerHTML = glyph('shovel');
      tool.classList.toggle('dim', !c.toolIcon);
    }
    tool.classList.toggle('ready', c.toolReady);
  }

  private down(e: PointerEvent): void {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    this.input.markTouch();
    capture(this.root, e.pointerId);
    this.taps.set(e.pointerId, { x: e.clientX, y: e.clientY, at: performance.now(), moved: false });
    const leftSide = this.leftHanded ? e.clientX > window.innerWidth * 0.6 : e.clientX < window.innerWidth * 0.4;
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
    const tap = this.taps.get(e.pointerId);
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) tap.moved = true;
    if (e.pointerId === this.stickId) this.updateStick(e.clientX, e.clientY);
    else if (e.pointerId === this.lookId) {
      this.input.addLook(e.clientX - this.last.x, e.clientY - this.last.y);
      this.last = { x: e.clientX, y: e.clientY };
    }
  }

  private up(e: PointerEvent): void {
    const tap = this.taps.get(e.pointerId);
    this.taps.delete(e.pointerId);
    if (tap && e.type === 'pointerup' && !tap.moved && performance.now() - tap.at < 320) this.onTap(tap.x, tap.y);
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
