import type { Furniture } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import { t } from '../core/i18n';

const css = `
.lw-decor{position:fixed;left:0;right:0;bottom:0;z-index:15;display:flex;flex-direction:column;gap:6px;padding:8px max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));background:linear-gradient(#fff8eb00,#fff8ebee 30%)}
.lw-decor[hidden]{display:none}
.lw-decor .tools{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.lw-decor .tools button{background:#fff;border-radius:12px}
.lw-decor .status{flex:1;min-width:140px;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;color:#123c61}
.lw-decor .catalog{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.lw-decor .catalog .lw-slot{flex:0 0 auto;background:#e4f7f5}
.lw-decorating .lw-hotbar,.lw-decorating .lw-prompt,.lw-decorating .lw-quests,.lw-decorating .lw-hint{display:none}
`;

/** Decoration bar: furniture catalogue and tools (rotate, colour, store, done). Keyboard: R, C, Delete, Escape, arrows. */
export class DecorUi {
  private readonly root = document.createElement('div');
  private readonly status = document.createElement('div');
  private readonly catalog = document.createElement('div');
  onPick: (furniture: string) => void = () => undefined;
  onTool: (tool: 'rotate' | 'color' | 'store' | 'done') => void = () => undefined;
  onNudge: (dx: number, dz: number) => void = () => undefined;
  private readonly keys = (e: KeyboardEvent) => {
    const map: Record<string, () => void> = {
      KeyR: () => this.onTool('rotate'),
      KeyC: () => this.onTool('color'),
      Delete: () => this.onTool('store'),
      Backspace: () => this.onTool('store'),
      Escape: () => this.onTool('done'),
      ArrowLeft: () => this.onNudge(-1, 0),
      ArrowRight: () => this.onNudge(1, 0),
      ArrowUp: () => this.onNudge(0, 1),
      ArrowDown: () => this.onNudge(0, -1),
    };
    const fn = map[e.code];
    if (fn && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  };

  constructor(host: HTMLElement, furniture: readonly Furniture[], manifest: ManifestIndex) {
    const s = document.createElement('style');
    s.textContent = css;
    document.head.append(s);
    this.root.className = 'lw-decor';
    this.root.hidden = true;
    this.root.setAttribute('role', 'toolbar');
    const tools = document.createElement('div');
    tools.className = 'tools';
    this.status.className = 'status';
    this.status.setAttribute('aria-live', 'polite');
    tools.append(this.status);
    for (const id of ['rotate', 'color', 'store', 'done'] as const) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.dataset.tool = id;
      b.textContent = t(`decor.${id}`);
      b.addEventListener('click', () => this.onTool(id));
      tools.append(b);
    }
    this.catalog.className = 'catalog';
    for (const f of furniture) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-slot';
      b.dataset.furniture = f.id;
      b.title = t(`furniture.${f.id}`);
      b.setAttribute('aria-label', t(`furniture.${f.id}`));
      const img = document.createElement('img');
      img.alt = '';
      if (manifest.has(f.icon)) img.src = manifest.get(f.icon).url;
      b.append(img);
      b.addEventListener('click', () => this.onPick(f.id));
      this.catalog.append(b);
    }
    this.root.append(tools, this.catalog);
    for (const type of ['pointerdown', 'wheel'] as const) this.root.addEventListener(type, (e) => e.stopPropagation());
    host.append(this.root);
  }

  set active(v: boolean) {
    this.root.hidden = !v;
    if (v) window.addEventListener('keydown', this.keys, true);
    else window.removeEventListener('keydown', this.keys, true);
  }

  get active(): boolean {
    return !this.root.hidden;
  }

  setStatus(text: string): void {
    this.status.textContent = text;
  }

  highlight(furniture: string | null): void {
    for (const b of this.catalog.querySelectorAll<HTMLButtonElement>('button')) b.setAttribute('aria-pressed', String(b.dataset.furniture === furniture));
  }
}
