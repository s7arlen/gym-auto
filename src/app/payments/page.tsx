"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  IndianRupee,
  Receipt,
  Search,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import {
  computeRenewalExpiry,
  formatDisplayDate,
  formatPhoneDisplay,
  getTodayIST,
} from "@/lib/membership";
import type { PaymentMode } from "@/types/gym";

const MODES: PaymentMode[] = ["UPI", "Cash", "Razorpay"];

function PaymentsPageContent() {
  const searchParams = useSearchParams();
  const initialMemberId = searchParams.get("member") ?? "";

  const { members, payments, recordPayment } = useGymStore();

  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState(initialMemberId);
  const [mode, setMode] = useState<PaymentMode>("UPI");
  const [amount, setAmount] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const sortedMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return [...members]
      .filter((m) => {
        if (!q) return true;
        return `${m.name} ${m.phone} ${m.member_id}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.payment_status !== b.payment_status) {
          return a.payment_status === "Pending" ? -1 : 1;
        }
        return a.expiry_date.localeCompare(b.expiry_date);
      });
  }, [members, memberSearch]);

  const selectedMember = useMemo(() => {
    if (selectedMemberId) {
      return members.find((m) => m.member_id === selectedMemberId) ?? null;
    }
    return sortedMembers[0] ?? null;
  }, [members, selectedMemberId, sortedMembers]);

  useEffect(() => {
    if (selectedMember) {
      setAmount(String(selectedMember.fee));
    }
  }, [selectedMember?.member_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const today = getTodayIST();
  const previewNextExpiry = selectedMember
    ? computeRenewalExpiry(selectedMember, today)
    : "—";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;

    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await recordPayment({
        member_id: selectedMember.member_id,
        phone: selectedMember.phone,
        amount: Number(amount),
        mode,
        payment_ref: paymentRef.trim() || undefined,
      });
      setPaymentRef("");
      setSuccessMsg(
        res.duplicateRef
          ? `Payment reference "${res.member.last_payment_ref}" was already recorded.`
          : `Recorded ₹${Number(amount).toLocaleString("en-IN")} (${mode}) for ${
              res.member.name
            }. New expiry: ${formatDisplayDate(res.member.expiry_date, {
              includeYear: true,
            })}.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to record payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 px-4 pt-5 lg:px-6 lg:pt-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.03em] text-[var(--color-text-primary)] sm:text-3xl">
          Record Payment
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Mark membership fees paid and extend renewal dates.
        </p>
      </div>

      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-[20px] ms-glass-strong border border-[#2D8A56]/35 bg-[#2D8A56]/12 p-4 text-xs font-semibold text-[#2D8A56] dark:text-[#6ee7a8]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[28px] ms-glass-strong p-5 sm:p-7 lg:col-span-7"
        >
          <div>
            <label
              htmlFor="pay-member-search"
              className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]"
            >
              Select Member
            </label>
            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <input
                id="pay-member-search"
                type="search"
                placeholder="Search by name, phone, or ID..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="ms-field h-[48px] w-full pr-4 pl-11 text-xs font-medium"
              />
            </div>

            <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-2">
              {sortedMembers.map((m) => {
                const selected = selectedMember?.member_id === m.member_id;
                return (
                  <button
                    key={m.member_id}
                    type="button"
                    onClick={() => {
                      setSelectedMemberId(m.member_id);
                      setAmount(String(m.fee));
                    }}
                    className={`flex items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left text-xs transition ${
                      selected
                        ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                        : "bg-[var(--glass-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-elevated)]"
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{m.name}</div>
                      <div
                        className={`text-[11px] ${
                          selected
                            ? "opacity-80"
                            : "text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {formatPhoneDisplay(m.phone)} • {m.plan} (Exp{" "}
                        {formatDisplayDate(m.expiry_date)})
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        selected
                          ? "bg-white/20 text-current"
                          : m.payment_status === "Pending"
                          ? "bg-[#C0392B]/15 text-[#C0392B] dark:text-[#f28b82]"
                          : "bg-[#2D8A56]/15 text-[#2D8A56] dark:text-[#6ee7a8]"
                      }`}
                    >
                      {m.payment_status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedMember && (
            <div className="rounded-[16px] bg-[var(--color-elevated)]/85 p-3.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--color-accent)]">
                <span>
                  {!selectedMember.last_payment_date
                    ? "Initial plan payment"
                    : `Renewal (+${selectedMember.plan_months} month${
                        selectedMember.plan_months > 1 ? "s" : ""
                      })`}
                </span>
                <span>{selectedMember.payment_status} → Paid</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 font-display text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                <span>
                  {formatDisplayDate(selectedMember.expiry_date, {
                    includeYear: true,
                  })}
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--color-accent)]" />
                <span className="text-[#2D8A56] dark:text-[#6ee7a8]">
                  {formatDisplayDate(previewNextExpiry, { includeYear: true })}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]">
              Payment Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-full py-2.5 text-xs font-semibold transition active:scale-95 ${
                    mode === m
                      ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                      : "ms-btn-secondary"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pay-amount"
                className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]"
              >
                Amount (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
                <input
                  id="pay-amount"
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="ms-field h-[50px] w-full pr-4 pl-11 text-sm font-semibold"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="pay-ref"
                  className="text-[13px] font-semibold text-[var(--color-text-secondary)]"
                >
                  Reference ID
                </label>
                <span className="text-[11px] text-[var(--color-text-secondary)] opacity-75">
                  Optional
                </span>
              </div>
              <input
                id="pay-ref"
                type="text"
                placeholder={
                  mode === "Razorpay" ? "plink_..." : "Leave blank for receipt ID"
                }
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                className="ms-field h-[50px] w-full px-4 text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-[16px] bg-[#C0392B]/15 px-4 py-2.5 text-xs font-semibold text-[#C0392B] dark:text-[#f28b82]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedMember}
            className="ms-btn-primary flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "Updating..." : "Confirm Payment"}
          </button>
        </form>

        <section className="rounded-[28px] ms-glass-strong p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
              <Receipt className="h-4 w-4 text-[var(--color-accent)]" />
              Recent Payments
            </h2>
            <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
              {payments.length} entries
            </span>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {payments.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">
                    {item.member_name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                    {item.mode} • {formatDisplayDate(item.paid_at)} • Exp{" "}
                    {formatDisplayDate(item.new_expiry)}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[var(--color-text-secondary)] opacity-75">
                    {item.payment_ref}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#2D8A56] dark:text-[#6ee7a8] tabular-nums">
                    +₹{item.amount.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm font-medium text-[var(--color-text-secondary)]">
          Loading payments...
        </div>
      }
    >
      <PaymentsPageContent />
    </Suspense>
  );
}
