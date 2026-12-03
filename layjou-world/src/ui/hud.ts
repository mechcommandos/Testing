import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import { t } from '../core/i18n';

/** 9-slice CSS from interface.json (border-image keeps the pipeline sprite corners crisp at any size). */
export function nineSlice(ui: Interface['panel'], manifest: ManifestIndex): string {
  const [top, right, bottom, left] = ui.slices;
  const url = manifest.get(ui.texture).url;
  return `border-style:solid;border-width:${top}px ${right}px ${bottom}px ${left}px;border-image:url("${url}") ${top} ${right} ${bottom} ${left} fill stretch;`;
}

const css = `
:root{--lw-scale:1}
.lw-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#fff8eb;z-index:30;transition:opacity .4s}
.lw-overlay.hidden{opacity:0;pointer-events:none}
.lw-panel{min-width:min(78vw,420px);padding:6px 14px;text-align:center;color:#123c61;font:600 calc(16px*var(--lw-scale)) system-ui,sans-serif}
.lw-panel h1{margin:4px 0 10px;font-size:calc(26px*var(--lw-scale));color:#16c3c6}
.lw-bar{height:16px;border-radius:8px;background:#e4f7f5;overflow:hidden;margin:10px 0 4px}
.lw-bar > div{height:100%;width:0;background:#f268ac;transition:width .15s}
.lw-top{position:fixed;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));z-index:10;display:flex;gap:8px;align-items:flex-start;pointer-events:none}
.lw-chip{padding:0 8px;color:#123c61;font:700 calc(14px*var(--lw-scale))/1.6 system-ui,sans-serif;white-space:nowrap}
.lw-debug{font:calc(12px*var(--lw-scale))/1.5 ui-monospace,monospace;color:#123c61;padding:0 6px}
.lw-spacer{flex:1}
.lw-top button{pointer-events:auto}
.lw-hint{position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:9;max-width:min(90vw,720px);text-align:center;font:600 calc(13px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;background:#fff8ebcc;border-radius:10px;padding:4px 10px;pointer-events:none;transition:opacity 1s}
.lw-btn{min-width:64px;min-height:44px;padding:0 6px;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;background:none;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.lw-btn[aria-pressed=true]{color:#f268ac}
.lw-btn:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
.lw-touch{position:fixed;inset:0;z-index:8;touch-action:none;user-select:none;-webkit-user-select:none}
.lw-touch-zone{position:absolute;inset:0}
.lw-stick{position:absolute;width:112px;height:112px;background-size:100% 100%;opacity:.85;pointer-events:none}
.lw-thumb{position:absolute;left:32px;top:32px;width:48px;height:48px;background-size:100% 100%;pointer-events:none}
.lw-buttons{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:grid;grid-template-columns:auto auto;grid-template-areas:"i d" "j j";gap:10px;align-items:end}
.lw-touch-btn{min-width:76px;min-height:56px}
.lw-touch-btn[data-action=interact]{grid-area:i}.lw-touch-btn[data-action=dive]{grid-area:d}
.lw-touch-btn.big{grid-area:j;min-height:72px;font-size:calc(17px*var(--lw-scale))}
.lw-settings{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#123c6155}
.lw-settings[hidden]{display:none}
.lw-settings .lw-panel{max-height:86vh;overflow:auto;text-align:left;width:min(92vw,560px)}
.lw-settings h2{margin:2px 0 8px;font-size:calc(20px*var(--lw-scale));color:#16c3c6}
.lw-settings label{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0}
.lw-settings input[type=range]{width:45%}
.lw-settings input[type=checkbox]{width:22px;height:22px}
.lw-keys{width:100%;border-collapse:collapse;margin:6px 0}
.lw-keys td{padding:3px 4px}
.lw-keys kbd{font:700 calc(13px*var(--lw-scale)) ui-monospace,monospace;background:#e4f7f5;border-radius:6px;padding:2px 6px}
.lw-small{font-size:calc(13px*var(--lw-scale));font-weight:500;opacity:.85}
`;

export class Hud {
  private readonly overlay: HTMLDivElement;
  private readonly bar: HTMLDivElement;
  private readonly label: HTMLParagraphElement;
  readonly debug: HTMLDivElement;

