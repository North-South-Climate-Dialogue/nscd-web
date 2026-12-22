import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "Climate English · NSCD" };

export default function ClimateEnglishPage() {
  return (
    <section className="max-w-[820px] mx-auto px-6 md:px-8 py-14 md:py-20 text-center">
      <Image
        src="/qiqi/qiqi-dance.png"
        alt="QiQi, the NSCD mascot, dancing"
        width={640}
        height={640}
        className="mx-auto w-[200px] md:w-[260px] h-auto"
      />
      <h1 className="mt-8 font-display font-extrabold text-ink text-[42px] md:text-[72px] leading-[0.95] tracking-tight">
        Under construction
      </h1>
      <p lang="zh" className="mt-3 font-zh font-bold text-green-deep text-[24px] md:text-[32px]">
        正在建设中
      </p>
      <p className="mt-5 text-[17px] leading-[1.55] text-ink/80">
        Climate English isn&apos;t ready yet. Please check back later.
      </p>
      <Link href="/" className="mt-8 btn-primary">
        ← Back to home
      </Link>
    </section>
  );
}
