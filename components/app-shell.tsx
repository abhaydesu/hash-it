"use client";
import React from "react";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isMarketingPath, showsFooter } from "@/lib/site";
import { Navbar, SidebarNav } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MonthlyMockProvider } from "@/components/monthly-mock-provider";
import s from "./marketing.module.css";

/**
 * App routes sit in one railed column: 1040px, or 1360px on /problems for the dense grid. Marketing pages run
 * the full window and draw their own rails, so their hairlines and coloured sections reach both edges.
 */
export function AppShell({
  children,
  user,
  userMenu,
  contestReminder,
  streak,
  sidebarNav,
}: {
  children: ReactNode;
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  } | null;
  userMenu?: ReactNode;
  contestReminder?: ReactNode;
  streak?: ReactNode;
  /** Server-rendered sub-nav; falls back to the plain nav when omitted. */
  sidebarNav?: ReactNode;
}) {
  const pathname = usePathname();
  const marketing = isMarketingPath(pathname);
  const wide = pathname.startsWith("/problems");

  return (
    <MonthlyMockProvider>
      <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-canvas">
        <div
          className={cn(
            "relative z-20 mx-auto flex w-full flex-1 flex-col",
            marketing
              ? s.site
              : "border-x border-border-rail bg-canvas transition-[max-width] duration-modal ease-in-out-strong",
            !marketing && (wide ? "max-w-[1360px]" : "max-w-[1040px]")
          )}
        >
          <Navbar user={user} userMenu={userMenu} contestReminder={contestReminder} streak={streak} />
          {sidebarNav ?? <SidebarNav />}
          <main className="w-full flex-1">{children}</main>
          {showsFooter(pathname) && <Footer />}
        </div>
      </div>
    </MonthlyMockProvider>
  );
}
