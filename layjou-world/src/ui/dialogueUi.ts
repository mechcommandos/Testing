import type { Interface, Item, Npc } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { Line, Screen } from '../game/social/conversation';
import { t } from '../core/i18n';
import { nineSlice } from './hud';

const css = `
.lw-dialogue{position:fixed;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:21;width:min(96vw,720px)}
.lw-dialogue[hidden]{display:none}
.lw-dialogue .lw-panel{display:flex;gap:12px;align-items:flex-start;text-align:left;min-width:0}
.lw-dialogue .who{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:72px}
.lw-dialogue .who img{width:64px;height:64px;object-fit:contain}
.lw-dialogue .name{font-weight:800;color:#16c3c6}
.lw-dialogue .hearts{color:#f268ac;font-size:calc(13px*var(--lw-scale));letter-spacing:1px}
.lw-dialogue .body{flex:1;min-width:0}
.lw-dialogue .text{font:600 calc(17px*var(--lw-scale))/1.4 system-ui,sans-serif;color:#123c61;margin:4px 0 8px}
.lw-dialogue .text p{margin:0 0 6px}
.lw-dialogue .choices{display:flex;flex-wrap:wrap;gap:6px}
.lw-dialogue .choices button{background:#fff;border-radius:10px}
.lw-dialogue .gifts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.lw-dialogue .gifts button{width:56px;height:56px;padding:2px;border-radius:10px;background:#e4f7f5;border:0;cursor:pointer;position:relative}
.lw-dialogue .gifts img{width:100%;height:100%;object-fit:contain}
.lw-dialogue .gifts span{position:absolute;right:3px;bottom:0;font:800 12px system-ui;color:#123c61}
.lw-quests{position:fixed;top:calc(max(8px,env(safe-area-inset-top)) + 46px);left:max(8px,env(safe-area-inset-left));z-index:9;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}
.lw-quests .toggle{display:flex;align-items:center;gap:4px;min-width:56px;height:56px;padding:0 12px 0 10px;border:2px solid #fffdf6;border-radius:28px;background:#fff8ebe6;color:#123c61;font:800 calc(15px*var(--lw-scale)) system-ui,sans-serif;box-shadow:0 3px 8px rgba(18,60,97,.25);pointer-events:auto;cursor:pointer;touch-action:none}
.lw-quests .toggle.ready{background:#d9f7e6}
.lw-quests .toggle.pulse{animation:lw-quest-pulse .5s 3}
.lw-quests .toggle:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
.lw-quests .list{display:none;flex-direction:column;gap:4px;max-height:50vh;overflow:hidden}
.lw-quests.open .list{display:flex}
.lw-quests .list div{display:flex;align-items:center;gap:6px;padding:2px 10px 2px 4px;border-radius:10px;background:#fff8ebd9;color:#123c61;font:700 calc(13px*var(--lw-scale)) system-ui,sans-serif;pointer-events:auto;cursor:pointer}
.lw-quests .list div.ready{background:#d9f7e6}
.lw-quests img{width:calc(26px*var(--lw-scale));height:calc(26px*var(--lw-scale));object-fit:contain}
.lw-quests .list b{padding:0 6px;border-radius:8px;background:#123c6114;font-weight:800}
@keyframes lw-quest-pulse{50%{transform:scale(1.18)}}
`;

let styled = false;
const tr = (l: Line) => {
  if (l.key === null) return l.text ?? '';
  const params = Object.fromEntries(Object.entries(l.params ?? {}).map(([k, v]) => [k, typeof v === 'string' && v.startsWith('item.') ? t(v) : v]));
  return t(l.key, params);
};

/** Conversation box: portrait, name, friendship hearts, lines and choices (all native buttons). */
export class DialogueBox {
  private readonly root = document.createElement('div');
  private readonly panel = document.createElement('div');
  private readonly items: Map<string, Item>;
  onChoice: (id: string, quest?: string) => void = () => undefined;
  onGift: (item: string) => void = () => undefined;
  onClose: () => void = () => undefined;
  /** Called with the text shown for an NPC (read aloud by main when enabled). */
  onSpeak: (npc: string, text: string) => void = () => undefined;
  current: string | null = null;

