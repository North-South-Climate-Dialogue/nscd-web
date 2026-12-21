import { notFound } from "next/navigation";
import UnitHeader from "@/components/units/UnitHeader";
import UnitQuiz from "@/components/units/UnitQuiz";
import { getUnit, getUnitSummaries } from "@/lib/units";
import { getAllVocab } from "@/lib/vocabulary";

type Props = { params: { unit: string } };

export function generateMetadata({ params }: Props) {
  const unit = getUnit(params.unit);
  return unit ? { title: `Level ${unit.level} quiz: ${unit.title} · NSCD` } : {};
}

export default function UnitQuizPage({ params }: Props) {
  const unit = getUnit(params.unit);
  if (!unit) notFound();
  const summaries = getUnitSummaries();
  return (
    <>
      <UnitHeader
        unit={unit}
        kicker={`Level ${unit.level} quiz`}
        back={{ href: `/learning/levels/${unit.id}`, label: "Back to the words" }}
      />
      <UnitQuiz
        unit={unit}
        unitIds={summaries.map((u) => u.id)}
        nextUnit={summaries[unit.level] ?? null}
        allEntries={getAllVocab()}
      />
    </>
  );
}
