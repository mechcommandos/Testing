/**
 * The first minute, without a word to read: three gestures, one at a time. A hand shows where to
 * touch, an arrow bobs over the thing, and each success is celebrated before the next step.
 *
 * Pure: the steps done are flags in the save's `seen` list (`tutorial:<step>`), so the lesson
 * resumes where it stopped and never comes back once finished.
 */
export const TUTORIAL_STEPS = ['move', 'pick', 'talk'] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

export const tutorialFlag = (step: TutorialStep) => `tutorial:${step}`;

/** The step to teach now, or null when the lesson is over. */
export function tutorialStep(seen: readonly string[]): TutorialStep | null {
  return TUTORIAL_STEPS.find((s) => !seen.includes(tutorialFlag(s))) ?? null;
}

export interface TutorialFacts {
  /** Meters between the player and the spot shown for the "move" step. */
  toSpot: number;
  /** Something was picked up since the step began. */
  picked: boolean;
  /** Someone was spoken to since the step began. */
  talked: boolean;
}

/** Reach of the "walk there" spot, in meters. */
export const SPOT_REACH = 1.4;

export function stepDone(step: TutorialStep, facts: TutorialFacts): boolean {
  if (step === 'move') return facts.toSpot <= SPOT_REACH;
  if (step === 'pick') return facts.picked;
  return facts.talked;
}

/**
 * Where to send the player for the "move" step: a dry, free spot `distance` meters away, towards
 * `towards` when possible (the next thing to pick up), otherwise the first direction that works.
 */
export function walkSpot(
  from: { x: number; z: number },
  towards: { x: number; z: number } | null,
  distance: number,
  free: (x: number, z: number) => boolean,
): { x: number; z: number } | null {
  const base = towards ? Math.atan2(towards.x - from.x, towards.z - from.z) : 0;
  for (let i = 0; i < 12; i++) {
    // 0, +30°, -30°, +60°, -60°… so the spot stays as close to the wanted direction as possible.
    const turn = Math.ceil(i / 2) * (Math.PI / 6) * (i % 2 ? 1 : -1);
    const x = from.x + Math.sin(base + turn) * distance;
    const z = from.z + Math.cos(base + turn) * distance;
    if (free(x, z)) return { x, z };
  }
  return null;
}
