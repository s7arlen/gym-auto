"use client";

import React, { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  formatPhoneDisplay,
  getDaysLeft,
  getMemberLifecycleStatus,
  getTodayIST,
} from "@/lib/membership";
import type { Member } from "@/types/gym";

export function MemberDetailSheet({
  member,
  reminderWindowDays,
  onClose,
  onRecordPayment,
  onSendReminder,
}: {
  member: Member | null;
  reminderWindowDays: number;
  onClose: () => void;
  onRecordPayment: (member: Member) => void;
  onSendReminder: (member: Member) => Promise<{ whatsappUrl: string }>;
}) {
  const [reminding, setReminding] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  if (!member) return null;

  const today = getTodayIST();
  const daysLeft = getDaysLeft(member.expiry_date, today);
  const lifecycle = getMemberLifecycleStatus(
    member.expiry_date,
    today,
    reminderWindowDays
  );

  const handleWhatsApp = async () => {
    setReminding(true);
    setReminderNotice(null);
    try {
      const { whatsappUrl } = await onSendReminder(member);
      setReminderNotice("Reminder logged for today.");
      if (whatsappUrl) {
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      }
    } finally {
      setReminding(false);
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
        aria-label={`Member details for ${member.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-3xl bg-white p-5 pb-8 shadow-2xl dark:bg-[#111827] dark:ring-1 dark:ring-slate-800 lg:rounded-3xl lg:pb-6"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700 lg:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {member.member_id}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  lifecycle === "active"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : lifecycle === "expiring_soon"
                    ? "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-sky-300"
                    : "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
                }`}
              >
                {daysLeft === 0
                  ? "Expires Today"
                  : daysLeft > 0
                  ? `${daysLeft}d remaining`
                  : `Expired ${Math.abs(daysLeft)}d ago`}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {member.name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <Phone className="h-3.5 w-3.5" />
              {formatPhoneDisplay(member.phone)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close member details"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2-Up Tinted Stat Tiles */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#EFF6FF] p-3.5 ring-1 ring-blue-200/70 dark:bg-blue-500/10 dark:ring-blue-500/25">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A] dark:text-sky-300">
              <Calendar className="h-3.5 w-3.5" />
              Expiry Date
            </div>
            <div className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {member.expiry_date}
            </div>
            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {member.plan} ({member.plan_months} mo)
            </div>
          </div>

          <div
            className={`rounded-2xl p-3.5 ring-1 ${
              member.payment_status === "Paid"
                ? "bg-emerald-50/90 ring-emerald-200/60 dark:bg-emerald-500/10 dark:ring-emerald-500/20"
                : "bg-rose-50/90 ring-rose-200/60 dark:bg-rose-500/10 dark:ring-rose-500/20"
            }`}
          >
            <div
              className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                member.payment_status === "Paid"
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-rose-700 dark:text-rose-300"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Payment Status
            </div>
            <div className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white tabular-nums">
              ₹{member.fee.toLocaleString("en-IN")} • {member.payment_status}
            </div>
            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {member.last_payment_date
                ? `Paid ${member.last_payment_date}`
                : "Awaiting first payment"}
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
          <div className="flex items-center justify-between py-1">
            <span>Start Date</span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {member.start_date}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>Last Reminder</span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {member.last_reminder_date || "Never sent"}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>Last Payment Ref</span>
            <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-white">
              {member.last_payment_ref || "—"}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>WhatsApp Opt-In</span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {member.whatsapp_opt_in ? "Consented" : "Opted Out"}
            </span>
          </div>
        </div>

        {reminderNotice && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {reminderNotice}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={reminding}
            onClick={handleWhatsApp}
            className="flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#1E3A8A] shadow-xs transition hover:bg-blue-50 active:scale-[0.985] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
          >
            <MessageCircle className="h-4 w-4" />
            {reminding ? "Opening WhatsApp..." : "WhatsApp Reminder"}
          </button>

          <button
            type="button"
            onClick={() => onRecordPayment(member)}
            className="flex items-center justify-center gap-2 rounded-full bg-[#2563EB] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4ED8] active:scale-[0.985]"
          >
            <CreditCard className="h-4 w-4" />
            Record Payment
          </button>
        </div>
      </div>
    </div>
  );
}
