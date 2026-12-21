import LevelMap from "@/components/units/LevelMap";
import { getUnitSummaries } from "@/lib/units";
import { PASS_MARK } from "@/lib/units/rules";

export const metadata = {
  title: "Levels · NSCD",
  description:
    "Learn climate vocabulary in English and Mandarin, one level at a time. Study a small set of words, pass the quiz, and open the next level.",
};

export default function LevelsPage() {
  const units = getUnitSummaries();
  return (
    <>
      <section className="bg-paper border-b-2 border-ink">
        <div className="max-w-[1200px] mx-auto px-6 md:px-8 py-12 md:py-16">
          <h1 className="font-display font-extrabold text-ink text-[48px] md:text-[88px] leading-[0.92] tracking-tight max-w-[16ch]">
            One level at a time.
          </h1>
          <p className="mt-5 max-w-[60ch] text-[17px] md:text-[18px] leading-[1.55] text-ink/80">
            Each level is a small set of climate words. Study them, score{" "}
            {PASS_MARK}% on the quiz, and the next level opens. Already know the
            words? Skip ahead by passing any level&apos;s quiz.
          </p>
        </div>
      </section>
      <LevelMap units={units} />
    </>
  );
}
