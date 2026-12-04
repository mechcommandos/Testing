/**
 * Parental gate (Apple guideline 1.3, Google Families): an adult answers a multiplication written
 * in words before any purchase, restore, external link or data setting. Factors from 3 to 9: a
 * 4-year-old cannot read or solve it, an adult does it in seconds. After a wrong answer, a new
 * question is drawn; after `maxTries` wrong answers in a row, the gate closes for `cooldownMs`.
 */
export interface GateQuestion {
  a: number;
  b: number;
}

export interface GateRules {
  min: number;
  max: number;
  maxTries: number;
  cooldownMs: number;
}

export const GATE_RULES: GateRules = { min: 3, max: 9, maxTries: 3, cooldownMs: 30_000 };

export function drawQuestion(random: () => number, rules: GateRules = GATE_RULES, previous?: GateQuestion): GateQuestion {
  const pick = () => rules.min + Math.floor(random() * (rules.max - rules.min + 1));
  for (;;) {
    const q = { a: pick(), b: pick() };
    if (!previous || q.a * q.b !== previous.a * previous.b) return q;
  }
}

/** The question in words, e.g. "sept fois huit" (words come from the i18n table "gate.numbers"). */
export function spell(q: GateQuestion, numberWords: readonly string[], times: string): string {
  return `${numberWords[q.a] ?? q.a} ${times} ${numberWords[q.b] ?? q.b}`;
}

/** Accepts digits only (spaces ignored): "56", " 56 ". */
export function isCorrect(q: GateQuestion, answer: string): boolean {
  const s = answer.replace(/\s+/g, '');
  return /^\d{1,3}$/.test(s) && Number(s) === q.a * q.b;
}

/** Tracks wrong answers and the cooldown across openings of the gate. */
export class GateGuard {
  private wrong = 0;
  private closedUntil = 0;
  constructor(
    private readonly rules: GateRules = GATE_RULES,
    private readonly now: () => number = Date.now,
  ) {}

  /** Milliseconds before the gate can be tried again (0: open). */
  wait(): number {
    return Math.max(0, this.closedUntil - this.now());
  }

  /** Records an answer; returns true when it opens the gate. */
  answer(q: GateQuestion, text: string): boolean {
    if (this.wait() > 0) return false;
    if (isCorrect(q, text)) {
      this.wrong = 0;
      return true;
    }
    this.wrong++;
    if (this.wrong >= this.rules.maxTries) {
      this.wrong = 0;
      this.closedUntil = this.now() + this.rules.cooldownMs;
    }
    return false;
  }
}
