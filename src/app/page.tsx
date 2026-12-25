"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  MessageCircle,
  Plus,
} from "lucide-react";
import { BulkReminderSheet } from "@/components/BulkReminderSheet";
import { useGymStore } from "@/components/GymStoreProvider";
import { LoadingSkeletonGrid } from "@/components/LoadingSkeletonGrid";
import { MemberCard } from "@/components/MemberCard";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import {
  buildDailyReport,
  filterMembersForReminder,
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
    operatorPermissions,
    hydrated,
    syncing,
    recordPayment,
    sendReminder,
    sendBulkReminders,
    updateMember,
    deleteMember,
  } = useGymStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"All" | MembershipPlan>("All");
  const [paymentFilter, setPaymentFilter] = useState<"All" | PaymentStatus>(
    "All"
  );
  const [activeTab, setActiveTab] = useState<QuickTab>("urgent");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Member | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const today = getTodayIST();
  const isOwner = settings.role === "owner";

  const selectedMember = useMemo(
    () =>
      selectedMemberId
        ? members.find((m) => m.member_id === selectedMemberId) ?? null
        : null,
    [members, selectedMemberId]
  );

  const report = useMemo(
    () => buildDailyReport(members, today, settings.reminderWindowDays),
    [members, today, settings.reminderWindowDays]
  );

  const eligibleReminders = useMemo(
    () =>
      filterMembersForReminder(members, {
        today,
        windowDays: settings.reminderWindowDays,
        paidOnly: settings.remindPaidOnly,
        requireOptIn: true,
      }).filter((m) => !m.frozen),
    [members, today, settings.reminderWindowDays, settings.remindPaidOnly]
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
    if (!member.whatsapp_opt_in) {
      setToast(`${member.name} has opted out of WhatsApp reminders.`);
      setTimeout(() => setToast(null), 3500);
      return;
    }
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

  const isLoading = !hydrated || (settings.mode === "live" && syncing && members.length === 0);

  return (
    <div className="space-y-8">
      <SearchFilterBar
        title="Overview"
        subtitle={`${formatDisplayDate(today, { includeYear: true })} · ${
          report.activeCount
        } active members`}
        action={
          <Link href="/register" className="ms-btn-add w-full justify-center sm:w-auto">
            <span className="ms-add-icon" aria-hidden="true">
              <Plus className="h-5 w-5" />
            </span>
            <span>New Member</span>
          </Link>
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        planFilter={planFilter}
        onPlanFilterChange={setPlanFilter}
        paymentFilter={paymentFilter}
        onPaymentFilterChange={setPaymentFilter}
      />

      {/* Unified Clean Metrics Strip (Role-aware financial visibility) */}
      <section
        aria-label="Gym KPI Summary"
        className="ms-card grid grid-cols-2 divide-y divide-[var(--color-border)]/50 p-2 sm:p-3 lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      >
        <div className="p-4">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            Active
          </div>
          <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-text-primary)] tabular-nums">
            {hydrated ? report.activeCount : "—"}
          </div>
          <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
            of {report.total} members
          </div>
        </div>

        <div className="border-l border-[var(--color-border)]/50 p-4 lg:border-l-0">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            Expiring ≤{settings.reminderWindowDays}d
          </div>
          <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-text-primary)] tabular-nums">
            {hydrated ? report.expiringSoonCount : "—"}
          </div>
          <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
            Renewal due
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            {isOwner ? "Pending fees" : "Unpaid plans"}
          </div>
          <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-error)] tabular-nums">
            {!hydrated
              ? "—"
              : isOwner
              ? `₹${report.pendingAmount.toLocaleString("en-IN")}`
              : report.pendingCount}
          </div>
          <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
            {isOwner ? `${report.pendingCount} unpaid` : "Awaiting renewal"}
          </div>
        </div>

        <div className="border-l border-[var(--color-border)]/50 p-4 lg:border-l-0">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            {isOwner ? "Collected" : "Expired"}
          </div>
          <div className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-text-primary)] tabular-nums">
            {!hydrated
              ? "—"
              : isOwner
              ? `₹${report.collectedAmount.toLocaleString("en-IN")}`
              : report.expiredCount}
          </div>
          <div className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
            {isOwner ? `${report.expiredCount} expired` : "Needs follow-up"}
          </div>
        </div>
      </section>

      {/* Single-Row Filter Tabs & Quick Links */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {chipTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition active:scale-95 ${
                    active
                      ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]"
                      : "border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="opacity-75 tabular-nums">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            {eligibleReminders.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkOpen(true)}
                className="ms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                Remind Due ({eligibleReminders.length})
              </button>
            )}
            <Link
              href="/payments"
              className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] transition hover:text-[var(--color-text-primary)]"
            >
              <CreditCard className="h-3.5 w-3.5" />
              Record Payment
            </Link>
            <Link
              href="/members"
              className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline"
            >
              All Members <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Balanced 3-Column MedSync Report Card Grid */}
        {isLoading ? (
          <LoadingSkeletonGrid count={3} />
        ) : filteredMembers.length === 0 ? (
          <div className="ms-card border-dashed border-[var(--color-accent)] p-12 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-[var(--color-accent)]" />
            <p className="mt-3 font-display text-lg font-bold text-[var(--color-text-primary)]">
              No matching members
            </p>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              Try clearing your filters or add a new gym member.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredMembers.slice(0, 6).map((member) => (
              <MemberCard
                key={member.member_id}
                member={member}
                reminderWindowDays={settings.reminderWindowDays}
                onSelect={(m) => setSelectedMemberId(m.member_id)}
                onQuickPay={setPaymentTarget}
                onQuickRemind={handleQuickRemind}
              />
            ))}
          </div>
        )}
      </section>

      {/* Clean Daily Owner Summary (Owner Role Only) */}
      {isOwner && (
        <section className="ms-card p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                Daily Summary
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                WhatsApp-ready owner digest
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyReport}
              className="ms-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
            >
              {copiedReport ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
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

          <pre className="mt-4 whitespace-pre-wrap break-words rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-4 font-sans text-xs leading-relaxed text-[var(--color-text-secondary)]">
            {report.text}
          </pre>
        </section>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--color-accent-strong)] px-5 py-2.5 text-xs font-semibold text-[var(--on-strong)] shadow-[var(--shadow-lg)]">
          {toast}
        </div>
      )}

      <MemberDetailSheet
        member={selectedMember}
        reminderWindowDays={settings.reminderWindowDays}
        gymName={settings.gymProfile?.name}
        canDeleteMembers={operatorPermissions.canDeleteMembers}
        canEditExpiry={operatorPermissions.canEditExpiry}
        onClose={() => setSelectedMemberId(null)}
        onRecordPayment={(m) => {
          setSelectedMemberId(null);
          setPaymentTarget(m);
        }}
        onSendReminder={sendReminder}
        onUpdateMember={updateMember}
        onDeleteMember={async (id) => {
          await deleteMember(id);
          setSelectedMemberId(null);
          setToast("Member removed.");
          setTimeout(() => setToast(null), 3000);
        }}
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

      <BulkReminderSheet
        open={bulkOpen}
        targets={eligibleReminders}
        paidOnly={settings.remindPaidOnly}
        windowDays={settings.reminderWindowDays}
        onClose={() => setBulkOpen(false)}
        onSendAll={sendBulkReminders}
      />
    </div>
  );
}