  constructor(host: HTMLElement, ui: Interface, private readonly manifest: ManifestIndex, private readonly input: InputManager, items: readonly Item[]) {
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
    this.items = new Map(items.map((i) => [i.id, i]));
    this.root.className = 'lw-dialogue';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-live', 'polite');
    this.panel.className = 'lw-panel';
    this.panel.setAttribute('style', nineSlice(ui.panel, manifest));
    this.root.append(this.panel);
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.close();
      }
    });
    this.root.addEventListener('pointerdown', (e) => e.stopPropagation());
    host.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  private frame(npc: Npc, hearts: number): HTMLDivElement {
    this.panel.replaceChildren();
    const who = document.createElement('div');
    who.className = 'who';
    const img = document.createElement('img');
    img.alt = '';
    if (this.manifest.has(npc.icon)) img.src = this.manifest.get(npc.icon).url;
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = npc.name;
    const h = document.createElement('div');
    h.className = 'hearts';
    h.textContent = '♥'.repeat(hearts + 1) + '♡'.repeat(4 - hearts);
    h.setAttribute('aria-label', t('friend.level', { level: hearts + 1 }));
    who.append(img, name, h);
    const body = document.createElement('div');
    body.className = 'body';
    this.panel.append(who, body);
    return body;
  }

  private button(label: string, onClick: () => void, id: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lw-btn';
    b.dataset.choice = id;
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  private open(): void {
    if (this.root.hidden) {
      this.input.releasePointer();
      this.input.enabled = false;
      this.root.hidden = false;
    }
    (this.panel.querySelector('.choices button') as HTMLButtonElement | null)?.focus();
  }

  show(npc: Npc, hearts: number, screen: Screen): void {
    this.current = npc.id;
    const body = this.frame(npc, hearts);
    const text = document.createElement('div');
    text.className = 'text';
    const said: string[] = [];
    for (const l of screen.lines) {
      const p = document.createElement('p');
      p.textContent = tr(l);
      said.push(p.textContent);
      text.append(p);
    }
    const choices = document.createElement('div');
    choices.className = 'choices';
    for (const c of screen.choices) choices.append(this.button(tr({ key: c.key, params: c.params }), () => this.onChoice(c.id, c.quest), c.id));
    body.append(text, choices);
    this.open();
    this.onSpeak(npc.id, said.join(' '));
  }

  /** A single line (reaction) with a "Next" button that returns to the conversation. */
  say(npc: Npc, hearts: number, line: Line, next: () => void): void {
    const body = this.frame(npc, hearts);
    const text = document.createElement('div');
    text.className = 'text';
    text.textContent = tr(line);
    const choices = document.createElement('div');
    choices.className = 'choices';
    choices.append(this.button(t('choice.next'), next, 'next'));
    body.append(text, choices);
    this.open();
    this.onSpeak(npc.id, text.textContent ?? '');
  }

  pickGift(npc: Npc, hearts: number, owned: Array<{ item: string; count: number }>, back: () => void): void {
    const body = this.frame(npc, hearts);
    const text = document.createElement('div');
    text.className = 'text';
    text.textContent = t(owned.length ? 'talk.gift.pick' : 'talk.gift.none');
    const gifts = document.createElement('div');
    gifts.className = 'gifts';
    for (const o of owned) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.gift = o.item;
      b.setAttribute('aria-label', t(`item.${o.item}`));
      b.title = t(`item.${o.item}`);
      const img = document.createElement('img');
      img.alt = '';
      const it = this.items.get(o.item);
      if (it && this.manifest.has(it.icon)) img.src = this.manifest.get(it.icon).url;
      const n = document.createElement('span');
      n.textContent = o.count > 1 ? String(o.count) : '';
      b.append(img, n);
      b.addEventListener('click', () => this.onGift(o.item));
      gifts.append(b);
    }
    const choices = document.createElement('div');
    choices.className = 'choices';
    choices.append(this.button(t('choice.back'), back, 'back'));
    body.append(text, gifts, choices);
    this.open();
    (gifts.querySelector('button') as HTMLButtonElement | null)?.focus();
  }

  close(): void {
    if (this.root.hidden) return;
    this.root.hidden = true;
    this.current = null;
    this.input.enabled = true;
    this.onClose();
  }
}

