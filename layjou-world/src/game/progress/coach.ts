/**
 * First-time help, after the first-minute lesson: one small thing shown at a time, at the moment
 * it is useful, with a hand on the button to touch and a sentence read aloud. Nothing is ever
 * blocked. A hint is over for good once the child has done the thing (with or without the hint),
 * or after it was offered a few times. Pure: what is done is flags in the save's `seen` list
 * (`hint:<id>` done, `hint:<id>#<n>` offered).
 */
export const HINTS = ['jump', 'tool', 'use', 'bag', 'swim', 'glide'] as const;
export type HintId = (typeof HINTS)[number];

export interface CoachRules {
  /** Seconds of calm before the first hint of a session. */
  firstDelay: number;
  /** Seconds between two hints. */
  gap: number;
  /** Seconds a hint stays on screen. */
  show: number;
  /** Times a hint is offered before it is dropped. */
  tries: number;
  /** Things in the bag before the bag is shown. */
  bagItems: number;
}

export interface CoachFacts {
  /** Nothing else asks for the child's attention (lesson, friend talking, panel, ride, mini-game). */
  calm: boolean;
  onGround: boolean;
  inWater: boolean;
  /** Tools owned that can be taken in hand. */
  hasTools: boolean;
  toolInHand: boolean;
  /** Different things in the bag. */
  bagItems: number;
  canGlide: boolean;
}

export const hintFlag = (id: HintId) => `hint:${id}`;
export const hintTries = (seen: readonly string[], id: HintId) => seen.filter((s) => s.startsWith(`hint:${id}#`)).length;
export const hintOpen = (seen: readonly string[], id: HintId, tries: number) => !seen.includes(hintFlag(id)) && hintTries(seen, id) < tries;

/** The hint that fits what the child is doing right now, or null. */
export function nextHint(seen: readonly string[], facts: CoachFacts, rules: CoachRules): HintId | null {
  if (!facts.calm) return null;
  const open = (id: HintId) => hintOpen(seen, id, rules.tries);
  if (facts.inWater) return open('swim') ? 'swim' : null;
  if (!facts.onGround) return null;
  if (open('jump')) return 'jump';
  if (facts.hasTools && !facts.toolInHand && open('tool')) return 'tool';
  if (facts.toolInHand && open('use')) return 'use';
  if (facts.bagItems >= rules.bagItems && open('bag')) return 'bag';
  if (facts.canGlide && open('glide')) return 'glide';
  return null;
}

export interface CoachChange {
  /** A hint comes on screen. */
  show?: HintId;
  /** A hint leaves the screen; `offered` when it stayed its whole time without being followed. */
  hide?: HintId;
  offered?: boolean;
}

/** When hints come and go. Time is passed in, so the class has no clock of its own. */
export class Coach {
  current: HintId | null = null;
  private left = 0;
  private wait: number;

  constructor(private readonly rules: CoachRules) {
    this.wait = rules.firstDelay;
  }

  /** Call every frame with the seconds elapsed. */
  update(dt: number, seen: readonly string[], facts: CoachFacts): CoachChange {
    if (this.current) {
      const id = this.current;
      // Something else needs the child (a friend talks, a panel opens): the hint steps aside and is not counted.
      if (!facts.calm) {
        this.current = null;
        this.wait = Math.min(this.rules.gap, 6);
        return { hide: id };
      }
      this.left -= dt;
      if (this.left > 0) return {};
      this.current = null;
      this.wait = this.rules.gap;
      return { hide: id, offered: true };
    }
    if (!facts.calm) return {};
    this.wait -= dt;
    if (this.wait > 0) return {};
    const id = nextHint(seen, facts, this.rules);
    if (!id) return {};
    this.current = id;
    this.left = this.rules.show;
    return { show: id };
  }

  /** The child did the thing. True when its hint was on screen: that deserves a "well done". */
  did(id: HintId): boolean {
    if (this.current !== id) return false;
    this.current = null;
    this.wait = this.rules.gap;
    return true;
  }

  /** Starts over (tests): the next fitting hint comes at once. */
  restart(): void {
    this.current = null;
    this.wait = 0;
  }
}
