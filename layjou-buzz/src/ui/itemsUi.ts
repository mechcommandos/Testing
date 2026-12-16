import type { Interface, Item, Recipe } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Inventory } from '../game/items/inventory';
import { checkRecipe } from '../game/items/crafting';
import { t } from '../core/i18n';
import { nineSlice, roundClose } from './hud';

const css = `
.lw-prompt{position:fixed;left:50%;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 64px*var(--lw-scale) + 10px);transform:translateX(-50%);z-index:9;max-width:72vw;box-sizing:border-box;padding:1px 14px;border-radius:999px;background:#fff8ebf2;box-shadow:0 2px 8px #123c6140;color:#123c61;font:700 calc(15px*var(--lw-scale))/1.8 system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.lw-prompt kbd{font:700 calc(13px*var(--lw-scale)) ui-monospace,monospace;background:#e4f7f5;border-radius:6px;padding:1px 6px;margin-right:6px}
.lw-hotbar{position:fixed;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9;display:flex;gap:6px;align-items:center}
.lw-slot{position:relative;width:calc(52px*var(--lw-scale));height:calc(52px*var(--lw-scale));padding:0;background:#fff8ebd9;border:3px solid #ffffff00;border-radius:12px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.lw-slot img{width:78%;height:78%;object-fit:contain;image-rendering:auto;pointer-events:none}
.lw-slot[aria-pressed=true]{border-color:#f268ac;background:#fff}
.lw-slot .n{position:absolute;right:3px;bottom:1px;font:800 calc(12px*var(--lw-scale)) system-ui,sans-serif;color:#123c61}
.lw-slot:focus-visible{outline:3px solid #16c3c6}
.lw-hotbar .lw-round{width:calc(54px*var(--lw-scale));height:calc(54px*var(--lw-scale));margin-left:2px;flex:none}
.lw-hotbar .lw-round svg{width:62%;height:62%}
.lw-bag{color:#7a4fc0;background:radial-gradient(circle at 32% 26%,#fbe2f6 0,#e59bd8 34%,#a46ad6 70%,#6a4fc4);box-shadow:0 4px 0 #563fa6,0 7px 14px rgba(18,60,97,.32)}
.lw-album-btn{color:#3c9fd8;background:radial-gradient(circle at 32% 26%,#eaf8ff 0,#a9defa 38%,#6fc3ef 78%,#4aaee3);box-shadow:0 4px 0 #3792c6,0 7px 14px rgba(18,60,97,.32)}
.lw-toasts{position:fixed;right:max(10px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 52px);z-index:11;display:flex;flex-direction:column;gap:6px;align-items:flex-end;pointer-events:none}
.lw-toast{display:flex;gap:6px;align-items:center;padding:3px 10px;border-radius:12px;background:#fff8ebee;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;animation:lw-toast 2.6s forwards;max-width:min(46vw,340px);box-sizing:border-box;overflow:hidden;max-height:4.2em;transition:max-height .25s,opacity .25s,padding .25s}
.lw-toast.old{max-height:0;opacity:0;padding-top:0;padding-bottom:0;animation:none}
.lw-toast img{width:28px;height:28px}
@keyframes lw-toast{0%{opacity:0;transform:translateY(-6px)}10%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
.lw-modal{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#123c6155}
.lw-modal[hidden]{display:none}
.lw-modal .lw-panel{max-height:86vh;overflow:auto;width:min(94vw,600px);text-align:left}
.lw-modal h2{margin:2px 0 8px;font:400 calc(22px*var(--lw-scale)) Marcellus,Georgia,serif;color:#16a3a6;display:flex;justify-content:space-between;align-items:center}
.lw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(56px*var(--lw-scale)),1fr));gap:6px}
.lw-grid .lw-slot{width:auto;aspect-ratio:1;height:auto;background:#e4f7f5}
.lw-detail{min-height:1.6em;margin:8px 0 2px;font-weight:700}
.lw-recipe{display:flex;align-items:center;gap:8px;padding:6px;border-radius:12px;background:#e4f7f5;margin:6px 0}
.lw-recipe img{width:40px;height:40px}
.lw-recipe .in{display:flex;gap:6px;flex:1;flex-wrap:wrap;font-weight:700}
.lw-recipe .in span{display:flex;align-items:center;gap:2px}
.lw-recipe .in span.miss{color:#d0457f}
.lw-recipe .in img{width:26px;height:26px}
.lw-recipe button:disabled{opacity:.45;cursor:default}
`;

let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = css;
  document.head.append(s);
}

function icon(manifest: ManifestIndex, item: Item | undefined): HTMLImageElement {
  const img = document.createElement('img');
  img.alt = '';
  if (item && manifest.has(item.icon)) img.src = manifest.get(item.icon).url;
  return img;
}

