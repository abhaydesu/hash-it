import React from "react";
import Link from "next/link";
import { SheetSection } from "@/components/ui/sheet-section";
import { SpecCell, SpecGrid, FigureCaption } from "@/components/ui/spec-sheet";
import { isSafeCallbackPath } from "@/lib/safe";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Sign-in error", robots: { index: false, follow: true } };

type ErrorCopy = { title: string; detail: string; status: string };

const ERROR_COPY: Record<string, ErrorCopy> = {
  Configuration: {
    title: "Sign-in configuration error.",
    detail:
      "The server couldn't complete the OAuth handshake. This is on our end — try again in a moment.",
    status: "Server",
  },
  AccessDenied: {
    title: "Access denied.",
    detail: "The sign-in was cancelled, or the provider refused the request.",
    status: "Denied",
  },
  Verification: {
    title: "Verification link expired.",
    detail: "That sign-in link is no longer valid. Start over from the sign-in page.",
    status: "Expired",
  },
  OAuthAccountNotLinked: {
    title: "Account already exists.",
    detail:
      "This email is registered with a different sign-in method. Use the original provider to continue.",
    status: "Conflict",
  },
  AccountNotLinked: {
    title: "Account already exists.",
    detail:
      "This email is registered with a different sign-in method. Use the original provider to continue.",
    status: "Conflict",
  },
  OAuthCallbackError: {
    title: "OAuth callback failed.",
    detail: "The provider returned an unexpected response. Try signing in again.",
    status: "Callback",
  },
  OAuthSignInError: {
    title: "Could not start OAuth flow.",
    detail: "We couldn't hand off to the sign-in provider. Try again in a moment.",
    status: "Provider",
  },
  OAuthCreateAccount: {
    title: "Account creation failed.",
    detail: "We couldn't create your account from the OAuth profile. Try again shortly.",
    status: "Adapter",
  },
  Callback: {
    title: "Sign-in callback failed.",
    detail: "Something interrupted the sign-in handoff. Please retry.",
    status: "Callback",
  },
  CredentialsSignin: {
    title: "Invalid credentials.",
    detail: "The credentials submitted were not accepted. Check them and try again.",
    status: "Rejected",
  },
  SessionRequired: {
    title: "Sign-in required.",
    detail: "You need to be signed in to view that page.",
    status: "No session",
  },
  Default: {
    title: "Something went wrong.",
    detail: "We couldn't sign you in. Try again, and if it keeps happening, reach out.",
    status: "Halted",
  },
};

function resolveError(raw: string | undefined): { key: string; copy: ErrorCopy } {
  if (raw && Object.prototype.hasOwnProperty.call(ERROR_COPY, raw)) {
    return { key: raw, copy: ERROR_COPY[raw] };
  }
  return { key: raw?.slice(0, 40) || "Default", copy: ERROR_COPY.Default };
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const { error, callbackUrl } = await searchParams;
  const { key, copy } = resolveError(error);

  const safeCallback = callbackUrl && isSafeCallbackPath(callbackUrl) ? callbackUrl : null;
  const retryHref = safeCallback
    ? `/auth/signin?callbackUrl=${encodeURIComponent(safeCallback)}`
    : "/auth/signin";

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] w-full flex-col justify-center bg-canvas font-sans text-ink-1">
      <SheetSection flush last>
        <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-12 md:divide-x md:divide-y-0">
          <div className="flex flex-col justify-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:px-10 md:col-span-7">
            <div className="max-w-xl space-y-4">
              <h1 className="type-display">{copy.title}</h1>
              <p className="type-body">{copy.detail}</p>
            </div>

            <SpecGrid columns={3} className="max-w-lg">
              <SpecCell label="Code" value={key} subvalue="Error type" />
              <SpecCell label="Status" value={copy.status} subvalue="No session created" />
              <SpecCell label="Next" value="Retry" subvalue="Return to sign-in" />
            </SpecGrid>
          </div>

          <div className="relative flex flex-col justify-center bg-surface-subtle px-4 py-12 sm:px-6 sm:py-16 lg:px-8 md:col-span-5">
            <div className="mx-auto w-full max-w-sm overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
              <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
                <span className="type-label text-ink-2">Error panel</span>
                <span className="type-label text-brand-ink">{key}</span>
              </div>

              <div className="space-y-4 p-5 sm:p-6">
                <div className="space-y-1.5 rounded-md border border-danger-border bg-danger-tint p-3.5">
                  <p className="text-xs font-semibold text-danger">{copy.title}</p>
                  <p className="text-[11px] leading-relaxed text-danger/90">{copy.detail}</p>
                </div>

                <Link
                  href={retryHref}
                  className="pressable btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm px-4 text-sm font-medium"
                >
                  Back to sign-in
                </Link>

                <Link
                  href="/"
                  className="pressable btn-secondary inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm px-4 text-sm font-medium"
                >
                  Return home
                </Link>

                <p className="type-caption">
                  If this keeps happening, wait a minute and try again.
                </p>
              </div>
            </div>

            <FigureCaption
              fig={1}
              title="Sign-in error. Retry from the credential panel."
              className="text-center"
            />
          </div>
        </div>
      </SheetSection>
    </div>
  );
}
