import { t } from '../core/i18n';

/** Picture frames: a border colour and a sticker in each corner. */
export const PHOTO_FRAMES = [
  { id: 'plain', color: '#ffffff', corner: '' },
  { id: 'stars', color: '#ffe08a', corner: '⭐' },
  { id: 'hearts', color: '#ffd9e8', corner: '💗' },
  { id: 'leaves', color: '#c9f2dc', corner: '🍃' },
  { id: 'party', color: '#cdeeff', corner: '🎈' },
] as const;
export type PhotoFrame = (typeof PHOTO_FRAMES)[number];

export const PHOTO_SIZE = { width: 480, height: 360, border: 16 } as const;

/** Largest centred 4:3 crop of a `w` × `h` picture. */
export function photoCrop(w: number, h: number): { x: number; y: number; w: number; h: number } {
  const ratio = PHOTO_SIZE.width / PHOTO_SIZE.height;
  const cw = Math.min(w, h * ratio);
  const ch = cw / ratio;
  return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch };
}

/** Draws the game picture and its frame on `out`; returns a JPEG data URL (null if the canvas cannot be read). */
export function composePhoto(source: HTMLCanvasElement, frame: PhotoFrame, out: HTMLCanvasElement): string | null {
  out.width = PHOTO_SIZE.width;
  out.height = PHOTO_SIZE.height;
  const ctx = out.getContext('2d');
  if (!ctx || !source.width || !source.height) return null;
  const c = photoCrop(source.width, source.height);
  const b = PHOTO_SIZE.border;
  try {
    ctx.fillStyle = frame.color;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(source, c.x, c.y, c.w, c.h, b, b, out.width - b * 2, out.height - b * 2);
    if (frame.corner) {
      ctx.font = '34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [x, y] of [[26, 26], [out.width - 26, 26], [26, out.height - 26], [out.width - 26, out.height - 26]] as const) ctx.fillText(frame.corner, x, y);
    }
    return out.toDataURL('image/jpeg', 0.82);
  } catch {
    return null;
  }
}

let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.lw-photo{position:fixed;inset:0;z-index:20;pointer-events:none}
.lw-photo[hidden]{display:none}
.lw-photo .view{position:absolute;left:50%;top:50%;height:min(86vh,64.5vw);aspect-ratio:4/3;transform:translate(-50%,-50%);border:10px solid var(--c,#fff);border-radius:14px;box-shadow:0 0 0 100vmax #0c3a5a59}
.lw-photo .view span{position:absolute;font-size:30px;line-height:1}
.lw-photo .view span:nth-child(1){left:2px;top:2px}.lw-photo .view span:nth-child(2){right:2px;top:2px}.lw-photo .view span:nth-child(3){left:2px;bottom:2px}.lw-photo .view span:nth-child(4){right:2px;bottom:2px}
.lw-photo .bar{position:absolute;right:max(12px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:14px;pointer-events:auto}
.lw-photo .bar.left{right:auto;left:max(12px,env(safe-area-inset-left))}
.lw-photo button{width:calc(60px*var(--lw-scale));height:calc(60px*var(--lw-scale));border-radius:50%;border:4px solid #fff;background:#fff8eb;font-size:calc(28px*var(--lw-scale));line-height:1;cursor:pointer;box-shadow:0 4px 0 #123c6140;padding:0}
.lw-photo button.shoot{width:calc(84px*var(--lw-scale));height:calc(84px*var(--lw-scale));background:#f268ac;font-size:calc(38px*var(--lw-scale));box-shadow:0 6px 0 #ad4676}
.lw-photo button:active{transform:translateY(4px);box-shadow:none}
.lw-photo button:focus-visible{outline:4px solid #16c3c6}
.lw-photo .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.lw-photo .flash.on{animation:lw-flash .5s ease-out}
@keyframes lw-flash{0%{opacity:.95}100%{opacity:0}}
.lw-photo .shot{position:absolute;left:50%;top:50%;width:min(46vw,300px);border:6px solid #fff;border-radius:10px;box-shadow:0 8px 24px #0c3a5a80;animation:lw-shot 1.5s ease-in forwards;pointer-events:none}
@keyframes lw-shot{0%{transform:translate(-50%,-50%) scale(1.15) rotate(-3deg);opacity:0}12%{opacity:1}60%{transform:translate(-50%,-50%) scale(1) rotate(2deg);opacity:1}100%{transform:translate(-50%,120vh) scale(.3) rotate(18deg);opacity:0}}
.lw-photographing > :not(.lw-photo):not(canvas):not(.lw-toasts){visibility:hidden}
.lw-camera{color:#2b7fb8;background:radial-gradient(circle at 32% 26%,#e6f6ff 0,#a9dcf7 38%,#6fbde8 78%,#4d9fd0);box-shadow:0 4px 0 #3b82ad,0 7px 14px rgba(18,60,97,.32);font-size:26px}
`;
  document.head.append(s);
}

/**
 * Photo mode: the interface steps aside, the character faces the camera, and four big buttons
 * remain: take the picture, strike a pose, change the frame, go back.
 */
export class PhotoMode {
  private readonly root = document.createElement('div');
  private readonly frameEl = document.createElement('div');
  private readonly flashEl = document.createElement('div');
  private index = 0;
  isOpen = false;
  onShoot: () => void = () => undefined;
  onPose: () => void = () => undefined;
  onClose: () => void = () => undefined;

  constructor(private readonly host: HTMLElement) {
    style();
    this.root.className = 'lw-photo';
    this.root.hidden = true;
    this.frameEl.className = 'view';
    this.flashEl.className = 'flash';
    const right = document.createElement('div');
    right.className = 'bar';
    const left = document.createElement('div');
    left.className = 'bar left';
    const button = (cls: string, symbol: string, label: string, act: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.dataset.photoAct = cls || 'close';
      b.textContent = symbol;
      b.setAttribute('aria-label', label);
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        act();
      });
      return b;
    };
    right.append(
      button('pose', '🙌', 'photo.pose', () => this.onPose()),
      button('shoot', '📷', 'photo.shoot', () => this.onShoot()),
      button('frame', '🖼️', 'photo.frame', () => this.nextFrame()),
    );
    left.append(button('', '✕', 'photo.close', () => this.onClose()));
    this.root.append(this.frameEl, this.flashEl, right, left);
    host.append(this.root);
    this.drawFrame();
  }

  get frame(): PhotoFrame {
    return PHOTO_FRAMES[this.index]!;
  }

  private nextFrame(): void {
    this.index = (this.index + 1) % PHOTO_FRAMES.length;
    this.drawFrame();
  }

  private drawFrame(): void {
    this.frameEl.style.setProperty('--c', this.frame.color);
    this.frameEl.dataset.frame = this.frame.id;
    this.frameEl.replaceChildren(...[0, 1, 2, 3].map(() => Object.assign(document.createElement('span'), { textContent: this.frame.corner })));
  }

  open(): void {
    for (const b of this.root.querySelectorAll('button')) b.setAttribute('aria-label', t(`photo.${b.dataset.photoAct}`));
    this.root.hidden = false;
    this.isOpen = true;
    this.host.classList.add('lw-photographing');
  }

  close(): void {
    this.root.hidden = true;
    this.isOpen = false;
    this.host.classList.remove('lw-photographing');
  }

  /** White flash, then the picture drops towards the album. */
  flash(src: string | null): void {
    this.flashEl.classList.remove('on');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('on');
    if (!src) return;
    const img = document.createElement('img');
    img.className = 'shot';
    img.alt = '';
    img.src = src;
    this.root.append(img);
    window.setTimeout(() => img.remove(), 1600);
  }
}
