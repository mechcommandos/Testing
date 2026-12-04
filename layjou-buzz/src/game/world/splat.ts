import type { Zone } from '../../data/schemas';

/**
 * CPU copy of a splat map, sampled with the same mapping as the terrain mesh
 * (uv (0,0) = first pixel = world (-width/2, -depth/2)), for gameplay placement.
 */
export class SplatMap {
  constructor(
    private readonly data: ArrayLike<number>,
    readonly width: number,
    readonly height: number,
    private readonly zone: Pick<Zone, 'terrainMeters' | 'splatChannels'>,
  ) {}

  private px(c: number, r: number, ch: number): number {
    const cc = Math.min(this.width - 1, Math.max(0, c));
    const rr = Math.min(this.height - 1, Math.max(0, r));
    return (this.data[(rr * this.width + cc) * 4 + ch] ?? 0) / 255;
  }

  /** Normalized weight (0..1) of a named channel at world (x, z); 0 for an unknown channel. */
  weight(channel: string, x: number, z: number): number {
    const ch = this.zone.splatChannels.indexOf(channel);
    if (ch < 0) return 0;
    const fx = (x / this.zone.terrainMeters.width + 0.5) * (this.width - 1);
    const fz = (z / this.zone.terrainMeters.depth + 0.5) * (this.height - 1);
    const c = Math.round(fx);
    const r = Math.round(fz);
    let sum = 0;
    for (let i = 0; i < 4; i++) sum += this.px(c, r, i);
    return sum > 0 ? this.px(c, r, ch) / sum : 0;
  }
}
