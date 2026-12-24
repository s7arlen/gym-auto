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
  UserPlus,
  Users,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { MemberCard } from "@/components/MemberCard";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import {
  buildDailyReport,
  formatDisplayDate,
  getDaysLeft,
  getTodayIST,
} from "@/lib/membership";
import type { Member, MembershipPlan, PaymentStatus } from "@/types/gym";

type QuickTab = "urgent" | "all" | "active" | "expired" | "pending";

export default function DashboardPage() {
  const {
    members,
    settings,
    hydrated,
    recordPayment,
    sendReminder,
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
    { id: "urgent", label: "Due & Pending", count: urgentCount },
    { id: "all", label: "All", count: report.total },
    { id: "active", label: "Active", count: report.activeCount },
    { id: "expired", label: "Expired", count: report.expiredCount },
    { id: "pending", label: "Pending", count: report.pendingCount },
  ];

  return (
    <div>
      <SearchFilterBar
        title="Zeus Fitness"
        subtitle={`${formatDisplayDate(today, { includeYear: true })} • ${
          report.activeCount
        } active members`}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        planFilter={planFilter}
        onPlanFilterChange={setPlanFilter}
        paymentFilter={paymentFilter}
        onPaymentFilterChange={setPaymentFilter}
      />

      <div className="space-y-4 px-4 pt-4 lg:px-6 lg:pt-5">
        {/* Compact 2-Col Mobile / 4-Col Desktop Frosted KPIs */}
        <section
          aria-label="Gym KPI Summary"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="rounded-[24px] ms-glass-strong p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Active
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[var(--color-elevated)] text-[var(--color-accent)]">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)] tabular-nums">
              {hydrated ? report.activeCount : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
              of {report.total} members
            </div>
          </div>

          <div className="rounded-[24px] ms-glass-strong p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Expiring ≤{settings.reminderWindowDays}d
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[#C4841D]/15 text-[#C4841D]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)] tabular-nums">
              {hydrated ? report.expiringSoonCount : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
              Renewal due
            </div>
          </div>

          <div className="rounded-[24px] ms-glass-strong p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Pending Fees
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[#C0392B]/12 text-[#C0392B] dark:text-[#f28b82]">
                <CreditCard className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)] tabular-nums">
              {hydrated ? `₹${report.pendingAmount.toLocaleString("en-IN")}` : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
              {report.pendingCount} unpaid
            </div>
          </div>

          <div className="rounded-[24px] ms-glass-strong p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Expired
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[var(--color-elevated)] text-[var(--color-text-secondary)]">
                <ShieldAlert className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)] tabular-nums">
              {hydrated ? report.expiredCount : "—"}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
              Collected ₹{report.collectedAmount.toLocaleString("en-IN")}
            </div>
          </div>
        </section>

        {/* Direct Front-Desk Quick Actions */}
        <div className="grid grid-cols-2 gap-3 lg:flex lg:items-center">
          <Link
            href="/register"
            className="ms-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold"
          >
            <UserPlus className="h-4 w-4" />
            New Member
          </Link>
          <Link
            href="/payments"
            className="ms-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold"
          >
            <CreditCard className="h-4 w-4 text-[var(--color-accent)]" />
            Record Payment
          </Link>
        </div>

        {/* Horizontal Scrollable Pill Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {chipTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition active:scale-95 ${
                  active
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]"
                    : "ms-glass text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                    active
                      ? "bg-white/20 text-current"
                      : "bg-[var(--color-elevated)] text-[var(--color-text-primary)]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Section Heading */}
        <div className="flex items-center justify-between pt-0.5">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--color-text-primary)] sm:text-lg">
            {chipTabs.find((t) => t.id === activeTab)?.label}
          </h2>
          <Link
            href="/members"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-accent)] hover:underline"
          >
            All Members <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 2-Col Mobile / 4-Col Desktop Member Cards */}
        {filteredMembers.length === 0 ? (
          <div className="rounded-[28px] ms-glass-strong p-8 text-center">
            <AlertTriangle className="mx-auto h-6 w-6 text-[var(--color-accent)]" />
            <p className="mt-2 text-sm font-semibold text-[var(--color-text-primary)]">
              No matching members
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              Try clearing your filters or add a new gym member.
            </p>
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

        {/* Daily Owner Summary (Owner Role) */}
        {settings.role === "owner" && (
          <section className="rounded-[28px] ms-glass-strong p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                  Daily Summary
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {formatDisplayDate(today, { includeYear: true })}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyReport}
                className="ms-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                {copiedReport ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Summary
                  </>
                )}
              </button>
            </div>

            <pre className="mt-3 whitespace-pre-wrap break-words rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-4 font-sans text-xs leading-relaxed text-[var(--color-text-secondary)]">
              {report.text}
            </pre>
          </section>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--color-accent-strong)] px-5 py-2.5 text-xs font-semibold text-[var(--on-strong)] shadow-[var(--shadow-lg)] lg:bottom-6">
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
              ? "Payment reference already recorded."
              : `Marked ${res.member.name} Paid (expires ${formatDisplayDate(
                  res.member.expiry_date
                )})`
          );
          setTimeout(() => setToast(null), 3500);
        }}
      />
    </div>
  );
}
