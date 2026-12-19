"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Receipt,
  Search,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import {
  computeRenewalExpiry,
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
          ? `Payment ref "${res.member.last_payment_ref}" was already processed (idempotent skip).`
          : `Recorded ₹${Number(amount).toLocaleString("en-IN")} (${mode}) for ${
              res.member.name
            }. Expiry: ${res.member.expiry_date}.`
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
    <div className="space-y-5 px-4 pt-4 lg:px-6 lg:pt-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1E3A8A] dark:bg-blue-500/20 dark:text-sky-300">
          <CreditCard className="h-3 w-3" />
          Workflow 3 • Cash / UPI / Razorpay
        </span>
        <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
          Record Payment & Renewals
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Marks Pending members Paid and extends active/expired renewals idempotently.
        </p>
      </div>

      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827] sm:p-6 lg:col-span-7"
        >
          <div>
            <label
              htmlFor="pay-member-search"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Select Member
            </label>
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="pay-member-search"
                type="search"
                placeholder="Filter by name, phone, or ID..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="h-11 w-full rounded-full border border-slate-200 bg-slate-50/70 pr-4 pl-10 text-xs font-medium text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-900/50">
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
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                      selected
                        ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                        : "bg-white text-slate-700 hover:bg-slate-100 dark:bg-[#111827] dark:text-slate-200"
                    }`}
                  >
                    <div>
                      <div className="font-bold">{m.name}</div>
                      <div
                        className={`text-[11px] ${
                          selected ? "text-blue-100" : "text-slate-400"
                        }`}
                      >
                        {formatPhoneDisplay(m.phone)} • {m.plan} (Exp{" "}
                        {m.expiry_date})
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        selected
                          ? "bg-white/20 text-white"
                          : m.payment_status === "Pending"
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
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
            <div className="rounded-2xl border border-blue-200/70 bg-[#EFF6FF] p-3.5 dark:border-blue-500/25 dark:bg-blue-500/10">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#1E3A8A] dark:text-sky-300">
                <span>
                  {!selectedMember.last_payment_date
                    ? "First Payment (keeps initial expiry)"
                    : `Renewal (+${selectedMember.plan_months} month${
                        selectedMember.plan_months > 1 ? "s" : ""
                      })`}
                </span>
                <span>{selectedMember.payment_status} → Paid</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                <span>{selectedMember.expiry_date}</span>
                <ArrowRight className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
                <span className="text-emerald-700 dark:text-emerald-300">
                  {previewNextExpiry}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Payment Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-full py-2.5 text-xs font-bold transition active:scale-95 ${
                    mode === m
                      ? "bg-[#1E3A8A] text-white dark:bg-blue-600"
                      : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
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
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Amount (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="pay-amount"
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-12 w-full rounded-full border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm font-bold text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="pay-ref"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Reference ID
                </label>
                <span className="text-[11px] text-slate-400">Optional</span>
              </div>
              <input
                id="pay-ref"
                type="text"
                placeholder={
                  mode === "Razorpay" ? "plink_..." : "Auto-generated if blank"
                }
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                className="h-12 w-full rounded-full border border-slate-200 bg-slate-50/70 px-4 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedMember}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4ED8] active:scale-[0.985] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "Updating..." : "Confirm Payment"}
          </button>
        </form>

        <section className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827] sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Receipt className="h-4 w-4 text-[#2563EB]" />
              Recent Activity
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">
              {payments.length} entries
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {payments.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {item.member_name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.mode} • {item.paid_at} • Exp {item.new_expiry}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {item.payment_ref}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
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
        <div className="p-6 text-sm font-semibold text-slate-500">
          Loading payments...
        </div>
      }
    >
      <PaymentsPageContent />
    </Suspense>
  );
}
