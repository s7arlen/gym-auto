"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import {
  computeRenewalExpiry,
  formatDisplayDate,
  getTodayIST,
} from "@/lib/membership";
import type { Member, PaymentMode, RecordPaymentInput } from "@/types/gym";

const PAYMENT_MODES: PaymentMode[] = ["UPI", "Cash", "Razorpay"];

export function PaymentSheet({
  member,
  onClose,
  onSubmit,
}: {
  member: Member | null;
  onClose: () => void;
  onSubmit: (input: RecordPaymentInput) => Promise<void>;
}) {
  const [amount, setAmount] = useState<string>("");
  const [mode, setMode] = useState<PaymentMode>("UPI");
  const [paymentRef, setPaymentRef] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      setAmount(String(member.fee));
      setMode("UPI");
      setPaymentRef("");
      setError(null);
    }
  }, [member]);

  if (!member) return null;

  const today = getTodayIST();
  const nextExpiry = computeRenewalExpiry(member, today);
  const isFirstPayment = !member.last_payment_date;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a valid payment amount greater than zero.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        member_id: member.member_id,
        phone: member.phone,
        amount: parsedAmount,
        mode,
        payment_ref: paymentRef.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record payment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#191D23]/55 backdrop-blur-sm lg:items-center lg:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Record payment for ${member.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] ms-glass-shell p-5 pb-8 lg:rounded-[28px] lg:p-6"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--color-border)] lg:hidden" />

        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
              Record Payment
            </p>
            <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              {member.name}
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {member.member_id} • {member.plan}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment sheet"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-text-secondary)] transition hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-[16px] bg-[var(--color-elevated)]/85 p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-secondary)]">
            <span>
              {isFirstPayment
                ? "Initial plan payment"
                : `Renewal (+${member.plan_months} month${
                    member.plan_months > 1 ? "s" : ""
                  })`}
            </span>
            <span className="font-semibold text-[#2D8A56] dark:text-[#6ee7a8]">
              Marked Paid
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 font-display text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            <span>{formatDisplayDate(member.expiry_date, { includeYear: true })}</span>
            <ArrowRight className="h-4 w-4 text-[var(--color-accent)]" />
            <span className="text-[#2D8A56] dark:text-[#6ee7a8]">
              {formatDisplayDate(nextExpiry, { includeYear: true })}
            </span>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]">
              Payment Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  className={`rounded-full py-2.5 text-xs font-semibold transition active:scale-95 ${
                    mode === option
                      ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                      : "ms-btn-secondary"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="sheet-amount"
              className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Amount (INR)
            </label>
            <input
              id="sheet-amount"
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="ms-field h-[48px] w-full px-4 text-sm font-semibold"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="sheet-ref"
                className="text-xs font-semibold text-[var(--color-text-secondary)]"
              >
                Reference / Link ID
              </label>
              <span className="text-[11px] text-[var(--color-text-secondary)] opacity-75">
                Optional
              </span>
            </div>
            <input
              id="sheet-ref"
              type="text"
              placeholder={
                mode === "Razorpay" ? "e.g. plink_P8x..." : "Leave blank for receipt ID"
              }
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              className="ms-field h-[48px] w-full px-4 text-sm"
            />
          </div>

          {error && (
            <p className="rounded-[16px] bg-[#C0392B]/15 px-3.5 py-2.5 text-xs font-semibold text-[#C0392B] dark:text-[#f28b82]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ms-btn-primary flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? (
              "Saving..."
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Confirm ₹{Number(amount || 0).toLocaleString("en-IN")} Payment
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
