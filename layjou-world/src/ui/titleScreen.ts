import { t } from '../core/i18n';

let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.lw-title{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(6vh,36px);background:radial-gradient(ellipse at 50% 40%,#ffffff00 35%,#0c3a5a66 100%);transition:opacity .45s}
.lw-title[hidden]{display:none}
.lw-title.out{opacity:0;pointer-events:none}
.lw-title h1{margin:0;font:400 clamp(40px,11vw,96px)/1 Marcellus,Georgia,serif;color:#fff;text-shadow:0 3px 0 #16a1a8,0 8px 22px #0c3a5a99;letter-spacing:.04em;text-align:center}
.lw-title h1 small{display:block;font-size:.42em;letter-spacing:.3em;margin-top:.25em;color:#fff8eb}
.lw-play{width:clamp(110px,24vmin,170px);height:clamp(110px,24vmin,170px);border-radius:50%;border:6px solid #fff;background:#3ecf8e;box-shadow:0 8px 0 #1f9c66,0 16px 30px #0c3a5a80;cursor:pointer;display:flex;align-items:center;justify-content:center;animation:lw-play-pulse 1.4s ease-in-out infinite}
.lw-play svg{width:52%;height:52%;margin-left:8%}
.lw-play:active{transform:translateY(6px);box-shadow:0 2px 0 #1f9c66}
.lw-play:focus-visible{outline:5px solid #ffe08a}
@keyframes lw-play-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.lw-titled > :not(.lw-title):not(canvas){visibility:hidden}
@media (prefers-reduced-motion:reduce){.lw-play{animation:none}}
`;
  document.head.append(s);
}

/**
 * The launch screen: the island turning slowly behind the name of the game and one big button.
 * Nothing to read, nothing to choose; the first touch also unlocks the sound on the web.
 */
export class TitleScreen {
  private readonly root = document.createElement('div');
  isOpen = false;

  constructor(private readonly host: HTMLElement) {
    style();
    this.root.className = 'lw-title';
    this.root.hidden = true;
    const h = document.createElement('h1');
    h.append('Layjou');
    const small = document.createElement('small');
    small.textContent = 'WORLD';
    h.append(small);
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'lw-play';
    play.dataset.play = '1';
    play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 6 3.5z" fill="#fff"/></svg>';
    this.root.append(h, play);
    host.append(this.root);
  }

  /** Resolves when the child presses Play. */
  show(): Promise<void> {
    const play = this.root.querySelector('button')!;
    play.setAttribute('aria-label', t('title.play'));
    this.root.hidden = false;
    this.root.classList.remove('out');
    this.host.classList.add('lw-titled');
    this.isOpen = true;
    play.focus({ preventScroll: true });
    return new Promise((resolve) => {
      const go = (e: Event) => {
        e.stopPropagation();
        play.removeEventListener('click', go);
        this.isOpen = false;
        this.host.classList.remove('lw-titled');
        this.root.classList.add('out');
        window.setTimeout(() => (this.root.hidden = true), 500);
        resolve();
      };
      play.addEventListener('click', go);
    });
  }
}
