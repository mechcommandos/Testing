import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import { t } from '../core/i18n';
import { impact } from '../core/haptics';

/**
 * Inline SVG icons for the touch buttons (the pipeline has no mobile button sprites yet, see
 * MISSING_ASSETS.md). Drawn on a 48-unit grid, rounded strokes to match the toon style.
 */
const ICONS: Record<string, string> = {
  jump: '<path d="M24 34V14M15 22l9-9 9 9"/><path d="M12 40c2-3 6-3 8 0 2-3 6-3 8 0 2-3 6-3 8 0" stroke-width="3"/>',
  glide: '<path d="M8 30c10-16 26-20 34-20-2 12-10 26-28 26-3 0-5-2-6-6z"/><path d="M12 36l18-16"/>',
  dive: '<path d="M24 6c6 9 11 15 11 21a11 11 0 0 1-22 0c0-6 5-12 11-21z"/><path d="M19 28a5 5 0 0 0 5 5"/>',
  pickup: '<path d="M14 26V14a3 3 0 0 1 6 0v10M20 22V10a3 3 0 0 1 6 0v12M26 22V12a3 3 0 0 1 6 0v12M32 24v-6a3 3 0 0 1 6 0v10c0 8-6 14-13 14h-2c-6 0-9-3-12-8l-5-8a3 3 0 0 1 5-3l3 4"/>',
  talk: '<path d="M8 12h32v20H22l-9 8v-8H8z"/><circle cx="17" cy="22" r="1.5" fill="currentColor"/><circle cx="24" cy="22" r="1.5" fill="currentColor"/><circle cx="31" cy="22" r="1.5" fill="currentColor"/>',
  craft: '<path d="M10 38l16-16M22 10l8-2 10 10-2 8-6 2-12-12z"/>',
  home: '<path d="M8 24L24 10l16 14M13 20v18h22V20"/><path d="M21 38v-9h6v9"/>',
  travel: '<path d="M24 42V8"/><path d="M24 12h14l4 5-4 5H24zM24 24H10l-4 5 4 5h14"/>',
  repair: '<path d="M30 8a9 9 0 0 0-8 12L9 33a4 4 0 0 0 6 6l13-13a9 9 0 0 0 12-8l-6 3-5-5z"/>',
  sparkle: '<path d="M24 8l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/>',
  shovel: '<path d="M30 18l-14 14"/><path d="M12 30l6 6-4 6c-2 2-6 0-8-2s-4-6-2-8z"/><path d="M28 10l10 10M33 15l5-5"/>',
  hand: '<circle cx="24" cy="24" r="12"/><path d="M24 18v6l4 3"/>',
  pull: '<path d="M30 6v24a8 8 0 0 1-16 0v-4"/><path d="M10 30l4-5 4 5"/><circle cx="30" cy="6" r="2" fill="currentColor"/>',
  cycle: '<path d="M36 20a13 13 0 0 0-23-4M12 28a13 13 0 0 0 23 4"/><path d="M13 9v7h7M35 39v-7h-7"/>',
};
const VERB_ICON: Record<string, string> = {
  'prompt.pickup': 'pickup',
  'prompt.npc': 'talk',
  'prompt.station': 'craft',
  'prompt.home': 'home',
  'prompt.travel': 'travel',
  'prompt.ride': 'repair',
  'prompt.rideDone': 'sparkle',
  'prompt.pull': 'pull',
};

function svg(name: string): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ICONS.sparkle}</svg>`;
}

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
.lw-bubble[data-action=nextTool]{right:54px;bottom:148px;width:44px;height:44px;border-width:2px;z-index:2;--c1:#e1d3f4;--c2:#b49ae0;--c3:#7f65ad}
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
  private ctx: TouchContext = { verb: null, inWater: false, airborne: false, canGlide: false, toolIcon: null };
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
      b.innerHTML = svg(icon);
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
    hold('interact', make('interact', 'button.interact', 'hand'));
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
    if (p.verb === next.verb && p.inWater === next.inWater && p.airborne === next.airborne && p.canGlide === next.canGlide && p.toolIcon === next.toolIcon) return;
    this.ctx = { ...next };
    this.render(false, p);
  }

  private render(first: boolean, prev?: TouchContext): void {
    const c = this.ctx;
    const interact = this.buttons.get('interact')!;
    const icon = c.verb ? (VERB_ICON[c.verb] ?? 'sparkle') : 'hand';
    if (first || prev?.verb !== c.verb) {
      interact.innerHTML = svg(icon);
      interact.classList.toggle('ready', !!c.verb);
      interact.classList.toggle('dim', !c.verb);
      interact.setAttribute('aria-label', c.verb ? t(c.verb) : t('button.interact'));
      interact.firstElementChild?.classList.add('pop');
    }
    const jump = this.buttons.get('jump')!;
    const glide = c.airborne && c.canGlide;
    if (first || (prev && prev.airborne && prev.canGlide) !== glide) {
      jump.innerHTML = svg(glide ? 'glide' : 'jump');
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
      } else tool.innerHTML = svg('shovel');
      tool.classList.toggle('dim', !c.toolIcon);
    }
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
