import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SheetSection } from "@/components/ui/sheet-section";
import { JsonLd } from "@/components/json-ld";
import { FaqList } from "@/components/faq-list";
import s from "@/components/marketing.module.css";
import { AUTHOR, GUIDE_PATH, SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "How to Remember DSA Problems: A Spaced Repetition Guide";
const DESCRIPTION =
  "Why you forget DSA problems you've solved, and a simple spaced-repetition method to fix it: when to re-solve each problem, what to log, and how to track DSA progress.";
const PUBLISHED = "2026-09-30";
const MODIFIED = "2026-11-24";
const URL = `${SITE_URL}${GUIDE_PATH}`;

export const metadata: Metadata = {
  title: { absolute: "How to Remember DSA Problems: Spaced Repetition Guide" },
  description: DESCRIPTION,
  alternates: { canonical: GUIDE_PATH },
  // A page-level openGraph replaces the inherited one, so the shared image is restated here.
  openGraph: {
    type: "article",
    url: GUIDE_PATH,
    title: TITLE,
    description: DESCRIPTION,
    publishedTime: PUBLISHED,
    images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/opengraph-image"] },
};

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: "How often should I revise a DSA problem?",
    a: "Right before you'd forget it. If you struggled, that's soon: a day or two. Each time you solve it cleanly, wait longer. About a week, then a few weeks, then a couple of months. A scheduler like FSRS works out the exact gaps for each problem from how you've actually done.",
  },
  {
    q: "Should I re-solve the problem or just re-read my solution?",
    a: "Re-solve it, from a blank editor. Re-reading feels useful because everything looks familiar, but recognising an answer is a lot easier than coming up with it, and the interview wants you to come up with it. For problems you already know well, a quick recall is fine: say the approach in a sentence or two, then check your notes.",
  },
  {
    q: "How many DSA problems should I revise per day?",
    a: "Few enough that you'll actually do it every day. One or two full re-solves and a few quick recalls works for most people, on top of new problems. Showing up daily matters more than doing a lot, because the schedule only works if the due reviews get done.",
  },
  {
    q: "What is the best way to track DSA progress?",
    a: "Keep one log of every problem you solve, wherever you solved it. Note the date, how it went, the core idea and what you got wrong. Then let a spaced-repetition schedule pick what to revise each day. A plain list tells you how much you've done. A schedule also tells you what's about to slip.",
  },
  {
    q: "What should I write down after solving a problem?",
    a: "Two things. The core idea, in a sentence or two: what makes the problem click, not the code. And the mistakes you made. You check the idea during reviews, and the mistakes are what stop you making the same bug twice.",
  },
  {
    q: "I have already solved hundreds of problems. Where do I start?",
    a: "Import them, and don't try to revise them all at once. Spread the first round over a few weeks. Hash-It does this for you: whether you import a DSA sheet or your LeetCode history, the first revisions are spread over 60 days.",
  },
];

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    datePublished: PUBLISHED,
    dateModified: MODIFIED,
    mainEntityOfPage: URL,
    url: URL,
    image: `${SITE_URL}/opengraph-image`,
    author: { "@type": "Person", name: AUTHOR.name, alternateName: AUTHOR.handle, url: AUTHOR.url },
    publisher: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/` },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "DSA spaced repetition guide", item: URL },
    ],
  },
];

const SCHEDULE = [
  { outcome: "Couldn't solve it", next: "Tomorrow", after: "A few days, then about a week" },
  { outcome: "Solved with a hint", next: "In 2–3 days", after: "About a week, then a few weeks" },
  { outcome: "Solved cold", next: "In about a week", after: "A few weeks, then a couple of months" },
];

const h2 = "text-xl font-semibold tracking-[-0.02em] text-ink-1";
const p = "text-sm leading-relaxed text-ink-2 sm:text-[15px]";
const inlineLink = "border-b border-brand-border pb-0.5 font-medium text-brand-ink transition-colors hover:border-brand hover:text-brand";

export default function DsaSpacedRepetitionGuide() {
  return (
    <article className={s.rail}>
      <JsonLd data={STRUCTURED_DATA} />

      <SheetSection innerClassName="py-12 sm:py-16">
        <div className="mx-auto max-w-[72ch] space-y-5">
          <nav aria-label="Breadcrumb" className="type-caption">
            <Link href="/" className="hover:text-ink-1">
              {SITE_NAME}
            </Link>{" "}
            / Guide
          </nav>
          <h1 className="type-display">
            How to remember DSA problems
          </h1>
          <p className="text-base leading-relaxed text-ink-1">
            You solve a problem, it clicks, and two weeks later you can&apos;t remember how it even
            started. That&apos;s normal. You solved it once and never had to pull it out of your head
            again. The fix is spaced repetition: come back to each problem a few times, from scratch,
            with longer gaps each time (a day, a few days, a week, a month), right before it would
            slip. It works the same whether you practise on LeetCode, GeeksforGeeks or a DSA sheet.
          </p>
          <p className="type-caption">
            By{" "}
            <a href={AUTHOR.url} className="hover:text-ink-1" rel="author">
              {AUTHOR.name}
            </a>{" "}
            · <time dateTime={PUBLISHED}>September 30, 2026</time>
          </p>
        </div>
      </SheetSection>

      <SheetSection innerClassName="py-10" band="neutral">
        <div className="mx-auto max-w-[72ch] space-y-10">
          <section className="space-y-3">
            <h2 className={h2}>Why you forget solutions you understood</h2>
            <p className={p}>
              Memory fades fast at first, then slower. A problem you solved last week still looks
              familiar when you see it again. But looking familiar isn&apos;t the same as being able to
              do it. Nobody in an interview shows you the solution and asks if it rings a bell. You
              have to come up with it on a blank screen, with someone watching. Reading the editorial
              again just makes it look familiar again. Pulling the idea out of your own head is what
              makes it stick.
            </p>
            <p className={p}>
              And every time you manage to recall it, you forget it a little slower afterwards.
              That&apos;s why the gaps between reviews can keep getting longer, and why a problem
              you&apos;ve re-solved three or four times usually stays with you for months.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>How to revise DSA problems, step by step</h2>
            <ol className="list-inside list-decimal space-y-2.5 text-sm leading-relaxed text-ink-2 sm:text-[15px]">
              <li>
                <span className="font-semibold text-ink-1">Give yourself a time limit.</span> Roughly
                20 minutes for an easy, 40 for a medium, 60 for a hard. Still stuck after that? Look
                at a hint, and make a note that you needed it.
              </li>
              <li>
                <span className="font-semibold text-ink-1">Write down the idea.</span> A sentence
                or two on what makes the problem click. Not the code. Then jot down anything that went
                wrong.
              </li>
              <li>
                <span className="font-semibold text-ink-1">Be honest about how it went.</span> Did
                you solve it cold, need a hint, or not get there? That one answer decides when you see
                it again.
              </li>
              <li>
                <span className="font-semibold text-ink-1">Re-solve it when it&apos;s due.</span>{" "}
                Blank editor, no peeking at your old code. Read your notes after, not before.
              </li>
              <li>
                <span className="font-semibold text-ink-1">Let the gaps grow.</span> Every clean
                re-solve pushes the next one further out. If you miss, it comes back soon. That&apos;s
                fine. That&apos;s exactly when you need it.
              </li>
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>How often should you revise a DSA problem?</h2>
            <p className={p}>
              It depends on how the last attempt went. Roughly, it goes like this. A scheduler then
              fine-tunes the exact days for each problem based on how you&apos;ve done before.
            </p>
            <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-xs">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="border-b border-border bg-surface-subtle/60 type-label text-ink-2">
                  <tr>
                    <th scope="col" className="whitespace-nowrap p-3.5 font-semibold">Last attempt</th>
                    <th scope="col" className="whitespace-nowrap p-3.5 font-semibold">Next review</th>
                    <th scope="col" className="whitespace-nowrap p-3.5 font-semibold">If it goes well after that</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {SCHEDULE.map((row) => (
                    <tr key={row.outcome} className="transition-colors hover:bg-surface-hover/50">
                      <th scope="row" className="p-3.5 font-medium text-ink-1">{row.outcome}</th>
                      <td className="p-3.5 text-ink-2">{row.next}</td>
                      <td className="p-3.5 text-ink-2">{row.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="type-caption">These are rough numbers. Your real gaps depend on the problem, and on you.</p>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>What to write in your notes</h2>
            <p className={p}>
              You only need two notes per problem, short enough to read in under a minute. Here&apos;s
              what that looks like for LRU Cache (LeetCode 146):
            </p>
            <div className="overflow-hidden divide-y divide-border rounded-lg border border-border bg-surface text-sm shadow-xs">
              <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-6">
                <div className="type-label text-ink-3">Core idea</div>
                <div className="leading-relaxed text-ink-1">
                  Keep a doubly linked list in order of use, and a hash map that points to its nodes.
                  Lookup, move and delete are then all O(1).
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-6">
                <div className="type-label text-ink-3">Mistakes</div>
                <div className="leading-relaxed text-ink-1">
                  Forgot to remove the evicted key from the map. Didn&apos;t move the node to the front
                  on <code className="rounded-xs border border-border bg-surface-subtle px-1 py-0.5 font-mono text-[0.85em] text-ink-1">get</code>.
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>Quick recall vs. full re-solve</h2>
            <p className={p}>
              Not every review needs code. If you&apos;ve already solved something cleanly a few times,
              a quick recall is enough. Read the title, say the approach out loud, then check it
              against your notes. That&apos;s a couple of minutes. Keep full re-solves (around 25
              minutes each) for the ones you struggled with, or haven&apos;t written out in a while.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>Where DSA sheets fit in</h2>
            <p className={p}>
              DSA sheets, and lists like NeetCode 150, Blind 75 and Grind 75, tell you{" "}
              <em>what to solve next</em>. Spaced repetition tells you <em>what to solve again</em>.
              You want both. Let the sheet pick new problems, and let the schedule bring the old ones
              back.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>One DSA log across every platform</h2>
            <p className={p}>
              Most people practise in a few places. LeetCode for interview problems, GeeksforGeeks
              for concepts, maybe a course or a sheet on the side. Keep all of it in one log, so
              there&apos;s one list of what to revise today instead of one per site.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className={h2}>Why a spreadsheet isn&apos;t enough</h2>
            <p className={p}>
              A spreadsheet is good at recording what you&apos;ve done. It can&apos;t tell you what
              you&apos;re about to forget. Working out due dates by hand for a few hundred problems gets
              old fast, and that&apos;s usually when the sheet gets abandoned. A scheduler does that
              part for you.
            </p>
          </section>
        </div>
      </SheetSection>

      <SheetSection innerClassName="py-10">
        <div className="mx-auto max-w-[72ch] space-y-4">
          <h2 className={h2}>Doing this with {SITE_NAME}</h2>
          <p className={p}>
            {SITE_NAME} is a DSA tracker built around exactly this. After you solve a problem, press{" "}
            <code className="font-mono text-xs text-ink-1">⌘K</code> and log your time, the core idea
            and your mistakes. It schedules every review with FSRS and gives you a daily queue, split
            into quick recalls and full re-solves. Already solved a lot? Upload your sheet as a CSV or
            Excel file, or import your history from a screenshot of your LeetCode progress page.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href="/auth/signin"
              className="pressable btn-primary inline-flex h-[34px] items-center justify-center rounded-sm px-4 text-sm font-medium"
            >
              Start tracking
            </Link>
            <Link href="/" className={`text-sm ${inlineLink}`}>
              See how it works
            </Link>
          </div>
        </div>
      </SheetSection>

      <SheetSection innerClassName="py-10" band="neutral" last>
        <div className="mx-auto max-w-[72ch] space-y-5">
          <h2 className={h2}>Frequently asked questions</h2>
          <FaqList items={FAQ} />
        </div>
      </SheetSection>
    </article>
  );
}
