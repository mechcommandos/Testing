import { Bubbles, Constellation, Karts, Rhythm, StarRain, type BubbleShape, type MiniGame } from './logic';

/** Playora palette (tools/assets/palette.json): simple shapes stand in for the missing mini-game assets (M-07). */
export interface Colors {
  candy: string;
  sky: string;
  butter: string;
  lagoon: string;
  lavender: string;
  cream: string;
  ink: string;
  porcelain: string;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, rim?: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 === 0 ? r : r * 0.5;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (rim) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.strokeStyle = rim;
    ctx.stroke();
    // A small shine, top left.
    ctx.globalAlpha = 0.6;
    disc(ctx, x - r * 0.22, y - r * 0.2, r * 0.13, '#ffffff');
    ctx.globalAlpha = 1;
  }
}

/** A soft halo behind something bright (a radial gradient: cheaper than a canvas shadow). */
function halo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, strength = 0.55): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = strength;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.8);
  ctx.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.4, y - r * 0.2, x, y + r * 0.8);
  ctx.fillStyle = fill;
  ctx.fill();
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function shape(ctx: CanvasRenderingContext2D, s: BubbleShape, x: number, y: number, r: number, fill: string): void {
  if (s === 'round') disc(ctx, x, y, r, fill);
  else if (s === 'heart') heart(ctx, x, y, r, fill);
  else star(ctx, x, y, r, fill);
}

