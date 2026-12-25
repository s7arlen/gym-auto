"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CreditCard,
  Download,
  LayoutGrid,
  List,
  MessageCircle,
  Plus,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { LoadingSkeletonGrid } from "@/components/LoadingSkeletonGrid";
import { MemberCard } from "@/components/MemberCard";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { downloadCsv } from "@/lib/exportCsv";
import {
  formatDisplayDate,
  formatPhoneDisplay,
  getDaysLeft,
  getTodayIST,
} from "@/lib/membership";
import type { Member, MembershipPlan, PaymentStatus } from "@/types/gym";

type StatusTab = "all" | "active" | "expiring" | "expired" | "pending";

function MembersDirectoryContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("filter") as StatusTab | null) ?? "all";

  const {
    members,
    settings,
    operatorPermissions,
    hydrated,
    syncing,
    recordPayment,
    sendReminder,
    updateMember,
    deleteMember,
  } = useGymStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"All" | MembershipPlan>("All");
  const [paymentFilter, setPaymentFilter] = useState<"All" | PaymentStatus>(
    "All"
  );
  const [statusTab, setStatusTab] = useState<StatusTab>(initialTab);
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Member | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const today = getTodayIST();

  const selectedMember = useMemo(
    () =>
      selectedMemberId
        ? members.find((m) => m.member_id === selectedMemberId) ?? null
        : null,
    [members, selectedMemberId]
  );

  const counts = useMemo(() => {
    const active = members.filter((m) => m.expiry_date >= today).length;
    const expiring = members.filter((m) => {
      const left = getDaysLeft(m.expiry_date, today);
      return left >= 0 && left <= settings.reminderWindowDays;
    }).length;
    const expired = members.filter((m) => m.expiry_date < today).length;
    const pending = members.filter((m) => m.payment_status === "Pending").length;
    return { all: members.length, active, expiring, expired, pending };
  }, [members, today, settings.reminderWindowDays]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (planFilter !== "All" && m.plan !== planFilter) return false;
      if (paymentFilter !== "All" && m.payment_status !== paymentFilter)
        return false;
      if (q) {
        const hay = `${m.name} ${m.phone} ${m.member_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const left = getDaysLeft(m.expiry_date, today);
      if (statusTab === "active") return m.expiry_date >= today;
      if (statusTab === "expiring")
        return left >= 0 && left <= settings.reminderWindowDays;
      if (statusTab === "expired") return m.expiry_date < today;
      if (statusTab === "pending") return m.payment_status === "Pending";
      return true;
    });
  }, [
    members,
    planFilter,
    paymentFilter,
    searchQuery,
    statusTab,
    today,
    settings.reminderWindowDays,
  ]);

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

  const handleExportCsv = () => {
    downloadCsv(
      `zeus-members-${today}.csv`,
      [
        "Member ID",
        "Name",
        "Phone",
        "Plan",
        "Fee",
        "Start Date",
        "Expiry Date",
        "Payment Status",
        "Paused",
        "WhatsApp Opt-In",
      ],
      filtered.map((m) => [
        m.member_id,
        m.name,
        m.phone,
        m.plan,
        m.fee,
        m.start_date,
        m.expiry_date,
        m.payment_status,
        m.frozen ? "Yes" : "No",
        m.whatsapp_opt_in ? "Yes" : "No",
      ])
    );
    setToast(`Exported ${filtered.length} members to CSV.`);
    setTimeout(() => setToast(null), 3000);
  };

  const tabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "expiring", label: "Expiring Soon", count: counts.expiring },
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "active", label: "Active", count: counts.active },
    { id: "expired", label: "Expired", count: counts.expired },
  ];

  const isLoading = !hydrated || (settings.mode === "live" && syncing && members.length === 0);

  return (
    <div className="space-y-8">
      <SearchFilterBar
        title="Members"
        subtitle={`${counts.all} total members · ${counts.expiring} expiring soon`}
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

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={handleExportCsv}
              className="ms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <div className="hidden items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] p-1 sm:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "cards"
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "list"
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <LoadingSkeletonGrid count={6} />
        ) : filtered.length === 0 ? (
          <div className="ms-card border-dashed border-[var(--color-accent)] p-12 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-[var(--color-accent)]" />
            <p className="mt-3 font-display text-lg font-bold text-[var(--color-text-primary)]">
              No matching members
            </p>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              Clear your search or filters to view all members.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPlanFilter("All");
                setPaymentFilter("All");
                setStatusTab("all");
              }}
              className="ms-btn-secondary mt-4 px-5 py-2 text-xs font-semibold"
            >
              Reset filters
            </button>
          </div>
        ) : viewMode === "list" ? (
          <div className="ms-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border)]/70 bg-[var(--color-elevated)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-6 py-4">Member</th>
                  <th className="px-4 py-4">Phone</th>
                  <th className="px-4 py-4">Plan</th>
                  <th className="px-4 py-4">Expiry</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]/45">
                {filtered.map((m) => (
                  <tr
                    key={m.member_id}
                    onClick={() => setSelectedMemberId(m.member_id)}
                    className="cursor-pointer transition hover:bg-[var(--color-elevated)]/50"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-[var(--color-text-primary)]">
                        {m.name}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-secondary)]">
                        {m.member_id}
                      </div>
                    </td>
                    <td className="px-4 py-4 tabular-nums text-[var(--color-text-secondary)]">
                      {formatPhoneDisplay(m.phone)}
                    </td>
                    <td className="px-4 py-4 font-medium text-[var(--color-text-primary)]">
                      {m.plan} (₹{m.fee.toLocaleString("en-IN")})
                    </td>
                    <td className="px-4 py-4 tabular-nums font-medium text-[var(--color-text-primary)]">
                      {formatDisplayDate(m.expiry_date, { includeYear: true })}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`ms-badge ${
                          m.payment_status === "Paid"
                            ? "ms-badge--success"
                            : "ms-badge--danger"
                        }`}
                      >
                        {m.payment_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleQuickRemind(m);
                          }}
                          className="ms-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold"
                        >
                          <MessageCircle className="h-3 w-3 text-[var(--color-accent)]" />
                          Remind
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPaymentTarget(m);
                          }}
                          className="ms-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold"
                        >
                          <CreditCard className="h-3 w-3" />
                          Pay
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((member) => (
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
      </div>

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
          setToast(`Updated ${res.member.name} to Paid`);
          setTimeout(() => setToast(null), 3000);
        }}
      />
    </div>
  );
}

export default function MembersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm font-medium text-[var(--color-text-secondary)]">
          Loading members...
        </div>
      }
    >
      <MembersDirectoryContent />
    </Suspense>
  );
}
