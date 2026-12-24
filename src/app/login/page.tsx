"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell } from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const { settings, updateSettings } = useGymStore();

  const [role, setRole] = useState<"owner" | "front_desk">(settings.role);
  const [email, setEmail] = useState(
    settings.role === "owner" ? "owner@zeusfitness.in" : "desk@zeusfitness.in"
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSelect = (nextRole: "owner" | "front_desk") => {
    setRole(nextRole);
    if (email === "owner@zeusfitness.in" || email === "desk@zeusfitness.in") {
      setEmail(
        nextRole === "owner" ? "owner@zeusfitness.in" : "desk@zeusfitness.in"
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    updateSettings({ role });
    router.push("/");
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-6 min-[901px]:py-8">
      <section className="grid w-full max-w-[352px] grid-cols-1 overflow-hidden rounded-[28px] ms-glass-shell min-[901px]:max-w-[1120px] min-[901px]:min-h-[680px] min-[901px]:grid-cols-2 min-[901px]:rounded-[44px]">
        {/* Left Auth Panel */}
        <div className="flex flex-col justify-between gap-5 px-6 py-6 min-[901px]:gap-8 min-[901px]:px-14 min-[901px]:pt-9 min-[901px]:pb-12">
          {/* Desktop-only topbar (mobile uses the top banner + floating theme toggle to avoid duplicate branding) */}
          <div className="hidden items-center justify-between min-[901px]:flex">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]">
                <Dumbbell className="h-5 w-5" />
              </div>
              <span className="font-display text-[1.35rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                Zeus Fitness
              </span>
            </Link>

            <ThemeToggle variant="ghost" />
          </div>

          <div className="mx-auto my-auto w-full max-w-[410px] min-[901px]:max-w-[460px]">
            <header className="mb-5 min-[901px]:mb-8">
              <h1 className="font-display text-[1.65rem] font-bold leading-[1.1] tracking-[-0.04em] text-[var(--color-text-primary)] min-[901px]:text-[clamp(2.3rem,4.2vw,3.3rem)] min-[901px]:leading-[1.03]">
                Welcome back
              </h1>
              <p className="mt-2 text-sm leading-[1.5] text-[var(--color-text-secondary)] min-[901px]:mt-3 min-[901px]:text-base min-[901px]:leading-[1.55]">
                Sign in to manage members, renewals, and reports.
              </p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4 min-[901px]:space-y-5">
              {/* Slim inline role switch without redundant label */}
              <div
                role="group"
                aria-label="Portal role"
                className="grid grid-cols-2 gap-1 rounded-full border border-[var(--color-border)]/80 bg-[var(--field-bg)] p-1"
              >
                {(
                  [
                    { id: "owner", label: "Owner" },
                    { id: "front_desk", label: "Front Desk" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleRoleSelect(opt.id)}
                    className={`rounded-full py-1.5 text-xs font-semibold transition min-[901px]:py-2 ${
                      role === opt.id
                        ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-[0.84rem] font-semibold text-[var(--color-text-primary)] min-[901px]:text-[0.9rem]"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="ms-field min-h-[46px] w-full px-4 py-2.5 text-[15px] font-normal min-[901px]:min-h-[54px] min-[901px]:px-[18px] min-[901px]:py-3 min-[901px]:text-base"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-[0.84rem] font-semibold text-[var(--color-text-primary)] min-[901px]:text-[0.9rem]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="ms-field min-h-[46px] w-full py-2.5 pr-16 pl-4 text-[15px] font-normal min-[901px]:min-h-[54px] min-[901px]:py-3 min-[901px]:pl-[18px] min-[901px]:text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-4 -translate-y-1/2 text-xs font-semibold text-[var(--color-accent)] transition hover:opacity-80"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="ms-btn-primary mt-1 flex min-h-[48px] w-full items-center justify-center px-6 py-2.5 text-[0.98rem] font-semibold leading-[1.2] disabled:opacity-60 min-[901px]:min-h-[56px] min-[901px]:px-[30px] min-[901px]:py-3 min-[901px]:text-[1.05rem]"
              >
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="mt-5 border-t border-[var(--color-border)]/80 pt-4 text-[13px] text-[var(--color-text-secondary)] min-[901px]:mt-6 min-[901px]:text-[0.875rem]">
              Need webhook or fee setup?{" "}
              <Link
                href="/settings"
                className="font-semibold text-[var(--color-accent)] hover:underline"
              >
                Open Settings
              </Link>
            </div>
          </div>

          <div className="hidden min-[901px]:block text-xs text-[var(--color-text-secondary)]">
            Local-first desk mode • Instant WhatsApp &amp; n8n automation
          </div>
        </div>

        {/* Right Fluted-Glass Visual Panel (verbatim MedSync geometry) */}
        <div className="ms-auth-visual order-first min-[901px]:order-none min-[901px]:min-h-full">
          {/* Mobile-only floating ThemeToggle inside top banner */}
          <div className="absolute top-3.5 right-3.5 z-20 min-[901px]:hidden">
            <ThemeToggle variant="banner" />
          </div>

          {/* Semicircle Slate-Teal Orb */}
          <div aria-hidden="true" className="ms-auth-visual__orb" />

          {/* Three Vertical Frosted Fluted-Glass Strips */}
          <div
            aria-hidden="true"
            className="ms-auth-visual__strip ms-auth-visual__strip--1 hidden min-[901px]:block"
          />
          <div
            aria-hidden="true"
            className="ms-auth-visual__strip ms-auth-visual__strip--2 hidden min-[901px]:block"
          />
          <div
            aria-hidden="true"
            className="ms-auth-visual__strip ms-auth-visual__strip--3 hidden min-[901px]:block"
          />

          {/* Centered Uppercase Wordmark */}
          <div
            aria-hidden="true"
            className="ms-auth-visual__name z-10 font-display text-[1.2rem] min-[901px]:text-[clamp(2.1rem,3.7vw,3.5rem)]"
          >
            ZEUS FITNESS
          </div>
        </div>
      </section>
    </main>
  );
}
