"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import { computeRenewalExpiry, getTodayIST } from "@/lib/membership";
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] lg:items-center lg:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Record payment for ${member.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-8 shadow-2xl dark:bg-[#111827] dark:ring-1 dark:ring-slate-800 lg:rounded-3xl lg:pb-6"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700 lg:hidden" />

        <div className="flex items-start justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-sky-400">
              Record Payment
            </span>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {member.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {member.member_id} • {member.plan}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment sheet"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-blue-200/70 bg-[#EFF6FF] p-3.5 dark:border-blue-500/25 dark:bg-blue-500/10">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>{isFirstPayment ? "First Payment (keeps initial expiry)" : "Renewal Extension"}</span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              → Paid
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white tabular-nums">
            <span>{member.expiry_date}</span>
            <ArrowRight className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
            <span className="text-emerald-700 dark:text-emerald-300">
              {nextExpiry}
            </span>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Payment Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  className={`rounded-full py-2 text-xs font-bold transition active:scale-95 ${
                    mode === option
                      ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                      : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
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
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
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
              className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="sheet-ref"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Reference / Link ID
              </label>
              <span className="text-[11px] text-slate-400">Optional</span>
            </div>
            <input
              id="sheet-ref"
              type="text"
              placeholder={
                mode === "Razorpay" ? "e.g. plink_P8x..." : "Auto-generated if blank"
              }
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4ED8] active:scale-[0.985] disabled:opacity-60"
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
