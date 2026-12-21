"use client";

import Link from "next/link";
import { useUnitProgress } from "@/hooks/useUnitProgress";
import type { UnitSummary } from "@/lib/units";
import { getPathState, type UnitRecord, type UnitStatus } from "@/lib/units/rules";
import ProgressNotice from "./ProgressNotice";

export default function LevelMap({ units }: { units: UnitSummary[] }) {
  const { state, reload } = useUnitProgress();
  const ready = state.status === "ready" ? state : null;
  const path = ready && getPathState(units.map((u) => u.id), ready.units);
  const current = path?.currentIndex != null ? units[path.currentIndex] : null;

  return (
    <section className="max-w-[920px] mx-auto px-6 md:px-8 py-10 md:py-14">
      {/* Overall progress */}
      <div className="border-2 border-ink bg-paper p-6 md:p-8 shadow-thunk-lg">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex-1 min-w-[220px]" aria-live="polite">
            <div className="font-display font-extrabold text-ink text-[28px] md:text-[36px] leading-none tracking-tight">
              {path
                ? `${path.passedCount} of ${units.length} levels passed`
                : state.status === "error"
                  ? "Your levels"
                  : "Loading your levels…"}
            </div>
            <div className="mt-4 h-2.5 bg-ink/15" aria-hidden>
              <div
                className="h-full bg-green transition-[width] duration-500"
                style={{ width: `${((path?.passedCount ?? 0) / units.length) * 100}%` }}
              />
            </div>
          </div>
          {current && (
            <Link href={`/learning/levels/${current.id}`} className="btn-primary">
              {path?.passedCount ? "Continue" : "Start"}: Level {current.level} →
            </Link>
          )}
          {path && !current && (
            <p className="font-display font-extrabold text-green text-[20px]">
              You finished the whole path!
            </p>
          )}
        </div>
        <ProgressNotice state={state} onRetry={reload} />
      </div>

      {/* The path */}
      <ol className="mt-12 relative">
        {units.map((unit, i) => (
          <LevelRow
            key={unit.id}
            unit={unit}
            status={path?.statuses[i]}
            record={ready?.units[unit.id]}
            isCurrent={unit.id === current?.id}
            isLast={i === units.length - 1}
          />
        ))}
      </ol>
    </section>
  );
}

const NODE_STYLE: Record<UnitStatus, string> = {
  passed: "bg-green text-paper",
  open: "bg-coral text-ink",
  locked: "bg-paper text-ink/60",
};

const STATUS_LABEL: Record<UnitStatus, string> = {
  passed: "Passed",
  open: "Open",
  locked: "Locked",
};

function LevelRow({
  unit,
  status,
  record,
  isCurrent,
  isLast,
}: {
  unit: UnitSummary;
  status?: UnitStatus; // undefined until progress has loaded
  record?: UnitRecord;
  isCurrent: boolean;
  isLast: boolean;
}) {
  const locked = status === "locked";
  const studyHref = `/learning/levels/${unit.id}`;

  return (
    <li className="relative flex gap-4 md:gap-7 pb-6 md:pb-7">
      {/* Line down to the next level */}
      {!isLast && (
        <div
          className={`absolute left-[25px] md:left-[34px] top-0 bottom-0 w-1 ${
            status === "passed" ? "bg-green" : "bg-ink/20"
          }`}
          aria-hidden
        />
      )}

      <div
        className={`relative shrink-0 w-[54px] h-[54px] md:w-[72px] md:h-[72px] border-2 border-ink flex items-center justify-center font-display font-extrabold text-[24px] md:text-[32px] leading-none ${
          status ? NODE_STYLE[status] : "bg-paper text-ink"
        }`}
        aria-hidden
      >
        {status === "passed" ? "✓" : unit.level}
      </div>

      <div
        className={`flex-1 min-w-0 border-2 p-5 md:p-6 ${
          isCurrent
            ? "border-ink bg-paper shadow-thunk"
            : locked
              ? "border-dashed border-ink/40"
              : "border-ink bg-paper"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <div className="label-mono text-sage">
              Level {unit.level} · {unit.wordCount} words
              {status && ` · ${STATUS_LABEL[status]}`}
            </div>
            <h2 className="mt-1.5 font-display font-extrabold text-ink text-[22px] md:text-[28px] leading-[1.1] tracking-tight">
              {unit.title}
            </h2>
            <p lang="zh" className="mt-1 font-zh text-green-deep text-[16px] md:text-[18px]">
              {unit.titleZh}
            </p>
            {record && (
              <p className="mt-2 text-ink/75 text-[14px]">Best score: {record.bestScore}%</p>
            )}
          </div>

          <Link
            href={locked ? `${studyHref}/quiz` : studyHref}
            aria-label={`${
              locked ? "Skip ahead to" : status === "passed" ? "Review" : "Open"
            } level ${unit.level}: ${unit.title}`}
            className={`shrink-0 border-2 px-4 py-2.5 font-bold uppercase tracking-[0.08em] text-[13px] transition-colors ${
              isCurrent
                ? "border-ink bg-coral text-ink hover:bg-ink hover:text-paper"
                : locked
                  ? "border-ink/40 text-ink/75 hover:border-ink hover:text-ink"
                  : "border-ink text-ink hover:bg-ink hover:text-paper"
            }`}
          >
            {locked ? "Skip ahead →" : status === "passed" ? "Review →" : "Open →"}
          </Link>
        </div>
      </div>
    </li>
  );
}
