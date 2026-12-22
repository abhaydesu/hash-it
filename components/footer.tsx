"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Words } from "@/components/landing/motion";
import { Wordmark } from "@/components/landing/wordmark";
import { SheetSection } from "@/components/ui/sheet-section";
import { GUIDE_PATH } from "@/lib/site";
import s from "./marketing.module.css";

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
      <footer className={s.footer}>
        <div className={s.rail}>
          <div className={s.close}>
            <h2><Words>Solve it once. Remember it in the interview.</Words></h2>
            <Link
              href="/auth/signin"
              className="pressable btn-ink group inline-flex h-12 shrink-0 items-center gap-2 rounded-lg pl-5 pr-4 text-[16px] font-medium"
            >
              Start free
              <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-press ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
          </div>
          <nav aria-label="Footer" className={s.links}>
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <b>{col.title}</b>
                {col.links.map((link) => (
                  <Link key={link.label} href={link.href} target={link.external ? "_blank" : undefined}>
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <Wordmark />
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
