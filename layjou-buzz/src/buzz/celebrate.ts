import { impact } from '../core/haptics';

/**
 * Rewards you can see (D25): a burst of stars and confetti over the screen, with a big picture or
 * word in the middle. Drawn in CSS: no asset, no reading needed, gone after two seconds.
 */
const css = `
.lb-party{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:40}
.lb-party i{position:absolute;left:50%;top:46%;width:calc(22px*var(--lw-scale,1));height:calc(22px*var(--lw-scale,1));
  margin:-11px;border-radius:5px;opacity:0;animation:lb-pop 1.5s cubic-bezier(.15,.7,.3,1) forwards}
.lb-party i.star{border-radius:0;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}
.lb-party i.dot{border-radius:50%}
.lb-party b{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) scale(0);font:800 calc(72px*var(--lw-scale,1)) system-ui,sans-serif;
  color:#fff;text-shadow:0 4px 0 rgba(29,35,80,.35),0 0 24px rgba(255,220,120,.9);animation:lb-badge 1.7s cubic-bezier(.2,1.6,.4,1) forwards}
@keyframes lb-pop{0%{opacity:1;transform:translate(0,0) rotate(0) scale(.3)}
  70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}
@keyframes lb-badge{0%{transform:translate(-50%,-50%) scale(0)}25%{transform:translate(-50%,-50%) scale(1)}
  75%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-60%) scale(1.1);opacity:0}}
.lb-party.calm i{animation-duration:.01s}
`;
let styled = false;

export type Party = 'small' | 'big';

/** Pure: the confetti pieces of a burst (angle, distance, colour index, shape), deterministic per seed. */
export function confetti(count: number, seed: number): { x: number; y: number; r: number; color: number; shape: 'star' | 'dot' | 'square'; delay: number }[] {
  const rnd = (i: number, k: number) => {
    const v = Math.sin((i + 1) * 91.7 + seed * 13.3 + k * 47.1) * 43758.5453;
    return v - Math.floor(v);
  };
  return [...Array(count).keys()].map((i) => {
    const a = (i / count) * Math.PI * 2 + rnd(i, 1) * 0.6;
    const d = 22 + rnd(i, 2) * 30;
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d * 0.8 + 8,
      r: Math.round((rnd(i, 3) - 0.5) * 720),
      color: Math.floor(rnd(i, 4) * 5),
      shape: (['star', 'dot', 'square'] as const)[i % 3]!,
      delay: rnd(i, 5) * 0.12,
    };
  });
}

export class Celebration {
  private readonly layer = document.createElement('div');
  private seed = 0;
  /** Bursts shown so far (tests). */
  count = 0;

  constructor(
    host: HTMLElement,
    private readonly colors: readonly string[],
    private readonly reducedMotion: boolean,
  ) {
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
    this.layer.className = 'lb-party';
    this.layer.setAttribute('aria-hidden', 'true');
    host.append(this.layer);
  }

  /** A burst: `small` for a step (a present, a washer placed), `big` for a success (puzzle, quest, new planet). */
  burst(kind: Party, badge = '★'): void {
    this.count++;
    impact(kind === 'big' ? 'medium' : 'light');
    const group = document.createElement('div');
    group.className = `lb-party${this.reducedMotion ? ' calm' : ''}`;
    if (!this.reducedMotion) {
      for (const p of confetti(kind === 'big' ? 36 : 14, this.seed++)) {
        const i = document.createElement('i');
        if (p.shape !== 'square') i.className = p.shape;
        i.style.background = this.colors[p.color % this.colors.length]!;
        i.style.setProperty('--x', `${p.x}vmin`);
        i.style.setProperty('--y', `${p.y}vmin`);
        i.style.setProperty('--r', `${p.r}deg`);
        i.style.animationDelay = `${p.delay}s`;
        group.append(i);
      }
    }
    if (kind === 'big') {
      const b = document.createElement('b');
      b.textContent = badge;
      group.append(b);
    }
    this.layer.append(group);
    setTimeout(() => group.remove(), 2000);
  }
}
