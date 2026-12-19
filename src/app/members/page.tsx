"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CreditCard, LayoutGrid, List, MessageCircle } from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { MemberCard } from "@/components/MemberCard";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { formatPhoneDisplay, getDaysLeft, getTodayIST } from "@/lib/membership";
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
        title="Member Directory"
        subtitle={`${counts.all} registered members • ${counts.expiring} expiring soon`}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        planFilter={planFilter}
        onPlanFilterChange={setPlanFilter}
        paymentFilter={paymentFilter}
        onPaymentFilterChange={setPaymentFilter}
      />

      <div className="space-y-4 px-4 pt-3 lg:px-6 lg:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {tabs.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                      : "border border-slate-200/90 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300"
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

          <div className="hidden items-center rounded-full border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827] sm:inline-flex">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                viewMode === "cards"
                  ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                viewMode === "list"
                  ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>

        {viewMode === "list" ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111827]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F8FBFF] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((m) => (
                  <tr
                    key={m.member_id}
                    onClick={() => setSelectedMember(m)}
                    className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-900/60"
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {m.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {m.member_id}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                      {formatPhoneDisplay(m.phone)}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {m.plan} (₹{m.fee.toLocaleString("en-IN")})
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold">
                      {m.expiry_date}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          m.payment_status === "Paid"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
                        }`}
                      >
                        {m.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleQuickRemind(m);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-bold text-[#1E3A8A] ring-1 ring-blue-200/80"
                        >
                          <MessageCircle className="h-3 w-3" />
                          Remind
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPaymentTarget(m);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-2.5 py-1 text-[11px] font-bold text-white"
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
          setToast(`Updated ${res.member.name} → Paid`);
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
        <div className="p-6 text-sm font-semibold text-slate-500">
          Loading members...
        </div>
      }
    >
      <MembersDirectoryContent />
    </Suspense>
  );
}
