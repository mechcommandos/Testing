import type { Interface, Item } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Inventory } from '../game/items/inventory';
import { t } from '../core/i18n';
import { Modal } from './itemsUi';

const css = `
.lw-travel .zones{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:12px 8px;justify-items:center;padding:4px 0 8px}
.lw-travel .zones button.lw-island{flex-direction:column;gap:6px;min-width:96px;min-height:0;padding:2px 2px 4px;border:0;border-radius:18px;background:none;-webkit-tap-highlight-color:transparent;font-size:calc(16px*var(--lw-scale))}
.lw-island .pic{position:relative;display:block;width:clamp(76px,22vw,104px);aspect-ratio:1/1;border-radius:50%;overflow:hidden;border:3px solid #fffdf6;background:radial-gradient(circle at 35% 30%,#e4f7f5,#87e4de);box-shadow:0 4px 0 #b8d6d3,0 7px 14px rgba(18,60,97,.25);transition:transform .12s}
.lw-island .pic img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}
.lw-island:not(:disabled):active .pic{transform:translateY(2px) scale(.97)}
.lw-island:focus-visible{outline:none}
.lw-island:focus-visible .pic{outline:3px solid #f268ac;outline-offset:3px}
.lw-island[aria-current="true"] .pic{border-color:#3c4047;filter:saturate(.6)}
.lw-island[aria-current="true"] .name{color:#3c4047}
.lw-island .here{position:absolute;right:3px;bottom:3px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:#fff;background:#f268ac;border:2px solid #fffdf6}
.lw-island .here svg{width:62%;height:62%;fill:currentColor}
.lw-island .name{max-width:112px;text-align:center;line-height:1.15}
.lw-calm .lw-island .pic{transition:none}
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

/** The photo of each island shown in its circle (taken in the game; they are interface pictures, outside the asset manifest). */
export const islandPhoto = (zone: string): string => `./icons/island-${zone}.jpg`;

const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>';

/** Trail sign: pick the next biome from a circle with its photo. The current one is shown but disabled. */
export class TravelPanel extends Modal {
  onTravel: (zone: string) => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, manifest: ManifestIndex, input: InputManager) {
    super(host, ui, manifest, input, 'lw-travel');
    style();
  }

  open(zones: readonly string[], current: string): void {
    this.panel.replaceChildren();
    this.header('travel.title');
    const grid = document.createElement('div');
    grid.className = 'zones';
    for (const z of zones) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn lw-island';
      b.dataset.zone = z;
      const pic = document.createElement('span');
      pic.className = 'pic';
      const img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      img.src = islandPhoto(z);
      // No photo (should not happen): the soft coloured circle stays, the name below tells the island.
      img.addEventListener('error', () => img.remove());
      pic.append(img);
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = t(`zoneName.${z}`);
      b.append(pic, name);
      if (z === current) {
        b.disabled = true;
        b.setAttribute('aria-current', 'true');
        b.title = t('travel.here');
        const here = document.createElement('span');
        here.className = 'here';
        here.innerHTML = PIN;
        pic.append(here);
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
