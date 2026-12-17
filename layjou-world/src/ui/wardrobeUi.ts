import type { Garment, Interface, PlayerSkin } from '../data/schemas';
import { ACCESSORY_SLOTS, slotOf, type AccessorySlot, type Outfit } from '../game/player/accessories';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import { t } from '../core/i18n';
import { Modal } from './itemsUi';

const css = `
.lw-wardrobe-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:4px}
.lw-outfit{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px 10px;border:3px solid #fff0;border-radius:18px;cursor:pointer;color:#123c61;font:600 calc(14px*var(--lw-scale))/1.2 Marcellus,Georgia,serif;transition:transform .12s}
.lw-outfit img{width:calc(84px*var(--lw-scale));height:calc(84px*var(--lw-scale));object-fit:contain;pointer-events:none;filter:drop-shadow(0 3px 3px #123c6133)}
.lw-outfit:hover{transform:translateY(-2px)}
.lw-outfit:focus-visible{outline:3px solid #16c3c6;outline-offset:2px}
.lw-outfit[aria-pressed=true]{border-color:#f268ac;box-shadow:0 0 0 3px #fff inset}
.lw-outfit[aria-pressed=true]::after{content:'✓';position:absolute;top:4px;right:8px;width:22px;height:22px;border-radius:50%;background:#f268ac;color:#fff;font:800 14px/22px system-ui;text-align:center}
.lw-wardrobe .lw-panel h2{font-family:Marcellus,Georgia,serif;font-weight:400}
.lw-wardrobe-tabs,.lw-acc-slots{display:flex;gap:6px;margin:2px 0 8px}
.lw-wardrobe-tabs button,.lw-acc-slots button{flex:1;min-height:56px;border:0;border-radius:999px;padding:7px 10px;background:#e4f7f5;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer}
.lw-wardrobe-tabs button[aria-selected=true],.lw-acc-slots button[aria-pressed=true]{background:#16c3c6;color:#fff}
.lw-acc-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;max-height:min(38vh,300px);overflow:auto;padding:2px}
.lw-acc{position:relative;display:grid;place-items:center;aspect-ratio:1;border:3px solid #fff0;border-radius:14px;background:#fffdf6;cursor:pointer;box-shadow:0 2px 0 #f0e2c4;font:700 calc(12px*var(--lw-scale)) system-ui,sans-serif;color:#123c61}
.lw-acc img{width:80%;height:80%;object-fit:contain;pointer-events:none}
.lw-acc[aria-pressed=true]{border-color:#f268ac}
.lw-acc[data-locked=true] img{opacity:.45}
.lw-acc[data-locked=true]::after{content:'🔒';position:absolute;right:2px;bottom:0;font-size:calc(16px*var(--lw-scale))}
.lw-dyes{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 2px;align-items:center}
.lw-dye{flex:none;width:max(56px,calc(56px*var(--lw-scale)));height:max(56px,calc(56px*var(--lw-scale)));border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #123c6133;cursor:pointer}
.lw-dye[aria-pressed=true]{box-shadow:0 0 0 3px #f268ac}
@media (max-height:420px){.lw-wardrobe-grid{grid-template-columns:repeat(6,1fr)}.lw-outfit img{width:calc(64px*var(--lw-scale));height:calc(64px*var(--lw-scale))}}
`;
// Soft background per outfit, in the order of player-skins.json (cycled if more are added).
const TINTS = ['#95dbb0', '#c5b1df', '#b5dff0', '#aeb0c2', '#f6aed0', '#8fe3dd'];
let styled = false;

type WardrobeTab = 'outfits' | 'accessories';

