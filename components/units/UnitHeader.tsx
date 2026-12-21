import Link from "next/link";
import type { UnitSummary } from "@/lib/units";

export default function UnitHeader({
  unit,
  back,
  kicker,
}: {
  unit: UnitSummary;
  back: { href: string; label: string };
  kicker: string;
}) {
  return (
    <section className="bg-paper border-b-2 border-ink">
      <div className="max-w-[1200px] mx-auto px-6 md:px-8 py-9 md:py-12">
        <Link href={back.href} className="label-mono text-sage hover:text-coral transition-colors">
          ← {back.label}
        </Link>
        <div className="mt-6 label-mono text-coral">{kicker}</div>
        <h1 className="mt-3 font-display font-extrabold text-ink text-[40px] md:text-[72px] leading-[0.95] tracking-tight max-w-[18ch]">
          {unit.title}
        </h1>
        <p lang="zh" className="mt-3 font-zh font-bold text-green-deep text-[22px] md:text-[30px]">
          {unit.titleZh}
        </p>
      </div>
    </section>
  );
}
