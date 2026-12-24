"use client";

import React, { useState } from "react";
import { CheckCircle2, Copy, MessageCircle, X } from "lucide-react";
import {
  buildWhatsAppLink,
  buildWhatsAppReminderMessage,
  formatDisplayDate,
  formatPhoneDisplay,
  getTodayIST,
} from "@/lib/membership";
import type { Member } from "@/types/gym";

export function BulkReminderSheet({
  open,
  targets,
  paidOnly,
  windowDays,
  onClose,
  onSendAll,
}: {
  open: boolean;
  targets: Member[];
  paidOnly: boolean;
  windowDays: number;
  onClose: () => void;
  onSendAll: (targets: Member[]) => Promise<{ count: number }>;
}) {
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [doneCount, setDoneCount] = useState<number | null>(null);

  if (!open) return null;

  const today = getTodayIST();

  const handleCopyMessage = async (member: Member) => {
    try {
      await navigator.clipboard.writeText(
        buildWhatsAppReminderMessage(member, today)
      );
      setCopiedId(member.member_id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleMarkAllSent = async () => {
    if (targets.length === 0) return;
    setSending(true);
    try {
      const res = await onSendAll(targets);
      setDoneCount(res.count);
    } finally {
      setSending(false);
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
        aria-label="Bulk WhatsApp reminder queue"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] ms-glass-shell p-5 pb-8 lg:rounded-[28px] lg:p-6"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--color-border)] lg:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
              Reminder Queue
            </p>
            <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              {targets.length} Eligible Member{targets.length === 1 ? "" : "s"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              Expiring within {windowDays} days · Opted in ·{" "}
              {paidOnly ? "Paid only" : "All payment statuses"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder queue"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-text-secondary)] transition hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {doneCount !== null && (
          <div className="mt-4 flex items-center gap-2 rounded-[16px] bg-[#2D8A56]/15 px-4 py-3 text-xs font-semibold text-[var(--color-success)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Logged reminders for {doneCount} member{doneCount === 1 ? "" : "s"} today.
          </div>
        )}

        <div className="mt-4 space-y-2.5">
          {targets.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[var(--color-border)] p-6 text-center text-xs text-[var(--color-text-secondary)]">
              Everyone eligible has already been reminded today.
            </div>
          ) : (
            targets.map((m) => {
              const url = buildWhatsAppLink(m, today);
              return (
                <div
                  key={m.member_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-3.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {m.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                      {formatPhoneDisplay(m.phone)} · Exp{" "}
                      {formatDisplayDate(m.expiry_date)} · ₹
                      {m.fee.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(m)}
                      className="ms-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === m.member_id ? "Copied" : "Copy"}
                    </button>
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ms-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold no-underline hover:no-underline"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {targets.length > 0 && (
          <button
            type="button"
            disabled={sending}
            onClick={handleMarkAllSent}
            className="ms-btn-primary mt-5 flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {sending
              ? "Logging reminders..."
              : `Log All ${targets.length} Reminders`}
          </button>
        )}
      </div>
    </div>
  );
}
