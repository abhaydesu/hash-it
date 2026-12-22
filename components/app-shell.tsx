"use client";
import React from "react";

import type { CSSProperties, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isMarketingPath, showsFooter } from "@/lib/site";
import { Navbar, SidebarNav } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MonthlyMockProvider } from "@/components/monthly-mock-provider";
import s from "./marketing.module.css";

/**
 * App routes sit between the same rails as the marketing site: 1200px, or 1360px on /problems for the dense grid.
 * Hairlines and tinted bands reach both edges of the window. Marketing pages draw their own rails.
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
      <div
        className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-canvas"
        style={{ "--rail": wide ? "1360px" : "1200px" } as CSSProperties}
      >
        <div className={cn("relative z-20 mx-auto flex w-full flex-1 flex-col", marketing && s.site)}>
          <Navbar user={user} userMenu={userMenu} contestReminder={contestReminder} streak={streak} />
          {sidebarNav ?? <SidebarNav />}
          <main
            className={cn(
              "w-full flex-1",
              !marketing && "app-column mx-auto transition-[max-width] duration-modal ease-in-out-strong",
              !marketing && (wide ? "max-w-[1360px]" : "max-w-[1200px]")
            )}
          >
            {children}
          </main>
          {showsFooter(pathname) && <Footer />}
        </div>
      </div>
    </MonthlyMockProvider>
  );
}
