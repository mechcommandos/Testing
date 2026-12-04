import type { Fish, Bug, Interface, Item, Recipe } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Album } from '../game/activities/album';
import type { CookingGame } from '../game/activities/cooking';
import { t } from '../core/i18n';
import { Modal } from './itemsUi';

const css = `
.lw-cook .bar{position:relative;height:34px;border-radius:17px;background:#e4f7f5;margin:14px 0;overflow:hidden}
.lw-cook .zone{position:absolute;top:0;bottom:0;background:#7fd6a4}
.lw-cook .cursor{position:absolute;top:-2px;bottom:-2px;width:8px;margin-left:-4px;border-radius:4px;background:#f268ac}
.lw-cook .row{display:flex;justify-content:space-between;align-items:center;gap:10px;font-weight:700}
.lw-cook .stars{font-size:calc(26px*var(--lw-scale));color:#f5b82e;letter-spacing:2px}
.lw-cook .go{min-height:64px;width:100%;font-size:calc(20px*var(--lw-scale));background:#fff;border-radius:14px}
.lw-album .tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.lw-album .cell .emoji{font-size:40px;line-height:56px;height:56px}
.lw-album .cell.unknown .emoji{filter:grayscale(1) opacity(.3)}
.lw-album .tabs button[aria-selected=true]{color:#f268ac}
.lw-album .cell{display:flex;flex-direction:column;align-items:center;font:700 calc(12px*var(--lw-scale)) system-ui;color:#123c61;text-align:center}
.lw-album .cell img{width:56px;height:56px;object-fit:contain}
.lw-album .cell.unknown img{filter:brightness(0) opacity(.25)}
.lw-bite{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:12;font:900 calc(64px*var(--lw-scale)) system-ui,sans-serif;color:#f268ac;text-shadow:0 3px 0 #fff;pointer-events:none;animation:lw-pop .25s ease-out}
@keyframes lw-pop{from{transform:translate(-50%,-50%) scale(.4)}to{transform:translate(-50%,-50%) scale(1)}}
`;
let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = css;
  document.head.append(s);
}

/** Cooking mini-game overlay: press the big button (or Space / Enter) when the cursor is in the green zone. */
export class CookingOverlay extends Modal {
  private game: CookingGame | null = null;
  private raf = 0;
  private last = 0;
  private cursorEl: HTMLDivElement | null = null;
  private onDone: (stars: number) => void = () => undefined;
  onPress: (result: 'hit' | 'miss') => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, private readonly manifest: ManifestIndex, input: InputManager, private readonly items: Map<string, Item>) {
    super(host, ui, manifest, input, 'lw-cook');
    style();
    this.root.addEventListener('keydown', (e) => {
      if ((e.code === 'Space' || e.code === 'Enter') && this.game && !this.game.done) {
        e.preventDefault();
        this.press();
      }
    });
  }

  get state(): { cursor: number; zone: { start: number; end: number }; round: number; done: boolean } | null {
    return this.game ? { cursor: this.game.cursor, zone: { ...this.game.zone }, round: this.game.round, done: this.game.done } : null;
  }

  start(recipe: Recipe, game: CookingGame, onDone: (stars: number) => void): void {
    this.game = game;
    this.onDone = onDone;
    this.render(recipe);
    this.show();
    this.last = performance.now();
    const tick = (now: number) => {
      if (!this.game || this.root.hidden) return;
      this.game.update(Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      if (this.cursorEl) this.cursorEl.style.left = `${this.game.cursor * 100}%`;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private render(recipe: Recipe): void {
    const g = this.game!;
    this.panel.replaceChildren();
    this.header('cook.title');
    const row = document.createElement('div');
    row.className = 'row';
    const img = document.createElement('img');
    img.alt = '';
    img.width = 48;
    const it = this.items.get(recipe.result);
    if (it && this.manifest.has(it.icon)) img.src = this.manifest.get(it.icon).url;
    const name = document.createElement('span');
    name.textContent = t(`item.${recipe.result}`);
    const rounds = document.createElement('span');
    rounds.className = 'rounds';
    rounds.textContent = t('cook.round', { round: Math.min(g.round + 1, this.roundsTotal), total: this.roundsTotal });
    row.append(img, name, rounds);
    const bar = document.createElement('div');
    bar.className = 'bar';
    const zone = document.createElement('div');
    zone.className = 'zone';
    zone.style.left = `${g.zone.start * 100}%`;
    zone.style.width = `${(g.zone.end - g.zone.start) * 100}%`;
    this.cursorEl = document.createElement('div');
    this.cursorEl.className = 'cursor';
    this.cursorEl.style.left = `${g.cursor * 100}%`;
    bar.append(zone, this.cursorEl);
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'lw-btn go';
    go.dataset.choice = 'stir';
    go.textContent = t('cook.stir');
    go.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.press();
    });
    go.addEventListener('click', (e) => e.detail === 0 && this.press()); // keyboard activation
    this.panel.append(row, bar, go);
    go.focus();
    this.recipe = recipe;
  }
  private recipe: Recipe | null = null;
  roundsTotal = 3;

  press(): void {
    const g = this.game;
    if (!g || g.done) return;
    const r = g.press();
    if (r) this.onPress(r);
    if (g.done) {
      this.finish();
    } else if (this.recipe) {
      this.render(this.recipe);
    }
  }

  private finish(): void {
    const g = this.game!;
    cancelAnimationFrame(this.raf);
    this.panel.querySelector('.bar')?.remove();
    this.panel.querySelector('.go')?.remove();
    const stars = document.createElement('div');
    stars.className = 'stars';
    stars.textContent = '★'.repeat(g.stars) + '☆'.repeat(3 - g.stars);
    stars.setAttribute('aria-label', t('cook.stars', { stars: g.stars }));
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'lw-btn go';
    ok.dataset.choice = 'serve';
    ok.textContent = t('cook.serve');
    const done = this.onDone;
    const s = g.stars;
    this.game = null;
    ok.addEventListener('click', () => {
      this.close();
      done(s);
    });
    this.panel.append(stars, ok);
    ok.focus();
  }

  override close(): void {
    // Closing early still serves the dish with the stars earned so far (never a failure).
    if (this.game) {
      const g = this.game;
      this.game = null;
      cancelAnimationFrame(this.raf);
      super.close();
      this.onDone(Math.max(1, Math.round((g.hits / this.roundsTotal) * 3)));
      return;
    }
    super.close();
  }
}

