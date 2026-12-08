"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PixelArrow } from "@/components/ui/pixel-arrow";
import { ForgettingWordmark } from "@/components/forgetting-wordmark";
import { SheetSection } from "@/components/ui/sheet-section";
import { GUIDE_PATH } from "@/lib/site";

const FOOTER_COLUMNS: Array<{ title: string; links: Array<{ label: string; href: string; external?: boolean }> }> = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Why it works", href: "/#retention" },
      { label: "Routine", href: "/#rhythms" },
      { label: "Import", href: "/#import" },
    ],
  },
  {
    title: "App",
    links: [
      { label: "Today", href: "/today" },
      { label: "Problems", href: "/problems" },
      { label: "Practice", href: "/practice" },
      { label: "Stats", href: "/stats" },
    ],
  },
  {
    title: "Learn",
    links: [{ label: "Spaced repetition guide", href: GUIDE_PATH }],
  },
  {
    title: "Built by",
    links: [{ label: "@abhaydesu", href: "https://abhaydesu.me", external: true }],
  },
];

export function Footer() {
  const pathname = usePathname();
  // The landing page and the guide share one footer, so the marketing site reads as one place.
  const isMarketing = pathname === "/" || pathname.startsWith("/guides");

  if (isMarketing) {
    return (
      <footer className="relative overflow-hidden border-t border-border">
        <div className="px-5 pt-20 sm:px-12 sm:pt-24">
          {/* Closing call to action: one wide panel of a painted dusk sea (the plain counterpart to the hero's busy meadow), the line
              bottom-left and a single square arrow bottom-right. */}
          <Link
            href="/auth/signin"
            aria-label="Start free"
            data-reveal="scale"
            className="group scene flex min-h-[300px] items-end justify-between gap-6 p-7 sm:min-h-[340px] sm:p-12"
          >
            {/* Painted dusk sea. Light: a square version on phones, the wide one from sm up. Dark: the night re-light. */}
            <Image
              src="/cta-sea-mobile.webp"
              alt=""
              fill
              sizes="100vw"
              className="-z-10 object-cover object-bottom transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:hidden dark:hidden"
            />
            <Image
              src="/cta-sea-light.webp"
              alt=""
              fill
              sizes="(min-width: 1248px) 1152px, 100vw"
              className="-z-10 hidden object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:block dark:hidden"
            />
            <Image
              src="/cta-sea-dark.webp"
              alt=""
              fill
              sizes="(min-width: 1248px) 1152px, 100vw"
              className="-z-10 hidden object-cover object-[70%_50%] transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 dark:block"
            />
            <div>
              <h2 className="max-w-[22ch] text-balance text-[clamp(1.9rem,4vw,3rem)] font-medium leading-[1.06] tracking-[-0.035em] text-white">
                Solve it once. <em className="accent !text-[#ffdcc8] dark:!text-[#b9bff0]">Remember it in the interview.</em>
              </h2>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-white text-[#090b0c] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_8px_20px_-6px_rgba(9,11,12,0.38)] ring-1 ring-white/25 transition-[transform,background-color] duration-press ease-out group-hover:bg-[#f2f3fa] group-active:scale-[0.97] motion-reduce:transition-colors motion-reduce:group-active:scale-100 sm:h-14 sm:w-14">
              <PixelArrow className="h-[18px] w-[18px] transition-transform duration-press ease-out group-hover:translate-x-[2.5px] motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 sm:h-5 sm:w-5" />
            </span>
          </Link>

          <nav aria-label="Footer" data-reveal-stagger className="mt-24 grid grid-cols-2 gap-10 text-[13.5px] sm:mt-32 sm:grid-cols-4">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="space-y-3.5">
                <div className="text-ink-3">{col.title}</div>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        target={link.external ? "_blank" : undefined}
                        className="group inline-flex items-center gap-1 text-ink-1 transition-[color,opacity] duration-press ease-out hover:text-brand-ink active:opacity-75"
                      >
                        {link.label}
                        {link.external && (
                          <ArrowUpRight className="h-3 w-3 text-ink-3 transition-transform duration-press ease-out group-hover:-translate-y-[1.5px] group-hover:translate-x-[1.5px] motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0" />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* The wordmark forgets: pointing at it re-inks it, and each review makes it fade more slowly. */}
        <div className="relative mt-20 px-3 sm:mt-28 sm:px-8">
          <ForgettingWordmark text="hash-it" className="aspect-[4.4/1] w-full cursor-crosshair" />
        </div>
      </footer>
    );
  }

  return (
    <SheetSection last className="border-t border-border">
      <div className="flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-ink-2">
        <Link href="/" className="flex items-center gap-2 font-medium text-foreground hover:text-brand-ink">
          <span>hash-it</span>
        </Link>
        <nav className="flex items-center gap-1.5">
          <Link href={GUIDE_PATH} className="mr-3 transition-colors hover:text-foreground">
            Spaced repetition guide
          </Link>
          <span>Built by</span>
          <Link target="_blank" href="https://abhaydesu.me" className="font-medium text-foreground hover:text-brand-ink">
            @abhaydesu
          </Link>
        </nav>
      </div>
    </SheetSection>
  );
}
