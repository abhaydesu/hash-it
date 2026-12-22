import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { PracticeLoop } from "@/components/landing/demos/practice-loop";
import { TodayHeroOnPage } from "@/components/landing/demos/today-hero";
import { Faq } from "@/components/landing/faq";
import { HeroIntro } from "@/components/landing/hero-intro";
import { CountUp, ScrollMotion, Words } from "@/components/landing/motion";
import { NextContest } from "@/components/landing/next-contest";
import { RecallChart } from "@/components/landing/recall-chart";
import { Routine } from "@/components/landing/routine";
import { Steps } from "@/components/landing/steps";
import { Badge } from "@/components/ui/badge";
import { GlassButton } from "@/components/ui/glass-button";
import { AUTHOR, GUIDE_PATH, LANDING_FAQ, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import chrome from "@/components/marketing.module.css";
import s from "@/components/landing/landing.module.css";
import m from "@/components/landing/motion.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION },
};

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["HashIt", "Hash It", "Hash-It DSA tracker"],
    url: `${SITE_URL}/`,
    description: SITE_DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description: SITE_DESCRIPTION,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires a modern web browser and a Google account.",
    featureList: [
      "DSA log: record LeetCode, GeeksforGeeks or any data structures and algorithms problem with time, core idea and mistakes",
      "FSRS spaced-repetition review schedule",
      "Daily review queue with quick recall and full re-solve lanes",
      "Import LeetCode history from a screenshot, or a DSA sheet from CSV or Excel",
      "Practice unsolved problems by pattern",
      "Weekly review and monthly timed mock",
      "Stats, streaks and weakest-pattern tracking",
    ],
    author: { "@type": "Person", name: AUTHOR.name, alternateName: AUTHOR.handle, url: AUTHOR.url },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: LANDING_FAQ.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  },
];

const FACTS = [
  ["LeetCode and GeeksforGeeks", "Paste a link and the title and difficulty fill in."],
  ["Scheduled by FSRS", "The open-source algorithm that Anki offers."],
  ["15 to 20 minutes a day", "Five recalls and two re-solves by default."],
  ["Your log stays yours", "Private to you, with CSV export whenever you want it."],
];

const IMPORTED: Array<[number, string, string]> = [
  [146, "LRU Cache", "Tomorrow"],
  [200, "Number of Islands", "In 11 days"],
  [322, "Coin Change", "In 26 days"],
  [207, "Course Schedule", "In 38 days"],
  [23, "Merge k Sorted Lists", "In 51 days"],
];

/** One section: a hairline across the whole window, and content between the page's two rails. */
function Section({ id, tone, children }: { id?: string; tone?: "blue"; children: ReactNode }) {
  return (
    <section id={id} className={s.section} data-tone={tone}>
      <div className={chrome.rail}>{children}</div>
    </section>
  );
}

function Head({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={s.head}>
      <h2><Words>{title}</Words></h2>
      {children && <p className={m.rise} data-in="" style={{ "--wait": "160ms" } as CSSProperties}>{children}</p>}
    </div>
  );
}

