"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AppError({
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
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="ms-card max-w-md p-8 text-center">
        <span className="ms-badge ms-badge--danger">Error</span>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em] text-[var(--color-text-primary)]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          {error.message || "An unexpected error occurred while loading this page."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="ms-btn-primary px-6 py-2.5 text-xs font-semibold"
          >
            Try again
          </button>
          <Link href="/" className="ms-btn-secondary px-6 py-2.5 text-xs font-semibold">
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
