import { t } from '../core/i18n';
import type { ManifestIndex } from '../core/manifest';
import type { Interface } from '../data/schemas';
import type { InputManager } from '../game/input/input';
import { PARTY_EMOJI, PARTY_GAMES, type PartyGame } from '../game/activities/party';
import { Modal } from './itemsUi';

let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.lw-party .games{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.lw-party .games button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 8px;border:4px solid #fff;border-radius:22px;cursor:pointer;color:#123c61;font:800 calc(15px*var(--lw-scale)) system-ui,sans-serif;box-shadow:0 5px 0 #123c6133}
.lw-party .games button:nth-child(1){background:#ffd9e8}.lw-party .games button:nth-child(2){background:#c9f2dc}.lw-party .games button:nth-child(3){background:#ffe9b0}.lw-party .games button:nth-child(4){background:#cdeeff}
.lw-party .games button:active{transform:translateY(4px);box-shadow:none}
.lw-party .games button:focus-visible{outline:4px solid #16c3c6}
.lw-party .games .pic{font-size:calc(46px*var(--lw-scale));line-height:1.15}
.lw-party .games .star{font-size:calc(15px*var(--lw-scale));min-height:1.3em}
.lw-party .talk{margin-top:12px;width:100%}
@media (min-width:700px){.lw-party .games{grid-template-columns:repeat(4,minmax(0,1fr))}}
.lw-partyhud{position:fixed;z-index:10;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 8px 6px 14px;border-radius:28px;background:#fff8ebf2;border:3px solid #fff;box-shadow:0 4px 0 #123c6133;color:#123c61;font:800 calc(20px*var(--lw-scale)) system-ui,sans-serif}
.lw-partyhud[hidden]{display:none}
.lw-partyhud .pic{font-size:calc(28px*var(--lw-scale));line-height:1}
.lw-partyhud .tray{display:flex;gap:4px}
.lw-partyhud .tray i{width:calc(20px*var(--lw-scale));height:calc(26px*var(--lw-scale));border-radius:4px 4px 9px 9px;border:3px solid #123c6155;background:#fff}
.lw-partyhud .tray i.full{border-color:#123c61}
.lw-partyhud button{flex:none;width:max(56px,calc(56px*var(--lw-scale)));height:max(56px,calc(56px*var(--lw-scale)));border-radius:50%;border:3px solid #fff;background:#ff8f8f;color:#fff;font:800 calc(22px*var(--lw-scale)) system-ui;cursor:pointer;padding:0}
.lw-partyhud .bump{animation:lw-party-bump .35s}
@keyframes lw-party-bump{40%{transform:scale(1.35)}}
`;
  document.head.append(s);
}

/** Pibou's stand: four pictures, four games. A star marks the ones already won today. */
export class PartyMenu extends Modal {
  onPick: (game: PartyGame) => void = () => undefined;
  onTalk: () => void = () => undefined;
  /** The name of a game was asked for (focus): the game says it aloud. */
  onRead: (text: string) => void = () => undefined;

  constructor(host: HTMLElement, ui: Interface, manifest: ManifestIndex, input: InputManager) {
    super(host, ui, manifest, input, 'lw-party');
    style();
  }

  open(wonToday: ReadonlySet<PartyGame>, wins: (game: PartyGame) => number): void {
    this.panel.replaceChildren();
    this.header('party.title');
    const grid = document.createElement('div');
    grid.className = 'games';
    for (const game of PARTY_GAMES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.game = game;
      const pic = document.createElement('span');
      pic.className = 'pic';
      pic.textContent = PARTY_EMOJI[game];
      const star = document.createElement('span');
      star.className = 'star';
      star.textContent = wonToday.has(game) ? '⭐' : wins(game) > 0 ? '☆' : '';
      b.append(pic, t(`party.${game}`), star);
      b.addEventListener('click', () => {
        this.close();
        this.onPick(game);
      });
      grid.append(b);
    }
    const talk = document.createElement('button');
    talk.type = 'button';
    talk.className = 'lw-btn talk';
    talk.dataset.partyTalk = '1';
    talk.textContent = `💬 ${t('party.talk')}`;
    talk.addEventListener('click', () => {
      this.close();
      this.onTalk();
    });
    this.panel.append(grid, talk);
    this.show();
  }
}

/** While a game runs: its picture, how far it is, the tray (drinks) and a way out. */
export class PartyHud {
  private readonly root = document.createElement('div');
  private readonly pic = document.createElement('span');
  private readonly count = document.createElement('span');
  private readonly tray = document.createElement('span');
  private sig = '';
  onQuit: () => void = () => undefined;

  constructor(host: HTMLElement) {
    style();
    this.root.className = 'lw-partyhud';
    this.root.hidden = true;
    this.root.setAttribute('aria-live', 'polite');
    this.pic.className = 'pic';
    this.count.className = 'count';
    this.tray.className = 'tray';
    const quit = document.createElement('button');
    quit.type = 'button';
    quit.dataset.partyQuit = '1';
    quit.textContent = '✕';
    quit.addEventListener('pointerdown', (e) => e.stopPropagation());
    quit.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onQuit();
    });
    this.root.append(this.pic, this.count, this.tray, quit);
    host.append(this.root);
  }

  set(game: PartyGame | null, done = 0, total = 0, tray?: { color: string | null; left: number; size: number }): void {
    const sig = `${game}|${done}|${total}|${tray?.color}|${tray?.left}`;
    if (sig === this.sig) return;
    const bumped = this.sig.split('|')[1] !== String(done) && game !== null && this.sig.startsWith(game);
    this.sig = sig;
    this.root.hidden = game === null;
    if (!game) return;
    this.root.dataset.game = game;
    (this.root.querySelector('button') as HTMLButtonElement).setAttribute('aria-label', t('party.quit'));
    this.pic.textContent = PARTY_EMOJI[game];
    this.count.textContent = `${done}/${total}`;
    this.count.dataset.done = String(done);
    if (bumped) {
      this.count.classList.remove('bump');
      void this.count.offsetWidth;
      this.count.classList.add('bump');
    }
    this.tray.hidden = !tray;
    if (tray) {
      this.tray.dataset.left = String(tray.left);
      this.tray.replaceChildren(
        ...Array.from({ length: tray.size }, (_, i) => {
          const g = document.createElement('i');
          if (i < tray.left && tray.color) {
            g.className = 'full';
            g.style.background = tray.color;
          }
          return g;
        }),
      );
    }
  }
}
