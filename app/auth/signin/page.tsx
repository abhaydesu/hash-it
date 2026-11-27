import React from "react";
import { DEV_USER, signIn } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";
import { GUIDE_PATH } from "@/lib/site";
import { isSafeCallbackPath } from "@/lib/safe";
import { DitherScene } from "@/components/dither-scene";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: true },
};

const QUEUE = [
  {
    title: "#146 · LRU Cache",
    pattern: "Hash map + doubly linked list",
    mode: "Quick recall",
  },
  {
    title: "#3 · Longest Substring",
    pattern: "Sliding window",
    mode: "Quick recall",
  },
  { title: "#200 · Number of Islands", pattern: "Grid DFS", mode: "Re-solve" },
];

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const redirectTarget =
    callbackUrl && isSafeCallbackPath(callbackUrl) ? callbackUrl : "/today";
  const hasGoogleAuth = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
  );
  const isProduction = process.env.NODE_ENV === "production";

  return (
    // Below the navbar, one card fills the screen: the form first (on phones it leads, so the button is
    // in reach without scrolling) and the dawn scene beside it from md up.
    <div className="flex min-h-[calc(100dvh-3.5rem)] w-full justify-center bg-canvas p-3 font-sans text-ink-1 sm:items-center sm:p-6">
      <div className="flex w-full max-w-[1040px] flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-sheet md:grid md:min-h-[600px] md:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col px-6 pb-6 pt-6 sm:px-10 sm:pt-8">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-1.5 text-[13px] text-ink-3 transition-colors duration-press hover:text-ink-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>

          <div className="mt-8 flex flex-1 flex-col justify-center md:mt-0 md:py-10">
            <Logo className="h-8 w-8 text-ink-1" />
            <h1 className="mt-6 text-balance text-[clamp(2rem,4.2vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.035em] text-ink-1">
              Your queue is <em className="accent">waiting.</em>
            </h1>
            <p className="mt-3 max-w-[36ch] text-[15px] leading-[1.6] text-ink-2">
              {hasGoogleAuth
                ? "Sign in with Google. Your problems and review schedule sync across devices."
                : `Development mode. Sign in as the ${DEV_USER.name} test user.`}
            </p>

            <div className="mt-8 space-y-3">
              {isProduction && !hasGoogleAuth ? (
                <div className="space-y-2 rounded-md border border-danger-border bg-danger-tint p-3.5">
                  <p className="text-xs font-semibold text-danger">
                    Authentication not configured
                  </p>
                  <p className="text-[11px] leading-relaxed text-danger/90">
                    Google OAuth credentials (
                    <code className="font-mono">AUTH_GOOGLE_ID</code> and{" "}
                    <code className="font-mono">AUTH_GOOGLE_SECRET</code>) are
                    missing.
                  </p>
                </div>
              ) : (
                <>
                  {hasGoogleAuth && (
                    <form
                      action={async () => {
                        "use server";
                        await signIn("google", { redirectTo: redirectTarget });
                      }}
                    >
                      <button
                        type="submit"
                        className="pressable btn-primary inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md px-4 text-[15px] font-medium"
                      >
                        <svg
                          className="h-[18px] w-[18px]"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fill="currentColor"
                            d="M21.6 12.23c0-.74-.07-1.45-.19-2.13H12v4.03h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.42z"
                          />
                          <path
                            fill="currentColor"
                            opacity="0.85"
                            d="M12 22c2.7 0 4.96-.9 6.61-2.43l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.09v2.59A10 10 0 0 0 12 22z"
                          />
                          <path
                            fill="currentColor"
                            opacity="0.7"
                            d="M6.41 13.91A6 6 0 0 1 6.09 12c0-.66.11-1.31.3-1.91V7.5H3.09A10 10 0 0 0 2 12c0 1.61.39 3.14 1.09 4.5l3.32-2.59z"
                          />
                          <path
                            fill="currentColor"
                            opacity="0.9"
                            d="M12 5.98c1.47 0 2.79.5 3.82 1.5l2.86-2.86C16.95 2.99 14.7 2 12 2A10 10 0 0 0 3.09 7.5l3.32 2.59C7.2 7.73 9.4 5.98 12 5.98z"
                          />
                        </svg>
                        Continue with Google
                      </button>
                    </form>
                  )}

                  {!isProduction && (
                    <form
                      action={async () => {
                        "use server";
                        await signIn("credentials", {
                          redirectTo: redirectTarget,
                        });
                      }}
                    >
                      <button
                        type="submit"
                        className={`pressable inline-flex h-12 w-full items-center justify-center gap-2 rounded-md px-4 text-[15px] font-medium ${hasGoogleAuth ? "btn-secondary" : "btn-primary"}`}
                      >
                        Continue as {DEV_USER.name}
                        <span
                          className={`text-[11px] font-medium ${hasGoogleAuth ? "text-ink-3" : "opacity-70"}`}
                        >
                          dev
                        </span>
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-4 text-[12.5px] text-ink-3">
            <span>Spaced repetition for DSA</span>
            <Link
              href={GUIDE_PATH}
              className="transition-colors duration-press hover:text-ink-1"
            >
              Read the guide
            </Link>
          </div>
        </div>

        {/* The scene, with the queue the headline promises standing in it. A band under the form on phones
            (filling the rest of the screen), the right half from md up. */}
        <div className="scene m-2 flex min-h-[300px] flex-1 md:m-3">
          <DitherScene
            scene="dawn"
            className="absolute inset-0 -z-10 h-full w-full"
          />
          <div className="absolute inset-x-5 top-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-border bg-surface shadow-sheet sm:inset-x-10 md:top-[46%]">
            <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-3.5">
              <span className="text-[14px] font-medium text-ink-1">Today</span>
              <span className="text-[11.5px] text-ink-3">
                3 due · about 6 min
              </span>
            </div>
            <ul className="divide-y divide-border">
              {QUEUE.map((item) => (
                <li
                  key={item.title}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-ink-1">
                      {item.title}
                    </div>
                    <div className="truncate text-[11px] text-ink-3">
                      {item.pattern}
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-sm border border-border bg-surface-subtle px-2 py-0.5 text-[10.5px] text-ink-2">
                    {item.mode}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
