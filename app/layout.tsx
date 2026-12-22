import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Host_Grotesk } from "next/font/google";
import "./globals.css";
import { AUTHOR, SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import { AppShell } from "@/components/app-shell";
import { KeyboardShortcutsModal } from "@/components/keyboard-shortcuts-modal";
import { CommandBar } from "@/components/command-bar";
import { ThemeProvider } from "@/components/theme-provider";
import { SessionUserMenu, SessionUserMenuFallback } from "@/components/session-user-menu";
import { ContestReminderSlot } from "@/components/contest-reminder-slot";
import { StreakSlot } from "@/components/streak-slot";
import { SidebarNav } from "@/components/navbar";
import { SidebarNavSlot } from "@/components/sidebar-nav-slot";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  adjustFontFallback: false,
});
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  adjustFontFallback: false,
});

// The brand's voice: all of the marketing site, and the app's titles and figures. App UI and body text stay in Geist.
const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-host",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  category: "education",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${hostGrotesk.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-foreground antialiased selection:bg-brand-tint selection:text-foreground">
        <ThemeProvider attribute={["data-theme", "class"]} defaultTheme="system" enableSystem disableTransitionOnChange>
          <AppShell
            contestReminder={
              <Suspense fallback={null}>
                <ContestReminderSlot />
              </Suspense>
            }
            streak={
              <Suspense fallback={null}>
                <StreakSlot />
              </Suspense>
            }
            sidebarNav={
              <Suspense fallback={<SidebarNav />}>
                <SidebarNavSlot />
              </Suspense>
            }
            userMenu={
              <Suspense fallback={<SessionUserMenuFallback />}>
                <SessionUserMenu />
              </Suspense>
            }
          >
            {children}
          </AppShell>
          <CommandBar />
          <KeyboardShortcutsModal />
        </ThemeProvider>
      </body>
    </html>
  );
}
