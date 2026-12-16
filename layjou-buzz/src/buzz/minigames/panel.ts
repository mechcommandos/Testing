import type { Interface } from '../../data/schemas';
import type { Minigame } from '../../data/buzzSchemas';
import type { ManifestIndex } from '../../core/manifest';
import type { InputManager } from '../../game/input/input';
import { t } from '../../core/i18n';
import { Modal } from '../../ui/itemsUi';
import { createGame, starsFor, type GameEvent, type MiniGame, type Tier } from './logic';
import { draw, type Colors } from './view';

// The play area always shows whole: on a phone held sideways the screen's height limits it, not its width.
const css = `
.lb-mini .lw-panel{max-width:min(92vw,640px);max-height:96dvh;box-sizing:border-box}
.lb-mini .rules{font:600 calc(15px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;margin:4px 0 10px}
.lb-mini .tiers{display:flex;flex-wrap:wrap;gap:8px}
.lb-mini .tiers .lw-btn{flex:1 1 140px;min-height:56px;padding:6px 12px;border:0;border-radius:18px;background:#e4f7f5;box-shadow:0 3px 0 #b9e3df;color:#123c61;font:800 calc(15px*var(--lw-scale)) system-ui,sans-serif}
.lb-mini .tiers .lw-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #b9e3df}
.lb-mini .tiers .lw-btn:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
.lb-mini .row .lw-btn{min-height:48px;padding:0 20px;border:0;border-radius:999px;background:#16c3c6;color:#fff;font:800 calc(15px*var(--lw-scale)) system-ui,sans-serif}
.lb-mini .reward{font:500 calc(13px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;opacity:.85;margin-top:10px}
.lb-mini canvas{width:min(100%,calc((96dvh - 84px)*4/3));aspect-ratio:4/3;border-radius:16px;touch-action:none;display:block;margin:0 auto}
.lb-mini .stars{font-size:calc(40px*var(--lw-scale));color:#f5b82e;text-align:center;letter-spacing:6px}
.lb-mini .row{display:flex;gap:8px;justify-content:center;margin-top:10px}
`;
let styled = false;

export interface MiniResult {
  minigame: string;
  tier: Tier;
  stars: 1 | 2 | 3;
}

/** The mini-game frame: choose a level, play on a canvas, see the stars (D20). */
export class MinigamePanel extends Modal {
  private game: MiniGame | null = null;
  private data: Minigame | null = null;
  private tier: Tier = 0;
  private raf = 0;
  /** Feedback from the game, for sounds. */
  onEvent: (e: GameEvent) => void = () => undefined;
  onResult: (r: MiniResult) => void = () => undefined;
  /** Whether the reward of this mini-game is already won (shown on the start screen). */
  won: (minigame: string) => boolean = () => false;
  seed = () => Math.floor(performance.now());

  constructor(
    host: HTMLElement,
    ui: Interface,
    manifest: ManifestIndex,
    input: InputManager,
    private readonly colors: Colors,
  ) {
    super(host, ui, manifest, input, 'lb-mini');
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
  }

  get current(): { minigame: string; tier: Tier; game: MiniGame } | null {
    return this.data && this.game ? { minigame: this.data.id, tier: this.tier, game: this.game } : null;
  }

  open(m: Minigame): void {
    this.data = m;
    this.renderStart();
    this.show();
  }

  override close(): void {
    cancelAnimationFrame(this.raf);
    this.game = null;
    super.close();
  }

  private renderStart(): void {
    const m = this.data!;
    cancelAnimationFrame(this.raf);
    this.game = null;
    this.panel.replaceChildren();
    this.header(`minigame.${m.id}`);
    const rules = document.createElement('p');
    rules.className = 'rules';
    rules.textContent = t(`minigame.${m.id}.rules`);
    const tiers = document.createElement('div');
    tiers.className = 'tiers';
    ([0, 1, 2] as Tier[]).forEach((tier) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-btn';
      b.dataset.tier = String(tier);
      b.textContent = `${'★'.repeat(tier + 1)} ${t(`minigame.${m.id}.tier.${tier}`)}`;
      b.addEventListener('click', () => this.play(tier));
      tiers.append(b);
    });
    const reward = document.createElement('p');
    reward.className = 'reward';
    reward.textContent = t(this.won(m.id) ? 'minigame.rewardWon' : 'minigame.reward', { item: t(`item.${m.reward}`) });
    this.panel.append(rules, tiers, reward);
  }

  private play(tier: Tier): void {
    const m = this.data!;
    this.tier = tier;
    this.game = createGame(m.control, tier, this.seed());
    this.panel.replaceChildren();
    this.header(`minigame.${m.id}`);
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    canvas.setAttribute('aria-label', t(`minigame.${m.id}.rules`));
    const send = (type: 'down' | 'move' | 'up') => (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (type === 'down') canvas.setPointerCapture?.(e.pointerId);
      if (type === 'move' && e.pointerType === 'mouse' && e.buttons === 0 && m.control !== 'drag_x' && m.control !== 'drag_x_auto_forward') return;
      this.game?.pointer({ type, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
    };
    canvas.addEventListener('pointerdown', send('down'));
    canvas.addEventListener('pointermove', send('move'));
    canvas.addEventListener('pointerup', send('up'));
    this.panel.append(canvas);
    const ctx = canvas.getContext('2d');
    let last = performance.now();
    let acc = 0;
    const start = last;
    const frame = (now: number) => {
      const g = this.game;
      if (!g || !ctx) return;
      acc += Math.min(0.25, (now - last) / 1000);
      last = now;
      while (acc >= 1 / 60) {
        g.update(1 / 60);
        acc -= 1 / 60;
      }
      for (const e of g.drainEvents()) this.onEvent(e);
      draw(ctx, g, this.colors, (now - start) / 1000);
      if (g.done) return this.finish(g);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  private finish(g: MiniGame): void {
    const m = this.data!;
    const stars = starsFor(g.mistakes);
    this.onResult({ minigame: m.id, tier: this.tier, stars });
    this.panel.replaceChildren();
    this.header(`minigame.${m.id}`);
    const s = document.createElement('div');
    s.className = 'stars';
    s.dataset.stars = String(stars);
    s.setAttribute('aria-label', t('minigame.stars', { stars }));
    s.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const row = document.createElement('div');
    row.className = 'row';
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'lw-btn';
    again.dataset.action = 'again';
    again.textContent = t('minigame.again');
    again.addEventListener('click', () => this.renderStart());
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'lw-btn';
    done.dataset.action = 'done';
    done.textContent = t('minigame.done');
    done.addEventListener('click', () => this.close());
    row.append(again, done);
    this.panel.append(s, row);
    again.focus();
  }
}
