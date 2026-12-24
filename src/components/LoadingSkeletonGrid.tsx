"use client";

export function LoadingSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div
      aria-label="Loading members"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="ms-card flex flex-col justify-between gap-5 p-6"
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="h-6 w-36 animate-pulse rounded-lg bg-[var(--color-elevated)]" />
              <div className="h-6 w-16 animate-pulse rounded-full bg-[var(--color-elevated)]" />
            </div>
            <div className="h-3.5 w-28 animate-pulse rounded-md bg-[var(--color-elevated)]" />
            <div className="flex gap-2 pt-2">
              <div className="h-6 w-24 animate-pulse rounded-full bg-[var(--color-elevated)]" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-[var(--color-elevated)]" />
            </div>
          </div>
          <div className="h-10 w-full animate-pulse rounded-full bg-[var(--color-elevated)]" />
        </div>
      ))}
    </div>
  );
}
