"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  CreditCard,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { MemberCard } from "@/components/MemberCard";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { buildDailyReport, getDaysLeft, getTodayIST } from "@/lib/membership";
import type { Member, MembershipPlan, PaymentStatus } from "@/types/gym";

type QuickTab = "urgent" | "all" | "active" | "expired" | "pending";

export default function DashboardPage() {
  const {
    members,
    settings,
    hydrated,
    recordPayment,
    sendReminder,
    updateSettings,
  } = useGymStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"All" | MembershipPlan>("All");
  const [paymentFilter, setPaymentFilter] = useState<"All" | PaymentStatus>(
    "All"
  );
  const [activeTab, setActiveTab] = useState<QuickTab>("urgent");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Member | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const today = getTodayIST();
  const report = useMemo(
    () => buildDailyReport(members, today, settings.reminderWindowDays),
    [members, today, settings.reminderWindowDays]
  );

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (planFilter !== "All" && m.plan !== planFilter) return false;
      if (paymentFilter !== "All" && m.payment_status !== paymentFilter)
        return false;
      if (q) {
        const hay = `${m.name} ${m.phone} ${m.member_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const daysLeft = getDaysLeft(m.expiry_date, today);
      if (activeTab === "urgent") {
        return (
          (daysLeft >= 0 && daysLeft <= settings.reminderWindowDays) ||
          m.payment_status === "Pending"
        );
      }
      if (activeTab === "active") return m.expiry_date >= today;
      if (activeTab === "expired") return m.expiry_date < today;
      if (activeTab === "pending") return m.payment_status === "Pending";
      return true;
    });
  }, [
    members,
    planFilter,
    paymentFilter,
    searchQuery,
    activeTab,
    today,
    settings.reminderWindowDays,
  ]);

  const urgentCount = useMemo(
    () =>
      members.filter((m) => {
        const left = getDaysLeft(m.expiry_date, today);
        return (
          (left >= 0 && left <= settings.reminderWindowDays) ||
          m.payment_status === "Pending"
        );
      }).length,
    [members, today, settings.reminderWindowDays]
  );

  const handleQuickRemind = async (member: Member) => {
    const { whatsappUrl } = await sendReminder(member);
    setToast(`Reminder logged for ${member.name}`);
    setTimeout(() => setToast(null), 3000);
    if (whatsappUrl) {
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(report.text);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const chipTabs: { id: QuickTab; label: string; count: number }[] = [
    { id: "urgent", label: "Needs Action", count: urgentCount },
    { id: "all", label: "All", count: report.total },
    { id: "active", label: "Active", count: report.activeCount },
    { id: "expired", label: "Expired", count: report.expiredCount },
    { id: "pending", label: "Pending", count: report.pendingCount },
  ];

  return (
    <div>
      <SearchFilterBar
        title="Zeus Fitness"
        subtitle={`IST ${today} • ${report.activeCount} active members`}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        planFilter={planFilter}
        onPlanFilterChange={setPlanFilter}
        paymentFilter={paymentFilter}
        onPaymentFilterChange={setPaymentFilter}
      />

      <div className="space-y-4 px-4 pt-3 lg:px-6 lg:pt-5">
        {/* Context Strip (FarmConnect Location/Context Bar Pattern) */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
            <span className="font-medium">
              IST {today} •{" "}
              <strong className="text-[#0F172A] dark:text-white">
                {settings.role === "owner" ? "Owner View" : "Front Desk"}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              updateSettings({
                role: settings.role === "owner" ? "front_desk" : "owner",
              })
            }
            className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1E3A8A] transition hover:bg-blue-100 dark:bg-blue-500/15 dark:text-sky-300"
          >
            Switch
          </button>
        </div>

        {/* Hero Snapshot Card (FarmConnect Mobile Hero Pattern) */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#172554] via-[#1E3A8A] to-[#2563EB] p-4 text-white shadow-sm sm:p-5">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            viewBox="0 0 600 220"
            preserveAspectRatio="none"
          >
            <circle cx="520" cy="40" r="110" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="520" cy="40" r="70" fill="none" stroke="#93C5FD" strokeWidth="1.2" />
          </svg>

          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-100 backdrop-blur-xs">
                <Sparkles className="h-3 w-3" />
                Live Club Snapshot
              </span>
              <h2 className="mt-2.5 text-xl font-bold tracking-tight sm:text-2xl">
                {hydrated ? `${report.activeCount} Active Memberships` : "Loading Club..."}
              </h2>
              <p className="mt-1 text-xs text-blue-100 sm:text-sm">
                {report.expiringSoonCount} due within {settings.reminderWindowDays} days • ₹
                {report.pendingAmount.toLocaleString("en-IN")} pending collection
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#1E3A8A] shadow-sm transition hover:bg-blue-50 active:scale-95"
              >
                <UserPlus className="h-3.5 w-3.5" />
                New Member
              </Link>
              <Link
                href="/payments"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25 active:scale-95"
              >
                <CreditCard className="h-3.5 w-3.5" />
                Record Pay
              </Link>
            </div>
          </div>
        </section>

        {/* Clean Crisp White KPI Grid (2-Col Mobile / 4-Col Desktop) */}
        <section
          aria-label="Gym KPI Summary"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Active
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-500/15 dark:text-sky-300">
                <Users className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums">
              {hydrated ? report.activeCount : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              of {report.total} members
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Expiring ≤{settings.reminderWindowDays}d
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-500/15 dark:text-sky-300">
                <Clock className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums">
              {hydrated ? report.expiringSoonCount : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Renewal due
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Pending Fees
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                <CreditCard className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums">
              {hydrated ? `₹${report.pendingAmount.toLocaleString("en-IN")}` : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {report.pendingCount} unpaid
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Expired
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <ShieldAlert className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums">
              {hydrated ? report.expiredCount : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Paid: ₹{report.collectedAmount.toLocaleString("en-IN")}
            </div>
          </div>
        </section>

        {/* Horizontal Scrollable Pill Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {chipTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                  active
                    ? "bg-[#1E3A8A] text-white shadow-xs dark:bg-blue-600"
                    : "border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#EFF6FF] text-[#1E3A8A] dark:bg-slate-800 dark:text-sky-300"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Section Heading + See All */}
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-base font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-lg">
            {activeTab === "urgent"
              ? "Action Queue"
              : `${chipTabs.find((t) => t.id === activeTab)?.label} Members`}
          </h2>
          <Link
            href="/members"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline dark:text-sky-400"
          >
            See All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 2-Col Mobile / 4-Col Desktop Visual Member Cards */}
        {filteredMembers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-[#111827]">
            <AlertTriangle className="mx-auto h-7 w-7 text-[#2563EB]" />
            <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
              No members match this filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try clearing search/filters or register a new gym member.
            </p>
            <Link
              href="/register"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-extrabold text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add Member
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {filteredMembers.slice(0, 8).map((member) => (
              <MemberCard
                key={member.member_id}
                member={member}
                reminderWindowDays={settings.reminderWindowDays}
                onSelect={setSelectedMember}
                onQuickPay={setPaymentTarget}
                onQuickRemind={handleQuickRemind}
              />
            ))}
          </div>
        )}

        {/* Daily Owner Report Preview Card */}
        {settings.role === "owner" && (
          <section className="rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-[#F8FBFF] to-[#EFF6FF] p-4 shadow-xs dark:border-slate-800 dark:from-[#111827] dark:via-[#111827] dark:to-[#0F172A] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1E3A8A] dark:bg-blue-500/20 dark:text-sky-300">
                  Workflow 4 Preview
                </span>
                <h2 className="mt-1.5 text-base font-bold text-[#0F172A] dark:text-white">
                  Daily Owner Summary
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A8A] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1D4ED8] active:scale-95 dark:bg-blue-600"
              >
                {copiedReport ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Report
                  </>
                )}
              </button>
            </div>

            <pre className="mt-3 whitespace-pre-wrap break-words rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 font-sans text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
              {report.text}
            </pre>
          </section>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white shadow-lg dark:bg-blue-600 lg:bottom-6">
          {toast}
        </div>
      )}

      <MemberDetailSheet
        member={selectedMember}
        reminderWindowDays={settings.reminderWindowDays}
        onClose={() => setSelectedMember(null)}
        onRecordPayment={(m) => {
          setSelectedMember(null);
          setPaymentTarget(m);
        }}
        onSendReminder={sendReminder}
      />

      <PaymentSheet
        member={paymentTarget}
        onClose={() => setPaymentTarget(null)}
        onSubmit={async (input) => {
          const res = await recordPayment(input);
          setToast(
            res.duplicateRef
              ? "Duplicate payment reference ignored."
              : `Marked ${res.member.name} Paid (expires ${res.member.expiry_date})`
          );
          setTimeout(() => setToast(null), 3500);
        }}
      />
    </div>
  );
}
