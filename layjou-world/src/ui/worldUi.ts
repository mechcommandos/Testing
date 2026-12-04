import type { Interface, Item } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Inventory } from '../game/items/inventory';
import { t } from '../core/i18n';
import { Modal } from './itemsUi';

const css = `
.lw-travel .zones{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.lw-travel .zones button{min-height:64px;font-size:calc(18px*var(--lw-scale))}
.lw-travel .zones button[aria-current="true"]{opacity:.55}
.lw-ride .needs{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0}
.lw-ride .need{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 10px;border-radius:12px;background:#e4f7f5;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif}
.lw-ride .need.missing{background:#ffe3e3}
.lw-ride .need img{width:48px;height:48px}
.lw-ride .ride-icon{width:96px;height:96px;display:block;margin:0 auto}
`;
let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = css;
  document.head.append(s);
}

/** Trail sign: pick the next biome. The current one is shown but disabled. */
export class TravelPanel extends Modal {
  onTravel: (zone: string) => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, manifest: ManifestIndex, input: InputManager) {
    super(host, ui, manifest, input, 'lw-travel');
    style();
  }

  /** `locked`: islands of the full game the player does not own yet (padlock; a tap opens the shop). */
  open(zones: readonly string[], current: string, locked: (zone: string) => boolean = () => false): void {
    this.panel.replaceChildren();
    this.header('travel.title');
    const grid = document.createElement('div');
    grid.className = 'zones';
    for (const z of zones) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.dataset.zone = z;
      b.textContent = t(`zoneName.${z}`);
      if (locked(z)) {
        b.dataset.locked = 'true';
        b.textContent = `🔒 ${t(`zoneName.${z}`)}`;
        b.setAttribute('aria-label', t('lock.zone', { zone: t(`zoneName.${z}`) }));
      }
      if (z === current) {
        b.disabled = true;
        b.setAttribute('aria-current', 'true');
        b.title = t('travel.here');
      }
      b.addEventListener('click', () => this.onTravel(z));
      grid.append(b);
    }
    this.panel.append(grid);
    this.show();
  }
}

/** A broken park ride: what it needs (with what the bag holds), and a repair button when everything is there. */
export class RidePanel extends Modal {
  onRepair: () => void = () => undefined;

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    private readonly items: ReadonlyMap<string, Item>,
  ) {
    super(host, ui, manifest, input, 'lw-ride');
    style();
  }

  open(ride: string, icon: string, needs: ReadonlyArray<{ item: string; count: number }>, inventory: Inventory): void {
    this.panel.replaceChildren();
    this.header(`ride.${ride}`);
    const img = document.createElement('img');
    img.className = 'ride-icon';
    img.alt = '';
    if (this.manifest.has(icon)) img.src = this.manifest.get(icon).url;
    const text = document.createElement('p');
    text.textContent = t('ride.needs');
    const list = document.createElement('div');
    list.className = 'needs';
    let ready = true;
    for (const n of needs) {
      const have = inventory.count(n.item);
      if (have < n.count) ready = false;
      const cell = document.createElement('div');
      cell.className = `need${have < n.count ? ' missing' : ''}`;
      cell.dataset.item = n.item;
      const i = document.createElement('img');
      const item = this.items.get(n.item);
      i.alt = '';
      if (item && this.manifest.has(item.icon)) i.src = this.manifest.get(item.icon).url;
      const label = document.createElement('span');
      label.textContent = `${t(`item.${n.item}`)} ${Math.min(have, n.count)} / ${n.count}`;
      cell.append(i, label);
      list.append(cell);
    }
    const repair = document.createElement('button');
    repair.type = 'button';
    repair.className = 'lw-btn';
    repair.dataset.action = 'repair';
    repair.textContent = ready ? t('ride.repair') : t('ride.notYet');
    repair.disabled = !ready;
    repair.addEventListener('click', () => this.onRepair());
    this.panel.append(img, text, list, repair);
    this.show();
  }
}
