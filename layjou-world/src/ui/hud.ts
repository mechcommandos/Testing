import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import { t } from '../core/i18n';
// Elegant serif for the place name (bundled, works offline).
import '@fontsource/marcellus/latin-400.css';

// Round icon buttons of the top bar. The gear: eight rounded teeth around a soft hub.
const GEAR =
  '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true"><g fill="#fff">' +
  [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="19.5" y="3.5" width="9" height="11" rx="3.6" transform="rotate(${a} 24 24)"/>`).join('') +
  '<circle cx="24" cy="24" r="14.5"/></g><circle cx="24" cy="24" r="6" fill="currentColor"/><circle cx="21.5" cy="21.5" r="1.8" fill="#fff" opacity=".75"/></svg>';
// The shop: a small gift box.
const GIFT =
  '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">' +
  '<rect x="8" y="19" width="32" height="21" rx="3"/><path d="M6 13.5h36v6H6zM24 13.5V40"/><path d="M24 13.5c-3-6-11-7-11-2.5 0 2.5 5 2.5 11 2.5zM24 13.5c3-6 11-7 11-2.5 0 2.5-5 2.5-11 2.5z"/></svg>';
// The wardrobe: a coat hanger.
const HANGER =
  '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M20 12.5a4.5 4.5 0 1 1 6 4.2c-1.3.5-2 1.4-2 2.8v1.8"/><path d="M24 21.3L6.8 32.6c-1.8 1.2-1 4 1.2 4h32c2.2 0 3-2.8 1.2-4L24 21.3z"/></svg>';

// Close: a soft cross, same family as the round buttons of the top bar.
const CROSS =
  '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M14 14l20 20M34 14L14 34"/></svg>';

/** The round close button used by every panel (accessible name: "Fermer" / "Close"). */
export function roundClose(onClick: () => void, labelKey = 'button.close'): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lw-round lw-close';
  b.innerHTML = CROSS;
  b.setAttribute('aria-label', t(labelKey));
  b.title = t(labelKey);
  b.addEventListener('click', onClick);
  return b;
}

/** 9-slice CSS from interface.json (border-image keeps the pipeline sprite corners crisp at any size). */
export function nineSlice(ui: Interface['panel'], manifest: ManifestIndex): string {
  const [top, right, bottom, left] = ui.slices;
  const url = manifest.get(ui.texture).url;
  return `border-style:solid;border-width:${top}px ${right}px ${bottom}px ${left}px;border-image:url("${url}") ${top} ${right} ${bottom} ${left} fill stretch;`;
}

const css = `
:root{--lw-scale:1}
.lw-panel{min-width:min(78vw,420px);padding:6px 14px;text-align:center;color:#123c61;font:600 calc(16px*var(--lw-scale)) system-ui,sans-serif}
.lw-panel h1{margin:4px 0 10px;font-size:calc(26px*var(--lw-scale));color:#16c3c6}
.lw-top{position:fixed;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));z-index:10;display:flex;gap:8px;align-items:flex-start;pointer-events:none}
.lw-chip{padding:0 8px;color:#123c61;font:700 calc(14px*var(--lw-scale))/1.6 system-ui,sans-serif;white-space:nowrap}
.lw-place{padding:2px 6px 0;color:#fffdf6;font:400 calc(30px*var(--lw-scale))/1.15 Marcellus,'Cormorant Garamond',Georgia,serif;letter-spacing:.06em;white-space:nowrap;text-shadow:0 1px 0 #2d6f8f,0 2px 10px rgba(18,60,97,.55),0 0 2px rgba(18,60,97,.6)}
.lw-place::after{content:'';display:block;width:64%;height:2px;margin:3px 0 0 2px;border-radius:2px;background:linear-gradient(90deg,#fffdf6,#fffdf600);box-shadow:0 1px 3px rgba(18,60,97,.4)}
.lw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.lw-round{width:54px;height:54px;padding:0;border-radius:50%;border:3px solid #fffdf6;display:grid;place-items:center;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;transition:transform .12s}
.lw-round:active{transform:translateY(2px) scale(.96)}
.lw-round:focus-visible{outline:3px solid #f268ac;outline-offset:3px}
.lw-gear{color:#2b8e86;background:radial-gradient(circle at 32% 26%,#d8fbef 0,#7fdcc6 38%,#38ab9d 78%,#2b8e86);box-shadow:0 4px 0 #23766f,0 7px 14px rgba(18,60,97,.32)}
.lw-gift{color:#d98a1c;background:radial-gradient(circle at 32% 26%,#fff6d6 0,#ffd76e 38%,#f5a93a 78%,#de8d22);box-shadow:0 4px 0 #b9701a,0 7px 14px rgba(18,60,97,.32)}
.lw-hanger{color:#d4588f;background:radial-gradient(circle at 32% 26%,#ffe3ef 0,#f7a3c6 38%,#e66fa3 78%,#cf5b8f);box-shadow:0 4px 0 #ad4676,0 7px 14px rgba(18,60,97,.32)}
.lw-close{flex:none;width:calc(44px*var(--lw-scale));height:calc(44px*var(--lw-scale));min-width:44px;min-height:44px;color:#fff;background:radial-gradient(circle at 32% 26%,#ffe1d9 0,#ffa08f 38%,#f2736b 78%,#da5a5a);box-shadow:0 4px 0 #b84848,0 7px 14px rgba(18,60,97,.28)}
.lw-close svg{width:46%;height:46%}
.lw-debug{font:calc(12px*var(--lw-scale))/1.5 ui-monospace,monospace;color:#123c61;padding:0 6px}
.lw-spacer{flex:1}
.lw-top button{pointer-events:auto}
.lw-hint{position:fixed;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 64px*var(--lw-scale) + 4px);left:50%;transform:translateX(-50%);z-index:9;max-width:min(90vw,720px);text-align:center;font:600 calc(13px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;background:#fff8ebcc;border-radius:10px;padding:4px 10px;pointer-events:none;transition:opacity 1s}
.lw-btn{min-width:64px;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 6px;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;background:none;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.lw-btn[aria-pressed=true]{color:#f268ac}
.lw-btn:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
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
    this.overlay = host.querySelector<HTMLDivElement>('#launch-screen')!;
    const track = this.overlay.querySelector<HTMLDivElement>('.lw-loading-track')!;
    this.bar = track.firstElementChild as HTMLDivElement;
    this.label = this.overlay.querySelector('p')!;
    this.label.textContent = t('loading.title');
    track.hidden = false;
    const top = el('div', 'lw-top');
    // Only the place name is shown; the movement mode stays for screen readers, the clock is not shown.
    this.zoneChip = el('div', 'lw-place');
    this.modeChip = el('div', 'lw-sr');
    this.modeChip.setAttribute('aria-live', 'polite');
    this.clockChip = el('div', 'lw-chip');
    this.debug = el('div', 'lw-debug');
    this.debug.setAttribute('style', nineSlice(ui.panel, manifest));
    this.debug.hidden = true;
    this.wardrobeButton = el('button', 'lw-round lw-hanger');
    this.wardrobeButton.type = 'button';
    this.storeButton = el('button', 'lw-round lw-gift');
    this.storeButton.type = 'button';
    this.settingsButton = el('button', 'lw-round lw-gear');
    this.settingsButton.type = 'button';
    this.photoButton = el('button', 'lw-round lw-camera');
    this.photoButton.type = 'button';
    this.photoButton.textContent = '📷';
    top.append(this.zoneChip, this.modeChip, this.debug, el('div', 'lw-spacer'), this.photoButton, this.storeButton, this.wardrobeButton, this.settingsButton);
    top.hidden = true;
    this.top = top;
    this.hint = el('div', 'lw-hint');
    this.hint.hidden = true;
    host.append(top, this.hint);
    this.relabel();
  }

  private readonly top: HTMLDivElement;
  private readonly zoneChip: HTMLDivElement;
  private readonly modeChip: HTMLDivElement;
  private readonly clockChip: HTMLDivElement;
  private clock: { label: string; weatherKey: string } | null = null;
  private readonly hint: HTMLDivElement;
  readonly settingsButton: HTMLButtonElement;
  readonly wardrobeButton: HTMLButtonElement;
  readonly photoButton: HTMLButtonElement;
  readonly storeButton: HTMLButtonElement;
  private zoneKey = '';
  private modeKey = '';
  private hintKey = '';

  /** Re-applies every translated label (after a language change). */
  relabel(): void {
    // Icon only (a cog); the name stays for screen readers and as a tooltip.
    this.settingsButton.innerHTML = GEAR;
    this.settingsButton.title = t('button.settings');
    this.settingsButton.setAttribute('aria-label', t('button.settings'));
    this.storeButton.innerHTML = GIFT;
    this.storeButton.title = t('button.store');
    this.storeButton.setAttribute('aria-label', t('button.store'));
    this.wardrobeButton.innerHTML = HANGER;
    this.wardrobeButton.title = t('button.wardrobe');
    this.wardrobeButton.setAttribute('aria-label', t('button.wardrobe'));
    this.photoButton.title = t('button.photo');
    this.photoButton.setAttribute('aria-label', t('button.photo'));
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

  showTravel(zone: string): void {
    this.bar.style.width = '0%';
    this.label.textContent = t('loading.travel', { zone: t(`zone.${zone}`) });
    this.overlay.classList.remove('hidden');
    this.top.hidden = true;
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
