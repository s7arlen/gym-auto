"use client";

import { CreditCard, MessageCircle } from "lucide-react";
import {
  formatDisplayDate,
  formatPhoneDisplay,
  getDaysLeft,
  getMemberLifecycleStatus,
  getTodayIST,
} from "@/lib/membership";
import type { Member } from "@/types/gym";

export function MemberCard({
  member,
  reminderWindowDays,
  onSelect,
  onQuickPay,
  onQuickRemind,
}: {
  member: Member;
  reminderWindowDays: number;
  onSelect: (member: Member) => void;
  onQuickPay: (member: Member) => void;
  onQuickRemind: (member: Member) => void;
}) {
  const today = getTodayIST();
  const daysLeft = getDaysLeft(member.expiry_date, today);
  const lifecycle = getMemberLifecycleStatus(
    member.expiry_date,
    today,
    reminderWindowDays
  );

  const statusBadge = member.frozen
    ? { text: "Paused", cls: "ms-badge ms-badge--warning" }
    : lifecycle === "active"
    ? { text: `${daysLeft}d left`, cls: "ms-badge ms-badge--success" }
    : lifecycle === "expiring_soon"
    ? {
        text: daysLeft === 0 ? "Due today" : `${daysLeft}d left`,
        cls: "ms-badge ms-badge--warning",
      }
    : { text: `Expired ${Math.abs(daysLeft)}d`, cls: "ms-badge ms-badge--danger" };

  const isPending = member.payment_status === "Pending";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(member)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(member);
        }
      }}
      className="ms-card ms-report-card flex cursor-pointer flex-col justify-between gap-5 p-6 active:scale-[0.99]"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-[1.25rem] font-bold leading-snug tracking-[-0.02em] text-[var(--color-text-primary)]">
              {member.name}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
              {formatPhoneDisplay(member.phone)}
            </p>
          </div>
          <span className={`shrink-0 ${statusBadge.cls}`}>{statusBadge.text}</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--field-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)]">
            {member.plan} · ₹{member.fee.toLocaleString("en-IN")}
          </span>
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--field-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
            Exp {formatDisplayDate(member.expiry_date)}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              isPending
                ? "border-[var(--color-error)]/30 bg-[#C0392B]/10 text-[var(--color-error)]"
                : "border-[var(--color-success)]/30 bg-[#2D8A56]/10 text-[var(--color-success)]"
            }`}
          >
            {member.payment_status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickRemind(member);
          }}
          className={`ms-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-4 text-xs font-semibold ${
            isPending ? "" : "col-span-2"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5 text-[var(--color-accent)]" />
          {isPending ? "Remind" : "Send Reminder"}
        </button>

        {isPending && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickPay(member);
            }}
            className="ms-btn-primary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-4 text-xs font-semibold"
          >
            <CreditCard className="h-3.5 w-3.5" />
            Pay
          </button>
        )}
      </div>
    </article>
  );
}
