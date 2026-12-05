"use client";
import React from "react";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Logs } from "lucide-react";
import { openLogProblem } from "@/lib/log-problem";
import { cn } from "@/lib/utils";
import { GUIDE_PATH, isMarketingPath } from "@/lib/site";
import { UserMenu } from "@/components/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { MonthlyMockNavControls } from "@/components/monthly-mock-nav";
import { useIsMac } from "@/lib/use-is-mac";
import { ShortcutKeycaps } from "@/components/ui/keycap-hint";

interface NavbarProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  } | null;
  userMenu?: ReactNode;
  /** Next LeetCode contest chip; shown only inside the app, not on marketing pages. */
  contestReminder?: ReactNode;
  /** Current practice streak chip; app pages only. */
  streak?: ReactNode;
}

const navItems = [
  { href: "/today", label: "Today" },
  { href: "/problems", label: "Problems" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/practice", label: "Practice" },
  { href: "/review/weekly", label: "Weekly review" },
  { href: "/review/monthly", label: "Monthly mock" },
  { href: "/stats", label: "Stats" },
  { href: "/settings", label: "Settings" },
];

export function SidebarNav({ showRoadmap = false }: { showRoadmap?: boolean }) {
  const pathname = usePathname();
  const items = showRoadmap ? navItems : navItems.filter((item) => item.href !== "/roadmap");
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  // The glass sits under the tab being navigated to, so it moves on click, not after the route resolves.
  const glassHref =
    pendingHref ??
    items.find((item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)))?.href ??
    null;

  const navRef = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLSpanElement>(null);

  const placePane = useCallback(() => {
    const nav = navRef.current;
    const pane = paneRef.current;
    if (!nav || !pane) return;
    const target = glassHref
      ? nav.querySelector<HTMLElement>(`[data-href="${CSS.escape(glassHref)}"]`)
      : null;
    if (!target) {
      pane.removeAttribute("data-visible");
      return;
    }
    pane.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
    pane.style.width = `${target.offsetWidth}px`;
    pane.style.height = `${target.offsetHeight}px`;
    pane.setAttribute("data-visible", "");
  }, [glassHref]);

  useLayoutEffect(() => {
    placePane();
  }, [placePane]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const ro = new ResizeObserver(() => placePane());
    ro.observe(nav);
    // Only animate moves after the first placement.
    const id = requestAnimationFrame(() => nav.setAttribute("data-ready", ""));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [placePane]);

  if (isMarketingPath(pathname)) {
    return null;
  }

  return (
    <div className="sticky top-14 z-30 border-b border-border bg-surface-elevated backdrop-blur-md">
      <div className="sheet-inner">
        <nav
          ref={navRef}
          aria-label="Workspace navigation"
          className="glass-tabs flex items-center gap-1 overflow-x-auto py-2 text-xs scrollbar-none md:overflow-x-visible"
        >
          <span ref={paneRef} aria-hidden className="glass-tabs-pane" />
          {items.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const hasGlass = glassHref === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                data-href={item.href}
                data-glass={hasGlass ? "" : undefined}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (!isActive) setPendingHref(item.href);
                }}
                className={cn(
                  "glass-tabs-item pressable whitespace-nowrap rounded-sm px-2.5 py-1 font-medium",
                  !hasGlass && "text-ink-2 hover:bg-surface-subtle hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

const marketingLinks = [
  { hash: "#how-it-works", label: "How it works" },
  { hash: "#retention", label: "Why it works" },
  { hash: "#rhythms", label: "Routine" },
  { hash: "#import", label: "Import" },
];

export function Navbar({ user, userMenu, contestReminder, streak }: NavbarProps) {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const isMarketingPage = isMarketingPath(pathname);
  const isMac = useIsMac();
  const [logPressed, setLogPressed] = useState(false);

  // One header for the whole site: same height, logo, surface and hairline in the app and on marketing pages.
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface-elevated backdrop-blur-md">
      <div className={isMarketingPage ? "px-5 sm:px-8" : "sheet-inner"}>
        <div className="flex h-14 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-6">
            <Link
              href="/"
              className="pressable flex shrink-0 items-center gap-2.5 rounded-xs py-1 text-foreground"
              aria-label="Hash-It home"
            >
              <Image src="/logo-2.svg" alt="" width={22} height={22} className="h-[22px] w-[22px] object-contain dark:hidden" />
              <Image src="/logo-1.svg" alt="" width={22} height={22} className="hidden h-[22px] w-[22px] object-contain dark:block" />
              <span className="text-[14px] font-semibold tracking-[-0.025em] text-foreground">Hash-It</span>
            </Link>

            {isMarketingPage && (
              <nav aria-label="Site" className="hidden items-center gap-0.5 whitespace-nowrap text-[13px] md:flex">
                {marketingLinks.map((link) => (
                  <Link
                    key={link.hash}
                    href={isLanding ? link.hash : `/${link.hash}`}
                    className="rounded-sm px-2.5 py-1 text-ink-2 transition-colors duration-press hover:bg-surface-subtle hover:text-ink-1"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href={GUIDE_PATH}
                  aria-current={pathname.startsWith(GUIDE_PATH) ? "page" : undefined}
                  className="rounded-sm px-2.5 py-1 text-ink-2 transition-colors duration-press hover:bg-surface-subtle hover:text-ink-1 aria-[current=page]:text-ink-1"
                >
                  Guide
                </Link>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isMarketingPage && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    openLogProblem();
                  }}
                  className="pressable btn-secondary flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 sm:hidden"
                  aria-label="Log problem"
                >
                  <Logs className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openLogProblem();
                  }}
                  onPointerDown={(e) => {
                    if (e.button === 0) setLogPressed(true);
                  }}
                  onPointerUp={() => setLogPressed(false)}
                  onPointerLeave={() => setLogPressed(false)}
                  aria-keyshortcuts={isMac === null ? undefined : isMac ? "Meta+K" : "Control+K"}
                  className="pressable btn-secondary hidden h-8 items-center justify-between gap-2.5 rounded-sm px-2.5 text-xs text-ink-2 hover:text-foreground sm:flex"
                >
                  <span className="font-medium text-foreground">Log problem</span>
                  <ShortcutKeycaps pressed={logPressed} />
                </button>
              </>
            )}

            {isMarketingPage && (
              <Link
                href="/today"
                className="pressable btn-ghost hidden h-8 items-center rounded-sm px-3 text-xs font-medium sm:inline-flex"
              >
                Dashboard
              </Link>
            )}

            {!isMarketingPage && <MonthlyMockNavControls />}

            {!isMarketingPage && streak}

            {!isMarketingPage && contestReminder}

            <ThemeToggle className="h-8 w-8 !rounded-sm" />

            {userMenu ??
              (user ? (
                <UserMenu user={user} />
              ) : (
                <Link
                  href="/auth/signin"
                  className="pressable btn-ink inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-sm px-3 text-xs font-medium"
                >
                  Sign in
                </Link>
              ))}
          </div>
        </div>
      </div>
    </header>
  );
}
