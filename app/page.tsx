import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { ForgettingCurveGraph } from "@/components/ui/forgetting-curve";
import { TodayHeroOnPage } from "@/components/landing/demos/today-hero";
import { StepStill } from "@/components/landing/demos/step-stills";
import { FeatureBento } from "@/components/landing/demos/feature-bento";
import { ImportSources, ReviewCadences } from "@/components/landing/landing-interactions";
import { JsonLd } from "@/components/json-ld";
import { FaqList } from "@/components/faq-list";
import { DitherScene } from "@/components/dither-scene";
import { GlassButton } from "@/components/ui/glass-button";
import { AUTHOR, GUIDE_PATH, LANDING_FAQ, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";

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

const H2 = "text-balance text-[clamp(1.9rem,3.5vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.032em] text-ink-1";

const STEPS = [
  {
    scene: "lilac",
    still: "log",
    day: "day 0",
    lead: "Log it.",
    copy: "Press ⌘K after you solve a problem. Save your time, the idea that cracked it, and what tripped you up.",
  },
  {
    scene: "sky",
    still: "recall",
    day: "day 3",
    lead: "Recall it.",
    copy: "When it shows up in your daily queue, say the approach in plain English. You only re-code it if you've forgotten.",
  },
  {
    scene: "meadow",
    still: "gaps",
    day: "day 9 onward",
    lead: "Watch the gaps grow.",
    copy: "A clean recall pushes it weeks away. Needing a hint brings it back in a few days.",
  },
] as const;

// Signed-in visitors are redirected to /today by middleware, so this page is always the logged-out view.
export default function HomePage() {
  return (
    <div>
      <JsonLd data={STRUCTURED_DATA} />

      {/* ── Hero: headline, then the product standing in a dithered colour field ── */}
      <section className="px-5 pt-20 sm:px-12 sm:pt-32">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="hero-enter lg:col-span-7">
            <h1 className="text-balance text-[clamp(2.5rem,5.4vw,4.4rem)] font-medium leading-[1.02] tracking-[-0.045em] text-ink-1">
              The DSA tracker that tells you what to <em className="accent">revise today.</em>
            </h1>
          </div>
          <div className="hero-enter lg:col-span-5 lg:pb-2" style={{ "--enter-delay": "70ms" } as React.CSSProperties}>
            <p className="max-w-[40ch] text-[16px] leading-[1.6] text-ink-2">
              Log the problems you solve. Hash-It brings each one back right before you&apos;d forget it.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <GlassButton href="/auth/signin" size="xl" tint="var(--accent)">
                Start free
                <ArrowRight />
              </GlassButton>
              <Link
                href="#how-it-works"
                className="pressable inline-flex h-10 items-center rounded-sm px-3 text-sm font-medium text-ink-2 hover:text-ink-1"
              >
                See how it works
              </Link>
            </div>
          </div>
        </div>

        <div
          className="hero-enter-scene scene scene--flush-bottom mt-16 px-4 pt-4 sm:mt-24 sm:px-10 sm:pt-10"
          style={{ "--enter-delay": "140ms" } as React.CSSProperties}
        >
          {/* Painted dawn landscape, anchored to the bottom so the meadow frames the window's base.
              Light: a portrait version on phones, the wide one from sm up. Dark: the dusk painting. */}
          <Image
            src="/hero-scene-mobile.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover object-bottom sm:hidden dark:hidden"
          />
          <Image
            src="/hero-scene.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 1248px) 1152px, 100vw"
            className="-z-10 hidden object-cover object-bottom sm:block dark:hidden"
          />
          <Image
            src="/hero-scene-dark.webp"
            alt=""
            fill
            sizes="(min-width: 1248px) 1152px, 100vw"
            className="-z-10 hidden object-cover object-bottom dark:block"
          />
          <TodayHeroOnPage />
        </div>
      </section>

      {/* ── The problem, stated plainly ── */}
      <section className="landing-section">
        <div
          data-reveal-stagger="blur"
          className="mx-auto max-w-[760px] space-y-7 text-center text-[clamp(1.2rem,1.9vw,1.55rem)] leading-[1.45] tracking-[-0.018em] text-ink-3">
          <p>
            <span className="text-ink-1">You solved it once. In the interview, you blanked.</span> Solving a problem
            once builds recognition, not recall. A week later the idea is mostly gone, and re-reading the editorial only
            brings back the feeling that you knew it.
          </p>
          <p>
            <span className="text-ink-1">Hash-It is a log that tells you what to revise.</span> Save each problem with the
            idea that cracked it. Every day it picks the few that are about to slip.
          </p>
        </div>
      </section>

      {/* ── How it works: three coloured snapshots, one per moment ── */}
      <section id="how-it-works" className="landing-section scroll-mt-14 pt-0 sm:pt-0">
        <div data-reveal className="mx-auto max-w-[640px] text-center">
          <h2 className={H2}>Log a problem <em className="accent">in seconds.</em></h2>
        </div>

        <ol data-reveal-stagger className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-6">
          {STEPS.map((step) => (
            <li key={step.day}>
              <div className="scene lift h-[300px]">
                <DitherScene scene={step.scene} className="absolute inset-0 -z-10 h-full w-full" />
                <StepStill step={step.still} />
              </div>
              <p className="mt-6 max-w-[38ch] text-[15px] leading-[1.6] text-ink-3">
                <span className="font-medium text-ink-1">{step.lead}</span> {step.copy}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Why it works: a tinted band, centred, with the chart ── */}
      <section id="retention" className="landing-section scroll-mt-14 pt-0 sm:pt-0">
        <div data-reveal className="mx-auto max-w-[620px] text-center">
          <h2 className={H2}>Review right <em className="accent">before you forget.</em></h2>
          <p className="mx-auto mt-5 max-w-[50ch] text-[15px] leading-[1.6] text-ink-2">
            Each review resets the curve, and each reset makes the next drop slower. That&apos;s why the gaps can keep
            growing.
          </p>
        </div>
        <div data-reveal="scale" className="mx-auto mt-14 max-w-[920px]">
          <ForgettingCurveGraph />
        </div>
      </section>

      {/* ── Routine: split, with the page's one dark panel ── */}
      <section id="rhythms" className="landing-section scroll-mt-14 pt-0 sm:pt-0">
        <ReviewCadences
          intro={
            <>
              <h2 className={H2}>A day, a week, <em className="accent">a month.</em></h2>
              <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.6] text-ink-2">
                Three habits, each short enough to keep.
              </p>
            </>
          }
        />
      </section>

      {/* ── Import ── */}
      <section id="import" className="landing-section scroll-mt-14 pt-0 sm:pt-0">
        <ImportSources
          intro={
            <>
              <h2 className={H2}>
                Bring what you&apos;ve <em className="accent">already solved.</em>
              </h2>
              <p className="mt-5 max-w-[44ch] text-[15px] leading-[1.6] text-ink-2">
                A screenshot of your LeetCode progress page, a spreadsheet, or pasted CSV. Nothing to start from
                scratch.
              </p>
            </>
          }
        />
      </section>

      {/* ── Everything else: a bento of the features the sections above don't cover ── */}
      <section id="features" className="landing-section scroll-mt-14 pt-0 sm:pt-0">
        <div data-reveal className="mx-auto max-w-[640px] text-center">
          <h2 className={H2}>
            More than <em className="accent">a queue.</em>
          </h2>
        </div>
        <div className="mt-16">
          <FeatureBento />
        </div>
      </section>

      {/* ── Questions ── */}
      <section className="landing-section pt-0 sm:pt-0">
        <div data-reveal-stagger className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="self-start lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="text-[clamp(1.7rem,3vw,2.25rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink-1">
              Before you <em className="accent">start</em>
            </h2>
            <p className="mt-4 max-w-[32ch] text-[14px] leading-[1.6] text-ink-2">
              The longer answers are in the{" "}
              <Link
                href={GUIDE_PATH}
                className="font-medium text-ink-1 underline decoration-border-strong underline-offset-4 transition-[text-decoration-color] duration-press ease-out hover:decoration-ink-1"
              >
                spaced repetition guide
              </Link>
              .
            </p>
          </div>
          <div className="lg:col-span-8">
            <FaqList items={LANDING_FAQ} />
          </div>
        </div>
      </section>
    </div>
  );
}
