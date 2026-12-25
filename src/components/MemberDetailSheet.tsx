"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  PauseCircle,
  Pencil,
  Phone,
  PlayCircle,
  QrCode,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { MemberQrPass } from "@/components/MemberQrPass";
import {
  formatDisplayDate,
  formatPhoneDisplay,
  getDaysLeft,
  getMemberLifecycleStatus,
  getTodayIST,
} from "@/lib/membership";
import type { Member, MembershipPlan, UpdateMemberInput } from "@/types/gym";

const PLANS: MembershipPlan[] = [
  "Monthly",
  "Quarterly",
  "Half-yearly",
  "Yearly",
];

type SheetMode = "view" | "edit" | "qr";

export function MemberDetailSheet({
  member,
  reminderWindowDays,
  gymName = "Zeus Fitness",
  canDeleteMembers = true,
  canEditExpiry = true,
  onClose,
  onRecordPayment,
  onSendReminder,
  onUpdateMember,
  onDeleteMember,
}: {
  member: Member | null;
  reminderWindowDays: number;
  gymName?: string;
  canDeleteMembers?: boolean;
  canEditExpiry?: boolean;
  onClose: () => void;
  onRecordPayment: (member: Member) => void;
  onSendReminder: (member: Member) => Promise<{ whatsappUrl: string }>;
  onUpdateMember?: (input: UpdateMemberInput) => Promise<Member>;
  onDeleteMember?: (memberId: string) => Promise<void>;
}) {
  const [reminding, setReminding] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<SheetMode>("view");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPlan, setEditPlan] = useState<MembershipPlan>("Monthly");
  const [editFee, setEditFee] = useState("");
  const [editExpiry, setEditExpiry] = useState("");
  const [editOptIn, setEditOptIn] = useState(true);
  const [editNotes, setEditNotes] = useState("");

  useEffect(() => {
    if (member) {
      setMode("view");
      setConfirmDelete(false);
      setReminderNotice(null);
      setActionError(null);
      setEditName(member.name);
      setEditPhone(member.phone.replace(/^91/, ""));
      setEditPlan(member.plan);
      setEditFee(String(member.fee));
      setEditExpiry(member.expiry_date);
      setEditOptIn(member.whatsapp_opt_in);
      setEditNotes(member.notes ?? "");
    }
  }, [member]);

  if (!member) return null;

  const today = getTodayIST();
  const daysLeft = getDaysLeft(member.expiry_date, today);
  const lifecycle = getMemberLifecycleStatus(
    member.expiry_date,
    today,
    reminderWindowDays
  );

  const handleWhatsApp = async () => {
    if (!member.whatsapp_opt_in) {
      setActionError(
        "Member has opted out of WhatsApp reminders. Enable opt-in in Edit first."
      );
      return;
    }
    setActionError(null);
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

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMember) return;
    setActionError(null);
    setSaving(true);
    try {
      await onUpdateMember({
        member_id: member.member_id,
        name: editName,
        phone: editPhone,
        plan: editPlan,
        fee: Number(editFee),
        ...(canEditExpiry ? { expiry_date: editExpiry } : {}),
        whatsapp_opt_in: editOptIn,
        notes: editNotes,
      });
      setMode("view");
      setReminderNotice("Member details updated.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not save changes."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFreeze = async () => {
    if (!onUpdateMember) return;
    setActionError(null);
    setSaving(true);
    try {
      await onUpdateMember({
        member_id: member.member_id,
        frozen: !member.frozen,
      });
      setReminderNotice(
        !member.frozen ? "Membership paused." : "Membership resumed."
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update freeze status."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDeleteMember || !canDeleteMembers) return;
    setActionError(null);
    setSaving(true);
    try {
      await onDeleteMember(member.member_id);
      onClose();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete member."
      );
      setSaving(false);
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
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] ms-glass-shell p-5 pb-8 lg:rounded-[28px] lg:p-6"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--color-border)] lg:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--color-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                {member.member_id}
              </span>
              {member.frozen && (
                <span className="ms-badge ms-badge--warning">Paused</span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  lifecycle === "active"
                    ? "bg-[#2D8A56]/15 text-[var(--color-success)]"
                    : lifecycle === "expiring_soon"
                    ? "bg-[#C4841D]/15 text-[var(--color-warning)]"
                    : "bg-[#C0392B]/15 text-[var(--color-error)]"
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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === "qr" ? "view" : "qr"));
                setActionError(null);
              }}
              aria-label="Member QR Pass"
              className={`flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
                mode === "qr"
                  ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                  : "bg-[var(--color-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              QR
            </button>

            {onUpdateMember && (
              <button
                type="button"
                onClick={() => {
                  setMode((m) => (m === "edit" ? "view" : "edit"));
                  setConfirmDelete(false);
                  setActionError(null);
                }}
                aria-label={mode === "edit" ? "Cancel edit" : "Edit member"}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                  mode === "edit"
                    ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                    : "bg-[var(--color-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                {mode === "edit" ? "View" : "Edit"}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close member details"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-text-secondary)] transition hover:text-[var(--color-text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {actionError && (
          <div className="mt-3 flex items-center gap-2 rounded-[14px] border border-[var(--color-error)]/40 bg-[#C0392B]/12 px-3.5 py-2.5 text-xs font-semibold text-[var(--color-error)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {mode === "qr" ? (
          <MemberQrPass member={member} gymName={gymName} />
        ) : mode === "edit" ? (
          <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="ms-field h-11 w-full px-3.5 text-sm font-medium"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                WhatsApp Number
              </label>
              <input
                type="tel"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="ms-field h-11 w-full px-3.5 text-sm font-medium"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                Plan
              </label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {PLANS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setEditPlan(p)}
                    className={`rounded-full py-2 text-xs font-semibold transition ${
                      editPlan === p
                        ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                        : "ms-btn-secondary"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                  Fee (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editFee}
                  onChange={(e) => setEditFee(e.target.value)}
                  className="ms-field h-11 w-full px-3.5 text-sm font-semibold"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                    Expiry Date
                  </label>
                  {!canEditExpiry && (
                    <span className="text-[10px] text-[var(--color-warning)]">
                      Owner only
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  required
                  disabled={!canEditExpiry}
                  value={editExpiry}
                  onChange={(e) => setEditExpiry(e.target.value)}
                  className="ms-field h-11 w-full px-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                Notes
              </label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Trainer goal, injury note, or payment note..."
                className="ms-field w-full px-3.5 py-2.5 text-xs"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-[14px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] px-3.5 py-2.5 text-xs">
              <input
                type="checkbox"
                checked={editOptIn}
                onChange={(e) => setEditOptIn(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              <span className="font-semibold text-[var(--color-text-primary)]">
                WhatsApp renewal reminders opted in
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {onDeleteMember && canDeleteMembers && (
                <div>
                  {confirmDelete ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDelete}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-error)] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-error)]/30 bg-[#C0392B]/10 px-4 py-2 text-xs font-semibold text-[var(--color-error)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="ms-btn-primary ml-auto px-6 py-2.5 text-xs font-semibold disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <>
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
                      ? "text-[var(--color-success)]"
                      : "text-[var(--color-error)]"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Payment
                </div>
                <div className="mt-1 font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums">
                  ₹{member.fee.toLocaleString("en-IN")} · {member.payment_status}
                </div>
                <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  {member.last_payment_date
                    ? `Paid ${formatDisplayDate(member.last_payment_date, {
                        includeYear: true,
                      })}`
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
                <span>Last Check-In</span>
                <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {member.last_checkin_date
                    ? formatDisplayDate(member.last_checkin_date, {
                        includeYear: true,
                      })
                    : "No visits yet"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span>Last Reminder</span>
                <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {member.last_reminder_date
                    ? formatDisplayDate(member.last_reminder_date, {
                        includeYear: true,
                      })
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
                  <ShieldCheck
                    className={`h-3.5 w-3.5 ${
                      member.whatsapp_opt_in
                        ? "text-[var(--color-success)]"
                        : "text-[var(--color-warning)]"
                    }`}
                  />
                  {member.whatsapp_opt_in ? "Enabled" : "Opted out"}
                </span>
              </div>
              {member.notes && (
                <div className="mt-1.5 border-t border-[var(--color-border)]/50 pt-2 text-[11px]">
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    Note:
                  </span>{" "}
                  {member.notes}
                </div>
              )}
            </div>

            {reminderNotice && (
              <div className="mt-3 flex items-center gap-2 rounded-[16px] bg-[#2D8A56]/15 px-3.5 py-2.5 text-xs font-semibold text-[var(--color-success)]">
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

            {onUpdateMember && (
              <button
                type="button"
                disabled={saving}
                onClick={handleToggleFreeze}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold text-[var(--color-text-secondary)] transition hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]"
              >
                {member.frozen ? (
                  <>
                    <PlayCircle className="h-3.5 w-3.5" />
                    Resume Membership
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-3.5 w-3.5" />
                    Pause / Freeze Membership
                  </>
                )}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
