/**
 * Inline SVG pictures shared by the touch buttons and the prompt (the pipeline has no mobile button
 * sprites yet, see MISSING_ASSETS.md). Drawn on a 48-unit grid, rounded strokes to match the toon style.
 */
const GLYPHS: Record<string, string> = {
  jump: '<path d="M24 34V14M15 22l9-9 9 9"/><path d="M12 40c2-3 6-3 8 0 2-3 6-3 8 0 2-3 6-3 8 0" stroke-width="3"/>',
  glide: '<path d="M8 30c10-16 26-20 34-20-2 12-10 26-28 26-3 0-5-2-6-6z"/><path d="M12 36l18-16"/>',
  dive: '<path d="M24 6c6 9 11 15 11 21a11 11 0 0 1-22 0c0-6 5-12 11-21z"/><path d="M19 28a5 5 0 0 0 5 5"/>',
  pickup: '<path d="M14 26V14a3 3 0 0 1 6 0v10M20 22V10a3 3 0 0 1 6 0v12M26 22V12a3 3 0 0 1 6 0v12M32 24v-6a3 3 0 0 1 6 0v10c0 8-6 14-13 14h-2c-6 0-9-3-12-8l-5-8a3 3 0 0 1 5-3l3 4"/>',
  talk: '<path d="M8 12h32v20H22l-9 8v-8H8z"/><circle cx="17" cy="22" r="1.5" fill="currentColor"/><circle cx="24" cy="22" r="1.5" fill="currentColor"/><circle cx="31" cy="22" r="1.5" fill="currentColor"/>',
  craft: '<path d="M10 38l16-16M22 10l8-2 10 10-2 8-6 2-12-12z"/>',
  home: '<path d="M8 24L24 10l16 14M13 20v18h22V20"/><path d="M21 38v-9h6v9"/>',
  travel: '<path d="M24 42V8"/><path d="M24 12h14l4 5-4 5H24zM24 24H10l-4 5 4 5h14"/>',
  repair: '<path d="M30 8a9 9 0 0 0-8 12L9 33a4 4 0 0 0 6 6l13-13a9 9 0 0 0 12-8l-6 3-5-5z"/>',
  sparkle: '<path d="M24 8l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/>',
  shovel: '<path d="M30 18l-14 14"/><path d="M12 30l6 6-4 6c-2 2-6 0-8-2s-4-6-2-8z"/><path d="M28 10l10 10M33 15l5-5"/>',
  clock: '<circle cx="24" cy="24" r="14"/><path d="M24 15v9l6 4"/>',
  pull: '<path d="M30 6v24a8 8 0 0 1-16 0v-4"/><path d="M10 30l4-5 4 5"/><circle cx="30" cy="6" r="2" fill="currentColor"/>',
  cycle: '<path d="M36 20a13 13 0 0 0-23-4M12 28a13 13 0 0 0 23 4"/><path d="M13 9v7h7M35 39v-7h-7"/>',
};

/** The picture of each action the player can do on something (keys are the prompt verbs). */
const VERB_GLYPH: Record<string, string> = {
  'prompt.pickup': 'pickup',
  'prompt.npc': 'talk',
  'prompt.station': 'craft',
  'prompt.home': 'home',
  'prompt.travel': 'travel',
  'prompt.ride': 'repair',
  'prompt.rideDone': 'sparkle',
  'prompt.pull': 'pull',
  'prompt.dig': 'shovel',
};

/** Name of the picture for a prompt verb; a hand when there is nothing to do, a star for an unknown verb. */
export function verbGlyph(verb: string | null): string {
  return verb ? (VERB_GLYPH[verb] ?? 'sparkle') : 'pickup';
}

export function hasGlyph(name: string): boolean {
  return name in GLYPHS;
}

export function glyph(name: string): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[name] ?? GLYPHS.sparkle}</svg>`;
}
