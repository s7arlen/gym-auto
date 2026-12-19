"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import {
  PLAN_MONTHS,
  addMonths,
  formatPhoneDisplay,
  getTodayIST,
  normalizeIndianPhone,
} from "@/lib/membership";
import type { Member, MembershipPlan } from "@/types/gym";

const PLANS: MembershipPlan[] = [
  "Monthly",
  "Quarterly",
  "Half-yearly",
  "Yearly",
];

export default function RegisterMemberPage() {
  const { members, settings, registerMember } = useGymStore();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [plan, setPlan] = useState<MembershipPlan>("Monthly");
  const [fee, setFee] = useState<string>(String(settings.defaultFees.Monthly));
  const [feeTouched, setFeeTouched] = useState(false);
  const [startDate, setStartDate] = useState<string>(getTodayIST());
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    member: Member;
    isUpdate: boolean;
  } | null>(null);

  useEffect(() => {
    if (!feeTouched) {
      setFee(String(settings.defaultFees[plan]));
    }
  }, [plan, settings.defaultFees, feeTouched]);

  const normalizedPhone = useMemo(() => {
    try {
      return normalizeIndianPhone(phone);
    } catch {
      return null;
    }
  }, [phone]);

  const existingMatch = useMemo(() => {
    if (!normalizedPhone) return null;
    return members.find((m) => m.phone === normalizedPhone) ?? null;
  }, [members, normalizedPhone]);

  const previewExpiry = useMemo(() => {
    try {
      return addMonths(startDate, PLAN_MONTHS[plan]);
    } catch {
      return "—";
    }
  }, [startDate, plan]);

  const handlePlanSelect = (nextPlan: MembershipPlan) => {
    setPlan(nextPlan);
    if (!feeTouched) {
      setFee(String(settings.defaultFees[nextPlan]));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedResult(null);
    setSubmitting(true);

    try {
      const result = await registerMember({
        name,
        phone,
        plan,
        fee: Number(fee),
        start_date: startDate,
        whatsapp_opt_in: whatsappOptIn,
      });
      setSavedResult(result);
      setName("");
      setPhone("");
      setFeeTouched(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not register member."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-4 pt-4 lg:px-6 lg:pt-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1E3A8A] dark:bg-blue-500/20 dark:text-sky-300">
            <UserPlus className="h-3 w-3" />
            Workflow 1 • Front Desk
          </span>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            New Member Registration
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Auto-computes expiry date & deduplicates by WhatsApp number.
          </p>
        </div>
      </div>

      {savedResult && (
        <div className="mb-5 rounded-3xl border border-emerald-200 bg-emerald-50/90 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="flex-1">
              <div className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                {savedResult.isUpdate
                  ? `Updated existing member: ${savedResult.member.name}`
                  : `Registered ${savedResult.member.name} (${savedResult.member.member_id})`}
              </div>
              <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                {savedResult.member.plan} • Expires{" "}
                <span className="font-bold">{savedResult.member.expiry_date}</span>{" "}
                • Status: {savedResult.member.payment_status}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/payments?member=${savedResult.member.member_id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-3.5 py-1.5 text-xs font-extrabold text-white"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Record Payment
                </Link>
                <Link
                  href="/members"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
                >
                  View Directory
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827] sm:p-6 lg:col-span-7"
        >
          <div>
            <label
              htmlFor="reg-name"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Member Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reg-name"
                type="text"
                required
                placeholder="e.g. Aarav Kulkarni"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 w-full rounded-full border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm font-medium text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="reg-phone"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                WhatsApp Number
              </label>
              <span className="text-[11px] text-slate-400">
                10 digits (auto-adds 91)
              </span>
            </div>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reg-phone"
                type="tel"
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 w-full rounded-full border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm font-medium text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            {existingMatch && (
              <div className="mt-2 rounded-2xl bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-sky-300 dark:ring-blue-500/30">
                Existing member found: <strong>{existingMatch.name}</strong> (
                {existingMatch.member_id}). Saving will update this row without
                creating a duplicate.
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Membership Plan
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PLANS.map((option) => {
                const active = plan === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handlePlanSelect(option)}
                    className={`rounded-full px-3 py-2.5 text-xs font-bold transition active:scale-95 ${
                      active
                        ? "bg-[#1E3A8A] text-white shadow-xs dark:bg-blue-600"
                        : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-fee"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Plan Fee (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-fee"
                  type="number"
                  min={1}
                  required
                  value={fee}
                  onChange={(e) => {
                    setFeeTouched(true);
                    setFee(e.target.value);
                  }}
                  className="h-12 w-full rounded-full border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm font-bold text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-start"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Start Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-start"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-12 w-full rounded-full border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm font-medium text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(e) => setWhatsappOptIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[#2563EB]"
            />
            <span className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">
                WhatsApp membership updates opt-in
              </strong>{" "}
              — Member consents to receive renewal reminders before expiry.
            </span>
          </label>

          {error && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4ED8] active:scale-[0.985] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting
              ? "Saving Member..."
              : existingMatch
              ? "Update Member Record"
              : "Register Member"}
          </button>
        </form>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-sky-400">
                <Sparkles className="h-3.5 w-3.5" />
                Live Row Preview
              </span>
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                Pending
              </span>
            </div>

            <div className="mt-4">
              <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {name.trim() || "New Gym Member"}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {normalizedPhone
                  ? formatPhoneDisplay(normalizedPhone)
                  : "Enter 10-digit WhatsApp number"}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#EFF6FF] p-3 ring-1 ring-blue-200/60 dark:bg-blue-500/10 dark:ring-blue-500/20">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] dark:text-sky-300">
                  Plan Duration
                </div>
                <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {plan} ({PLAN_MONTHS[plan]} mo)
                </div>
              </div>

              <div className="rounded-2xl bg-emerald-50/80 p-3 ring-1 ring-emerald-200/60 dark:bg-emerald-500/10 dark:ring-emerald-500/20">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Computed Expiry
                </div>
                <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {previewExpiry}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex justify-between">
                <span className="text-slate-500">Normalized Phone</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {normalizedPhone || "91XXXXXXXXXX"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Start Date</span>
                <span className="font-semibold tabular-nums">{startDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee</span>
                <span className="font-bold tabular-nums">
                  ₹{Number(fee || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">WhatsApp Consent</span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  {whatsappOptIn ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
