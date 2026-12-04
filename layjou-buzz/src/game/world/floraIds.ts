/**
 * Procedural plants (no pipeline model yet, see MISSING_ASSETS.md). Usable in vegetation rules
 * like any `model.*` id. Pure list, so data validation does not pull in the renderer.
 */
export const FLORA_IDS = ['proc.kelp', 'proc.seagrass', 'proc.coral-branch', 'proc.coral-fan', 'proc.coral-brain', 'proc.alpine-grass', 'proc.alpine-flowers'] as const;
export type FloraId = (typeof FLORA_IDS)[number];
export const isFloraId = (id: string): id is FloraId => (FLORA_IDS as readonly string[]).includes(id);
/** Plants that live under water: they sway with the current, not the wind. */
export const UNDERWATER_FLORA: ReadonlySet<string> = new Set(['proc.kelp', 'proc.seagrass', 'proc.coral-branch', 'proc.coral-fan', 'proc.coral-brain']);
