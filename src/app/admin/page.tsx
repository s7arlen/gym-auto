"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  type WorkspaceBackup,
  useGymStore,
} from "@/components/GymStoreProvider";
import { parseMembersCsv } from "@/lib/importCsv";
import {
  DEFAULT_WHATSAPP_TEMPLATE,
  PLAN_MONTHS,
  buildDailyReport,
  buildWhatsAppReminderMessage,
  getTodayIST,
} from "@/lib/membership";
import type {
  ActivityCategory,
  MembershipPlan,
  OperatorRole,
  PaymentMode,
  StaffMember,
} from "@/types/gym";

type AdminTab = "analytics" | "logs" | "profile" | "import";

const PLANS: MembershipPlan[] = [
  "Monthly",
  "Quarterly",
  "Half-yearly",
  "Yearly",
];
const MODES: PaymentMode[] = ["UPI", "Cash", "Razorpay"];
const TEMPLATE_TOKENS = [
  "{name}",
  "{gym_name}",
  "{plan}",
  "{member_id}",
  "{timing}",
  "{fee}",
] as const;

const SAMPLE_CSV = `name,phone,plan,fee,start_date,payment_status,whatsapp_opt_in
Rohan Deshmukh,9876543210,Monthly,1200,2026-12-20,Paid,yes
Priya Nair,9822334455,Quarterly,3000,2026-12-15,Pending,yes`;

