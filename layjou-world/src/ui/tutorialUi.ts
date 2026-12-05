import type { TutorialStep } from '../game/progress/tutorial';

let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.lw-tuto-hand{position:fixed;z-index:12;left:0;top:0;width:calc(64px*var(--lw-scale));height:calc(64px*var(--lw-scale));margin:-6px 0 0 -18px;pointer-events:none;filter:drop-shadow(0 4px 4px #0c3a5a66);animation:lw-tuto-tap 1.1s ease-in-out infinite;will-change:transform}
.lw-tuto-hand svg{width:100%;height:100%}
@keyframes lw-tuto-tap{0%,100%{transform:translate(10px,14px) scale(1)}45%{transform:translate(0,0) scale(.86)}60%{transform:translate(0,0) scale(.86)}}
.lw-tuto-ring{position:fixed;z-index:11;left:0;top:0;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:5px solid #fff;pointer-events:none;animation:lw-tuto-ring 1.1s ease-out infinite}
@keyframes lw-tuto-ring{0%,40%{transform:scale(.3);opacity:0}50%{opacity:.95}100%{transform:scale(1.5);opacity:0}}
.lw-tuto-steps{position:fixed;z-index:12;top:calc(max(10px,env(safe-area-inset-top)) + 54px*var(--lw-scale));left:50%;transform:translateX(-50%);display:flex;gap:10px;pointer-events:none}
.lw-tuto-steps[hidden],.lw-tuto-hand[hidden],.lw-tuto-ring[hidden]{display:none}
.lw-tuto-steps i{width:calc(22px*var(--lw-scale));height:calc(22px*var(--lw-scale));border-radius:50%;background:#fff8eb99;border:3px solid #fff;transition:background .3s,transform .3s}
.lw-tuto-steps i.on{background:#ffe08a;transform:scale(1.25)}
.lw-tuto-steps i.ok{background:#3ecf8e}
.lw-bravo{position:fixed;z-index:30;left:50%;top:42%;pointer-events:none;font-size:clamp(90px,26vmin,190px);line-height:1;transform:translate(-50%,-50%);animation:lw-bravo 1.3s cubic-bezier(.2,1.6,.4,1) forwards}
@keyframes lw-bravo{0%{transform:translate(-50%,-50%) scale(0) rotate(-40deg);opacity:0}35%{transform:translate(-50%,-50%) scale(1.1) rotate(8deg);opacity:1}75%{transform:translate(-50%,-50%) scale(1) rotate(0);opacity:1}100%{transform:translate(-50%,-70%) scale(1.3);opacity:0}}
@media (prefers-reduced-motion:reduce){.lw-tuto-hand,.lw-tuto-ring{animation:none}}
`;
  document.head.append(s);
}

const HAND =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 6c3 0 5.500 2.300 5.500 5.500V27l14.200 2.400c5.300.9 9.300 5.500 9.300 10.900 0 1-.1 2-.4 3L47.500 54c-1.100 3.600-4.400 6-8.100 6H27.800c-2.700 0-5.200-1.300-6.800-3.500L9.700 41c-1.600-2.200-1.200-5.300.9-7 2-1.700 5-1.500 6.800.4l-.9-22.900C16.500 8.300 19 6 22 6z" fill="#fff8eb" stroke="#123c61" stroke-width="3" stroke-linejoin="round"/></svg>';

/**
 * What the child sees of the lesson: a hand tapping where to touch, a ring under its finger,
 * three dots for the three steps, and a big star when a step is done.
 */
export class TutorialUi {
  private readonly hand = document.createElement('div');
  private readonly ring = document.createElement('div');
  private readonly steps = document.createElement('div');

  constructor(private readonly host: HTMLElement, count: number) {
    style();
    this.hand.className = 'lw-tuto-hand';
    this.hand.innerHTML = HAND;
    this.ring.className = 'lw-tuto-ring';
    this.steps.className = 'lw-tuto-steps';
    this.steps.dataset.tutorial = '';
    for (let i = 0; i < count; i++) this.steps.append(document.createElement('i'));
    this.hand.hidden = this.ring.hidden = this.steps.hidden = true;
    host.append(this.ring, this.hand, this.steps);
  }

  /** Shows the dots with `index` as the current step (null hides everything). */
  setStep(step: TutorialStep | null, index: number): void {
    this.steps.hidden = step === null;
    this.steps.dataset.tutorial = step ?? '';
    if (step === null) this.hand.hidden = this.ring.hidden = true;
    [...this.steps.children].forEach((dot, i) => {
      dot.classList.toggle('ok', i < index);
      dot.classList.toggle('on', i === index);
    });
  }

  /** Moves the hand to a point of the screen (CSS pixels); null hides it (target out of view, menu open). */
  point(at: { x: number; y: number } | null): void {
    this.hand.hidden = this.ring.hidden = !at;
    if (!at) return;
    this.hand.style.left = this.ring.style.left = `${Math.round(at.x)}px`;
    this.hand.style.top = this.ring.style.top = `${Math.round(at.y)}px`;
  }

  /** A big star (or any picture) pops in the middle of the screen. */
  bravo(symbol = '⭐'): void {
    const el = document.createElement('div');
    el.className = 'lw-bravo';
    el.textContent = symbol;
    this.host.append(el);
    window.setTimeout(() => el.remove(), 1400);
  }
}
