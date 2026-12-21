/**
 * Learning-path rules. Pure functions, safe to import anywhere.
 */

/** Percent needed to pass. Keep in step with unit_pass_mark() in Supabase (004). */
export const PASS_MARK = 80;

export const UNIT_QUIZ_LENGTH = 10;

export interface UnitRecord {
  bestScore: number; // percent
  attempts: number;
  passedAt: string | null;
}

/** Keyed by unit id. */
export type UnitProgress = Record<string, UnitRecord>;

/** Rounds down, like the database: 79.9% is not a pass. */
export function scorePercent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.floor((correct * 100) / total);
}

/** Fewest correct answers that pass a quiz of this length. */
export function answersToPass(total: number): number {
  return Math.ceil((total * PASS_MARK) / 100);
}

export type UnitStatus = "passed" | "open" | "locked";

export interface PathState {
  statuses: UnitStatus[];
  passedCount: number;
  /** Index of the level to play next, or null once every level is passed. */
  currentIndex: number | null;
}

/**
 * Every level up to one past the furthest pass is open. Someone who skips
 * ahead by passing level 5 therefore opens levels 1–6.
 */
export function getPathState(unitIds: string[], progress: UnitProgress): PathState {
  const passed = unitIds.map((id) => Boolean(progress[id]?.passedAt));
  const nextIndex = passed.lastIndexOf(true) + 1;
  const statuses = passed.map<UnitStatus>((p, i) =>
    p ? "passed" : i <= nextIndex ? "open" : "locked",
  );
  const firstUnpassed = passed.indexOf(false);
  return {
    statuses,
    passedCount: passed.filter(Boolean).length,
    currentIndex:
      nextIndex < unitIds.length ? nextIndex : firstUnpassed === -1 ? null : firstUnpassed,
  };
}
