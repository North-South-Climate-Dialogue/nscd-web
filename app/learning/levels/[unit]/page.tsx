import { notFound } from "next/navigation";
import UnitHeader from "@/components/units/UnitHeader";
import UnitStudy from "@/components/units/UnitStudy";
import { getUnit, getUnitSummaries } from "@/lib/units";

type Props = { params: { unit: string } };

export function generateMetadata({ params }: Props) {
  const unit = getUnit(params.unit);
  if (!unit) return {};
  return {
    title: `Level ${unit.level}: ${unit.title} · NSCD`,
    description: `Study ${unit.wordCount} climate words in English and Mandarin.`,
  };
}

export default function UnitPage({ params }: Props) {
  const unit = getUnit(params.unit);
  if (!unit) notFound();
  return (
    <>
      <UnitHeader
        unit={unit}
        kicker={`Level ${unit.level}`}
        back={{ href: "/learning/levels", label: "All levels" }}
      />
      <UnitStudy unit={unit} unitIds={getUnitSummaries().map((u) => u.id)} />
    </>
  );
}
