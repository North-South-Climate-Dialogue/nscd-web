"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { VocabEntry } from "@/types/vocabulary";
import { catSlug } from "@/lib/glossary/filters";
import { buildQuiz, DEFAULT_ROUND } from "@/lib/quiz/build";
import { useQuizRound } from "@/hooks/useQuizRound";
import QuizSetup from "./QuizSetup";
import QuizPlay from "./QuizPlay";
import QuizResults from "./QuizResults";

export default function QuizGame({ entries }: { entries: VocabEntry[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const round = useQuizRound();

  const cat = searchParams.get("cat") ?? "";

  const pool = useMemo(
    () => (cat ? entries.filter((e) => catSlug(e.category) === cat) : entries),
    [entries, cat],
  );

  const writeCat = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set("cat", next);
      else params.delete("cat");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  function handleStart() {
    const count = Math.min(DEFAULT_ROUND, pool.length);
    if (count === 0) return;
    round.start(buildQuiz(pool, entries, count));
  }

  if (round.phase === "idle") {
    return (
      <QuizSetup
        cat={cat}
        available={pool.length}
        roundSize={Math.min(DEFAULT_ROUND, pool.length)}
        onChangeCat={writeCat}
        onStart={handleStart}
      />
    );
  }

  if (round.phase === "playing") {
    const current = round.questions[round.currentIndex];
    if (!current) return null;
    return (
      <QuizPlay
        question={current}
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

  // done
  return (
    <QuizResults
      questions={round.questions}
      answers={round.answers}
      elapsedSec={round.elapsedSec}
      onRetry={() => round.start(round.questions)}
      onNewRound={round.reset}
    />
  );
}