/** Prompt above the player, tool hotbar, bag button and pickup toasts. */
/** Round bag button icon (white satchel with a flap and a buckle). */
const BAG_ICON =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"><path d="M17 15v-2.5a7 7 0 0 1 14 0V15"/></g>' +
  '<rect x="9" y="15" width="30" height="24" rx="7" fill="#fff"/><path d="M9 22c5 4 25 4 30 0" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
  '<rect x="20.5" y="23.5" width="7" height="7" rx="2" fill="currentColor"/></svg>';
/** Round album button icon (open book). */
const ALBUM_ICON =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 14c-4-3-10-4-16-3v24c6-1 12 0 16 3 4-3 10-4 16-3V11c-6-1-12 0-16 3z" fill="#fff"/>' +
  '<path d="M24 14v24" stroke="currentColor" stroke-width="2.6"/><path d="M12.5 18c3-.4 5.8 0 8 1M12.5 23c3-.4 5.8 0 8 1M27.5 19c2.2-1 5-1.4 8-1M27.5 24c2.2-1 5-1.4 8-1" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>';

export class ItemsHud {
  private readonly prompt = document.createElement('div');
  private readonly hotbar = document.createElement('div');
  private readonly toasts = document.createElement('div');
  private readonly items: Map<string, Item>;
  private lastHotbar = '';
  private lastPrompt = '';
  onEquip: (tool: string | null) => void = () => undefined;
  onBag: () => void = () => undefined;
  onAlbum: () => void = () => undefined;

  constructor(host: HTMLElement, items: readonly Item[], private readonly manifest: ManifestIndex) {
    style();
    this.items = new Map(items.map((i) => [i.id, i]));
    this.prompt.className = 'lw-prompt';
    this.prompt.hidden = true;
    this.prompt.setAttribute('aria-live', 'polite');
    this.hotbar.className = 'lw-hotbar';
    this.hotbar.setAttribute('role', 'toolbar');
    this.toasts.className = 'lw-toasts';
    this.toasts.setAttribute('aria-live', 'polite');
    host.append(this.prompt, this.hotbar, this.toasts);
  }

  /** `key` is the binding label for the current device (empty on touch: the Action button is shown). */
  setPrompt(verbKey: string | null, labelKey = '', key = ''): void {
    const text = verbKey ? `${key}|${t(verbKey)} · ${t(labelKey)}` : '';
    if (text === this.lastPrompt) return;
    this.lastPrompt = text;
    this.prompt.hidden = !verbKey;
    this.prompt.replaceChildren();
    if (!verbKey) return;
    if (key) {
      const k = document.createElement('kbd');
      k.textContent = key;
      this.prompt.append(k);
    }
    this.prompt.append(`${t(verbKey)} · ${t(labelKey)}`);
  }

  /** Redraws the hotbar when the tools or the equipped one changed. */
  setTools(tools: readonly string[], equipped: string | null, force = false): void {
    const sig = `${tools.join(',')}|${equipped}`;
    if (!force && sig === this.lastHotbar) return;
    this.lastHotbar = sig;
    this.hotbar.replaceChildren();
    for (const id of tools) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-slot';
      b.dataset.tool = id;
      b.title = t(`item.${id}`);
      b.setAttribute('aria-label', t(`item.${id}`));
      b.setAttribute('aria-pressed', String(id === equipped));
      b.append(icon(this.manifest, this.items.get(id)));
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onEquip(id === equipped ? null : id);
      });
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      this.hotbar.append(b);
    }
    const bag = document.createElement('button');
    bag.type = 'button';
    bag.className = 'lw-round lw-bag';
    bag.innerHTML = BAG_ICON;
    bag.setAttribute('aria-label', t('button.bag'));
    bag.title = t('button.bag');
    bag.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onBag();
    });
    bag.addEventListener('pointerdown', (e) => e.stopPropagation());
    const album = document.createElement('button');
    album.type = 'button';
    album.className = 'lw-round lw-album-btn';
    album.innerHTML = ALBUM_ICON;
    album.setAttribute('aria-label', t('button.album'));
    album.title = t('button.album');
    album.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onAlbum();
    });
    album.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hotbar.append(bag, album);
  }

  toast(text: string, item?: string): void {
    const el = document.createElement('div');
    el.className = 'lw-toast';
    if (item) el.append(icon(this.manifest, this.items.get(item)));
    el.append(text);
    // The list never grows (D35): a new message folds the ones before the last away, two lines at most stay.
    const shown = [...this.toasts.children].filter((c) => !c.classList.contains('old'));
    for (const c of shown.slice(0, -1)) {
      c.classList.add('old');
      setTimeout(() => c.remove(), 300);
    }
    this.toasts.append(el);
    setTimeout(() => el.remove(), 2700);
  }

  relabel(): void {
    this.lastPrompt = '';
    this.setTools(this.lastHotbar.split('|')[0]?.split(',').filter(Boolean) ?? [], this.lastHotbar.split('|')[1] === 'null' ? null : (this.lastHotbar.split('|')[1] ?? null), true);
  }
}

