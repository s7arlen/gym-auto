import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="ms-card max-w-md p-8 text-center">
        <span className="ms-badge ms-badge--neutral">404</span>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--color-text-primary)]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          The page you&apos;re looking for doesn&apos;t exist or moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="ms-btn-primary px-6 py-2.5 text-xs font-semibold">
            Back to Overview
          </Link>
          <Link href="/members" className="ms-btn-secondary px-6 py-2.5 text-xs font-semibold">
            View Members
          </Link>
        </div>
      </div>
    </div>
  );
}
