"use client";

import { CreditCard, MessageCircle } from "lucide-react";
import {
  formatDisplayDate,
  getDaysLeft,
  getMemberLifecycleStatus,
  getTodayIST,
} from "@/lib/membership";
import type { Member } from "@/types/gym";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ZF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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

  const statusPill =
    lifecycle === "active"
      ? {
          text: `${daysLeft}d left`,
          cls: "bg-[#2D8A56]/12 text-[#2D8A56] ring-1 ring-[#2D8A56]/25 dark:bg-[#2D8A56]/20 dark:text-[#6ee7a8]",
        }
      : lifecycle === "expiring_soon"
      ? {
          text: daysLeft === 0 ? "Due today" : `${daysLeft}d left`,
          cls: "bg-[#C4841D]/15 text-[#9a6510] ring-1 ring-[#C4841D]/30 dark:bg-[#C4841D]/20 dark:text-[#fbbf24]",
        }
      : {
          text: `Exp ${Math.abs(daysLeft)}d`,
          cls: "bg-[#C0392B]/12 text-[#C0392B] ring-1 ring-[#C0392B]/25 dark:bg-[#C0392B]/20 dark:text-[#f28b82]",
        };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(member)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(member);
        }
      }}
      className="flex cursor-pointer flex-col justify-between rounded-[24px] ms-glass-strong p-3 transition hover:-translate-y-0.5 hover:border-[var(--color-accent)] hover:shadow-[var(--shadow-lg)] active:scale-[0.99]"
    >
      <div>
        <div className="rounded-[16px] bg-[var(--color-elevated)]/80 p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-strong)] font-display text-xs font-bold text-[var(--on-strong)]">
              {getInitials(member.name)}
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusPill.cls}`}
            >
              {statusPill.text}
            </span>
          </div>

          <div className="mt-2.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            {member.plan} • {member.plan_months} mo
          </div>
        </div>

        <div className="px-0.5 pt-3">
          <h3 className="line-clamp-1 text-[14px] font-bold tracking-[-0.01em] text-[var(--color-text-primary)] sm:text-[15px]">
            {member.name}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
            Exp {formatDisplayDate(member.expiry_date)} •{" "}
            <span
              className={
                member.payment_status === "Paid"
                  ? "font-semibold text-[#2D8A56] dark:text-[#6ee7a8]"
                  : "font-semibold text-[#C0392B] dark:text-[#f28b82]"
              }
            >
              {member.payment_status}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 px-0.5 pt-1">
        <div className="font-display text-[14.5px] font-bold text-[var(--color-text-primary)] tabular-nums">
          ₹{member.fee.toLocaleString("en-IN")}
        </div>

        {member.payment_status === "Pending" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickPay(member);
            }}
            className="ms-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 text-[11px] font-semibold"
          >
            <CreditCard className="h-3 w-3" />
            Pay
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickRemind(member);
            }}
            className="ms-btn-secondary inline-flex items-center gap-1 px-3.5 py-1.5 text-[11px] font-semibold"
          >
            <MessageCircle className="h-3 w-3 text-[var(--color-accent)]" />
            Remind
          </button>
        )}
      </div>
    </div>
  );
}