export default function AdminPage() {
  const {
    members,
    payments,
    activityLogs,
    settings,
    hydrated,
    importMembers,
    updateSettings,
    restoreBackup,
    clearLogs,
  } = useGymStore();

  const [tab, setTab] = useState<AdminTab>("analytics");
  const [logFilter, setLogFilter] = useState<"all" | ActivityCategory>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Staff creation form
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<OperatorRole>("front_desk");

  // CSV Import state
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);

  const today = getTodayIST();
  const report = useMemo(
    () => buildDailyReport(members, today, settings.reminderWindowDays),
    [members, today, settings.reminderWindowDays]
  );

  const analytics = useMemo(() => {
    const modeTotals: Record<PaymentMode, { count: number; amount: number }> = {
      UPI: { count: 0, amount: 0 },
      Cash: { count: 0, amount: 0 },
      Razorpay: { count: 0, amount: 0 },
    };
    for (const p of payments) {
      if (modeTotals[p.mode]) {
        modeTotals[p.mode].count += 1;
        modeTotals[p.mode].amount += p.amount;
      }
    }
    const totalPaymentsSum = Math.max(
      1,
      Object.values(modeTotals).reduce((s, item) => s + item.amount, 0)
    );

    const planStats = PLANS.map((plan) => {
      const group = members.filter((m) => m.plan === plan);
      const revenue = group.reduce((s, m) => s + (m.fee || 0), 0);
      return {
        plan,
        months: PLAN_MONTHS[plan],
        count: group.length,
        revenue,
        sharePct:
          members.length > 0
            ? Math.round((group.length / members.length) * 100)
            : 0,
      };
    });

    const activeRate =
      report.total > 0
        ? Math.round((report.activeCount / report.total) * 100)
        : 0;
    const avgFee =
      members.length > 0
        ? Math.round(
            members.reduce((s, m) => s + (m.fee || 0), 0) / members.length
          )
        : 0;

    return { modeTotals, totalPaymentsSum, planStats, activeRate, avgFee };
  }, [members, payments, report.activeCount, report.total]);

  const filteredLogs = useMemo(() => {
    if (logFilter === "all") return activityLogs;
    return activityLogs.filter((l) => l.category === logFilter);
  }, [activityLogs, logFilter]);

  const csvPreview = useMemo(() => {
    if (!csvText.trim()) return null;
    return parseMembersCsv(csvText, settings.defaultFees, today);
  }, [csvText, settings.defaultFees, today]);

  const sampleMember = members[0] ?? {
    member_id: "GYM-101",
    name: "Aarav Kulkarni",
    phone: "919876543210",
    plan: "Monthly" as const,
    plan_months: 1,
    fee: 1200,
    start_date: today,
    expiry_date: today,
    payment_status: "Paid" as const,
    last_payment_date: today,
    last_reminder_date: "",
    last_payment_ref: "",
    whatsapp_opt_in: true,
  };

  const templatePreview = useMemo(
    () =>
      buildWhatsAppReminderMessage(sampleMember, today, {
        template: settings.whatsappTemplate,
        gymName: settings.gymProfile.name,
      }),
    [sampleMember, today, settings.whatsappTemplate, settings.gymProfile.name]
  );

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleDownloadBackup = () => {
    const payload: WorkspaceBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      members,
      payments,
      logs: activityLogs,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zeus-fitness-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Downloaded workspace backup JSON.");
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<WorkspaceBackup>;
      if (
        !Array.isArray(parsed.members) ||
        !Array.isArray(parsed.payments) ||
        !parsed.settings
      ) {
        throw new Error("Invalid Zeus Fitness backup JSON file.");
      }
      restoreBackup({
        version: 1,
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        members: parsed.members,
        payments: parsed.payments,
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        settings: parsed.settings,
      });
      showToast(`Restored ${parsed.members.length} members from backup.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not restore backup file."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    e.target.value = "";
  };

  const handleConfirmImport = async () => {
    if (!csvPreview || csvPreview.validMembers.length === 0) return;
    setImporting(true);
    try {
      const res = await importMembers(csvPreview.validMembers);
      setCsvText("");
      showToast(`Imported: ${res.added} added, ${res.updated} updated.`);
    } finally {
      setImporting(false);
    }
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const name = staffName.trim();
    const email = staffEmail.trim().toLowerCase();
    if (!name || !email.includes("@")) {
      setErrorMsg("Enter a valid staff name and email.");
      return;
    }
    const nextStaff: StaffMember = {
      id: `staff-${Date.now()}`,
      name,
      email,
      role: staffRole,
      active: true,
      canDeleteMembers: staffRole === "owner",
      canEditExpiry: staffRole === "owner",
    };
    updateSettings({
      staffAccounts: [...settings.staffAccounts, nextStaff],
    });
    setStaffName("");
    setStaffEmail("");
    showToast(`Added ${name} to staff roster.`);
  };

  const updateStaffItem = (id: string, patch: Partial<StaffMember>) => {
    updateSettings({
      staffAccounts: settings.staffAccounts.map((s) =>
        s.id === id ? { ...s, ...patch } : s
      ),
    });
  };

  const removeStaffItem = (id: string) => {
    updateSettings({
      staffAccounts: settings.staffAccounts.filter((s) => s.id !== id),
    });
  };

  if (settings.role !== "owner") {
    return (
      <div className="space-y-8">
        <header className="ms-page-header">
          <div>
            <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
              Admin
            </h1>
            <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
              Owner authorization is required to view revenue analytics and admin tools.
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
            Switch to the Owner profile on the login page to access the Admin Panel.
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

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "logs", label: "Activity Log", icon: Activity },
    { id: "profile", label: "Profile & Staff", icon: Building2 },
    { id: "import", label: "Import & Backup", icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-8">
      <header className="ms-page-header">
        <div>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
            Admin
          </h1>
          <p className="mt-2.5 max-w-[560px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
            Revenue analytics, audit history, gym branding, staff roster, and bulk imports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="ms-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Backup JSON
        </button>
      </header>

      {notice && (
        <div className="ms-card flex items-center gap-2 border-[#2D8A56]/35 bg-[#2D8A56]/12 px-4 py-3 text-xs font-semibold text-[var(--color-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="ms-card flex items-center gap-2 border-[var(--color-error)]/40 bg-[#C0392B]/12 px-4 py-3 text-xs font-semibold text-[var(--color-error)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Clean MedSync Tab Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition active:scale-95 ${
                active
                  ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]"
                  : "border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Analytics */}
      {tab === "analytics" && (
        <div className="space-y-6">
          <section className="ms-card grid grid-cols-2 divide-y divide-[var(--color-border)]/50 p-2 sm:p-3 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="p-4">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Total Collected
              </div>
              <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-success)] tabular-nums">
                {hydrated
                  ? `₹${report.collectedAmount.toLocaleString("en-IN")}`
                  : "—"}
              </div>
              <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
                From paid memberships
              </div>
            </div>

            <div className="border-l border-[var(--color-border)]/50 p-4 lg:border-l-0">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Pending Dues
              </div>
              <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-error)] tabular-nums">
                {hydrated
                  ? `₹${report.pendingAmount.toLocaleString("en-IN")}`
                  : "—"}
              </div>
              <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
                {report.pendingCount} unpaid members
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Active Retention
              </div>
              <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-text-primary)] tabular-nums">
                {hydrated ? `${analytics.activeRate}%` : "—"}
              </div>
              <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
                {report.activeCount} of {report.total} active
              </div>
            </div>

            <div className="border-l border-[var(--color-border)]/50 p-4 lg:border-l-0">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Avg Member Fee
              </div>
              <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-text-primary)] tabular-nums">
                {hydrated ? `₹${analytics.avgFee.toLocaleString("en-IN")}` : "—"}
              </div>
              <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
                Across {report.total} members
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="ms-card p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                Collection by Payment Mode
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                Based on {payments.length} recorded transactions
              </p>

              <div className="mt-5 space-y-4">
                {MODES.map((m) => {
                  const row = analytics.modeTotals[m];
                  const pct = Math.round(
                    (row.amount / analytics.totalPaymentsSum) * 100
                  );
                  return (
                    <div key={m} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[var(--color-text-primary)]">
                          {m} ({row.count})
                        </span>
                        <span className="tabular-nums text-[var(--color-text-secondary)]">
                          ₹{row.amount.toLocaleString("en-IN")} · {pct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--color-accent-strong)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="ms-card p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                Membership Plan Mix
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                Member distribution and plan value
              </p>

              <div className="mt-5 space-y-4">
                {analytics.planStats.map((item) => (
                  <div key={item.plan} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[var(--color-text-primary)]">
                        {item.plan} ({item.count})
                      </span>
                      <span className="tabular-nums text-[var(--color-text-secondary)]">
                        ₹{item.revenue.toLocaleString("en-IN")} · {item.sharePct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--color-accent)] transition-all"
                        style={{ width: `${item.sharePct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Activity & Reminder Log */}
      {tab === "logs" && (
        <section className="ms-card p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "payment", label: "Payments" },
                  { id: "reminder", label: "Reminders" },
                  { id: "member", label: "Members" },
                  { id: "system", label: "System" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLogFilter(f.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    logFilter === f.id
                      ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                      : "bg-[var(--color-elevated)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {activityLogs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearLogs();
                  showToast("Activity log cleared.");
                }}
                className="ms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Log
              </button>
            )}
          </div>

          {filteredLogs.length === 0 ? (
            <div className="mt-5 rounded-[16px] border border-dashed border-[var(--color-border)] p-10 text-center text-xs text-[var(--color-text-secondary)]">
              No activity entries recorded for this filter yet.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[var(--color-border)]/45">
              {filteredLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`ms-badge ${
                          entry.category === "payment"
                            ? "ms-badge--success"
                            : entry.category === "reminder"
                            ? "ms-badge--warning"
                            : "ms-badge--neutral"
                        }`}
                      >
                        {entry.category}
                      </span>
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {entry.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--color-text-secondary)]">
                      {entry.detail} · by {entry.actorEmail}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--color-text-secondary)] tabular-nums">
                    {entry.timestamp.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Gym Profile, WhatsApp Templates & Staff Roster */}
      {tab === "profile" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="ms-card p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                Gym Profile &amp; Receipt Branding
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                Appears on navigation headers, WhatsApp messages, and printable receipts.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                    Gym Name
                  </label>
                  <input
                    type="text"
                    value={settings.gymProfile.name}
                    onChange={(e) =>
                      updateSettings({
                        gymProfile: {
                          ...settings.gymProfile,
                          name: e.target.value,
                        },
                      })
                    }
                    className="ms-field h-11 w-full px-3.5 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={settings.gymProfile.phone}
                    onChange={(e) =>
                      updateSettings({
                        gymProfile: {
                          ...settings.gymProfile,
                          phone: e.target.value,
                        },
                      })
                    }
                    className="ms-field h-11 w-full px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                    Address
                  </label>
                  <input
                    type="text"
                    value={settings.gymProfile.address}
                    onChange={(e) =>
                      updateSettings({
                        gymProfile: {
                          ...settings.gymProfile,
                          address: e.target.value,
                        },
                      })
                    }
                    className="ms-field h-11 w-full px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                    UPI ID (Receipts)
                  </label>
                  <input
                    type="text"
                    value={settings.gymProfile.upiId}
                    onChange={(e) =>
                      updateSettings({
                        gymProfile: {
                          ...settings.gymProfile,
                          upiId: e.target.value,
                        },
                      })
                    }
                    className="ms-field h-11 w-full px-3.5 font-mono text-xs"
                  />
                </div>
              </div>
            </section>

            <section className="ms-card p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                    WhatsApp Reminder Template
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    Click a token to insert it into the message template.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({
                      whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
                    });
                    showToast("Reset WhatsApp template to default.");
                  }}
                  className="ms-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {TEMPLATE_TOKENS.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        whatsappTemplate: `${settings.whatsappTemplate} ${tok}`,
                      })
                    }
                    className="rounded-full border border-[var(--color-border)] bg-[var(--field-bg)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--color-accent)] hover:border-[var(--color-accent)]"
                  >
                    {tok}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={settings.whatsappTemplate}
                onChange={(e) =>
                  updateSettings({ whatsappTemplate: e.target.value })
                }
                className="ms-field mt-3 w-full px-4 py-3 text-xs leading-relaxed"
              />

              <div className="mt-3 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                  Live Preview
                </div>
                <p className="leading-relaxed text-[var(--color-text-secondary)]">
                  {templatePreview}
                </p>
              </div>
            </section>
          </div>

          <section className="ms-card p-6 sm:p-7 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              <Users className="h-4 w-4 text-[var(--color-accent)]" />
              Staff Roster &amp; Permissions
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              Track desk operators and role permissions.
            </p>

            <form onSubmit={handleAddStaff} className="mt-4 space-y-2.5">
              <input
                type="text"
                placeholder="Staff name"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                className="ms-field h-10 w-full px-3.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="staff@zeusfitness.in"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="ms-field h-10 flex-1 px-3.5 text-xs"
                />
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(e.target.value as OperatorRole)
                  }
                  aria-label="Staff role"
                  className="ms-field h-10 px-3 text-xs font-semibold"
                >
                  <option value="front_desk">Front Desk</option>
                  <option value="owner">Owner</option>
                </select>
              </div>
              <button
                type="submit"
                className="ms-btn-primary inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Staff Member
              </button>
            </form>

            <div className="mt-5 space-y-2.5">
              {settings.staffAccounts.map((s) => (
                <div
                  key={s.id}
                  className="rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--color-text-primary)]">
                        {s.name}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-secondary)]">
                        {s.email} ·{" "}
                        {s.role === "owner" ? "Owner" : "Front Desk"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateStaffItem(s.id, { active: !s.active })
                        }
                        className={`ms-badge ${
                          s.active ? "ms-badge--success" : "ms-badge--neutral"
                        }`}
                      >
                        {s.active ? "Active" : "Disabled"}
                      </button>
                      {settings.staffAccounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeStaffItem(s.id)}
                          aria-label={`Remove ${s.name}`}
                          className="rounded-full p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-3 border-t border-[var(--color-border)]/45 pt-2 text-[11px] text-[var(--color-text-secondary)]">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={s.canDeleteMembers}
                        onChange={(e) =>
                          updateStaffItem(s.id, {
                            canDeleteMembers: e.target.checked,
                          })
                        }
                        className="accent-[var(--color-accent)]"
                      />
                      Can delete
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={s.canEditExpiry}
                        onChange={(e) =>
                          updateStaffItem(s.id, {
                            canEditExpiry: e.target.checked,
                          })
                        }
                        className="accent-[var(--color-accent)]"
                      />
                      Edit expiry
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Bulk CSV Import & JSON Backup */}
      {tab === "import" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="ms-card p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                  Bulk CSV Member Import
                </h2>
                <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  Columns: <code className="font-mono">name, phone, plan, fee, start_date, payment_status, whatsapp_opt_in</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCsvText(SAMPLE_CSV)}
                className="ms-btn-secondary px-3.5 py-1.5 text-[11px] font-semibold"
              >
                Load Sample CSV
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="ms-btn-secondary inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-semibold">
                <Upload className="h-3.5 w-3.5" />
                Upload .CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFile}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste CSV rows here or upload a .csv file..."
              className="ms-field mt-3 w-full px-4 py-3 font-mono text-xs"
            />

            {csvPreview && (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="ms-badge ms-badge--success">
                    {csvPreview.validMembers.length} ready to import
                  </span>
                  {csvPreview.errors.length > 0 && (
                    <span className="ms-badge ms-badge--danger">
                      {csvPreview.errors.length} row errors
                    </span>
                  )}
                </div>

                {csvPreview.errors.length > 0 && (
                  <div className="max-h-28 overflow-y-auto rounded-[14px] border border-[var(--color-error)]/30 bg-[#C0392B]/10 p-3 text-[11px] text-[var(--color-error)]">
                    {csvPreview.errors.map((err, i) => (
                      <div key={i}>
                        Row {err.row}: {err.message}
                      </div>
                    ))}
                  </div>
                )}

                {csvPreview.validMembers.length > 0 && (
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleConfirmImport}
                    className="ms-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {importing
                      ? "Importing..."
                      : `Import ${csvPreview.validMembers.length} Members`}
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="ms-card p-6 sm:p-7 lg:col-span-5">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              Workspace Backup &amp; Restore
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
              Export a full JSON snapshot of all members, payments, activity logs,
              and settings—or restore from a previous backup.
            </p>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="ms-btn-primary flex w-full items-center justify-center gap-2 px-5 py-3 text-xs font-semibold"
              >
                <Download className="h-4 w-4" />
                Download Full Backup (.json)
              </button>

              <label className="ms-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-xs font-semibold">
                <Upload className="h-4 w-4" />
                Restore from Backup (.json)
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
