export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_ICON: Record<Season, string> = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };

export interface SeasonLook {
  /** Grass (terrain channels and land flora) leans toward this colour by `amount`. */
  grass: string;
  amount: number;
  /** Weather weights are multiplied by these (missing states keep their weight). */
  weather: Record<string, number>;
  /** Falling things around the camera: petals, leaves, flakes (none in summer). */
  drift: { color: string; rate: number } | null;
  /** Rain falls as snow. */
  snow: boolean;
}

export interface SeasonRules {
  daysPerSeason: number;
  looks: Record<Season, SeasonLook>;
}

/** Day 1 is the first day of spring; the year loops. The season only depends on the saved day. */
export function seasonOf(day: number, daysPerSeason: number): Season {
  const i = Math.floor((Math.max(1, day) - 1) / Math.max(1, daysPerSeason)) % SEASONS.length;
  return SEASONS[i]!;
}

/** Mixes an RGB colour (0–1) toward the season's grass colour. */
export function seasonColor(base: readonly [number, number, number], look: Pick<SeasonLook, 'grass' | 'amount'>): [number, number, number] {
  const hex = look.grass.replace('#', '');
  const g = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  return [0, 1, 2].map((i) => base[i]! + (g[i]! - base[i]!) * look.amount) as [number, number, number];
}
