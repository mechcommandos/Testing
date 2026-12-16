import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import { t } from '../core/i18n';
import { Modal } from '../ui/itemsUi';
import type { SpeciesAlbum } from './album';
import type { BuzzData } from './data';

const css = `
.lb-album .tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.lb-album .tabs button{min-height:40px;padding:0 14px;border:0;border-radius:999px;background:#e4f2f0;color:#123c61;font:700 calc(13px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}
.lb-album .tabs button[aria-selected=true]{background:#16c3c6;color:#fff}
.lb-album .tabs button:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
.lb-album .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.lb-album .cell{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:14px;background:#e4f7f5;font:700 calc(13px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;text-align:center}
.lb-album .cell img{width:64px;height:64px;object-fit:contain}
.lb-album .cell.unknown{background:#ecebf5}
.lb-album .cell.unknown img{filter:brightness(0) opacity(.28)}
.lb-album .meta{font-weight:500;font-size:calc(12px*var(--lw-scale));opacity:.8}
`;
let styled = false;

/** The species album: one tab per planet, observed species in colour, the others as silhouettes. */
export class SpeciesAlbumPanel extends Modal {
  private tab: string;

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    private readonly data: BuzzData,
    private readonly album: SpeciesAlbum,
  ) {
    super(host, ui, manifest, input, 'lb-album');
    this.tab = data.universe.initialPlanet;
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
  }

  private render(): void {
    this.panel.replaceChildren();
    const all = this.album.progress(this.data);
    this.header('album.title');
    const total = document.createElement('p');
    total.className = 'meta';
    total.textContent = t('album.progress', { found: all.found, total: all.total });
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'tablist');
    for (const p of this.data.universe.planets) {
      const progress = this.album.progress(this.data, p.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.setAttribute('role', 'tab');
      b.dataset.tab = p.id;
      b.setAttribute('aria-selected', String(this.tab === p.id));
      b.textContent = `${t(`zoneName.${p.id}`)} ${progress.found}/${progress.total}`;
      b.addEventListener('click', () => {
        this.tab = p.id;
        this.render();
      });
      tabs.append(b);
    }
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const c of this.data.creatures.filter((x) => x.planet === this.tab)) {
      const seen = this.album.state[c.id];
      const cell = document.createElement('div');
      cell.className = `cell${seen ? '' : ' unknown'}`;
      cell.dataset.entry = c.id;
      const img = document.createElement('img');
      img.alt = '';
      if (this.manifest.has(c.icon)) img.src = this.manifest.get(c.icon).url;
      const name = document.createElement('span');
      // Species names are proper nouns from the bible, shown as-is in both languages.
      name.textContent = seen ? c.name : '???';
      cell.append(img, name);
      if (seen) {
        const meta = document.createElement('span');
        meta.className = 'meta';
        meta.textContent = t(`album.time.${c.time}`);
        cell.append(meta);
      }
      grid.append(cell);
    }
    this.panel.append(total, tabs, grid);
  }
}
