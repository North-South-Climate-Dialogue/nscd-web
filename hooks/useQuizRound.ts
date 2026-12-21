"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { QuizQuestion } from "@/lib/quiz/build";
import { useProgress } from "@/hooks/useProgress";

export interface QuizAnswer {
  questionIndex: number;
  chosenIndex: number;
  correct: boolean;
}

/**
 * One round of the mixed quiz: questions, answers, timer and keyboard
 * (1/2/3 to choose, Enter to advance). Correct words are marked as learned.
 */
export function useQuizRound(onFinish?: (answers: QuizAnswer[]) => void) {
  const { mark } = useProgress();
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const startedAtRef = useRef(0);

  const start = useCallback((qs: QuizQuestion[]) => {
    setQuestions(qs);
    setCurrentIndex(0);
    setAnswers([]);
    setChosenIndex(null);
    setElapsedSec(0);
    startedAtRef.current = Date.now();
    setPhase("playing");
  }, []);

  const reset = useCallback(() => setPhase("idle"), []);

  const choose = useCallback(
    (idx: number) => {
      if (chosenIndex !== null) return;
      const q = questions[currentIndex];
      if (!q) return;
      const correct = q.choices[idx].correct;
      setChosenIndex(idx);
      setAnswers((prev) => [
        ...prev,
        { questionIndex: currentIndex, chosenIndex: idx, correct },
      ]);
      if (correct) void mark(q.entry.id);
    },
    [chosenIndex, currentIndex, mark, questions],
  );

  const next = useCallback(() => {
    setChosenIndex(null);
    if (currentIndex + 1 >= questions.length) {
      setPhase("done");
      onFinish?.(answers);
      return;
    }
    setCurrentIndex((i) => i + 1);
  }, [answers, currentIndex, onFinish, questions.length]);

  // Timer — counts up only while playing
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    function handler(e: KeyboardEvent) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (chosenIndex === null) {
        const idx = ["1", "2", "3"].indexOf(e.key);
        if (idx >= 0) {
          e.preventDefault();
          choose(idx);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, chosenIndex, choose, next]);

  return {
    phase, questions, currentIndex, answers, chosenIndex, elapsedSec,
    start, reset, choose, next,
  };
}
