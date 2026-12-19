"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CreditCard,
  Dumbbell,
  Home,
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

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100 lg:flex">
      {/* Desktop Fixed Left Sidebar (>=1024px) */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between px-5 pt-6 pb-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E3A8A] text-white shadow-sm dark:bg-blue-600">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-[17px] font-bold tracking-tight leading-none text-slate-900 dark:text-white">
                Zeus Fitness
              </div>
              <div className="mt-1 text-[9.5px] font-bold tracking-wider uppercase text-blue-700 dark:text-sky-400">
                Club Manager
              </div>
            </div>
          </Link>
          <ThemeToggle />
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-3" aria-label="Sidebar Navigation">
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
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#EFF6FF] text-[#1E3A8A] ring-1 ring-blue-200/80 dark:bg-blue-500/15 dark:text-sky-300 dark:ring-blue-500/30"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-[#2563EB] dark:text-sky-400" : ""
                    }`}
                  />
                  {item.desktopLabel}
                </span>
                {item.href === "/members" && summary.expiringSoonCount > 0 && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800 dark:bg-blue-500/20 dark:text-sky-300">
                    {summary.expiringSoonCount}
                  </span>
                )}
                {item.href === "/payments" && summary.pendingCount > 0 && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                    {summary.pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/80 p-4 dark:border-slate-800">
          <div className="mb-3 rounded-2xl border border-blue-100 bg-[#EFF6FF]/70 p-3 dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-500 dark:text-slate-400">Workspace</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  settings.mode === "live"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-sky-300"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {settings.mode === "live" ? "n8n Live" : "Demo Mode"}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
              <span>Role: {settings.role === "owner" ? "Owner" : "Front Desk"}</span>
              <span>{summary.activeCount} active</span>
            </div>
          </div>

          <Link
            href="/register"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4ED8] active:scale-[0.985]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Register Member
          </Link>
        </div>
      </aside>

      {/* Mobile Top Sticky Brand Bar (<1024px) — FarmConnect-style Royal Navy Header */}
      <header className="sticky top-0 z-40 overflow-hidden bg-gradient-to-r from-[#172554] via-[#1E3A8A] to-[#1D4ED8] text-white shadow-md lg:hidden pt-[max(env(safe-area-inset-top),0.75rem)]">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          preserveAspectRatio="none"
          viewBox="0 0 400 120"
        >
          <defs>
            <radialGradient id="zeusBlueGlow" cx="85%" cy="15%" r="65%">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="120" fill="url(#zeusBlueGlow)" />
          <path
            d="M-20 95 Q 90 45 190 85 T 420 55"
            fill="none"
            stroke="#93C5FD"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          <path
            d="M-10 112 Q 120 75 240 105 T 420 82"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.12"
            strokeWidth="1"
          />
        </svg>

        <div className="relative flex items-center justify-between px-4 pb-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-[16px] font-bold tracking-tight leading-none">
                Zeus Fitness
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold text-blue-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>{summary.activeCount} Active</span>
                <span className="text-blue-300">•</span>
                <span className="text-sky-200">
                  {settings.mode === "live" ? "n8n Live" : "Demo"}
                </span>
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="headerIcon" />
            <Link
              href="/members?filter=expiring"
              aria-label="View expiring and pending alerts"
              className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/25 active:scale-95"
            >
              <Bell className="h-4 w-4 text-white" />
              {urgentCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-400 px-1 text-[9px] font-bold text-slate-950">
                  {urgentCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-72 pb-24 lg:pb-12">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar (<1024px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[65px] items-center border-t border-slate-200/90 bg-white/95 px-1 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-[#0F172A]/95 lg:hidden"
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
                    ? "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-500/20 dark:text-sky-300"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {badge > 0 && (
                  <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[9px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-semibold tracking-tight ${
                  active
                    ? "text-[#1E3A8A] dark:text-sky-300"
                    : "text-slate-500 dark:text-slate-400"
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