/** Shared modal behavior: blocks game input, Escape and backdrop close, focus on open. */
export abstract class Modal {
  protected readonly root = document.createElement('div');
  protected readonly panel = document.createElement('div');
  onClose: () => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, manifest: ManifestIndex, protected readonly input: InputManager, className: string) {
    style();
    this.root.className = `lw-modal ${className}`;
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.panel.className = 'lw-panel';
    this.panel.setAttribute('style', nineSlice(ui.panel, manifest));
    this.root.append(this.panel);
    this.root.addEventListener('click', (e) => e.target === this.root && this.close());
    // Escape closes even when focus left the panel (a button that became disabled drops focus).
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.root.hidden) {
        e.stopPropagation();
        this.close();
      }
    });
    host.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  protected header(titleKey: string): void {
    const h = document.createElement('h2');
    h.append(t(titleKey));
    h.append(roundClose(() => this.close()));
    this.panel.append(h);
  }

  protected show(): void {
    this.input.releasePointer();
    this.input.enabled = false;
    this.root.hidden = false;
    (this.panel.querySelector('button:not([disabled])') as HTMLButtonElement | null)?.focus();
  }

  close(): void {
    if (this.root.hidden) return;
    this.root.hidden = true;
    this.input.enabled = true;
    this.onClose();
  }
}

export class InventoryPanel extends Modal {
  private readonly items: Map<string, Item>;
  onEquip: (tool: string | null) => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, private readonly manifest: ManifestIndex, input: InputManager, items: readonly Item[], private readonly inventory: Inventory) {
    super(host, ui, manifest, input, 'lw-inventory');
    this.items = new Map(items.map((i) => [i.id, i]));
  }

  open(): void {
    this.render();
    this.show();
  }

  render(): void {
    this.panel.replaceChildren();
    this.header('inventory.title');
    const grid = document.createElement('div');
    grid.className = 'lw-grid';
    const detail = document.createElement('div');
    detail.className = 'lw-detail';
    const equipped = this.inventory.state.equipped;
    detail.textContent = t('inventory.inHand', { item: equipped ? t(`item.${equipped}`) : t('inventory.hands') });
    this.inventory.state.slots.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-slot';
      b.dataset.slot = String(i);
      if (s) {
        const name = t(`item.${s.item}`);
        b.dataset.item = s.item;
        b.setAttribute('aria-label', `${name} × ${s.count}`);
        b.append(icon(this.manifest, this.items.get(s.item)));
        if (s.count > 1) {
          const n = document.createElement('span');
          n.className = 'n';
          n.textContent = String(s.count);
          b.append(n);
        }
        const isTool = this.items.get(s.item)?.kind === 'tool';
        b.setAttribute('aria-pressed', String(s.item === equipped));
        const describe = () => (detail.textContent = `${name} × ${s.count}`);
        b.addEventListener('focus', describe);
        b.addEventListener('pointerenter', describe);
        b.addEventListener('click', () => {
          describe();
          if (isTool) {
            this.onEquip(s.item === this.inventory.state.equipped ? null : s.item);
            this.render();
          }
        });
      } else {
        b.setAttribute('aria-label', t('inventory.empty'));
        b.disabled = true;
      }
      grid.append(b);
    });
    this.panel.append(detail, grid);
  }
}

export class CraftPanel extends Modal {
  private readonly items: Map<string, Item>;
  private recipes: Recipe[] = [];
  onCraft: (recipe: Recipe) => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, private readonly manifest: ManifestIndex, input: InputManager, items: readonly Item[], private readonly inventory: Inventory) {
    super(host, ui, manifest, input, 'lw-craft');
    this.items = new Map(items.map((i) => [i.id, i]));
  }

  open(recipes: Recipe[]): void {
    this.recipes = recipes;
    this.render();
    this.show();
  }

  render(): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.recipe;
    this.panel.replaceChildren();
    this.header('craft.title');
    for (const r of this.recipes) {
      const row = document.createElement('div');
      row.className = 'lw-recipe';
      row.append(icon(this.manifest, this.items.get(r.result)));
      const ins = document.createElement('div');
      ins.className = 'in';
      const title = document.createElement('div');
      title.style.width = '100%';
      title.textContent = t(`item.${r.result}`);
      ins.append(title);
      for (const i of r.inputs) {
        const have = this.inventory.count(i.item);
        const span = document.createElement('span');
        if (have < i.count) span.className = 'miss';
        span.title = t(`item.${i.item}`);
        span.append(icon(this.manifest, this.items.get(i.item)), `${have}/${i.count}`);
        ins.append(span);
      }
      const check = checkRecipe(r, this.inventory);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.dataset.recipe = r.id;
      b.textContent = t('button.craft');
      b.disabled = !check.ok;
      b.title = check.ok ? '' : t(check.reason === 'full' ? 'craft.full' : 'craft.missing');
      b.setAttribute('style', 'background:#fff;border-radius:10px');
      b.addEventListener('click', () => {
        this.onCraft(r);
        this.render();
      });
      row.append(ins, b);
      this.panel.append(row);
    }
    if (focused) (this.panel.querySelector(`[data-recipe="${focused}"]`) as HTMLElement | null)?.focus();
  }
}
