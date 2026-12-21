"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import QuizPlay from "@/components/quiz/QuizPlay";
import { useQuizRound, type QuizAnswer } from "@/hooks/useQuizRound";
import { useUnitProgress } from "@/hooks/useUnitProgress";
import { saveUnitScore } from "@/lib/progress/units";
import { buildQuiz } from "@/lib/quiz/build";
import type { Unit, UnitSummary } from "@/lib/units";
import {
  answersToPass,
  getPathState,
  UNIT_QUIZ_LENGTH,
  type UnitRecord,
} from "@/lib/units/rules";
import type { VocabEntry } from "@/types/vocabulary";
import UnitResults from "./UnitResults";

export type SaveState =
  | { status: "saving" }
  | { status: "saved"; record: UnitRecord }
  | { status: "error" };

export default function UnitQuiz({
  unit,
  unitIds,
  nextUnit,
  allEntries,
}: {
  unit: Unit;
  unitIds: string[];
  nextUnit: UnitSummary | null;
  allEntries: VocabEntry[]; // source of wrong answers
}) {
  const { state } = useUnitProgress();
  const [save, setSave] = useState<SaveState>({ status: "saving" });

  const saveScore = useCallback(
    async (answers: QuizAnswer[]) => {
      setSave({ status: "saving" });
      try {
        const correct = answers.filter((a) => a.correct).length;
        const record = await saveUnitScore(unit.id, correct, answers.length);
        setSave({ status: "saved", record });
      } catch (e) {
        console.error("Could not save level score:", e);
        setSave({ status: "error" });
      }
    },
    [unit.id],
  );

  const round = useQuizRound(saveScore);
  const total = Math.min(UNIT_QUIZ_LENGTH, unit.entries.length);

  // A retry gets fresh questions, so it can't be passed from memory
  const start = () => {
    round.start(buildQuiz(unit.entries, allEntries, total));
    window.scrollTo({ top: 0 });
  };

  if (round.phase === "playing") {
    return (
      <QuizPlay
        question={round.questions[round.currentIndex]}
        position={round.currentIndex + 1}
        total={round.questions.length}
        elapsedSec={round.elapsedSec}
        chosenIndex={round.chosenIndex}
        onChoose={round.choose}
        onNext={round.next}
        isLast={round.currentIndex === round.questions.length - 1}
      />
    );
  }

  if (round.phase === "done") {
    return (
      <UnitResults
        unit={unit}
        nextUnit={nextUnit}
        questions={round.questions}
        answers={round.answers}
        save={save}
        signedIn={state.status === "ready" && state.signedIn}
        onRetrySave={() => void saveScore(round.answers)}
        onRetryQuiz={start}
      />
    );
  }

  const locked =
    state.status === "ready" &&
    getPathState(unitIds, state.units).statuses[unit.level - 1] === "locked";

  return (
    <section className="max-w-[820px] mx-auto px-6 md:px-8 py-12">
      <div className="border-2 border-ink bg-paper p-8 md:p-12 shadow-thunk-lg">
        <h2 className="font-display font-extrabold text-ink text-[32px] md:text-[48px] leading-[1] tracking-tight">
          {total} questions. Get {answersToPass(total)} right to pass.
        </h2>
        <p className="mt-5 max-w-[56ch] text-ink/85 text-[17px] leading-[1.55]">
          {locked
            ? "You haven't reached this level yet, but you can skip ahead: pass this quiz and every level up to the next one opens."
            : nextUnit
              ? `Passing opens Level ${nextUnit.level}: ${nextUnit.title}. You can try as many times as you like.`
              : "This is the last level. You can try as many times as you like."}
        </p>
        <button type="button" onClick={start} className="mt-8 btn-primary">
          Start the quiz →
        </button>
        <p className="mt-6">
          <Link
            href={`/learning/levels/${unit.id}`}
            className="text-ink font-semibold border-b-2 border-coral hover:text-coral transition-colors"
          >
            Study the words first
          </Link>
        </p>
      </div>
    </section>
  );
}
