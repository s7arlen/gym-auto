"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Server,
  Sliders,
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
        ? "Server .env.local N8N_WEBHOOK_BASE_URL is configured."
        : "N8N_WEBHOOK_BASE_URL is not set on server yet (using Demo Mode)."
    );
  };

  return (
    <div className="space-y-5 px-4 pt-4 lg:px-6 lg:pt-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1E3A8A] dark:bg-blue-500/20 dark:text-sky-300">
          <Sliders className="h-3 w-3" />
          App & n8n Config
        </span>
        <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
          Zeus Fitness Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage theme, reminder cadence, default plan fees, and n8n webhook mode.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <SunMoon className="h-4 w-4 text-[#2563EB]" />
            Appearance & Operator Role
          </h2>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Color Theme
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Light mode default with dark mode option
              </div>
            </div>
            <ThemeToggle />
          </div>

          <div className="mt-3">
            <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              Active Workspace Role
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "owner", label: "Owner (Full Report)" },
                  { id: "front_desk", label: "Front Desk" },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => updateSettings({ role: r.id })}
                  className={`rounded-full px-3 py-2.5 text-xs font-bold transition ${
                    settings.role === r.id
                      ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                      : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Reminder Window & Default Plan Fees
          </h2>

          <div className="mt-4">
            <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              Expiry Reminder Window
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { days: 3, label: "3 Days (PDF Default)" },
                { days: 7, label: "7 Days (Extended)" },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => updateSettings({ reminderWindowDays: opt.days })}
                  className={`rounded-full px-3 py-2.5 text-xs font-bold transition ${
                    settings.reminderWindowDays === opt.days
                      ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                      : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {PLANS.map((plan) => (
              <div key={plan}>
                <label className="mb-1 block text-[11px] font-bold text-slate-500 dark:text-slate-400">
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
                  className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Webhook className="h-4 w-4 text-[#2563EB]" />
                Data Mode & n8n BFF Proxy (Phase 2)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Demo Mode stores test members in localStorage. Live Mode proxies
                through Next.js <code className="font-mono">/api/gym/*</code> to{" "}
                <code className="font-mono">N8N_WEBHOOK_BASE_URL</code>.
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                n8nServerConfigured
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Server className="h-3.5 w-3.5" />
              {n8nServerConfigured
                ? "Server Env Configured"
                : "Server Env Not Set"}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
            {(
              [
                { id: "demo", label: "Demo Mode (Local)" },
                { id: "live", label: "Live n8n Mode" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  updateSettings({ mode: m.id });
                  showNotice(
                    m.id === "demo"
                      ? "Switched to Interactive Demo Mode."
                      : "Switched to Live n8n Mode."
                  );
                }}
                className={`rounded-full px-4 py-2.5 text-xs font-bold transition ${
                  settings.mode === m.id
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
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
                <label className="mb-1 block text-[11px] font-bold text-slate-500 dark:text-slate-400">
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
                  className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 font-mono text-xs text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheckConnection}
              className="inline-flex items-center gap-2 rounded-full bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1D4ED8] active:scale-95 dark:bg-blue-600"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
              />
              Check Server Config
            </button>

            <button
              type="button"
              onClick={() => {
                resetDemoData();
                showNotice("Demo data reset to 8 fresh test members.");
              }}
              className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 active:scale-95 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