/** Collection album: fish, bugs, dishes; unknown entries are silhouettes. */
export class AlbumPanel extends Modal {
  private tab: 'fish' | 'bugs' | 'dishes' | 'stickers' = 'fish';
  /** 0.19: the sticker book (picture or emoji, name, earned or not), read when the album opens. */
  stickers: () => Array<{ id: string; src: string | null; emoji?: string; label: string; earned: boolean }> = () => [];

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    private readonly items: Map<string, Item>,
    private readonly album: Album,
    private readonly lists: { fish: readonly Fish[]; bugs: readonly Bug[]; dishes: readonly string[] },
  ) {
    super(host, ui, manifest, input, 'lw-album');
    style();
  }

  open(): void {
    this.render();
    this.show();
  }

  private render(): void {
    this.panel.replaceChildren();
    this.header('album.title');
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'tablist');
    const stickers = this.stickers();
    for (const key of ['fish', 'bugs', 'dishes', 'stickers'] as const) {
      const ids = key === 'fish' ? this.lists.fish.map((f) => f.id) : key === 'bugs' ? this.lists.bugs.map((b) => b.id) : key === 'dishes' ? [...this.lists.dishes] : [];
      const p = key === 'stickers' ? { found: stickers.filter((s) => s.earned).length, total: stickers.length } : this.album.progress(key, ids.length);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.setAttribute('role', 'tab');
      b.dataset.tab = key;
      b.setAttribute('aria-selected', String(this.tab === key));
      b.textContent = `${t(`album.${key}`)} ${p.found}/${p.total}`;
      b.addEventListener('click', () => {
        this.tab = key;
        this.render();
      });
      tabs.append(b);
    }
    const grid = document.createElement('div');
    grid.className = 'lw-grid';
    if (this.tab === 'stickers') {
      for (const s of stickers) {
        const cell = document.createElement('div');
        cell.className = `cell${s.earned ? '' : ' unknown'}`;
        cell.dataset.sticker = s.id;
        if (s.src) {
          const img = document.createElement('img');
          img.alt = '';
          img.src = s.src;
          cell.append(img);
        } else {
          const e = document.createElement('span');
          e.className = 'emoji';
          e.textContent = s.emoji ?? '⭐';
          cell.append(e);
        }
        const label = document.createElement('span');
        label.textContent = s.earned ? `${s.src && s.emoji ? `${s.emoji} ` : ''}${s.label}` : '???';
        cell.append(label);
        grid.append(cell);
      }
      this.panel.append(tabs, grid);
      (tabs.querySelector('[aria-selected=true]') as HTMLButtonElement | null)?.focus();
      return;
    }
    const tab = this.tab;
    const ids = tab === 'fish' ? this.lists.fish.map((f) => f.id) : tab === 'bugs' ? this.lists.bugs.map((b) => b.id) : [...this.lists.dishes];
    for (const id of ids) {
      const e = this.album.state[tab][id];
      const cell = document.createElement('div');
      cell.className = `cell${e ? '' : ' unknown'}`;
      cell.dataset.entry = id;
      const img = document.createElement('img');
      img.alt = '';
      const it = this.items.get(id);
      if (it && this.manifest.has(it.icon)) img.src = this.manifest.get(it.icon).url;
      const label = document.createElement('span');
      label.textContent = e ? t(`item.${id}`) : '???';
      cell.append(img, label);
      if (e?.bestCm) cell.append(t('album.best', { cm: e.bestCm }));
      if (e?.bestStars) cell.append('★'.repeat(e.bestStars));
      grid.append(cell);
    }
    this.panel.append(tabs, grid);
    (tabs.querySelector('[aria-selected=true]') as HTMLButtonElement | null)?.focus();
  }
}

/** Big "!" when a fish bites. */
export class BiteIndicator {
  private readonly el = document.createElement('div');
  constructor(host: HTMLElement) {
    this.el.className = 'lw-bite';
    this.el.textContent = '!';
    this.el.hidden = true;
    this.el.setAttribute('aria-live', 'assertive');
    style();
    host.append(this.el);
  }
  set visible(v: boolean) {
    this.el.hidden = !v;
  }
}
