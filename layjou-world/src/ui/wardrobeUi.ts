import type { Interface, PlayerSkin } from '../data/schemas';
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
@media (max-height:420px){.lw-wardrobe-grid{grid-template-columns:repeat(6,1fr)}.lw-outfit img{width:calc(64px*var(--lw-scale));height:calc(64px*var(--lw-scale))}}
`;
// Soft background per outfit, in the order of player-skins.json (cycled if more are added).
const TINTS = ['#95dbb0', '#c5b1df', '#b5dff0', '#aeb0c2', '#f6aed0', '#8fe3dd'];
let styled = false;

/** "Le vestiaire de Layjou": pick the outfit the main character wears. */
export class WardrobePanel extends Modal {
  onWear: (skin: string) => void = () => undefined;
  current = '';

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    private readonly skins: readonly PlayerSkin[],
  ) {
    super(host, ui, manifest, input, 'lw-wardrobe');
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
}
