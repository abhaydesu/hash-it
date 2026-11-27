"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas p-4 text-center font-sans text-ink-1 antialiased">
        <div className="flex flex-col items-center gap-2">
          <AlertCircle className="h-10 w-10 text-danger" />
          <h2 className="text-xl font-semibold tracking-tight">Critical Application Error</h2>
          <p className="max-w-md text-sm text-ink-2">
            A critical error occurred at the root level of the application.
          </p>
        </div>
        <button
          onClick={() => reset()}
          className="pressable btn-primary rounded-sm px-4 py-2 text-sm font-medium"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
