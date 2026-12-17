import type { SlotIndex, SlotMeta } from '../core/save';
import { MAX_SLOTS } from '../core/save';
import { getLang, t } from '../core/i18n';
import { roundClose } from './hud';

const css = `
.lw-saves{position:fixed;inset:0;z-index:35;display:flex;flex-direction:column;background:linear-gradient(180deg,#bfeef0,#fff3dc);color:#123c61;font:600 calc(15px*var(--lw-scale)) system-ui,sans-serif}
.lw-saves[hidden]{display:none}
.lw-saves header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:max(10px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 8px max(18px,env(safe-area-inset-left))}
.lw-saves h2{margin:0;font:400 calc(28px*var(--lw-scale)) Marcellus,Georgia,serif;color:#0f8c97}
.lw-saves .list{flex:1;overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:14px;align-content:start;padding:6px max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.lw-slot-card{position:relative;display:flex;flex-direction:column;border-radius:20px;background:#fff;box-shadow:0 4px 0 #d7e5ea,0 8px 18px #123c6122;overflow:hidden}
.lw-slot-card.current{box-shadow:0 0 0 3px #16c3c6,0 4px 0 #0f8c97,0 8px 18px #123c6122}
.lw-slot-play{display:flex;flex-direction:column;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.lw-slot-play:active{transform:scale(.98)}
.lw-slot-play:focus-visible{outline:3px solid #f268ac;outline-offset:-3px}
.lw-slot-thumb{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:linear-gradient(135deg,#7fdcc6,#4aaee3)}
.lw-slot-info{display:grid;gap:2px;padding:8px 12px 12px}
.lw-slot-info b{font-size:calc(18px*var(--lw-scale))}
.lw-slot-info small{font-weight:600;color:#4a7d95}
.lw-slot-badge{position:absolute;top:8px;left:8px;padding:3px 10px;border-radius:999px;background:#16c3c6;color:#fff;font-size:calc(12px*var(--lw-scale));font-weight:800}
.lw-slot-card .lw-del{position:absolute;top:8px;right:8px}
.lw-slot-new{display:grid;place-items:center;gap:6px;min-height:150px;border:3px dashed #16c3c6;border-radius:20px;background:#ffffff99;color:#0f8c97;font:800 calc(17px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer}
.lw-slot-new span{display:grid;place-items:center;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 32% 26%,#d8fbef 0,#7fdcc6 38%,#38ab9d 78%,#2b8e86);box-shadow:0 4px 0 #23766f;color:#fff;font-size:34px;line-height:1}
.lw-slot-new:disabled{opacity:.55;cursor:default}
.lw-saves .note{grid-column:1/-1;margin:0;color:#4a7d95;font-size:calc(13px*var(--lw-scale))}
`;
let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const tag = document.createElement('style');
  tag.textContent = css;
  document.head.append(tag);
}

const TRASH =
  '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14h28M19 14v-4h10v4M14 14l2 24h16l2-24"/></svg>';

export interface SavesOptions {
  /** At launch the screen cannot be closed: the child picks a game or starts a new one. */
  launch: boolean;
  /** The slot being played (no delete button on it while playing). */
  playing: string | null;
  /** Season icon for a day number (🌸 ☀️ 🍂 ❄️). */
  seasonIcon: (day: number) => string;
}

/**
 * "Mes parties": every game saved inside the app, as big cards with a picture of where the child
 * stopped. Tap a card to play it, "+" to start a new one. Erasing a game is for grown-ups
 * (onDelete asks the parental gate first).
 */
export class SavesScreen {
  private readonly root = document.createElement('div');
  private readonly list = document.createElement('div');
  private readonly header = document.createElement('header');
  private resolveLaunch: ((id: string) => void) | null = null;
  onPick: (id: string) => void = () => undefined;
  onNew: () => void = () => undefined;
  /** Resolves with the new slot list once erased, or null when the grown-up cancelled. */
  onDelete: (id: string) => Promise<SlotIndex | null> = async () => null;
  onClose: () => void = () => undefined;
  private options: SavesOptions = { launch: false, playing: null, seasonIcon: () => '' };

