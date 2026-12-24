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
  formatDisplayDate,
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#191D23]/55 backdrop-blur-sm lg:items-center lg:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Member details for ${member.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[28px] ms-glass-shell p-5 pb-8 lg:rounded-[28px] lg:p-6"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--color-border)] lg:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--color-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                {member.member_id}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  lifecycle === "active"
                    ? "bg-[#2D8A56]/15 text-[#2D8A56] dark:text-[#6ee7a8]"
                    : lifecycle === "expiring_soon"
                    ? "bg-[#C4841D]/15 text-[#9a6510] dark:text-[#fbbf24]"
                    : "bg-[#C0392B]/15 text-[#C0392B] dark:text-[#f28b82]"
                }`}
              >
                {daysLeft === 0
                  ? "Expires today"
                  : daysLeft > 0
                  ? `${daysLeft}d remaining`
                  : `Expired ${Math.abs(daysLeft)}d ago`}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              {member.name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)]">
              <Phone className="h-3.5 w-3.5" />
              {formatPhoneDisplay(member.phone)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close member details"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-text-secondary)] transition hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-[16px] bg-[var(--color-elevated)]/85 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
              <Calendar className="h-3.5 w-3.5" />
              Expiry Date
            </div>
            <div className="mt-1 font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatDisplayDate(member.expiry_date, { includeYear: true })}
            </div>
            <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              {member.plan} ({member.plan_months} mo)
            </div>
          </div>

          <div
            className={`rounded-[16px] p-3.5 ${
              member.payment_status === "Paid"
                ? "bg-[#2D8A56]/12 dark:bg-[#2D8A56]/20"
                : "bg-[#C0392B]/12 dark:bg-[#C0392B]/20"
            }`}
          >
            <div
              className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${
                member.payment_status === "Paid"
                  ? "text-[#2D8A56] dark:text-[#6ee7a8]"
                  : "text-[#C0392B] dark:text-[#f28b82]"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Payment
            </div>
            <div className="mt-1 font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums">
              ₹{member.fee.toLocaleString("en-IN")} • {member.payment_status}
            </div>
            <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              {member.last_payment_date
                ? `Paid ${formatDisplayDate(member.last_payment_date, { includeYear: true })}`
                : "Awaiting payment"}
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs text-[var(--color-text-secondary)]">
          <div className="flex items-center justify-between py-1">
            <span>Start Date</span>
            <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatDisplayDate(member.start_date, { includeYear: true })}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>Last Reminder</span>
            <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
              {member.last_reminder_date
                ? formatDisplayDate(member.last_reminder_date, { includeYear: true })
                : "Never sent"}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>Payment Ref</span>
            <span className="font-mono text-[11px] font-semibold text-[var(--color-text-primary)]">
              {member.last_payment_ref || "—"}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>WhatsApp Updates</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-primary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2D8A56]" />
              {member.whatsapp_opt_in ? "Enabled" : "Disabled"}
            </span>
          </div>
        </div>

        {reminderNotice && (
          <div className="mt-3 flex items-center gap-2 rounded-[16px] bg-[#2D8A56]/15 px-3.5 py-2.5 text-xs font-semibold text-[#2D8A56] dark:text-[#6ee7a8]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {reminderNotice}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={reminding}
            onClick={handleWhatsApp}
            className="ms-btn-secondary flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <MessageCircle className="h-4 w-4 text-[var(--color-accent)]" />
            {reminding ? "Opening WhatsApp..." : "WhatsApp Reminder"}
          </button>

          <button
            type="button"
            onClick={() => onRecordPayment(member)}
            className="ms-btn-primary flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
          >
            <CreditCard className="h-4 w-4" />
            Record Payment
          </button>
        </div>
      </div>
    </div>
  );
}
