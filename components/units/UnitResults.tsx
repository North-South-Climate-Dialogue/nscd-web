"use client";

import Image from "next/image";
import Link from "next/link";
import { MissedWords } from "@/components/quiz/QuizResults";
import type { QuizAnswer } from "@/hooks/useQuizRound";
import type { QuizQuestion } from "@/lib/quiz/build";
import type { UnitSummary } from "@/lib/units";
import { answersToPass, PASS_MARK, scorePercent } from "@/lib/units/rules";
import type { SaveState } from "./UnitQuiz";

const SECONDARY =
  "border-2 border-ink bg-paper px-6 py-4 font-bold uppercase tracking-[0.08em] text-[14px] text-ink hover:bg-ink hover:text-paper transition-colors";

export default function UnitResults({
  unit,
  nextUnit,
  questions,
  answers,
  save,
  signedIn,
  onRetrySave,
  onRetryQuiz,
}: {
  unit: UnitSummary;
  nextUnit: UnitSummary | null;
  questions: QuizQuestion[];
  answers: QuizAnswer[];
  save: SaveState;
  signedIn: boolean;
  onRetrySave: () => void;
  onRetryQuiz: () => void;
}) {
  const total = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  const passedNow = scorePercent(correct, total) >= PASS_MARK;
  const passedEver = save.status === "saved" && save.record.passedAt !== null;

  return (
    <section className="max-w-[920px] mx-auto px-6 md:px-8 py-12">
      <div
        className={`border-2 border-ink p-8 md:p-12 shadow-thunk ${
          passedNow ? "bg-green text-paper" : "bg-paper text-ink"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex-1 min-w-[240px]">
            <h2 className="font-display font-extrabold text-[44px] md:text-[72px] leading-[0.95] tracking-tight">
              {passedNow ? `Level ${unit.level} passed!` : "Not quite yet."}
            </h2>
            <p className="mt-4 text-[18px] leading-[1.55] max-w-[44ch]">
              You got {correct} of {total} right.{" "}
              {passedNow
                ? nextUnit
                  ? `Level ${nextUnit.level}, ${nextUnit.title}, is open.`
                  : "That was the last level. Amazing work!"
                : passedEver
                  ? "You passed this level before, so it stays passed."
                  : `You need ${answersToPass(total)} to pass. Look over the words below and try again.`}
            </p>
          </div>
          {passedNow && (
            <Image
              src="/events/qiqi-cheers.png"
              alt="QiQi, the NSCD mascot, cheering"
              width={620}
              height={620}
              className="w-[150px] md:w-[210px] h-auto"
            />
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          {(passedNow || passedEver) && (
            <Link
              href={nextUnit ? `/learning/levels/${nextUnit.id}` : "/learning/levels"}
              className="btn-primary"
            >
              {nextUnit ? `Go to Level ${nextUnit.level} →` : "Back to the level map →"}
            </Link>
          )}
          <button
            type="button"
            onClick={onRetryQuiz}
            className={passedNow || passedEver ? SECONDARY : "btn-primary"}
          >
            Try new questions
          </button>
          {!passedNow && (
            <Link href={`/learning/levels/${unit.id}`} className={SECONDARY}>
              Study the words
            </Link>
          )}
          {nextUnit && (
            <Link href="/learning/levels" className={SECONDARY}>
              Level map
            </Link>
          )}
        </div>
      </div>

      <div aria-live="polite" className="mt-5 text-ink/80 text-[15px] leading-[1.55]">
        {save.status === "saving" && "Saving your score…"}
        {save.status === "saved" &&
          (signedIn ? (
            "Score saved to your account."
          ) : (
            <>
              Score saved in this browser.{" "}
              <Link
                href="/signup"
                className="font-semibold text-ink border-b-2 border-coral hover:text-coral transition-colors"
              >
                Sign up
              </Link>{" "}
              to keep it on every device.
            </>
          ))}
        {save.status === "error" && (
          <span className="text-ink">
            Your score wasn&apos;t saved. Check your connection, then{" "}
            <button
              type="button"
              onClick={onRetrySave}
              className="font-semibold border-b-2 border-coral hover:text-coral transition-colors"
            >
              save it again
            </button>
            .
          </span>
        )}
      </div>

      <MissedWords questions={questions} answers={answers} />
    </section>
  );
}