  constructor(host: HTMLElement) {
    style();
    this.root.className = 'lw-saves';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-labelledby', 'lw-saves-title');
    this.list.className = 'list';
    this.root.append(this.header, this.list);
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.options.launch) {
        e.stopPropagation();
        this.close();
      }
    });
    host.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Open and allowed to be closed: the launch screen is not, the child must pick a game. */
  get dismissable(): boolean {
    return this.isOpen && !this.options.launch;
  }

  open(index: SlotIndex, options: SavesOptions): void {
    this.options = options;
    this.render(index);
    this.root.hidden = false;
    // Keyboard focus only with a keyboard/mouse: on a touch screen it would draw a ring on the first card.
    if (!matchMedia('(pointer: coarse)').matches) this.list.querySelector<HTMLElement>('.current .lw-slot-play, .lw-slot-play, .lw-slot-new')?.focus();
  }

  /** Launch: waits for the child's choice (a slot id, or 'new'). */
  choose(index: SlotIndex, seasonIcon: (day: number) => string): Promise<string> {
    this.open(index, { launch: true, playing: null, seasonIcon });
    return new Promise((resolve) => (this.resolveLaunch = resolve));
  }

  close(): void {
    if (this.root.hidden) return;
    this.root.hidden = true;
    this.onClose();
  }

  private finish(choice: string): void {
    if (this.resolveLaunch) {
      const r = this.resolveLaunch;
      this.resolveLaunch = null;
      this.root.hidden = true;
      r(choice);
    } else if (choice === 'new') this.onNew();
    else this.onPick(choice);
  }

  private render(index: SlotIndex): void {
    const { launch, playing, seasonIcon } = this.options;
    const title = document.createElement('h2');
    title.id = 'lw-saves-title';
    title.textContent = t(launch ? 'saves.pick' : 'saves.title');
    this.header.replaceChildren(title);
    if (!launch) this.header.append(roundClose(() => this.close()));
    this.list.replaceChildren();
    const date = new Intl.DateTimeFormat(getLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    // Most recent first: the game played last is the first card.
    const slots = [...index.slots].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    for (const slot of slots) this.list.append(this.card(slot, slot.id === (playing ?? index.current), date, seasonIcon));
    const fresh = document.createElement('button');
    fresh.type = 'button';
    fresh.className = 'lw-slot-new';
    fresh.dataset.slot = 'new';
    const plus = document.createElement('span');
    plus.textContent = '+';
    plus.setAttribute('aria-hidden', 'true');
    fresh.append(plus, t('saves.new'));
    fresh.disabled = index.slots.length >= MAX_SLOTS;
    fresh.addEventListener('click', () => this.finish('new'));
    this.list.append(fresh);
    if (fresh.disabled) this.note('saves.full');
    else if (!slots.length) this.note('saves.empty');
  }

  private note(key: string): void {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = t(key);
    this.list.append(p);
  }

  private card(slot: SlotMeta, current: boolean, date: Intl.DateTimeFormat, seasonIcon: (day: number) => string): HTMLElement {
    const card = document.createElement('div');
    card.className = current ? 'lw-slot-card current' : 'lw-slot-card';
    card.dataset.slot = slot.id;
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'lw-slot-play';
    const img = document.createElement('img');
    img.className = 'lw-slot-thumb';
    img.alt = '';
    if (slot.thumb) img.src = slot.thumb;
    const info = document.createElement('span');
    info.className = 'lw-slot-info';
    const name = document.createElement('b');
    name.textContent = t('saves.slot', { n: slot.id });
    const where = document.createElement('span');
    const place = t(`zone.${slot.zone}`);
    where.textContent = `${seasonIcon(slot.day)} ${place.charAt(0).toUpperCase()}${place.slice(1)} · ${t('saves.day', { n: slot.day })}`.trim();
    const when = document.createElement('small');
    const at = new Date(slot.savedAt);
    when.textContent = Number.isNaN(at.getTime()) ? '' : date.format(at);
    info.append(name, where, when);
    play.append(img, info);
    play.addEventListener('click', () => this.finish(slot.id));
    card.append(play);
    if (current && !this.options.launch) {
      const badge = document.createElement('span');
      badge.className = 'lw-slot-badge';
      badge.textContent = t('saves.current');
      card.append(badge);
    }
    // The game being played cannot be erased from inside itself.
    if (this.options.launch || slot.id !== this.options.playing) {
      const del = roundClose(() => {
        void this.onDelete(slot.id).then((next) => {
          if (next) this.render(next);
        });
      });
      del.classList.add('lw-del');
      del.innerHTML = TRASH;
      del.setAttribute('aria-label', t('saves.delete', { n: slot.id }));
      del.title = t('saves.delete', { n: slot.id });
      card.append(del);
    }
    return card;
  }
}
