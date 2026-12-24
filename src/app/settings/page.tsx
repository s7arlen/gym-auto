"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  RefreshCw,
  RotateCcw,
  Server,
  SunMoon,
  Webhook,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { MembershipPlan } from "@/types/gym";

const PLANS: MembershipPlan[] = [
  "Monthly",
  "Quarterly",
  "Half-yearly",
  "Yearly",
];

export default function SettingsPage() {
  const {
    settings,
    n8nServerConfigured,
    updateSettings,
    resetDemoData,
    checkN8nHealth,
    refreshLiveMembers,
  } = useGymStore();

  const [notice, setNotice] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleCheckConnection = async () => {
    setChecking(true);
    const ok = await checkN8nHealth();
    if (ok && settings.mode === "live") {
      await refreshLiveMembers().catch(() => undefined);
    }
    setChecking(false);
    showNotice(
      ok
        ? "n8n server connection is configured."
        : "n8n server URL is not configured yet (using local storage)."
    );
  };

  if (settings.role !== "owner") {
    return (
      <div className="space-y-8">
        <header className="ms-page-header">
          <div>
            <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
              Settings
            </h1>
            <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
              Owner authorization is required to edit pricing and automation webhooks.
            </p>
          </div>
        </header>

        <section className="ms-card max-w-lg p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-accent)]">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[var(--color-text-primary)]">
            Owner access required
          </h2>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
            You are currently signed in with the Front Desk profile. Switch to
            Owner on the login page to manage settings.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="ms-btn-primary px-6 py-2.5 text-xs font-semibold">
              Sign in as Owner
            </Link>
            <Link href="/" className="ms-btn-secondary px-6 py-2.5 text-xs font-semibold">
              Back to Overview
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="ms-page-header">
        <div>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
            Settings
          </h1>
          <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
            Theme, plan pricing, reminder timing, and automation sync.
          </p>
        </div>
      </header>

      {notice && (
        <div className="ms-card flex items-center gap-2 border-[#2D8A56]/35 bg-[#2D8A56]/12 px-4 py-3 text-xs font-semibold text-[var(--color-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="ms-card p-6 sm:p-7">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
            <SunMoon className="h-4 w-4 text-[var(--color-accent)]" />
            Appearance &amp; Access View
          </h2>

          <div className="mt-4 flex items-center justify-between rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5">
            <div>
              <div className="text-xs font-semibold text-[var(--color-text-primary)]">
                Theme
              </div>
              <div className="text-[11px] text-[var(--color-text-secondary)]">
                Switch between light and dark mode
              </div>
            </div>
            <ThemeToggle />
          </div>

          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-[var(--color-text-secondary)]">
              Active View
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "owner", label: "Owner (With Summary)" },
                  { id: "front_desk", label: "Front Desk" },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => updateSettings({ role: r.id })}
                  className={`rounded-full px-3 py-2.5 text-xs font-semibold transition ${
                    settings.role === r.id
                      ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                      : "ms-btn-secondary"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="ms-card p-6 sm:p-7">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
            Reminders &amp; Plan Pricing
          </h2>

          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-[var(--color-text-secondary)]">
              Reminder Window
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { days: 3, label: "3 Days Before" },
                { days: 7, label: "7 Days Before" },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => updateSettings({ reminderWindowDays: opt.days })}
                  className={`rounded-full px-3 py-2.5 text-xs font-semibold transition ${
                    settings.reminderWindowDays === opt.days
                      ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                      : "ms-btn-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] px-3.5 py-3">
            <div>
              <div className="text-xs font-semibold text-[var(--color-text-primary)]">
                Remind Paid Members Only
              </div>
              <div className="text-[11px] text-[var(--color-text-secondary)]">
                Exclude Pending plans from the Remind Due queue
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.remindPaidOnly}
              onChange={(e) =>
                updateSettings({ remindPaidOnly: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
          </label>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {PLANS.map((plan) => (
              <div key={plan}>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {plan} (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={settings.defaultFees[plan]}
                  onChange={(e) =>
                    updateSettings({
                      defaultFees: {
                        ...settings.defaultFees,
                        [plan]: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="ms-field h-10 w-full px-3.5 text-xs font-semibold"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="ms-card p-6 sm:p-7 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                <Webhook className="h-4 w-4 text-[var(--color-accent)]" />
                Automation Sync (n8n)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                Use local sample data or connect to your n8n webhooks via{" "}
                <code className="font-mono">N8N_WEBHOOK_BASE_URL</code>.
              </p>
            </div>

            <span
              className={`ms-badge inline-flex items-center gap-1.5 ${
                n8nServerConfigured
                  ? "ms-badge--success"
                  : "ms-badge--neutral"
              }`}
            >
              <Server className="h-3.5 w-3.5" />
              {n8nServerConfigured ? "n8n Configured" : "Local Storage"}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
            {(
              [
                { id: "demo", label: "Local Sample Data" },
                { id: "live", label: "n8n Live Sync" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  updateSettings({ mode: m.id });
                  showNotice(
                    m.id === "demo"
                      ? "Switched to local sample data."
                      : "Switched to n8n live sync."
                  );
                }}
                className={`rounded-full px-4 py-2.5 text-xs font-semibold transition ${
                  settings.mode === m.id
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                    : "ms-btn-secondary"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                { key: "registerPath", label: "Register Webhook Path" },
                { key: "membersPath", label: "Members Fetch Path" },
                { key: "paymentPath", label: "Payment Update Path" },
                { key: "remindPath", label: "Reminder Trigger Path" },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {field.label}
                </label>
                <input
                  type="text"
                  value={settings.n8nEndpoints[field.key]}
                  onChange={(e) =>
                    updateSettings({
                      n8nEndpoints: {
                        ...settings.n8nEndpoints,
                        [field.key]: e.target.value,
                      },
                    })
                  }
                  className="ms-field h-10 w-full px-3.5 font-mono text-xs"
                />
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheckConnection}
              className="ms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
              />
              Check Connection
            </button>

            <button
              type="button"
              onClick={() => {
                resetDemoData();
                showNotice("Sample data reset.");
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#C0392B]/30 bg-[#C0392B]/12 px-5 py-2.5 text-xs font-semibold text-[var(--color-error)] transition hover:bg-[#C0392B]/20 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Sample Data
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
