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

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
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

/** Draws one frame of a game; the canvas is cleared to the sky colour first. */
export function draw(ctx: CanvasRenderingContext2D, g: MiniGame, c: Colors, time: number): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const u = Math.min(w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, c.sky);
  bg.addColorStop(1, c.cream);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Soft twinkles in the background (fixed, no motion for reduced-motion players).
  for (let i = 0; i < 14; i++) disc(ctx, ((i * 0.618) % 1) * w, ((i * 0.377 + 0.1) % 0.7) * h, u * 0.004, c.porcelain);
  // Progress notches at the top (filled with butter stars).
  const n = g instanceof StarRain ? StarRain.GOAL : g instanceof Karts ? Karts.GATES : g instanceof Rhythm ? Rhythm.GOAL : g instanceof Bubbles ? g.pattern.length : g instanceof Constellation ? g.points.length - 1 : 3;
  const filled = Math.round(g.progress * n);
  for (let i = 0; i < n; i++) star(ctx, w / 2 + (i - (n - 1) / 2) * u * 0.08, u * 0.06, u * 0.03, i < filled ? c.butter : c.porcelain);

  if (g instanceof StarRain) {
    // Lane guides: where the stars will fall (one lane, two lanes, alternation).
    const lanes = g.tier === 0 ? [0.5] : g.tier === 1 ? [0.3, 0.7] : [0.25, 0.75];
    ctx.fillStyle = c.porcelain;
    ctx.globalAlpha = 0.35;
    for (const x of lanes) ctx.fillRect(x * w - u * 0.05, 0.12 * h, u * 0.1, 0.72 * h);
    ctx.globalAlpha = 1;
    for (const s of g.stars) star(ctx, s.x * w, s.y * h, u * 0.05, c.butter);
    ctx.fillStyle = c.candy;
    ctx.beginPath();
    ctx.roundRect((g.basket - 0.09) * w, 0.86 * h, 0.18 * w, 0.07 * h, u * 0.03);
    ctx.fill();
  } else if (g instanceof Karts) {
    for (const gate of g.gates) {
      const y = (0.82 - (gate.at - g.distance)) * h;
      if (y < -20 || y > h + 20) continue;
      for (const side of [-1, 1]) {
        const x = (gate.x + side * Karts.HALF_GATE) * w;
        ctx.fillStyle = c.ink;
        ctx.fillRect(x - 2, y - u * 0.06, 4, u * 0.06);
        ctx.fillStyle = side < 0 ? c.candy : c.lagoon;
        ctx.beginPath();
        ctx.moveTo(x, y - u * 0.06);
        ctx.lineTo(x + side * -u * 0.04, y - u * 0.045);
        ctx.lineTo(x, y - u * 0.03);
        ctx.fill();
      }
    }
    ctx.fillStyle = c.candy;
    ctx.beginPath();
    ctx.roundRect((g.kart - 0.05) * w, 0.82 * h - u * 0.05, 0.1 * w, u * 0.1, u * 0.02);
    ctx.fill();
  } else if (g instanceof Bubbles) {
    g.pattern.forEach((s, i) => {
      const x = w / 2 + (i - (g.pattern.length - 1) / 2) * u * 0.12;
      shape(ctx, s, x, h * 0.32, u * 0.045, i < g.blown.length ? c.candy : c.porcelain);
    });
    for (const r of Bubbles.RINGS) {
      ctx.lineWidth = u * 0.015;
      ctx.strokeStyle = c.lavender;
      ctx.beginPath();
      ctx.arc(r.x * w, r.y * h, Bubbles.RADIUS * u, 0, Math.PI * 2);
      ctx.stroke();
      shape(ctx, r.shape, r.x * w, r.y * h, u * 0.05, c.lagoon);
    }
  } else if (g instanceof Rhythm) {
    const cx = w / 2;
    const cy = h * 0.55;
    const R = u * 0.3;
    star(ctx, cx, cy - R, u * 0.09, c.butter);
    if (g.expects(g.beat)) {
      // The light marker travels the circle and reaches the big star at the end of each beat.
      const a = -Math.PI / 2 + (g.phase - 1) * Math.PI * 2 * 0.75;
      disc(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, u * 0.035, c.candy);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.porcelain;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    const pulse = 1 + 0.08 * Math.max(0, 1 - g.phase * 4);
    disc(ctx, cx, cy, u * 0.04 * pulse, c.lavender);
  } else if (g instanceof Constellation) {
    ctx.lineWidth = u * 0.012;
    ctx.strokeStyle = c.butter;
    ctx.beginPath();
    g.points.slice(0, g.linked).forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)));
    ctx.stroke();
    g.points.forEach((p, i) => {
      const next = i === g.linked;
      star(ctx, p.x * w, p.y * h, u * (next ? 0.05 + 0.008 * Math.sin(time * 6) : 0.04), i < g.linked ? c.butter : next ? c.candy : c.porcelain);
    });
  }
}
