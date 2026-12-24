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
  User,
  UserPlus,
} from "lucide-react";
import { useGymStore } from "@/components/GymStoreProvider";
import {
  PLAN_MONTHS,
  addMonths,
  formatDisplayDate,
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
    <div className="px-4 pt-5 lg:px-6 lg:pt-6">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-[-0.03em] text-[var(--color-text-primary)] sm:text-3xl">
          Register Member
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Add a new member or update an existing phone number.
        </p>
      </div>

      {savedResult && (
        <div className="mb-5 rounded-[24px] ms-glass-strong border border-[#2D8A56]/35 bg-[#2D8A56]/12 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2D8A56]" />
            <div className="flex-1">
              <div className="text-sm font-bold text-[var(--color-text-primary)]">
                {savedResult.isUpdate
                  ? `Updated ${savedResult.member.name}`
                  : `Registered ${savedResult.member.name} (${savedResult.member.member_id})`}
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                {savedResult.member.plan} • Expires{" "}
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {formatDisplayDate(savedResult.member.expiry_date, {
                    includeYear: true,
                  })}
                </span>{" "}
                • {savedResult.member.payment_status}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/payments?member=${savedResult.member.member_id}`}
                  className="ms-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Record Payment
                </Link>
                <Link
                  href="/members"
                  className="ms-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  View Members
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[28px] ms-glass-strong p-5 sm:p-7 lg:col-span-7"
        >
          <div>
            <label
              htmlFor="reg-name"
              className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]"
            >
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <input
                id="reg-name"
                type="text"
                required
                placeholder="e.g. Aarav Kulkarni"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="ms-field h-[50px] w-full pr-4 pl-11 text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="reg-phone"
                className="text-[13px] font-semibold text-[var(--color-text-secondary)]"
              >
                WhatsApp Number
              </label>
              <span className="text-[11px] text-[var(--color-text-secondary)] opacity-75">
                10-digit mobile
              </span>
            </div>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <input
                id="reg-phone"
                type="tel"
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="ms-field h-[50px] w-full pr-4 pl-11 text-sm font-medium"
              />
            </div>

            {existingMatch && (
              <div className="mt-2 rounded-[16px] bg-[var(--color-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--color-text-primary)]">
                Existing member: <strong>{existingMatch.name}</strong> (
                {existingMatch.member_id}). Submitting will update their plan.
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]">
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
                    className={`rounded-full px-3 py-2.5 text-xs font-semibold transition active:scale-95 ${
                      active
                        ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                        : "ms-btn-secondary"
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
                className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]"
              >
                Fee (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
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
                  className="ms-field h-[50px] w-full pr-4 pl-11 text-sm font-semibold"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-start"
                className="mb-1.5 block text-[13px] font-semibold text-[var(--color-text-secondary)]"
              >
                Start Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
                <input
                  id="reg-start"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="ms-field h-[50px] w-full pr-4 pl-11 text-sm font-medium"
                />
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(e) => setWhatsappOptIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[var(--color-accent)]"
            />
            <span className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
              <strong className="text-[var(--color-text-primary)]">
                WhatsApp renewal reminders
              </strong>{" "}
              (member agreed to receive expiry messages)
            </span>
          </label>

          {error && (
            <div className="rounded-[16px] bg-[#C0392B]/15 px-4 py-2.5 text-xs font-semibold text-[#C0392B] dark:text-[#f28b82]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ms-btn-primary flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting
              ? "Saving..."
              : existingMatch
              ? "Update Member"
              : "Save Member"}
          </button>
        </form>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-[28px] ms-glass-strong p-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Membership Summary
              </span>
              <span className="rounded-full bg-[#C0392B]/15 px-3 py-0.5 text-[11px] font-semibold text-[#C0392B] dark:text-[#f28b82]">
                Pending
              </span>
            </div>

            <div className="mt-4">
              <div className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                {name.trim() || "New Member"}
              </div>
              <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                {normalizedPhone
                  ? formatPhoneDisplay(normalizedPhone)
                  : "Enter a 10-digit WhatsApp number"}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[16px] bg-[var(--color-elevated)]/85 p-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                  Plan
                </div>
                <div className="mt-1 text-sm font-bold text-[var(--color-text-primary)]">
                  {plan} ({PLAN_MONTHS[plan]} mo)
                </div>
              </div>

              <div className="rounded-[16px] bg-[#2D8A56]/12 p-3.5 dark:bg-[#2D8A56]/20">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#2D8A56] dark:text-[#6ee7a8]">
                  Expires On
                </div>
                <div className="mt-1 text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                  {formatDisplayDate(previewExpiry, { includeYear: true })}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">WhatsApp ID</span>
                <span className="font-mono font-medium text-[var(--color-text-primary)]">
                  {normalizedPhone || "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Start Date</span>
                <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {formatDisplayDate(startDate, { includeYear: true })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Fee</span>
                <span className="font-bold text-[var(--color-text-primary)] tabular-nums">
                  ₹{Number(fee || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Reminders</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-primary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2D8A56]" />
                  {whatsappOptIn ? "Opted in" : "No"}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