// Signed-in visitors are redirected to /today by middleware, so this page is always the logged-out view.
export default function HomePage() {
  return (
    <div className={s.root}>
      <JsonLd data={STRUCTURED_DATA} />
      <ScrollMotion />

      <section className={s.hero}>
        <div className={chrome.rail}>
          <HeroIntro>
            <p>Hash-It is a DSA tracker. Log the problems you solve, and it brings each one back right before you&apos;d forget it.</p>
            <div className={s.ctas}>
              {/* The one glass button on the page: the same glass as the app's active tab. */}
              <GlassButton href="/auth/signin" size="xl" tint="var(--accent)" className="h-12 px-6 text-[16px]">
                Start free
                <ArrowRight aria-hidden="true" />
              </GlassButton>
              <a href="#how-it-works" className="pressable inline-flex h-12 items-center rounded-lg px-4 text-[16px] font-medium text-ink-2 hover:text-ink-1">See how it works</a>
            </div>
          </HeroIntro>
          <div className={`${s.product} hero-enter`} style={{ "--enter-delay": "90ms" } as CSSProperties}><div><TodayHeroOnPage /></div></div>
        </div>
      </section>

      <Section>
        <ul className={`${s.facts} ${m.list}`} data-in="">
          {FACTS.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
        </ul>
      </Section>

      <Section id="how-it-works">
        <Head title="Solve it once, then keep it." />
        <Steps />
      </Section>

      <Section id="retention" tone="blue">
        {/* On a wide window this holds still while the scroll plays the 61 days. */}
        <div className={s.pin} data-pin="">
          <div className={s.why}>
            <h2><Words>Every review resets the drop, and makes the next one slower.</Words></h2>
            <RecallChart scrub />
          </div>
        </div>
      </Section>

      <Section id="rhythms">
        <Head title="Three habits, each short enough to keep.">A daily queue does most of the work. A weekly look back and a monthly mock keep it honest.</Head>
        <Routine />
      </Section>

      <Section id="import">
        <div className={s.split}>
          <div className={s.splitCopy}>
            <h2><Words>{"Bring everything you've already solved."}</Words></h2>
            <p className={m.rise} data-in="" style={{ "--wait": "160ms" } as CSSProperties}>Drop in a spreadsheet or a LeetCode screenshot. Reviews are spread over 60 days, so you never start with a pile.</p>
          </div>
          <div className={`${s.sheet} ${s.ui} ${m.list}`} data-in="" aria-hidden="true">
            <div className={s.fileBar}><span>dsa_tracker.xlsx</span><span><CountUp to={300} /> matched</span></div>
            {IMPORTED.map(([n, title, due]) => (
              <div key={n} className={s.importRow}>
                <span>{n}</span><b>{title}</b><strong>{due}</strong>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section id="features">
        <Head title="The rest of what a DSA log needs." />
        <div className={s.grid}>
          <article className={`${s.wide} ${s.blueCell}`}>
            <div className={`${s.cellCopy} ${m.rise}`} data-in="">
              <h3>Practice by pattern</h3>
              <p>Pick a technique and get an easy, a medium and a hard problem you haven&apos;t solved yet.</p>
            </div>
            <div className={`${s.practice} ${m.rise}`} data-in=""><PracticeLoop /></div>
          </article>
          <article>
            <div className={`${s.cellCopy} ${m.rise}`} data-in="">
              <h3>Catch what won&apos;t stick</h3>
              <p>Forget a problem three times and it gets flagged for a proper second look.</p>
            </div>
            <div className={`${s.stuck} ${s.ui} ${m.list}`} data-in="" aria-hidden="true">
              <p><AlertTriangle />Stuck problems</p>
              <div><span>42</span><b>Trapping Rain Water</b><Badge variant="hard">4 lapses</Badge></div>
              <div><span>124</span><b>Binary Tree Max Path Sum</b><Badge variant="hard">3 lapses</Badge></div>
              <div><span>76</span><b>Minimum Window Substring</b><Badge variant="hard">3 lapses</Badge></div>
            </div>
          </article>
          <article>
            <div className={`${s.cellCopy} ${m.rise}`} data-in="">
              <h3>Your own fields</h3>
              <p>Company, sheet, language: track whatever matters to you, on every problem.</p>
            </div>
            <dl className={`${s.fields} ${s.ui} ${m.list}`} data-in="" aria-hidden="true">
              {[["Asked in", "Amazon onsite"], ["Sheet", "Striver A2Z"], ["Language", "C++"]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </article>
          <article className={`${s.wide} ${s.tintCell}`}>
            <div className={`${s.cellCopy} ${m.rise}`} data-in="">
              <h3>Contest day, flagged</h3>
              <p>The next LeetCode contest counts down in the top bar, next to your streak.</p>
            </div>
            <NextContest />
          </article>
        </div>
      </Section>

      <Section id="faq">
        <Head title="Questions, answered.">There&apos;s more in the <Link href={GUIDE_PATH}>spaced repetition guide</Link>.</Head>
        <Faq items={LANDING_FAQ} />
      </Section>
    </div>
  );
}
