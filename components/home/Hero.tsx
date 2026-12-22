import Link from "next/link";
import QiQi from "./QiQi";

const CHOICES = [
  { label: "Climate English", labelZh: "气候英语", href: "/learning/climate-english" },
  { label: "Climate Chinese", labelZh: "气候中文", href: "/learning/levels" },
];

export default function Hero() {
  return (
    <section className="bg-green text-paper border-b-[6px] border-ink relative overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-20 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-10 items-center">
          <div>
            <h1 className="display text-paper relative leading-[0.88] text-[56px] md:text-[140px] lg:text-[168px]">
              <span
                aria-hidden
                className="absolute inset-0 text-transparent translate-x-[8px] translate-y-[8px] opacity-70"
                style={{
                  WebkitTextStroke: "2px #F96167",
                  color: "transparent",
                }}
              >
                Speak<br />Climate.
              </span>
              <span className="relative">Speak<br />Climate.</span>
            </h1>

            <h2 className="mt-10 md:mt-12 font-display font-extrabold text-[26px] md:text-[34px] leading-[1.15] tracking-tight">
              What would you like to learn?
              <span lang="zh" className="mt-1 block font-zh font-bold text-[20px] md:text-[24px] text-paper/85">
                你想学什么？
              </span>
            </h2>

            <div className="mt-6 grid sm:grid-cols-2 gap-4 md:gap-5 max-w-[620px]">
              {CHOICES.map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  className="block bg-paper text-ink border-2 border-ink px-6 py-5 shadow-thunk hover:bg-coral hover:-translate-x-0.5 hover:-translate-y-0.5 transition-[transform,background-color]"
                >
                  <span className="block font-display font-extrabold text-[24px] md:text-[28px] leading-tight tracking-tight">
                    {c.label}
                  </span>
                  <span lang="zh" className="mt-1 block font-zh font-bold text-[18px]">
                    {c.labelZh}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <QiQi className="w-[280px] md:w-[340px] h-auto" />
          </div>
        </div>
      </div>
    </section>
  );
}