/** Draws one frame of a game: an evening sky over soft hills, then the game's own picture (D25). */
export function draw(ctx: CanvasRenderingContext2D, g: MiniGame, c: Colors, time: number): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const u = Math.min(w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, c.lavender);
  bg.addColorStop(0.55, c.sky);
  bg.addColorStop(1, c.cream);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Twinkling stars (they only breathe: nothing moves across the screen).
  for (let i = 0; i < 22; i++) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.5 + i * 2.1);
    disc(ctx, ((i * 0.618) % 1) * w, ((i * 0.377 + 0.08) % 0.62) * h, u * (0.003 + (i % 3) * 0.0015), c.porcelain);
  }
  ctx.globalAlpha = 1;
  // Two rows of hills at the bottom.
  for (const [base, amp, color, alpha, shift] of [[0.9, 0.05, c.lagoon, 0.35, 0], [0.95, 0.04, c.candy, 0.3, 1.7]] as const) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= 24; x++) ctx.lineTo((x / 24) * w, (base - amp * (0.5 + 0.5 * Math.sin(x * 0.7 + shift))) * h);
    ctx.lineTo(w, h);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Progress notches at the top (filled with butter stars).
  const n = g instanceof StarRain ? StarRain.GOAL : g instanceof Karts ? Karts.GATES : g instanceof Rhythm ? Rhythm.GOAL : g instanceof Bubbles ? g.pattern.length : g instanceof Constellation ? g.points.length - 1 : 3;
  const filled = Math.round(g.progress * n);
  for (let i = 0; i < n; i++) {
    const on = i < filled;
    star(ctx, w / 2 + (i - (n - 1) / 2) * u * 0.085, u * 0.065, u * (on ? 0.036 : 0.03), on ? c.butter : c.porcelain, on ? c.cream : undefined);
  }

  if (g instanceof StarRain) {
    // Lane guides: where the stars will fall (one lane, two lanes, alternation).
    const lanes = g.tier === 0 ? [0.5] : g.tier === 1 ? [0.3, 0.7] : [0.25, 0.75];
    for (const x of lanes) {
      const lane = ctx.createLinearGradient(0, 0.12 * h, 0, 0.84 * h);
      lane.addColorStop(0, 'rgba(255,255,255,0)');
      lane.addColorStop(1, 'rgba(255,255,255,0.4)');
      ctx.fillStyle = lane;
      ctx.fillRect(x * w - u * 0.055, 0.12 * h, u * 0.11, 0.72 * h);
    }
    for (const s of g.stars) {
      // A short tail above each falling star.
      for (let k = 1; k <= 3; k++) {
        ctx.globalAlpha = 0.28 - k * 0.07;
        disc(ctx, s.x * w, s.y * h - k * u * 0.035, u * (0.03 - k * 0.006), c.butter);
      }
      ctx.globalAlpha = 1;
      halo(ctx, s.x * w, s.y * h, u * 0.1, c.butter);
      star(ctx, s.x * w, s.y * h, u * 0.052, c.butter, c.cream);
    }
    // The basket: a little bucket with a rim and a handle.
    const bx = g.basket * w;
    const by = 0.86 * h;
    const bw = 0.09 * w;
    const bh = 0.075 * h;
    ctx.lineWidth = u * 0.012;
    ctx.strokeStyle = c.ink;
    ctx.beginPath();
    ctx.arc(bx, by, bw * 0.8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = c.candy;
    ctx.beginPath();
    ctx.moveTo(bx - bw, by);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw * 0.75, by + bh);
    ctx.lineTo(bx - bw * 0.75, by + bh);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.butter;
    ctx.beginPath();
    ctx.roundRect(bx - bw * 1.08, by - bh * 0.14, bw * 2.16, bh * 0.3, bh * 0.15);
    ctx.fill();
  } else if (g instanceof Karts) {
    // The road, with a centre line that scrolls with the distance.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0.12 * w, 0.12 * h, 0.76 * w, 0.88 * h);
    ctx.fillStyle = c.porcelain;
    for (let k = -1; k < 9; k++) {
      const y = (((k * 0.14 + g.distance) % 1.12) + 1.12) % 1.12;
      ctx.fillRect(w / 2 - u * 0.006, 0.12 * h + y * 0.88 * h, u * 0.012, 0.06 * h);
    }
    for (const gate of g.gates) {
      const y = (0.82 - (gate.at - g.distance)) * h;
      if (y < -20 || y > h + 20) continue;
      // An arch of bunting between two poles.
      const x0 = (gate.x - Karts.HALF_GATE) * w;
      const x1 = (gate.x + Karts.HALF_GATE) * w;
      ctx.lineWidth = u * 0.008;
      ctx.strokeStyle = c.porcelain;
      ctx.beginPath();
      ctx.moveTo(x0, y - u * 0.075);
      ctx.quadraticCurveTo((x0 + x1) / 2, y - u * 0.035, x1, y - u * 0.075);
      ctx.stroke();
      for (const [x, color] of [[x0, c.candy], [x1, c.lagoon]] as const) {
        ctx.fillStyle = c.ink;
        ctx.fillRect(x - u * 0.005, y - u * 0.08, u * 0.01, u * 0.08);
        disc(ctx, x, y - u * 0.085, u * 0.018, color);
      }
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        const fx = x0 + (x1 - x0) * t;
        const fy = y - u * 0.075 + u * 0.04 * 4 * t * (1 - t) * 0.5 + u * 0.004;
        ctx.fillStyle = [c.butter, c.candy, c.lagoon, c.lavender][k % 4]!;
        ctx.beginPath();
        ctx.moveTo(fx - u * 0.012, fy);
        ctx.lineTo(fx + u * 0.012, fy);
        ctx.lineTo(fx, fy + u * 0.024);
        ctx.fill();
      }
    }
    // The kart: wheels, body, windscreen, and a little driver's head.
    const kx = g.kart * w;
    const ky = 0.82 * h;
    const kw = u * 0.06;
    ctx.fillStyle = c.ink;
    for (const [dx, dy] of [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]] as const) {
      ctx.beginPath();
      ctx.roundRect(kx + dx * kw * 0.95 - kw * 0.2, ky + dy * kw - kw * 0.3, kw * 0.4, kw * 0.6, kw * 0.12);
      ctx.fill();
    }
    ctx.fillStyle = c.candy;
    ctx.beginPath();
    ctx.roundRect(kx - kw * 0.8, ky - kw, kw * 1.6, kw * 2, kw * 0.45);
    ctx.fill();
    ctx.fillStyle = c.butter;
    ctx.beginPath();
    ctx.roundRect(kx - kw * 0.5, ky - kw * 0.8, kw, kw * 0.35, kw * 0.12);
    ctx.fill();
    disc(ctx, kx, ky + kw * 0.15, kw * 0.42, c.cream);
  } else if (g instanceof Bubbles) {
    g.pattern.forEach((s, i) => {
      const x = w / 2 + (i - (g.pattern.length - 1) / 2) * u * 0.12;
      shape(ctx, s, x, h * 0.32, u * 0.045, i < g.blown.length ? c.candy : c.porcelain);
    });
    for (const r of Bubbles.RINGS) {
      const x = r.x * w;
      const y = r.y * h + Math.sin(time * 1.6 + r.x * 9) * u * 0.006;
      const R = Bubbles.RADIUS * u;
      // A soap bubble: a clear body, a rim and a shine.
      ctx.globalAlpha = 0.28;
      disc(ctx, x, y, R, c.porcelain);
      ctx.globalAlpha = 1;
      ctx.lineWidth = u * 0.012;
      ctx.strokeStyle = c.lavender;
      ctx.beginPath();
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = u * 0.008;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, R * 0.78, Math.PI * 1.1, Math.PI * 1.45);
      ctx.stroke();
      shape(ctx, r.shape, x, y, u * 0.05, c.lagoon);
    }
  } else if (g instanceof Rhythm) {
    const cx = w / 2;
    const cy = h * 0.55;
    const R = u * 0.3;
    const beat = Math.max(0, 1 - g.phase * 4);
    // Rings that open with each beat.
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = 0.25 * (1 - ((g.phase + k / 3) % 1));
      ctx.lineWidth = u * 0.01;
      ctx.strokeStyle = c.porcelain;
      ctx.beginPath();
      ctx.arc(cx, cy, R * (0.35 + 0.65 * ((g.phase + k / 3) % 1)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = u * 0.008;
    ctx.strokeStyle = c.porcelain;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    halo(ctx, cx, cy - R, u * 0.18, c.butter, 0.35 + 0.4 * beat);
    star(ctx, cx, cy - R, u * (0.09 + 0.012 * beat), c.butter, c.cream);
    if (g.expects(g.beat)) {
      // The light marker travels the circle and reaches the big star at the end of each beat.
      const a = -Math.PI / 2 + (g.phase - 1) * Math.PI * 2 * 0.75;
      halo(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, u * 0.07, c.candy);
      disc(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, u * 0.035, c.candy);
    }
    const pulse = 1 + 0.08 * beat;
    disc(ctx, cx, cy, u * 0.04 * pulse, c.lavender);
  } else if (g instanceof Constellation) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color, alpha] of [[u * 0.03, c.butter, 0.3], [u * 0.012, c.cream, 1]] as const) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.beginPath();
      g.points.slice(0, g.linked).forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    g.points.forEach((p, i) => {
      const next = i === g.linked;
      const done = i < g.linked;
      if (next) halo(ctx, p.x * w, p.y * h, u * 0.11, c.candy, 0.4 + 0.2 * Math.sin(time * 6));
      star(ctx, p.x * w, p.y * h, u * (next ? 0.05 + 0.008 * Math.sin(time * 6) : 0.04), done ? c.butter : next ? c.candy : c.porcelain, done || next ? c.cream : undefined);
    });
  }
}
