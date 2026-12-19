"use client";

import { Check, CreditCard, MessageCircle } from "lucide-react";
import {
  getDaysLeft,
  getMemberLifecycleStatus,
  getTodayIST,
} from "@/lib/membership";
import type { Member, MembershipPlan } from "@/types/gym";

const PLAN_GRADIENTS: Record<MembershipPlan, string> = {
  Monthly: "from-blue-600 via-blue-700 to-indigo-800",
  Quarterly: "from-sky-500 via-blue-600 to-blue-800",
  "Half-yearly": "from-indigo-600 via-blue-700 to-slate-900",
  Yearly: "from-slate-800 via-blue-900 to-indigo-950",
};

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
          cls: "text-emerald-700",
          showCheck: true,
        }
      : lifecycle === "expiring_soon"
      ? {
          text: daysLeft === 0 ? "Due Today" : `${daysLeft}d left`,
          cls: "text-blue-700",
          showCheck: false,
        }
      : {
          text: `Exp ${Math.abs(daysLeft)}d`,
          cls: "text-rose-700",
          showCheck: false,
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
      className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-xs transition hover:border-blue-300 hover:shadow-md active:scale-[0.99] dark:border-slate-800 dark:bg-[#111827] dark:hover:border-blue-500/40 sm:p-3"
    >
      {/* Visual Avatar / Plan Banner Header (FarmConnect Card Frame Pattern) */}
      <div>
        <div
          className={`relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${PLAN_GRADIENTS[member.plan]}`}
        >
          {/* Subtle geometric pattern */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            viewBox="0 0 200 120"
            preserveAspectRatio="none"
          >
            <circle cx="170" cy="20" r="55" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
            <circle cx="30" cy="110" r="45" fill="none" stroke="#93C5FD" strokeWidth="1.2" />
          </svg>

          {/* Top-left crisp white status pill */}
          <span
            className={`absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold shadow-xs backdrop-blur-xs ${statusPill.cls}`}
          >
            {statusPill.showCheck && <Check className="h-2.5 w-2.5 stroke-[3]" />}
            {statusPill.text}
          </span>

          {/* Top-right circular quick WhatsApp button */}
          <button
            type="button"
            aria-label={`Send WhatsApp reminder to ${member.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onQuickRemind(member);
            }}
            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#1E3A8A] shadow-xs transition hover:scale-105 hover:bg-white active:scale-95"
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </button>

          {/* Centered Monogram Avatar */}
          <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/20 font-display text-sm font-bold tracking-tight text-white ring-2 ring-white/40 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
            {getInitials(member.name)}
          </div>

          {/* Bottom-left plan pill */}
          <span className="absolute bottom-2 left-2 rounded-full bg-slate-950/50 px-2 py-0.5 text-[9.5px] font-semibold text-white backdrop-blur-xs">
            {member.plan} • {member.plan_months}m
          </span>
        </div>

        {/* Clean 2-line Info Block */}
        <div className="px-0.5 pt-2.5">
          <h3 className="line-clamp-1 text-[13.5px] font-semibold text-[#0F172A] dark:text-white sm:text-[14.5px]">
            {member.name}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Exp {member.expiry_date} •{" "}
            <span
              className={
                member.payment_status === "Paid"
                  ? "font-semibold text-emerald-600 dark:text-emerald-400"
                  : "font-semibold text-rose-600 dark:text-rose-400"
              }
            >
              {member.payment_status}
            </span>
          </p>
        </div>
      </div>

      {/* Split Footer: Bold Fee + Royal Blue Pill CTA */}
      <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5 pt-1">
        <div className="font-display text-[14px] font-bold text-[#0F172A] dark:text-white tabular-nums">
          ₹{member.fee.toLocaleString("en-IN")}
        </div>

        {member.payment_status === "Pending" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickPay(member);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#1D4ED8] active:scale-95"
          >
            <CreditCard className="h-3 w-3" />
            + Pay
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickRemind(member);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-bold text-[#1E3A8A] ring-1 ring-blue-200/80 transition hover:bg-blue-100 active:scale-95 dark:bg-blue-500/15 dark:text-sky-300 dark:ring-blue-500/30"
          >
            <MessageCircle className="h-3 w-3" />
            Remind
          </button>
        )}
      </div>
    </div>
  );
}
