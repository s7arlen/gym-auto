"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

export function ThemeToggle({
  variant = "pill",
}: {
  variant?: "pill" | "headerIcon" | "ghost" | "banner";
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  if (variant === "banner") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#191d23]/50 text-[#F4F2F3] backdrop-blur-md transition hover:bg-[#191d23]/70 active:scale-95"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    );
  }

  if (variant === "ghost") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] active:scale-95"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    );
  }

  if (variant === "headerIcon") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
        className="ms-btn-secondary flex h-9 w-9 items-center justify-center active:scale-95"
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-[var(--color-accent)]" />
        ) : (
          <Moon className="h-4 w-4 text-[var(--color-accent)]" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="ms-btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold active:scale-95"
    >
      {isDark ? (
        <>
          <Sun className="h-3.5 w-3.5 text-[var(--color-accent)]" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-[var(--color-accent)]" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
