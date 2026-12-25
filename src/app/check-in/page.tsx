"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  QrCode,
  Search,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { MemberDetailSheet } from "@/components/MemberDetailSheet";
import { PaymentSheet } from "@/components/PaymentSheet";
import { evaluateMemberCheckIn } from "@/lib/gymClient";
import {
  formatDisplayDate,
  formatPhoneDisplay,
  getTodayIST,
} from "@/lib/membership";
import type { CheckInEntry, Member } from "@/types/gym";

function CheckInPageContent() {
  const searchParams = useSearchParams();
  const initialMemberId = searchParams.get("member") ?? "";

  const {
    members,
    checkIns,
    settings,
    operatorPermissions,
    checkInMember,
    recordPayment,
    sendReminder,
    updateMember,
    deleteMember,
  } = useGymStore();

  const [query, setQuery] = useState(initialMemberId);
  const [lastCheckIn, setLastCheckIn] = useState<CheckInEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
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

  const matchingMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members.slice(0, 8);
    return members.filter((m) =>
      `${m.member_id} ${m.name} ${m.phone}`.toLowerCase().includes(q)
    );
  }, [members, query]);

  const todaysCheckIns = useMemo(
    () => checkIns.filter((c) => c.date === today),
    [checkIns, today]
  );

  useEffect(() => {
    if (!initialMemberId || members.length === 0) return;
    const exact = members.find(
      (m) => m.member_id.toLowerCase() === initialMemberId.trim().toLowerCase()
    );
    if (exact && !lastCheckIn) {
      try {
        setLastCheckIn(checkInMember(exact.member_id));
      } catch {
        // Ignore auto-checkin error
      }
    }
  }, [initialMemberId, members.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePerformCheckIn = (memberId: string) => {
    setError(null);
    try {
      const entry = checkInMember(memberId);
      setLastCheckIn(entry);
      setQuery("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check in.");
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;

    const exact =
      members.find((m) => m.member_id.toLowerCase() === q) ||
      members.find((m) => m.phone.endsWith(q.replace(/\D/g, "")) && q.replace(/\D/g, "").length >= 10) ||
      (matchingMembers.length === 1 ? matchingMembers[0] : null);

    if (!exact) {
      setError(
        matchingMembers.length > 1
          ? "Multiple members match — tap Check In on the exact member below."
          : `No member found matching "${query}".`
      );
      return;
    }

    handlePerformCheckIn(exact.member_id);
  };

  const checkedMember = lastCheckIn
    ? members.find((m) => m.member_id === lastCheckIn.member_id) ?? null
    : null;

  return (
    <div className="space-y-8">
      <header className="ms-page-header">
        <div>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
            Check-In
          </h1>
          <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
            Scan a member QR code or search by phone/ID to verify status and log today&apos;s visit.
          </p>
        </div>

        <div className="ms-badge ms-badge--neutral px-4 py-2 text-xs">
          {todaysCheckIns.length} visit{todaysCheckIns.length === 1 ? "" : "s"} today
        </div>
      </header>

      {/* Instant QR / ID / Phone Check-In Bar */}
      <form onSubmit={handleFormSubmit} className="ms-filter-bar max-w-2xl">
        <QrCode className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setError(null);
          }}
          placeholder="Scan QR / type Member ID (e.g. GYM-101), name, or phone..."
          aria-label="Scan or search member for check-in"
          className="h-10 min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] placeholder:opacity-75 focus:outline-none"
        />
        <button
          type="submit"
          className="ms-btn-primary inline-flex h-10 shrink-0 items-center gap-1.5 px-5 text-xs font-semibold"
        >
          <UserCheck className="h-3.5 w-3.5" />
          Check In
        </button>
      </form>

      {error && (
        <div className="ms-card flex items-center gap-2 border-[var(--color-error)]/40 bg-[#C0392B]/12 px-4 py-3 text-xs font-semibold text-[var(--color-error)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Live Door Status Result */}
      {lastCheckIn && (
        <section
          aria-live="polite"
          className={`ms-card flex flex-wrap items-center justify-between gap-4 p-6 ${
            lastCheckIn.status_at_checkin === "allowed"
              ? "border-[#2D8A56]/40 bg-[#2D8A56]/10"
              : lastCheckIn.status_at_checkin === "warning"
              ? "border-[#C4841D]/45 bg-[#C4841D]/12"
              : "border-[#C0392B]/45 bg-[#C0392B]/12"
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                lastCheckIn.status_at_checkin === "allowed"
                  ? "bg-[#2D8A56] text-white"
                  : lastCheckIn.status_at_checkin === "warning"
                  ? "bg-[#C4841D] text-white"
                  : "bg-[#C0392B] text-white"
              }`}
            >
              {lastCheckIn.status_at_checkin === "allowed" ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : lastCheckIn.status_at_checkin === "warning" ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                {lastCheckIn.status_at_checkin === "allowed"
                  ? "Access Granted"
                  : lastCheckIn.status_at_checkin === "warning"
                  ? "Attention Needed"
                  : "Access Blocked"}
              </div>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--color-text-primary)]">
                {lastCheckIn.member_name}{" "}
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  ({lastCheckIn.member_id})
                </span>
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-[var(--color-text-primary)]">
                {lastCheckIn.note}
              </p>
            </div>
          </div>

          {checkedMember && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedMemberId(checkedMember.member_id)}
                className="ms-btn-secondary px-4 py-2 text-xs font-semibold"
              >
                View Pass / Profile
              </button>
              {(checkedMember.payment_status === "Pending" ||
                lastCheckIn.status_at_checkin !== "allowed") && (
                <button
                  type="button"
                  onClick={() => setPaymentTarget(checkedMember)}
                  className="ms-btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Renew / Pay
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Desk Match List */}
        <section className="ms-card p-6 sm:p-7 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              <Search className="h-4 w-4 text-[var(--color-accent)]" />
              Desk Quick Check-In
            </h2>
            <span className="text-xs text-[var(--color-text-secondary)]">
              {matchingMembers.length} shown
            </span>
          </div>

          {matchingMembers.length === 0 ? (
            <div className="mt-4 rounded-[16px] border border-dashed border-[var(--color-border)] p-8 text-center text-xs text-[var(--color-text-secondary)]">
              No members match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {matchingMembers.slice(0, 8).map((m) => {
                const status = evaluateMemberCheckIn(
                  m,
                  today,
                  settings.reminderWindowDays
                );
                return (
                  <div
                    key={m.member_id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs"
                  >
                    <div
                      onClick={() => setSelectedMemberId(m.member_id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedMemberId(m.member_id);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--color-text-primary)]">
                          {m.name}
                        </span>
                        <span
                          className={`ms-badge ${
                            status.status === "allowed"
                              ? "ms-badge--success"
                              : status.status === "warning"
                              ? "ms-badge--warning"
                              : "ms-badge--danger"
                          }`}
                        >
                          {status.note}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--color-text-secondary)]">
                        {m.member_id} · {formatPhoneDisplay(m.phone)} ·{" "}
                        {m.plan}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePerformCheckIn(m.member_id)}
                      className="ms-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Check In
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Today's Check-In Log */}
        <section className="ms-card p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              Today&apos;s Visits
            </h2>
            <span className="text-xs text-[var(--color-text-secondary)]">
              {formatDisplayDate(today, { includeYear: true })}
            </span>
          </div>

          {todaysCheckIns.length === 0 ? (
            <div className="mt-4 rounded-[16px] border border-dashed border-[var(--color-border)] p-8 text-center text-xs text-[var(--color-text-secondary)]">
              No members checked in today yet. Scan a QR pass or tap Check In.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {todaysCheckIns.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {entry.member_name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                      {entry.note}
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`ms-badge ${
                        entry.status_at_checkin === "allowed"
                          ? "ms-badge--success"
                          : entry.status_at_checkin === "warning"
                          ? "ms-badge--warning"
                          : "ms-badge--danger"
                      }`}
                    >
                      {entry.checked_in_at.slice(11, 16)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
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
          setToast(
            `Marked ${res.member.name} Paid (expires ${formatDisplayDate(
              res.member.expiry_date
            )})`
          );
          setTimeout(() => setToast(null), 3500);
        }}
      />
    </div>
  );
}

export default function CheckInPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm font-medium text-[var(--color-text-secondary)]">
          Loading check-in...
        </div>
      }
    >
      <CheckInPageContent />
    </Suspense>
  );
}
