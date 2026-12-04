import type { DayPart } from '../activities/bugs';
import type { Season } from '../world/seasons';

export interface ChatterLine {
  key: string;
  part?: DayPart;
  season?: Season;
  weather?: string;
  minLevel?: number;
}

export interface ChatterContext {
  part: DayPart;
  season: Season;
  weather: string;
  level: number;
}

const specific = (l: ChatterLine) => (l.part ? 1 : 0) + (l.season ? 1 : 0) + (l.weather ? 1 : 0);

/** Lines an NPC can say right now: the ones about this moment (rain, night, season) come first. */
export function eligibleChatter(lines: readonly ChatterLine[], ctx: ChatterContext): ChatterLine[] {
  return lines
    .filter((l) => (!l.part || l.part === ctx.part) && (!l.season || l.season === ctx.season) && (!l.weather || l.weather === ctx.weather) && (l.minLevel ?? 0) <= ctx.level)
    .sort((a, b) => specific(b) - specific(a));
}

/** The `n`-th thing the NPC says (cycles through what fits the moment, so it never repeats twice in a row). */
export function pickChatter(lines: readonly ChatterLine[], ctx: ChatterContext, n: number): string | null {
  const ok = eligibleChatter(lines, ctx);
  return ok.length ? ok[((n % ok.length) + ok.length) % ok.length]!.key : null;
}