// The folded list: a small scroll.
const SCROLL =
  '<svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">' +
  '<rect x="10" y="7" width="28" height="34" rx="5"/><path d="M17 17h14M17 24h14M17 31h8"/></svg>';

/** Seconds the list stays unfolded after a touch. */
const QUESTS_OPEN_SECONDS = 6;

/**
 * Active quests under the top bar. Folded by default into one small button (a scroll and how many
 * quests there are), so a long list never covers the part of the screen used to move. A touch unfolds
 * it; it folds back by itself, or on a second touch. The button bounces when something changes.
 */
export class QuestTracker {
  private readonly root = document.createElement('div');
  private readonly toggle = document.createElement('button');
  private readonly list = document.createElement('div');
  private sig = '';
  private timer = 0;
  /** A row was touched: the game reads it aloud. */
  onRead: (text: string) => void = () => undefined;

  constructor(host: HTMLElement) {
    this.root.className = 'lw-quests';
    this.toggle.type = 'button';
    this.toggle.className = 'toggle';
    this.toggle.hidden = true;
    this.toggle.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      this.open(!this.isOpen);
    });
    this.toggle.addEventListener('animationend', () => this.toggle.classList.remove('pulse'));
    this.list.className = 'list';
    this.list.setAttribute('aria-live', 'polite');
    this.root.append(this.toggle, this.list);
    host.append(this.root);
    this.open(false);
  }

  get isOpen(): boolean {
    return this.root.classList.contains('open');
  }

  /** Unfolds the list for a few seconds, or folds it. */
  open(on: boolean): void {
    window.clearTimeout(this.timer);
    this.root.classList.toggle('open', on);
    this.toggle.setAttribute('aria-expanded', String(on));
    if (on) this.timer = window.setTimeout(() => this.open(false), QUESTS_OPEN_SECONDS * 1000);
  }

  /** One row per quest: a picture (the item or the friend to see), the name, and how far it is. */
  set(rows: Array<{ quest: string; icon: string | null; text: string; have: number; need: number }>): void {
    const sig = JSON.stringify(rows) + document.documentElement.lang;
    if (sig === this.sig) return;
    const first = this.sig === '';
    this.sig = sig;
    this.toggle.hidden = rows.length === 0;
    if (rows.length === 0) this.open(false);
    const ready = rows.filter((r) => r.have >= r.need).length;
    this.toggle.classList.toggle('ready', ready > 0);
    this.toggle.innerHTML = SCROLL;
    const n = document.createElement('span');
    n.textContent = String(rows.length);
    this.toggle.append(n);
    this.toggle.setAttribute('aria-label', t('quests.toggle', { count: rows.length }));
    this.toggle.title = this.toggle.getAttribute('aria-label')!;
    if (!first && rows.length > 0) this.toggle.classList.add('pulse');
    this.list.replaceChildren(
      ...rows.map((r) => {
        const d = document.createElement('div');
        if (r.have >= r.need) d.className = 'ready';
        d.dataset.quest = r.quest;
        if (r.icon) {
          const img = document.createElement('img');
          img.alt = '';
          img.src = r.icon;
          d.append(img);
        }
        const count = document.createElement('b');
        count.textContent = `${Math.min(r.have, r.need)}/${r.need}`;
        d.append(r.text, count);
        d.addEventListener('pointerdown', (e) => e.stopPropagation());
        d.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onRead(r.text);
          // Still being read: stay unfolded a little longer.
          this.open(true);
        });
        return d;
      }),
    );
  }
}
