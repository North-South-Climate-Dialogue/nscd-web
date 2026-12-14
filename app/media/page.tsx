import Link from "next/link";

export const metadata = {
  title: "Media · NSCD",
  description:
    "North South Climate Dialogue in the news — press coverage, interviews, and features about our bilingual climate work.",
};

interface MediaItem {
  outlet: string;
  title: string;
  url: string;
  /** Display date, as shown on the outlet's page. */
  date: string;
  byline?: string;
  section?: string;
  blurb?: string;
}

/**
 * Press coverage, newest first. To add a story, put a new entry at the top.
 */
const MEDIA: MediaItem[] = [
  {
    outlet: "Canada's National Observer",
    title: "Vancouver woman turns climate conversations into games across cultures",
    url: "https://www.nationalobserver.com/2026/10/29/opinion/vancouver-woman-turns-climate-conversations-games-across-cultures",
    date: "November 2, 2026",
    byline: "Patricia Lane and Hailin Wang",
    section: "Opinion · Climate Solutions",
    blurb:
      "An in-her-own-words feature on how NSCD co-founder Hailin Wang is gamifying climate conversations across languages and cultures.",
  },
];

export default function MediaPage() {
  return (
    <>
      <section className="bg-paper border-b-2 border-ink">
        <div className="max-w-[1200px] mx-auto px-6 md:px-8 py-16 md:py-20">
          <div className="label-mono text-coral mb-3.5">Our work · Media</div>
          <h1 className="font-display font-extrabold text-ink text-[52px] md:text-[96px] leading-[0.92] tracking-tight normal-case max-w-[16ch]">
            In the news.
          </h1>
          <p className="mt-6 max-w-[60ch] text-[17px] md:text-[18px] leading-[1.55] text-ink/80">
            Press coverage, interviews, and features about North South Climate
            Dialogue and the people behind it.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-6 md:px-8 py-10 md:py-14">
        <div className="border-2 border-ink bg-paper shadow-thunk-lg">
          {MEDIA.map((item) => (
            <Link
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block px-6 py-8 md:px-8 md:py-10 border-b border-ink/15 last:border-b-0 transition-[padding,border-color,background] hover:bg-[#FAF6EC] hover:border-l-4 hover:border-l-coral hover:pl-5 md:hover:pl-7"
            >
              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 md:gap-8 items-start">
                <div className="label-mono pt-2">
                  <div className="text-coral">{item.outlet}</div>
                  <div className="mt-1 text-ink">{item.date}</div>
                </div>

                <div className="min-w-0">
                  <h2
                    className="font-display font-extrabold text-ink text-[28px] md:text-[38px] leading-[1.05] tracking-tight normal-case"
                    style={{ overflowWrap: "anywhere", wordBreak: "normal" }}
                  >
                    {item.title}
                  </h2>

                  {item.blurb && (
                    <p className="mt-3 text-ink/80 text-[16px] md:text-[17px] leading-[1.6] max-w-[70ch]">
                      {item.blurb}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 label-mono text-sage">
                    {item.byline && (
                      <span>
                        By <span className="text-ink">{item.byline}</span>
                      </span>
                    )}
                    {item.section && <span>{item.section}</span>}
                    <span className="ml-auto text-coral group-hover:text-ink transition-colors">
                      Read the story ↗
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <p className="mt-10 text-ink/70 text-[15px] leading-[1.6] max-w-[60ch]">
          Writing about climate, language, or youth action?{" "}
          <Link
            href="/contact"
            className="text-coral border-b-2 border-coral hover:text-ink hover:border-ink transition-colors"
          >
            Get in touch →
          </Link>
        </p>
      </section>
    </>
  );
}
