"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CreditCard, LayoutGrid, List, MessageCircle } from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { MemberCard } from "@/components/MemberCard";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { SearchFilterBar } from "@/components/SearchFilterBar";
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

  const { members, settings, recordPayment, sendReminder } = useGymStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"All" | MembershipPlan>("All");
  const [paymentFilter, setPaymentFilter] = useState<"All" | PaymentStatus>(
    "All"
  );
  const [statusTab, setStatusTab] = useState<StatusTab>(initialTab);
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Member | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const today = getTodayIST();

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
    const { whatsappUrl } = await sendReminder(member);
    setToast(`Reminder logged for ${member.name}`);
    setTimeout(() => setToast(null), 3000);
    if (whatsappUrl) {
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }
  };

  const tabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "expiring", label: "Expiring Soon", count: counts.expiring },
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "active", label: "Active", count: counts.active },
    { id: "expired", label: "Expired", count: counts.expired },
  ];

  return (
    <div>
      <SearchFilterBar
        title="Members"
        subtitle={`${counts.all} members • ${counts.expiring} expiring soon`}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        planFilter={planFilter}
        onPlanFilterChange={setPlanFilter}
        paymentFilter={paymentFilter}
        onPaymentFilterChange={setPaymentFilter}
      />

      <div className="space-y-4 px-4 pt-4 lg:px-6 lg:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {tabs.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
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

          <div className="hidden items-center rounded-full ms-glass p-1 sm:inline-flex">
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

        {viewMode === "list" ? (
          <div className="overflow-x-auto rounded-[28px] ms-glass-strong">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border)]/70 bg-[var(--color-elevated)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-4 py-3.5">Plan</th>
                  <th className="px-4 py-3.5">Expiry</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]/45">
                {filtered.map((m) => (
                  <tr
                    key={m.member_id}
                    onClick={() => setSelectedMember(m)}
                    className="cursor-pointer transition hover:bg-[var(--color-elevated)]/50"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[var(--color-text-primary)]">
                        {m.name}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-secondary)]">
                        {m.member_id}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--color-text-secondary)]">
                      {formatPhoneDisplay(m.phone)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[var(--color-text-primary)]">
                      {m.plan} (₹{m.fee.toLocaleString("en-IN")})
                    </td>
                    <td className="px-4 py-3.5 tabular-nums font-medium text-[var(--color-text-primary)]">
                      {formatDisplayDate(m.expiry_date, { includeYear: true })}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          m.payment_status === "Paid"
                            ? "bg-[#2D8A56]/15 text-[#2D8A56] dark:text-[#6ee7a8]"
                            : "bg-[#C0392B]/15 text-[#C0392B] dark:text-[#f28b82]"
                        }`}
                      >
                        {m.payment_status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleQuickRemind(m);
                          }}
                          className="ms-btn-secondary inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold"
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
                          className="ms-btn-primary inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold"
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
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {filtered.map((member) => (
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
