import type { VocabEntry } from "@/types/vocabulary";

/**
 * "Test your understanding" (LEARN) — the classic definition-matching quiz.
 *
 * Each entry has answerA / answerB / answerC where exactly one matches the
 * description. We mark that as the correct choice, then shuffle the three
 * choices per question so the position rotates.
 *
 * (The top-level "Quiz" section uses a different, mixed engine — see
 * lib/quiz/build.ts.)
 */

export interface QuizChoice {
  text: string;
  correct: boolean;
  /** A deliberately absurd wrong answer. */
  funny?: boolean;
}

export interface QuizQuestion {
  entry: VocabEntry;
  choices: QuizChoice[]; // exactly 3, shuffled
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How often a funny wrong answer replaces a serious one. */
export const FUNNY_ANSWER_RATE = 1 / 3;

/**
 * Sometimes swap one serious wrong answer for the term's funny one, so the
 * quiz stays a real test while occasionally making players laugh.
 */
export function withFunnyAnswer(entry: VocabEntry, choices: QuizChoice[]): QuizChoice[] {
  if (!entry.funnyAnswer || Math.random() >= FUNNY_ANSWER_RATE) return choices;
  const wrong = choices.map((c, i) => (c.correct ? -1 : i)).filter((i) => i >= 0);
  if (wrong.length === 0) return choices;
  const swap = wrong[Math.floor(Math.random() * wrong.length)];
  return choices.map((c, i) =>
    i === swap ? { text: entry.funnyAnswer!, correct: false, funny: true } : c,
  );
}

export function buildQuiz(pool: VocabEntry[], count: number): QuizQuestion[] {
  const picks = shuffle(pool).slice(0, count);
  return picks.map((entry) => {
    const choices: QuizChoice[] = [
      { text: entry.answerA, correct: entry.answerA === entry.description },
      { text: entry.answerB, correct: entry.answerB === entry.description },
      { text: entry.answerC, correct: entry.answerC === entry.description },
    ];
    return { entry, choices: shuffle(withFunnyAnswer(entry, choices)) };
  });
}
