import type { Action, Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Settings } from '../core/settings';
import { getLang, t, type Lang } from '../core/i18n';
import { roundClose } from './hud';

const ACTIONS: Action[] = ['moveForward', 'moveBack', 'moveLeft', 'moveRight', 'jump', 'run', 'dive', 'interact', 'useTool', 'nextTool', 'inventory', 'menu'];

/** Readable key name: the layout-aware letter when the browser exposes it, otherwise the code. */
export function keyLabel(code: string, layout?: Map<string, string>): string {
  const mapped = layout?.get(code);
  if (mapped) return mapped.toUpperCase();
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const names: Record<string, string> = { Space: '␣', ShiftLeft: 'Shift', ShiftRight: 'Shift ▸', ControlLeft: 'Ctrl', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Échap', Enter: '↵' };
  return names[code] ?? code;
}

const css = `
.lw-settings{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#123c6166}
.lw-settings[hidden]{display:none}
.lw-sheet{box-sizing:border-box;width:min(94vw,620px);max-height:92vh;display:flex;flex-direction:column;background:#fff8eb;border-radius:26px;box-shadow:0 12px 40px #123c6155;color:#123c61;font:600 calc(15px*var(--lw-scale)) system-ui,sans-serif;overflow:hidden}
.lw-sheet header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px max(16px,env(safe-area-inset-right)) 10px max(18px,env(safe-area-inset-left));background:#fff8eb;box-shadow:0 1px 0 #123c6114}
.lw-sheet h2{margin:0;font:400 calc(24px*var(--lw-scale)) Marcellus,Georgia,serif;color:#16a3a6}
.lw-sheet .lw-body{overflow:auto;overscroll-behavior:contain;padding:6px max(14px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));-webkit-overflow-scrolling:touch}
.lw-group{margin:10px 0 4px 8px;font-size:calc(12px*var(--lw-scale));font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#4a7d95}
.lw-card{background:#fff;border-radius:18px;box-shadow:0 2px 8px #123c6114;padding:2px 14px}
.lw-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:6px 0;border-top:1px solid #123c6112}
.lw-card>.lw-row:first-child{border-top:0}
.lw-row.stack{flex-direction:column;align-items:stretch;gap:8px;padding:10px 0}
.lw-row>span{flex:1}
.lw-seg{display:flex;flex-wrap:wrap;gap:4px;padding:4px;background:#e4f2f0;border-radius:14px}
.lw-seg button{flex:1 1 0;min-width:max-content;min-height:42px;padding:0 12px;border:0;border-radius:11px;background:none;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}
.lw-seg button[aria-checked=true]{background:#fff;color:#0f8c97;box-shadow:0 2px 6px #123c6122}
.lw-seg.wrap button{flex:1 1 40%}
.lw-seg button:focus-visible,.lw-switch:focus-visible,.lw-range:focus-visible,.lw-action:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
.lw-switch{appearance:none;-webkit-appearance:none;flex:none;position:relative;width:56px;height:34px;margin:0;border-radius:17px;background:#c9d6dc;cursor:pointer;transition:background .2s}
.lw-switch::after{content:'';position:absolute;top:3px;left:3px;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 2px 4px #123c6140;transition:transform .2s}
.lw-switch:checked{background:#16c3c6}
.lw-switch:checked::after{transform:translateX(22px)}
.lw-range{-webkit-appearance:none;appearance:none;width:100%;height:34px;margin:0;background:none;cursor:pointer}
.lw-range::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(90deg,#16c3c6 var(--p,50%),#d7e5ea var(--p,50%))}
.lw-range::-moz-range-track{height:10px;border-radius:5px;background:#d7e5ea}
.lw-range::-moz-range-progress{height:10px;border-radius:5px;background:#16c3c6}
.lw-range::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-10px;border-radius:50%;background:#fff;border:3px solid #16c3c6;box-shadow:0 2px 6px #123c6140}
.lw-range::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:#fff;border:3px solid #16c3c6}
.lw-action{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:52px;padding:0;border:0;border-top:1px solid #123c6112;background:none;color:#123c61;font:700 calc(15px*var(--lw-scale)) system-ui,sans-serif;text-align:left;cursor:pointer}
.lw-card>.lw-action:first-child{border-top:0}
.lw-action::after{content:'›';font-size:1.6em;line-height:1;color:#7aa5b6}
.lw-keys{width:100%;border-collapse:collapse;margin:6px 0}
.lw-keys td{padding:4px}
.lw-keys kbd{font:700 calc(13px*var(--lw-scale)) ui-monospace,monospace;background:#e4f7f5;border-radius:6px;padding:2px 6px}
.lw-keys button{min-height:36px;padding:0 12px;border:0;border-radius:999px;background:#e4f2f0;color:#123c61;font:700 calc(13px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer}
.lw-sheet .lw-small{margin:8px 8px 0}
.lw-pill{min-height:44px;padding:0 18px;border:0;border-radius:999px;background:#e4f2f0;color:#123c61;font:800 calc(14px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer;margin:8px 0}
@media (max-width:760px),(max-height:520px){
  .lw-settings{align-items:stretch;justify-content:stretch}
  .lw-sheet{width:100%;max-height:none;height:100%;border-radius:0}
  .lw-sheet header{padding-top:max(10px,env(safe-area-inset-top))}
}
@media (max-height:520px){.lw-sheet .lw-body{display:grid;grid-template-columns:1fr 1fr;column-gap:14px;align-content:start}.lw-sheet .lw-body>section{min-width:0}}
@media (pointer:coarse){.lw-desk{display:none}}
`;
let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const tag = document.createElement('style');
  tag.textContent = css;
  document.head.append(tag);
}

