"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CreditCard,
  Dumbbell,
  Home,
  LogIn,
  Plus,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buildDailyReport, getTodayIST } from "@/lib/membership";

const NAV_ITEMS = [
  { href: "/", label: "Home", desktopLabel: "Dashboard", icon: Home },
  { href: "/members", label: "Members", desktopLabel: "Members", icon: Users },
  { href: "/register", label: "Add", desktopLabel: "New Member", icon: UserPlus },
  { href: "/payments", label: "Pay", desktopLabel: "Payments", icon: CreditCard },
  { href: "/settings", label: "Settings", desktopLabel: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { members, settings } = useGymStore();

  const summary = useMemo(
    () => buildDailyReport(members, getTodayIST(), settings.reminderWindowDays),
    [members, settings.reminderWindowDays]
  );

  const urgentCount = summary.expiringSoonCount + summary.pendingCount;

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return <div className="relative z-10 min-h-screen">{children}</div>;
  }

  return (
    <div className="relative z-10 min-h-screen text-[var(--color-text-primary)] lg:flex">
      {/* Desktop Floating Frosted Glass Sidebar (>=1024px) */}
      <aside className="hidden lg:flex lg:w-[17rem] lg:flex-col lg:fixed lg:inset-y-4 lg:left-4 lg:z-30 rounded-[28px] ms-glass-strong">
        <div className="flex items-center justify-between px-5 pt-6 pb-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-[17px] font-bold tracking-[-0.02em] leading-none text-[var(--color-text-primary)]">
                Zeus Fitness
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
                Member Portal
              </div>
            </div>
          </Link>
          <ThemeToggle variant="ghost" />
        </div>

        <nav className="flex-1 space-y-1.5 px-3.5 py-3" aria-label="Sidebar Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.desktopLabel}
                </span>
                {item.href === "/members" && summary.expiringSoonCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-current"
                        : "bg-[var(--color-elevated)] text-[var(--color-text-primary)]"
                    }`}
                  >
                    {summary.expiringSoonCount}
                  </span>
                )}
                {item.href === "/payments" && summary.pendingCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-current"
                        : "bg-[#C0392B]/15 text-[#C0392B] dark:text-[#f28b82]"
                    }`}
                  >
                    {summary.pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--color-border)]/60 p-4 space-y-2.5">
          <Link
            href="/login"
            className="flex items-center justify-between rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] px-3.5 py-2.5 text-xs transition hover:border-[var(--color-accent)]"
          >
            <div>
              <div className="font-semibold text-[var(--color-text-primary)]">
                {settings.role === "owner" ? "Owner View" : "Front Desk"}
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    settings.mode === "live"
                      ? "bg-[var(--color-success)]"
                      : "bg-[var(--color-accent)]"
                  }`}
                />
                {summary.activeCount} active
              </div>
            </div>
            <LogIn className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
          </Link>

          <Link
            href="/register"
            className="ms-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            New Member
          </Link>
        </div>
      </aside>

      {/* Mobile Top Sticky Frosted Glass Bar (<1024px) */}
      <header className="sticky top-0 z-40 ms-glass-strong rounded-b-[24px] lg:hidden pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="flex items-center justify-between px-4 pb-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--color-accent-strong)] text-[var(--on-strong)]">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-[16px] font-bold tracking-[-0.02em] leading-none text-[var(--color-text-primary)]">
                Zeus Fitness
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
                {summary.activeCount} active members
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="headerIcon" />
            <Link
              href="/login"
              aria-label="Portal login and role switch"
              className="ms-btn-secondary flex h-9 w-9 items-center justify-center active:scale-95"
            >
              <LogIn className="h-4 w-4 text-[var(--color-text-primary)]" />
            </Link>
            <Link
              href="/members?filter=expiring"
              aria-label="View expiring and pending alerts"
              className="ms-btn-secondary relative flex h-9 w-9 items-center justify-center active:scale-95"
            >
              <Bell className="h-4 w-4 text-[var(--color-text-primary)]" />
              {urgentCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[9px] font-bold text-[var(--color-on-accent)]">
                  {urgentCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-[19rem] pb-28 lg:pb-12">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>

      {/* Mobile Floating Pill Bottom Navigation Bar (<1024px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-3 bottom-3 z-40 flex h-[64px] items-center rounded-full ms-glass-strong px-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          const badge =
            item.href === "/members"
              ? summary.expiringSoonCount
              : item.href === "/payments"
              ? summary.pendingCount
              : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 transition active:scale-95"
            >
              <div
                className={`relative flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {badge > 0 && (
                  <span className="absolute -top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[9px] font-bold text-[var(--color-on-accent)]">
                    {badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-semibold tracking-tight ${
                  active
                    ? "text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
