"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  IndianRupee,
  Printer,
  Receipt,
  Search,
  X,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import { downloadCsv } from "@/lib/exportCsv";
import {
  computeRenewalExpiry,
  formatDisplayDate,
  formatPhoneDisplay,
  getTodayIST,
} from "@/lib/membership";
import type { PaymentActivity, PaymentMode } from "@/types/gym";

const MODES: PaymentMode[] = ["UPI", "Cash", "Razorpay"];

function PaymentsPageContent() {
  const searchParams = useSearchParams();
  const initialMemberId = searchParams.get("member") ?? "";

  const { members, payments, settings, recordPayment } = useGymStore();

  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState(initialMemberId);
  const [mode, setMode] = useState<PaymentMode>("UPI");
  const [amount, setAmount] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<PaymentActivity | null>(
    null
  );
  const [copiedReceipt, setCopiedReceipt] = useState(false);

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

  const handleExportPayments = () => {
    downloadCsv(
      `zeus-payments-${today}.csv`,
      [
        "Receipt ID",
        "Member ID",
        "Member Name",
        "Phone",
        "Amount (INR)",
        "Mode",
        "Reference",
        "Paid Date",
        "New Expiry",
      ],
      payments.map((p) => [
        p.id,
        p.member_id,
        p.member_name,
        p.phone,
        p.amount,
        p.mode,
        p.payment_ref,
        p.paid_at,
        p.new_expiry,
      ])
    );
  };

  const handleCopyReceipt = async (item: PaymentActivity) => {
    const gymName = settings.gymProfile?.name || "Zeus Fitness";
    const text = [
      `${gymName} Payment Receipt`,
      `Member: ${item.member_name} (${item.member_id})`,
      `Amount: ₹${item.amount.toLocaleString("en-IN")} (${item.mode})`,
      `Paid on: ${formatDisplayDate(item.paid_at, { includeYear: true })}`,
      `Valid until: ${formatDisplayDate(item.new_expiry, { includeYear: true })}`,
      `Ref: ${item.payment_ref}`,
      ...(settings.gymProfile?.upiId
        ? [`UPI: ${settings.gymProfile.upiId}`]
        : []),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-8">
      <header className="ms-page-header">
        <div>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
            Payments
          </h1>
          <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
            Mark membership fees paid and extend renewal dates.
          </p>
        </div>

        {payments.length > 0 && (
          <button
            type="button"
            onClick={handleExportPayments}
            className="ms-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        )}
      </header>

      {successMsg && (
        <div className="ms-card flex items-start gap-2.5 border-[#2D8A56]/35 bg-[#2D8A56]/12 p-4 text-xs font-semibold text-[var(--color-success)]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="ms-card space-y-5 p-6 sm:p-8 lg:col-span-7"
        >
          <div>
            <label
              htmlFor="pay-member-search"
              className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-primary)]"
            >
              Select Member
            </label>
            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <input
                id="pay-member-search"
                type="search"
                placeholder="Search name, phone, or ID..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="ms-field h-[48px] w-full pr-4 pl-11 text-xs font-medium"
              />
            </div>

            <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-2">
              {sortedMembers.length === 0 ? (
                <div className="py-6 text-center text-xs text-[var(--color-text-secondary)]">
                  No members match &ldquo;{memberSearch}&rdquo;.
                </div>
              ) : (
                sortedMembers.map((m) => {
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
                          {formatPhoneDisplay(m.phone)} · {m.plan} (Exp{" "}
                          {formatDisplayDate(m.expiry_date)})
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          selected
                            ? "bg-white/20 text-current"
                            : m.payment_status === "Pending"
                            ? "bg-[#C0392B]/15 text-[var(--color-error)]"
                            : "bg-[#2D8A56]/15 text-[var(--color-success)]"
                        }`}
                      >
                        {m.payment_status}
                      </span>
                    </button>
                  );
                })
              )}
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
                <span className="text-[var(--color-success)]">
                  {formatDisplayDate(previewNextExpiry, { includeYear: true })}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-primary)]">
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pay-amount"
                className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-primary)]"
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
                  className="text-[13px] font-semibold text-[var(--color-text-primary)]"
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
            <div className="rounded-[16px] bg-[#C0392B]/15 px-4 py-2.5 text-xs font-semibold text-[var(--color-error)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedMember}
            className="ms-btn-primary flex min-h-[52px] w-full items-center justify-center gap-2 px-6 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "Updating..." : "Confirm Payment"}
          </button>
        </form>

        <section className="ms-card p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
              <Receipt className="h-4 w-4 text-[var(--color-accent)]" />
              Recent Payments
            </h2>
            <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
              {payments.length} entries
            </span>
          </div>

          {payments.length === 0 ? (
            <div className="mt-4 rounded-[16px] border border-dashed border-[var(--color-border)] p-8 text-center text-xs text-[var(--color-text-secondary)]">
              No payments recorded yet. Confirm a payment to generate a receipt.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {payments.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setReceiptTarget(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setReceiptTarget(item);
                    }
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs transition hover:border-[var(--color-accent)]"
                >
                  <div>
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {item.member_name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                      {item.mode} · {formatDisplayDate(item.paid_at)} · Exp{" "}
                      {formatDisplayDate(item.new_expiry)}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--color-text-secondary)] opacity-75">
                      {item.payment_ref}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-[var(--color-success)] tabular-nums">
                      +₹{item.amount.toLocaleString("en-IN")}
                    </div>
                    <span className="mt-0.5 inline-block text-[10px] font-semibold text-[var(--color-accent)]">
                      Receipt
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Receipt Preview & Print Modal */}
      {receiptTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191D23]/55 p-4 backdrop-blur-sm"
          onClick={() => setReceiptTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Receipt for ${receiptTarget.member_name}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] ms-glass-shell p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                  Payment Receipt
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[var(--color-text-primary)]">
                  {settings.gymProfile?.name || "Zeus Fitness"}
                </h3>
                {settings.gymProfile?.address && (
                  <p className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                    {settings.gymProfile.address} · {settings.gymProfile.phone}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                aria-label="Close receipt"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Member</span>
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {receiptTarget.member_name} ({receiptTarget.member_id})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Amount</span>
                <span className="font-bold text-[var(--color-success)] tabular-nums">
                  ₹{receiptTarget.amount.toLocaleString("en-IN")} ({receiptTarget.mode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Paid Date</span>
                <span className="font-semibold tabular-nums">
                  {formatDisplayDate(receiptTarget.paid_at, { includeYear: true })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Valid Until</span>
                <span className="font-semibold tabular-nums">
                  {formatDisplayDate(receiptTarget.new_expiry, {
                    includeYear: true,
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Reference</span>
                <span className="font-mono text-[11px]">
                  {receiptTarget.payment_ref}
                </span>
              </div>
              {settings.gymProfile?.upiId && (
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-secondary)]">Gym UPI</span>
                  <span className="font-mono text-[11px]">
                    {settings.gymProfile.upiId}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyReceipt(receiptTarget)}
                className="ms-btn-secondary flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedReceipt ? "Copied" : "Copy Text"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="ms-btn-primary flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>
        </div>
      )}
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
