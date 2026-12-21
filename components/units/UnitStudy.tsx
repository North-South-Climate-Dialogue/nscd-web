"use client";

import Link from "next/link";
import FlashcardDeck from "@/components/flashcards/FlashcardDeck";
import { useProgress } from "@/hooks/useProgress";
import { useUnitProgress } from "@/hooks/useUnitProgress";
import type { Unit } from "@/lib/units";
import { getPathState, PASS_MARK } from "@/lib/units/rules";

export default function UnitStudy({ unit, unitIds }: { unit: Unit; unitIds: string[] }) {
  const { state } = useUnitProgress();
  const { learnedIds } = useProgress();
  const quizHref = `/learning/levels/${unit.id}/quiz`;

  const progress = state.status === "ready" ? state.units : null;
  const locked =
    progress !== null &&
    getPathState(unitIds, progress).statuses[unit.level - 1] === "locked";
  const record = progress?.[unit.id];

  return (
    <>
      <section className="max-w-[1200px] mx-auto px-6 md:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <p className="max-w-[56ch] text-[17px] leading-[1.55] text-ink/85">
            {locked
              ? `This level is still locked. Pass the one before it, or pass this level's quiz now to skip ahead.`
              : record?.passedAt
                ? `You passed this level with a best score of ${record.bestScore}%. Review the words any time.`
                : `Flip through the ${unit.wordCount} words, then take the quiz. You need ${PASS_MARK}% to pass. Know them already? Go straight to the quiz.`}
          </p>
          <Link href={quizHref} className="btn-primary">
            {locked ? "Skip ahead: take the quiz →" : "Take the quiz →"}
          </Link>
        </div>
      </section>

      {!locked && (
        <FlashcardDeck
          entries={unit.entries}
          nextStep={{ href: quizHref, label: "Take the quiz →" }}
        />
      )}

      <section className="max-w-[820px] mx-auto px-6 md:px-8 pt-6">
        <h2 className="font-display font-extrabold text-ink text-[28px] md:text-[36px] tracking-tight">
          Words in this level
        </h2>
        <ul className="mt-5 border-2 border-ink bg-paper">
          {unit.entries.map((e) => (
            <li key={e.id} className="border-b border-ink/15 last:border-b-0">
              <Link
                href={`/learning/glossary?sel=${e.id}`}
                className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-[#FAF6EC] transition-colors"
              >
                <span className="font-semibold text-ink">{e.word}</span>
                <span lang="zh" className="font-zh font-medium text-green-deep">
                  {e.chineseTranslation}
                </span>
                <span className="italic text-sage text-sm">{e.pinyin}</span>
                {learnedIds.has(e.id) && (
                  <span className="ml-auto text-green text-sm font-semibold">✓ Learned</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
