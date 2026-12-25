"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  CreditCard,
  Dumbbell,
  Home,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Home, ownerOnly: false },
  { href: "/check-in", label: "Check-In", icon: QrCode, ownerOnly: false },
  { href: "/members", label: "Members", icon: Users, ownerOnly: false },
  { href: "/register", label: "New Member", icon: UserPlus, ownerOnly: false },
  { href: "/payments", label: "Payments", icon: CreditCard, ownerOnly: false },
  { href: "/admin", label: "Admin", icon: ShieldCheck, ownerOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, ownerOnly: true },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    settings,
    sessionEmail,
    syncing,
    syncError,
    setAuthSession,
    refreshLiveMembers,
    clearSyncError,
  } = useGymStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => !item.ownerOnly || settings.role === "owner"
      ),
    [settings.role]
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAuthSession({ email: null });
    } finally {
      setSigningOut(false);
      router.push("/login");
      router.refresh();
    }
  };

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return <div className="relative z-10 min-h-screen">{children}</div>;
  }

  return (
    <div className="relative z-10 min-h-screen text-[var(--color-text-primary)] min-[901px]:flex">
      {/* Mobile Fixed Top Header (<901px, MedSync .ms-mobile-header) */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-[var(--glass-border)] bg-[var(--glass-strong)] px-4 backdrop-blur-xl min-[901px]:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--color-accent-strong)] text-[var(--on-strong)]">
            <Dumbbell className="h-[18px] w-[18px]" />
          </div>
          <span className="font-display text-[1.2rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
            {settings.gymProfile?.name || "Zeus Fitness"}
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <ThemeToggle variant="ghost" />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="flex h-11 w-11 items-center justify-center rounded-[14px] text-[var(--color-text-primary)] transition hover:bg-[var(--color-elevated)] active:scale-95"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-[#0f1722]/45 backdrop-blur-xs min-[901px]:hidden"
        />
      )}

      {/* Sidebar (Sticky Glass Rail on Desktop >=901px, Slide-Over Drawer on Mobile) */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-[60] flex w-[276px] shrink-0 flex-col border-r border-[var(--glass-border)] bg-[var(--glass-strong)] px-4 py-6 backdrop-blur-xl transition-transform duration-200 ease-out min-[901px]:sticky min-[901px]:top-4 min-[901px]:my-4 min-[901px]:ml-4 min-[901px]:h-[calc(100vh-32px)] min-[901px]:translate-x-0 min-[901px]:rounded-[32px] min-[901px]:border min-[901px]:shadow-[var(--shadow-lg)] min-[901px]:transition-none ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border)]/70 px-2 pb-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--color-accent-strong)] text-[var(--on-strong)]">
              <Dumbbell className="h-[18px] w-[18px]" />
            </div>
            <div>
              <div className="font-display text-[1.2rem] font-bold tracking-[-0.02em] leading-none text-[var(--color-text-primary)]">
                {settings.gymProfile?.name || "Zeus Fitness"}
              </div>
              <div className="mt-1 text-xs font-medium text-[var(--color-text-secondary)]">
                {settings.role === "owner" ? "Owner Workspace" : "Front Desk"}
              </div>
            </div>
          </Link>

          <div className="hidden min-[901px]:block">
            <ThemeToggle variant="ghost" />
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] min-[901px]:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1" aria-label="Sidebar Navigation">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[50px] items-center gap-3 rounded-full px-5 py-2.5 text-[15px] font-semibold transition ${
                  active
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--glass-bg)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)]/70 pt-4">
          <Link
            href="/login"
            className="min-w-0 flex-1 rounded-[14px] px-2.5 py-2 text-xs transition hover:bg-[var(--glass-bg)]"
          >
            <div className="truncate font-semibold text-[var(--color-text-primary)]">
              {settings.role === "owner" ? "Owner View" : "Front Desk"}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-[var(--color-text-secondary)]">
              {sessionEmail ||
                (settings.mode === "live" ? "n8n Live Sync" : "Local Desk Mode")}
            </div>
          </Link>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition hover:bg-[var(--color-elevated)] hover:text-[var(--color-error)] active:scale-95 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area (MedSync .ms-main + .ms-main__inner) */}
      <main className="w-full flex-1 px-4 pt-24 pb-12 min-[901px]:px-10 min-[901px]:py-10">
        <div className="mx-auto w-full max-w-[1120px]">
          {settings.mode === "live" && syncError && (
            <div
              role="alert"
              className="ms-card mb-6 flex flex-wrap items-center justify-between gap-3 border-[var(--color-error)]/40 bg-[#C0392B]/10 px-5 py-3.5 text-xs"
            >
              <div className="flex items-center gap-2.5 font-semibold text-[var(--color-error)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Live sync failed: {syncError}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void refreshLiveMembers().catch(() => undefined)}
                  className="ms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-semibold"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`}
                  />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={clearSyncError}
                  aria-label="Dismiss sync error"
                  className="rounded-full p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {children}
        </div>
      </main>
    </div>
  );
}