  constructor(
    host: HTMLElement,
    ui: Interface,
    manifest: ManifestIndex,
  ) {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    this.overlay = el('div', 'lw-overlay');
    const panel = el('div', 'lw-panel');
    panel.setAttribute('style', nineSlice(ui.panel, manifest));
    const title = el('h1');
    title.textContent = t('loading.title');
    const barWrap = el('div', 'lw-bar');
    this.bar = el('div');
    barWrap.append(this.bar);
    this.label = el('p');
    this.label.setAttribute('role', 'status');
    panel.append(title, barWrap, this.label);
    this.overlay.append(panel);
    const top = el('div', 'lw-top');
    this.zoneChip = el('div', 'lw-chip');
    this.zoneChip.setAttribute('style', nineSlice(ui.panel, manifest));
    this.modeChip = el('div', 'lw-chip');
    this.modeChip.setAttribute('style', nineSlice(ui.panel, manifest));
    this.modeChip.setAttribute('aria-live', 'polite');
    this.clockChip = el('div', 'lw-chip');
    this.clockChip.setAttribute('style', nineSlice(ui.panel, manifest));
    this.debug = el('div', 'lw-debug');
    this.debug.setAttribute('style', nineSlice(ui.panel, manifest));
    this.debug.hidden = true;
    this.settingsButton = el('button', 'lw-btn');
    this.settingsButton.type = 'button';
    this.settingsButton.setAttribute('style', nineSlice(ui.button, manifest));
    top.append(this.zoneChip, this.clockChip, this.modeChip, this.debug, el('div', 'lw-spacer'), this.settingsButton);
    top.hidden = true;
    this.top = top;
    this.hint = el('div', 'lw-hint');
    this.hint.hidden = true;
    host.append(this.overlay, top, this.hint);
    this.relabel();
  }

  private readonly top: HTMLDivElement;
  private readonly zoneChip: HTMLDivElement;
  private readonly modeChip: HTMLDivElement;
  private readonly clockChip: HTMLDivElement;
  private clock: { label: string; weatherKey: string } | null = null;
  private readonly hint: HTMLDivElement;
  readonly settingsButton: HTMLButtonElement;
  private zoneKey = '';
  private modeKey = '';
  private hintKey = '';

  /** Re-applies every translated label (after a language change). */
  relabel(): void {
    this.settingsButton.textContent = `⚙ ${t('button.settings')}`;
    this.settingsButton.setAttribute('aria-label', t('button.settings'));
    if (this.zoneKey) this.zoneChip.textContent = t(this.zoneKey);
    if (this.modeKey) this.modeChip.textContent = t(this.modeKey);
    if (this.hintKey) this.hint.textContent = t(this.hintKey);
    if (this.clock) this.setClock(this.clock.label, this.clock.weatherKey);
  }

  /** In-game time and weather, e.g. "10:30 · Beau temps". */
  setClock(label: string, weatherKey: string): void {
    this.clock = { label, weatherKey };
    const text = `${label} · ${t(weatherKey)}`;
    if (this.clockChip.textContent !== text) this.clockChip.textContent = text;
  }

  setZone(zoneKey: string): void {
    this.zoneKey = zoneKey;
    this.zoneChip.textContent = t(zoneKey);
  }

  setMode(mode: string): void {
    const key = `mode.${mode}`;
    if (key === this.modeKey) return;
    this.modeKey = key;
    this.modeChip.textContent = t(key);
  }

  showHint(key: string, ms = 9000): void {
    this.hintKey = key;
    this.hint.textContent = t(key);
    this.hint.hidden = false;
    this.hint.style.opacity = '1';
    window.setTimeout(() => (this.hint.style.opacity = '0'), ms);
  }

  setDebugVisible(v: boolean): void {
    this.debug.hidden = !v;
  }

  progress(zoneKey: string, done: number, total: number, ratio: number): void {
    this.bar.style.width = `${Math.round(ratio * 100)}%`;
    this.label.textContent = t('loading.assets', { zone: t(zoneKey), done, total });
  }

  error(message: string): void {
    this.overlay.classList.remove('hidden');
    this.label.textContent = t('loading.error', { error: message });
  }

  hideLoading(): void {
    this.overlay.classList.add('hidden');
    this.top.hidden = false;
  }

}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
