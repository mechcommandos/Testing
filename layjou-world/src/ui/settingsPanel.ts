import type { Action, Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Settings } from '../core/settings';
import { getLang, t, type Lang } from '../core/i18n';
import { nineSlice } from './hud';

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

/**
 * Accessible settings dialog (native form controls, focus trapped on open, Escape closes).
 * Every change is applied immediately and reported through onChange (which persists it).
 */
export class SettingsPanel {
  private readonly root: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private layout: Map<string, string> | undefined;
  onClose: () => void = () => undefined;
  /** Step 8: save buttons. 'import' carries the chosen file's text. */
  onSaveAction: (action: 'export' | 'import' | 'new' | 'perf', text?: string) => void = () => undefined;

  constructor(
    host: HTMLElement,
    private readonly ui: Interface,
    private readonly manifest: ManifestIndex,
    private readonly input: InputManager,
    private settings: Settings,
    private readonly onChange: (s: Settings) => void,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'lw-settings';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.panel = document.createElement('div');
    this.panel.className = 'lw-panel';
    this.panel.setAttribute('style', nineSlice(ui.panel, manifest));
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
    this.panel.querySelector<HTMLElement>('select, input, button')?.focus();
  }

  close(): void {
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
    const p = this.panel;
    p.replaceChildren();
    const h = document.createElement('h2');
    h.textContent = t('settings.title');
    h.id = 'lw-settings-title';
    this.root.setAttribute('aria-labelledby', h.id);
    p.append(h);

    const row = (labelKey: string, control: HTMLElement) => {
      const label = document.createElement('label');
      const span = document.createElement('span');
      span.textContent = t(labelKey);
      label.append(span, control);
      p.append(label);
    };

    const lang = document.createElement('select');
    for (const [value, name] of [['fr', 'Français'], ['en', 'English']] as const) {
      const o = new Option(name, value, false, value === getLang());
      lang.append(o);
    }
    lang.addEventListener('change', () => {
      this.update({ lang: lang.value as Lang });
      this.render();
    });
    row('settings.language', lang);

    // Step 9: graphics quality (auto adapts the resolution to keep the game smooth).
    const quality = document.createElement('select');
    for (const value of ['auto', 'low', 'medium', 'high'] as const) quality.append(new Option(t(`quality.${value}`), value, false, value === s.quality));
    quality.addEventListener('change', () => this.update({ quality: quality.value as Settings['quality'] }));
    row('settings.quality', quality);

    // Step 8b: frame-rate cap (30 i/s: less heat, longer battery) and colour vision aid.
    const fps = document.createElement('select');
    for (const value of [60, 30] as const) fps.append(new Option(t(`fps.${value}`), String(value), false, value === s.fpsCap));
    fps.addEventListener('change', () => this.update({ fpsCap: Number(fps.value) === 30 ? 30 : 60 }));
    row('settings.fps', fps);
    const vision = document.createElement('select');
    for (const value of ['off', 'protanopia', 'deuteranopia', 'tritanopia'] as const) vision.append(new Option(t(`colorVision.${value}`), value, false, value === s.colorVision));
    vision.addEventListener('change', () => this.update({ colorVision: vision.value as Settings['colorVision'] }));
    row('settings.colorVision', vision);

    const range = (key: 'textScale' | 'lookSensitivity' | 'musicVolume' | 'sfxVolume' | 'ambienceVolume', min: number, max: number, step: number, labelKey: string) => {
      const r = document.createElement('input');
      r.type = 'range';
      r.min = String(min);
      r.max = String(max);
      r.step = String(step);
      r.value = String(s[key]);
      r.addEventListener('input', () => this.update({ [key]: Number(r.value) } as Partial<Settings>));
      row(labelKey, r);
    };
    range('textScale', 0.8, 1.6, 0.1, 'settings.textScale');
    range('lookSensitivity', 0.3, 2.5, 0.1, 'settings.sensitivity');
    range('musicVolume', 0, 1, 0.05, 'settings.music');
    range('sfxVolume', 0, 1, 0.05, 'settings.sfx');
    range('ambienceVolume', 0, 1, 0.05, 'settings.ambience');

    const check = (key: 'invertY' | 'haptics' | 'showDebug' | 'readDialogues', labelKey: string) => {
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = s[key];
      c.addEventListener('change', () => this.update({ [key]: c.checked } as Partial<Settings>));
      row(labelKey, c);
    };
    check('invertY', 'settings.invertY');
    check('haptics', 'settings.haptics');
    check('readDialogues', 'settings.readDialogues');
    check('showDebug', 'settings.debug');

    // Step 8: the game save (export, import, start over with a two-tap confirmation).
    const hs = document.createElement('h2');
    hs.textContent = t('save.title');
    const saveRow = document.createElement('div');
    saveRow.className = 'lw-save-saveRow';
    saveRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
    const btn = (label: string, action: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.dataset.save = action;
      b.setAttribute('style', nineSlice(this.ui.button, this.manifest));
      b.textContent = label;
      saveRow.append(b);
      return b;
    };
    btn(t('save.export'), 'export').addEventListener('click', () => this.onSaveAction('export'));
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.hidden = true;
    file.addEventListener('change', () => {
      const f = file.files?.[0];
      if (f) void f.text().then((text) => this.onSaveAction('import', text));
      file.value = '';
    });
    btn(t('save.import'), 'import').addEventListener('click', () => file.click());
    const fresh = btn(t('save.new'), 'new');
    let armed = 0;
    fresh.addEventListener('click', () => {
      if (performance.now() - armed < 4000) return this.onSaveAction('new');
      armed = performance.now();
      fresh.textContent = t('save.confirmNew');
      setTimeout(() => (fresh.textContent = t('save.new')), 4000);
    });
    // Step 10: technical report for testers (frame timings and device, no personal data).
    btn(t('perf.report'), 'perf').addEventListener('click', () => this.onSaveAction('perf'));
    const note = document.createElement('p');
    note.className = 'lw-small';
    note.textContent = t('save.auto');
    p.append(hs, note, saveRow, file);

    const h3 = document.createElement('h2');
    h3.textContent = t('settings.controls');
    p.append(h3);
    const table = document.createElement('table');
    table.className = 'lw-keys';
    for (const action of ACTIONS) {
      const tr = table.insertRow();
      tr.insertCell().textContent = t(`action.${action}`);
      const keys = tr.insertCell();
      for (const code of this.input.bindings.keysFor(action)) {
        const k = document.createElement('kbd');
        k.textContent = keyLabel(code, this.layout);
        keys.append(k, ' ');
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.setAttribute('style', nineSlice(this.ui.button, this.manifest));
      b.textContent = t('settings.rebind');
      b.setAttribute('aria-label', `${t('settings.rebind')} : ${t(`action.${action}`)}`);
      b.addEventListener('click', () => {
        b.textContent = t('settings.pressKey');
        this.input.captureKey = (code) => {
          if (code !== 'Escape' || action === 'menu') this.input.bindings.rebind(action, code);
          this.update({ keys: this.input.bindings.overrides() });
          this.render();
        };
      });
      tr.insertCell().append(b);
    }
    p.append(table);

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'lw-btn';
    reset.setAttribute('style', nineSlice(this.ui.button, this.manifest));
    reset.textContent = t('settings.reset');
    reset.addEventListener('click', () => {
      this.input.bindings.reset();
      this.update({ keys: {} });
      this.render();
    });
    const hint = document.createElement('p');
    hint.className = 'lw-small';
    hint.textContent = t('settings.gamepadHint');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'lw-btn';
    close.setAttribute('style', nineSlice(this.ui.button, this.manifest));
    close.textContent = t('settings.close');
    close.addEventListener('click', () => this.close());
    const footer = document.createElement('div');
    footer.style.display = 'flex';
    footer.style.justifyContent = 'space-between';
    footer.style.gap = '8px';
    footer.append(reset, close);
    p.append(hint, footer);
  }
}