/** "Le vestiaire de Layjou": the outfit, then accessories (hat, bag, slippers…) and their colour. */
export class WardrobePanel extends Modal {
  onWear: (skin: string) => void = () => undefined;
  /** A new set of accessories to wear (already checked as owned). */
  onAccessories: (outfit: Outfit) => void = () => undefined;
  /** A pack accessory the player does not own: the shop opens (behind the parental gate for buying). */
  onLocked: (garment: string) => void = () => undefined;
  current = '';
  outfit: Outfit = { head: null, body: null, feet: null };
  /** Whether an accessory can be worn (sold in a pack the player does not own → false). */
  available: (garment: string) => boolean = () => true;
  private tab: WardrobeTab = 'outfits';
  private slot: AccessorySlot = 'head';
  private readonly bySlot: Record<AccessorySlot, Garment[]> = { head: [], body: [], feet: [] };

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    private readonly skins: readonly PlayerSkin[],
    garments: readonly Garment[] = [],
    private readonly dyes: readonly string[] = ['#ffffff'],
  ) {
    super(host, ui, manifest, input, 'lw-wardrobe');
    for (const g of garments) {
      const slot = slotOf(g);
      if (slot) this.bySlot[slot].push(g);
    }
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
  }

  open(): void {
    this.render();
    this.show();
    (this.panel.querySelector('.lw-outfit[aria-pressed=true]') as HTMLButtonElement | null)?.focus();
  }

  render(): void {
    this.panel.replaceChildren();
    this.header('wardrobe.title');
    if (ACCESSORY_SLOTS.some((s) => this.bySlot[s].length)) {
      const tabs = document.createElement('div');
      tabs.className = 'lw-wardrobe-tabs';
      tabs.setAttribute('role', 'tablist');
      for (const tab of ['outfits', 'accessories'] as const) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.dataset.tab = tab;
        b.setAttribute('aria-selected', String(tab === this.tab));
        b.textContent = t(`wardrobe.${tab}`);
        b.addEventListener('click', () => {
          this.tab = tab;
          this.render();
        });
        tabs.append(b);
      }
      this.panel.append(tabs);
    }
    if (this.tab === 'accessories') return this.renderAccessories();
    const grid = document.createElement('div');
    grid.className = 'lw-wardrobe-grid';
    grid.setAttribute('role', 'group');
    this.skins.forEach((skin, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-outfit';
      b.dataset.skin = skin.id;
      b.style.background = TINTS[i % TINTS.length]!;
      b.setAttribute('aria-pressed', String(skin.id === this.current));
      const img = document.createElement('img');
      img.src = this.manifest.get(skin.icon).url;
      img.alt = '';
      const name = document.createElement('span');
      name.textContent = t(`skin.${skin.id}`);
      b.append(img, name);
      b.addEventListener('click', () => {
        if (skin.id !== this.current) this.onWear(skin.id);
        this.current = skin.id;
        for (const o of grid.querySelectorAll('.lw-outfit')) o.setAttribute('aria-pressed', String((o as HTMLElement).dataset.skin === skin.id));
      });
      grid.append(b);
    });
    this.panel.append(grid);
  }

  private wear(next: Outfit): void {
    this.outfit = next;
    this.onAccessories({ ...next });
    this.render();
  }

  private renderAccessories(): void {
    const slots = document.createElement('div');
    slots.className = 'lw-acc-slots';
    for (const slot of ACCESSORY_SLOTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.slot = slot;
      b.setAttribute('aria-pressed', String(slot === this.slot));
      b.textContent = t(`wardrobe.slot.${slot}`);
      b.addEventListener('click', () => {
        this.slot = slot;
        this.render();
      });
      slots.append(b);
    }
    const grid = document.createElement('div');
    grid.className = 'lw-acc-grid';
    grid.setAttribute('role', 'group');
    const worn = this.outfit[this.slot];
    const none = document.createElement('button');
    none.type = 'button';
    none.className = 'lw-acc';
    none.dataset.garment = '';
    none.textContent = t('wardrobe.none');
    none.setAttribute('aria-pressed', String(!worn));
    none.addEventListener('click', () => this.wear({ ...this.outfit, [this.slot]: null }));
    grid.append(none);
    for (const g of this.bySlot[this.slot]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-acc';
      b.dataset.garment = g.id;
      const label = t(`item.${g.id}`);
      b.title = label;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-pressed', String(worn?.id === g.id));
      const locked = !this.available(g.id);
      if (locked) b.dataset.locked = 'true';
      const img = document.createElement('img');
      img.src = this.manifest.get(g.icon).url;
      img.alt = '';
      b.append(img);
      b.addEventListener('click', () => {
        if (locked) return this.onLocked(g.id);
        this.wear({ ...this.outfit, [this.slot]: { id: g.id, dye: worn?.dye ?? this.dyes[0]! } });
      });
      grid.append(b);
    }
    this.panel.append(slots, grid);
    if (worn) {
      const dyes = document.createElement('div');
      dyes.className = 'lw-dyes';
      dyes.setAttribute('role', 'group');
      dyes.setAttribute('aria-label', t('wardrobe.dye'));
      const label = document.createElement('span');
      label.textContent = t('wardrobe.dye');
      dyes.append(label);
      this.dyes.forEach((hex, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'lw-dye';
        b.dataset.dye = hex;
        b.style.background = hex;
        b.setAttribute('aria-label', `${t('wardrobe.dye')} ${i + 1}`);
        b.setAttribute('aria-pressed', String(worn.dye.toLowerCase() === hex.toLowerCase()));
        b.addEventListener('click', () => this.wear({ ...this.outfit, [this.slot]: { ...worn, dye: hex } }));
        dyes.append(b);
      });
      this.panel.append(dyes);
    }
  }
}