/**
 * Settings, laid out like a phone settings screen: a full-screen sheet on phones, grouped cards,
 * segmented choices, switches and big sliders (rows at least 52 px tall for small fingers).
 * Every change is applied immediately and reported through onChange (which persists it).
 * Keyboard rebinding only shows with a mouse (fine pointer).
 */
export class SettingsPanel {
  private readonly root: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private layout: Map<string, string> | undefined;
  onClose: () => void = () => undefined;
  /** 'slots' opens the saved-games screen; 'perf' copies the technical report (behind the parental gate). */
  onSaveAction: (action: 'slots' | 'perf') => void = () => undefined;
  /** Asks an adult (parental gate) before a choice that limits the child's play; false cancels the choice. */
  confirmAdult: () => Promise<boolean> = () => Promise.resolve(true);
  /** Break reminder choices, in minutes (0 = none), from `rest.options` of notices.json. */
  breakOptions: readonly number[] = [0, 15, 30, 45, 60];

  constructor(
    host: HTMLElement,
    _ui: Interface,
    _manifest: ManifestIndex,
    private readonly input: InputManager,
    private settings: Settings,
    private readonly onChange: (s: Settings) => void,
  ) {
    style();
    this.root = document.createElement('div');
    this.root.className = 'lw-settings';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.panel = document.createElement('div');
    this.panel.className = 'lw-sheet';
    this.root.append(this.panel);
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.input.captureKey) {
        e.stopPropagation();
        this.close();
      }
    });
    host.append(this.root);
    const kb = (navigator as Navigator & { keyboard?: { getLayoutMap(): Promise<Map<string, string>> } }).keyboard;
    kb?.getLayoutMap().then((m) => (this.layout = m)).catch(() => undefined);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(): void {
    this.input.releasePointer();
    this.input.enabled = false;
    this.render();
    this.root.hidden = false;
    if (!matchMedia('(pointer: coarse)').matches) this.panel.querySelector<HTMLElement>('.lw-body button, .lw-body input')?.focus();
  }

  close(): void {
    if (this.root.hidden) return;
    this.input.captureKey = null;
    this.root.hidden = true;
    this.input.enabled = true;
    this.onClose();
  }

  private update(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    this.onChange(this.settings);
  }

  private render(): void {
    const s = this.settings;
    const scroll = this.panel.querySelector('.lw-body')?.scrollTop ?? 0;
    this.panel.replaceChildren();
    const header = document.createElement('header');
    const h = document.createElement('h2');
    h.textContent = t('settings.title');
    h.id = 'lw-settings-title';
    this.root.setAttribute('aria-labelledby', h.id);
    header.append(h, roundClose(() => this.close(), 'settings.close'));
    const body = document.createElement('div');
    body.className = 'lw-body';
    this.panel.append(header, body);

    let card: HTMLDivElement = document.createElement('div');
    const group = (titleKey: string, className = '') => {
      const section = document.createElement('section');
      if (className) section.className = className;
      const title = document.createElement('h3');
      title.className = 'lw-group';
      title.textContent = t(titleKey);
      card = document.createElement('div');
      card.className = 'lw-card';
      section.append(title, card);
      body.append(section);
    };
    /** A labelled row: the label element wraps the control, so it is the control's accessible name. */
    const row = (labelKey: string, control: HTMLElement, stack = false) => {
      const label = document.createElement('label');
      label.className = stack ? 'lw-row stack' : 'lw-row';
      const span = document.createElement('span');
      span.textContent = t(labelKey);
      label.append(span, control);
      card.append(label);
    };
    /** Segmented choice: a radio group of big buttons (arrow keys move, like native radios). */
    const segment = <V extends string | number>(labelKey: string, options: readonly (readonly [V, string])[], value: V, pick: (v: V) => void, wrap = false) => {
      const box = document.createElement('div');
      box.className = 'lw-row stack';
      const name = document.createElement('span');
      name.id = `lw-seg-${labelKey.replace(/\W/g, '-')}`;
      name.textContent = t(labelKey);
      const seg = document.createElement('div');
      seg.className = wrap ? 'lw-seg wrap' : 'lw-seg';
      seg.setAttribute('role', 'radiogroup');
      seg.setAttribute('aria-labelledby', name.id);
      const buttons = options.map(([v, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(v === value));
        b.tabIndex = v === value ? 0 : -1;
        b.dataset.value = String(v);
        b.textContent = label;
        b.addEventListener('click', () => {
          for (const o of buttons) {
            o.setAttribute('aria-checked', String(o === b));
            o.tabIndex = o === b ? 0 : -1;
          }
          pick(v);
        });
        return b;
      });
      seg.addEventListener('keydown', (e) => {
        const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const i = buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true');
        const next = buttons[(i + dir + buttons.length) % buttons.length]!;
        next.click();
        next.focus();
      });
      seg.append(...buttons);
      box.append(name, seg);
      card.append(box);
    };
    const range = (key: 'textScale' | 'lookSensitivity' | 'musicVolume' | 'sfxVolume' | 'ambienceVolume', min: number, max: number, step: number, labelKey: string) => {
      const r = document.createElement('input');
      r.type = 'range';
      r.className = 'lw-range';
      r.min = String(min);
      r.max = String(max);
      r.step = String(step);
      r.value = String(s[key]);
      const fill = () => r.style.setProperty('--p', `${((Number(r.value) - min) / (max - min)) * 100}%`);
      fill();
      r.addEventListener('input', () => {
        fill();
        this.update({ [key]: Number(r.value) });
      });
      row(labelKey, r, true);
    };
    const check = (key: 'invertY' | 'haptics' | 'showDebug' | 'readDialogues' | 'autoCamera' | 'tapToMove' | 'leftHanded' | 'bigButtons' | 'reduceMotion', labelKey: string) => {
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.className = 'lw-switch';
      c.setAttribute('role', 'switch');
      c.checked = s[key];
      c.addEventListener('change', () => this.update({ [key]: c.checked }));
      row(labelKey, c);
    };
    const action = (labelKey: string, id: string, onClick: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-action';
      b.dataset.save = id;
      b.textContent = t(labelKey);
      b.addEventListener('click', onClick);
      card.append(b);
    };

    group('settings.group.game');
    segment('settings.language', [['fr', 'Français'], ['en', 'English']] as const, getLang(), (v: Lang) => {
      this.update({ lang: v });
      this.render();
    });
    range('textScale', 0.8, 1.6, 0.1, 'settings.textScale');
    check('readDialogues', 'settings.readDialogues');

    group('settings.group.sound');
    range('musicVolume', 0, 1, 0.05, 'settings.music');
    range('sfxVolume', 0, 1, 0.05, 'settings.sfx');
    range('ambienceVolume', 0, 1, 0.05, 'settings.ambience');

    group('settings.group.saves');
    action('saves.open', 'slots', () => this.onSaveAction('slots'));
    action('perf.report', 'perf', () => this.onSaveAction('perf'));

    group('settings.group.picture');
    // Step 9: graphics quality (auto adapts the resolution to keep the game smooth).
    segment('settings.quality', (['auto', 'low', 'medium', 'high'] as const).map((v) => [v, t(`quality.${v}`)] as const), s.quality, (v) => this.update({ quality: v }), true);
    // Step 8b: frame-rate cap (30 i/s: less heat, longer battery) and colour vision aid.
    check('reduceMotion', 'settings.reduceMotion');
    segment('settings.fps', ([60, 30] as const).map((v) => [v, t(`fps.${v}`)] as const), s.fpsCap, (v) => this.update({ fpsCap: v }));
    segment('settings.colorVision', (['off', 'protanopia', 'deuteranopia', 'tritanopia'] as const).map((v) => [v, t(`colorVision.${v}`)] as const), s.colorVision, (v) => this.update({ colorVision: v }), true);

    // Behind the parental gate: a limit a child could remove would not be a limit.
    group('settings.group.grownups');
    segment(
      'settings.playBreak',
      this.breakOptions.map((v) => [v, v === 0 ? t('playBreak.off') : t('playBreak.minutes', { minutes: v })] as const),
      s.playBreak,
      (v) => {
        void this.confirmAdult().then((ok) => {
          if (ok) this.update({ playBreak: v });
          // Cancelled: the choice goes back to what it was.
          else this.render();
        });
      },
      true,
    );

    group('settings.group.controls');
    check('autoCamera', 'settings.autoCamera');
    check('tapToMove', 'settings.tapToMove');
    check('leftHanded', 'settings.leftHanded');
    check('bigButtons', 'settings.bigButtons');
    range('lookSensitivity', 0.3, 2.5, 0.1, 'settings.sensitivity');
    check('invertY', 'settings.invertY');
    check('haptics', 'settings.haptics');
    check('showDebug', 'settings.debug');

    // Keyboard keys: only useful with a keyboard and mouse (hidden on touch screens).
    group('settings.controls', 'lw-desk');
    const table = document.createElement('table');
    table.className = 'lw-keys';
    for (const act of ACTIONS) {
      const tr = table.insertRow();
      tr.insertCell().textContent = t(`action.${act}`);
      const keys = tr.insertCell();
      for (const code of this.input.bindings.keysFor(act)) {
        const k = document.createElement('kbd');
        k.textContent = keyLabel(code, this.layout);
        keys.append(k, ' ');
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = t('settings.rebind');
      b.setAttribute('aria-label', `${t('settings.rebind')} : ${t(`action.${act}`)}`);
      b.addEventListener('click', () => {
        b.textContent = t('settings.pressKey');
        this.input.captureKey = (code) => {
          if (code !== 'Escape' || act === 'menu') this.input.bindings.rebind(act, code);
          this.update({ keys: this.input.bindings.overrides() });
          this.render();
        };
      });
      tr.insertCell().append(b);
    }
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'lw-pill';
    reset.textContent = t('settings.reset');
    reset.addEventListener('click', () => {
      this.input.bindings.reset();
      this.update({ keys: {} });
      this.render();
    });
    const hint = document.createElement('p');
    hint.className = 'lw-small';
    hint.textContent = t('settings.gamepadHint');
    card.append(table, reset, hint);
    body.scrollTop = scroll;
  }
}
