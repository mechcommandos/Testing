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
.lw-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#fff8eb;z-index:10;transition:opacity .4s}
.lw-overlay.hidden{opacity:0;pointer-events:none}
.lw-panel{min-width:min(78vw,420px);padding:6px 14px;text-align:center;color:#123c61;font:600 16px system-ui,sans-serif}
.lw-panel h1{margin:4px 0 10px;font-size:26px;color:#16c3c6}
.lw-bar{height:16px;border-radius:8px;background:#e4f7f5;overflow:hidden;margin:10px 0 4px}
.lw-bar > div{height:100%;width:0;background:#f268ac;transition:width .15s}
.lw-debug{position:fixed;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));z-index:5;padding:2px 8px;font:12px/1.5 ui-monospace,monospace;color:#123c61;pointer-events:none}
.lw-anim{position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:0;right:0;z-index:5;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:0 12px}
.lw-btn{min-width:64px;min-height:40px;padding:0 6px;color:#123c61;font:700 14px system-ui,sans-serif;background:none;cursor:pointer}
.lw-btn[aria-pressed=true]{color:#f268ac}
`;

export class Hud {
  private readonly overlay: HTMLDivElement;
  private readonly bar: HTMLDivElement;
  private readonly label: HTMLParagraphElement;
  readonly debug: HTMLDivElement;

  constructor(
    private readonly host: HTMLElement,
    private readonly ui: Interface,
    private readonly manifest: ManifestIndex,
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
    this.debug = el('div', 'lw-debug');
    this.debug.setAttribute('style', nineSlice(ui.panel, manifest));
    this.debug.hidden = true;
    host.append(this.overlay, this.debug);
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
    this.debug.hidden = false;
  }

  animationPicker(names: string[], onPick: (name: string) => void): (active: string | null) => void {
    const bar = el('div', 'lw-anim');
    bar.setAttribute('aria-label', t('anim.title'));
    const buttons = names.map((name) => {
      const b = el('button', 'lw-btn');
      b.type = 'button';
      b.textContent = name;
      b.setAttribute('style', nineSlice(this.ui.button, this.manifest));
      b.addEventListener('click', () => onPick(name));
      bar.append(b);
      return b;
    });
    this.host.append(bar);
    return (active) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === active)));
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
