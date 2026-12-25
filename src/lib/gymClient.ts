import { createSeedMembers } from "@/data/seedMembers";
import {
  DEFAULT_PLAN_FEES,
  DEFAULT_WHATSAPP_TEMPLATE,
  PLAN_MONTHS,
  addMonths,
  buildMemberRecord,
  computeRenewalExpiry,
  getDaysLeft,
  getTodayIST,
  normalizeIndianPhone,
  parseIsoDateToUtcMs,
} from "@/lib/membership";
import type {
  ActivityLogEntry,
  AppSettings,
  CheckInStatus,
  Member,
  PaymentActivity,
  RecordPaymentInput,
  RecordPaymentResult,
  RegisterMemberInput,
  RegisterMemberResult,
  UpdateMemberInput,
} from "@/types/gym";

export const DEFAULT_SETTINGS: AppSettings = {
  mode: "demo",
  role: "owner",
  reminderWindowDays: 3,
  remindPaidOnly: false,
  defaultFees: { ...DEFAULT_PLAN_FEES },
  n8nEndpoints: {
    registerPath: "/webhook/zeus-register",
    membersPath: "/webhook/zeus-members",
    paymentPath: "/webhook/zeus-payment",
    remindPath: "/webhook/zeus-remind",
  },
  gymProfile: {
    name: "Zeus Fitness",
    phone: "+91 98765 00000",
    address: "2nd Floor, MG Road, Pune",
    upiId: "zeusfitness@okicici",
  },
  whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
  staffAccounts: [
    {
      id: "staff-owner-1",
      name: "Gym Owner",
      email: "owner@zeusfitness.in",
      role: "owner",
      active: true,
      canDeleteMembers: true,
      canEditExpiry: true,
    },
    {
      id: "staff-desk-1",
      name: "Front Desk",
      email: "desk@zeusfitness.in",
      role: "front_desk",
      active: true,
      canDeleteMembers: false,
      canEditExpiry: false,
    },
  ],
};

export function createSeedLogs(members: Member[]): ActivityLogEntry[] {
  const firstPaid = members.find((m) => m.payment_status === "Paid");
  const today = getTodayIST();
  const list: ActivityLogEntry[] = [
    {
      id: "log-seed-1",
      timestamp: `${today}T09:00:00`,
      actorEmail: "owner@zeusfitness.in",
      actorRole: "owner",
      category: "system",
      title: "Workspace initialized",
      detail: `Loaded ${members.length} gym member records`,
    },
  ];
  if (firstPaid) {
    list.unshift({
      id: "log-seed-2",
      timestamp: `${firstPaid.last_payment_date || today}T10:30:00`,
      actorEmail: "desk@zeusfitness.in",
      actorRole: "front_desk",
      category: "payment",
      title: `Payment recorded · ${firstPaid.name}`,
      detail: `₹${firstPaid.fee.toLocaleString("en-IN")} (${firstPaid.plan})`,
    });
  }
  return list;
}

export function createSeedPayments(members: Member[]): PaymentActivity[] {
  return members
    .filter((m) => m.payment_status === "Paid" && m.last_payment_date)
    .slice(0, 4)
    .map((m, idx) => ({
      id: `pay-seed-${idx + 1}`,
      member_id: m.member_id,
      member_name: m.name,
      phone: m.phone,
      amount: m.fee,
      mode: m.last_payment_ref.startsWith("plink") ? "Razorpay" : "UPI",
      payment_ref: m.last_payment_ref || `seed-ref-${idx + 1}`,
      paid_at: m.last_payment_date,
      new_expiry: m.expiry_date,
    }));
}

export function upsertDemoMember(
  members: Member[],
  input: RegisterMemberInput
): { members: Member[]; result: RegisterMemberResult } {
  const normalizedPhone = normalizeIndianPhone(input.phone);
  const existingIndex = members.findIndex((m) => m.phone === normalizedPhone);
  const existing = existingIndex >= 0 ? members[existingIndex] : undefined;
  const nextMember = buildMemberRecord(input, existing);

  if (existingIndex >= 0) {
    const updated = [...members];
    updated[existingIndex] = nextMember;
    return { members: updated, result: { member: nextMember, isUpdate: true } };
  }

  return {
    members: [nextMember, ...members],
    result: { member: nextMember, isUpdate: false },
  };
}

export function updateDemoMember(
  members: Member[],
  input: UpdateMemberInput
): { members: Member[]; member: Member } {
  const index = members.findIndex((m) => m.member_id === input.member_id);
  if (index < 0) {
    throw new Error("Member not found.");
  }

  const current = members[index];
  const nextName =
    input.name !== undefined ? input.name.trim() : current.name;
  if (!nextName) {
    throw new Error("Member name is required.");
  }

  const nextPhone =
    input.phone !== undefined
      ? normalizeIndianPhone(input.phone)
      : current.phone;

  const duplicatePhone = members.some(
    (m) => m.member_id !== current.member_id && m.phone === nextPhone
  );
  if (duplicatePhone) {
    throw new Error("Another member already uses this WhatsApp number.");
  }

  const nextPlan = input.plan ?? current.plan;
  const nextMonths = PLAN_MONTHS[nextPlan];
  const nextFee = input.fee !== undefined ? Math.round(input.fee) : current.fee;
  if (!Number.isFinite(nextFee) || nextFee <= 0) {
    throw new Error("Fee must be greater than zero.");
  }

  const nextStart = input.start_date ?? current.start_date;
  parseIsoDateToUtcMs(nextStart);

  let nextExpiry = current.expiry_date;
  if (input.expiry_date) {
    parseIsoDateToUtcMs(input.expiry_date);
    nextExpiry = input.expiry_date;
  } else if (
    input.plan !== undefined ||
    input.start_date !== undefined
  ) {
    nextExpiry = addMonths(nextStart, nextMonths);
  }

  const updated: Member = {
    ...current,
    name: nextName,
    phone: nextPhone,
    plan: nextPlan,
    plan_months: nextMonths,
    fee: nextFee,
    start_date: nextStart,
    expiry_date: nextExpiry,
    whatsapp_opt_in: input.whatsapp_opt_in ?? current.whatsapp_opt_in,
    frozen: input.frozen !== undefined ? input.frozen : current.frozen,
    notes: input.notes !== undefined ? input.notes.trim() : current.notes,
  };

  const nextMembers = [...members];
  nextMembers[index] = updated;
  return { members: nextMembers, member: updated };
}

export function deleteDemoMember(
  members: Member[],
  memberId: string
): Member[] {
  return members.filter((m) => m.member_id !== memberId);
}

export function resolveOperatorPermissions(
  settings: AppSettings,
  sessionEmail: string | null
): { canDeleteMembers: boolean; canEditExpiry: boolean } {
  if (settings.role === "owner") {
    return { canDeleteMembers: true, canEditExpiry: true };
  }
  const normalized = sessionEmail?.trim().toLowerCase();
  const matched =
    (normalized &&
      settings.staffAccounts.find(
        (s) =>
          s.role === "front_desk" &&
          s.email.trim().toLowerCase() === normalized
      )) ||
    settings.staffAccounts.find((s) => s.role === "front_desk");

  if (!matched) {
    return { canDeleteMembers: false, canEditExpiry: false };
  }
  return {
    canDeleteMembers: matched.canDeleteMembers,
    canEditExpiry: matched.canEditExpiry,
  };
}

export function evaluateMemberCheckIn(
  member: Member,
  today: string = getTodayIST(),
  reminderWindowDays = 3
): { status: CheckInStatus; note: string } {
  if (member.frozen) {
    return { status: "blocked", note: "Membership paused" };
  }
  const daysLeft = getDaysLeft(member.expiry_date, today);
  if (daysLeft < 0) {
    return {
      status: "blocked",
      note: `Expired ${Math.abs(daysLeft)}d ago`,
    };
  }
  if (member.payment_status === "Pending") {
    return { status: "warning", note: "Payment pending" };
  }
  if (daysLeft <= reminderWindowDays) {
    return {
      status: "warning",
      note: daysLeft === 0 ? "Expires today" : `Expiring in ${daysLeft}d`,
    };
  }
  return { status: "allowed", note: `Active · ${daysLeft}d left` };
}

export function applyDemoPayment(
  members: Member[],
  input: RecordPaymentInput,
  today: string = getTodayIST()
): {
  members: Member[];
  result: RecordPaymentResult;
  activity: PaymentActivity;
} {
  const normalizedPhone = input.phone
    ? normalizeIndianPhone(input.phone)
    : undefined;
  const index = members.findIndex((m) =>
    input.member_id
      ? m.member_id === input.member_id
      : normalizedPhone
      ? m.phone === normalizedPhone
      : false
  );

  if (index < 0) {
    throw new Error("No member found matching that ID or phone number.");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  const current = members[index];
  const ref =
    input.payment_ref?.trim() ||
    `${input.mode === "Razorpay" ? "plink" : "manual"}-${Date.now()}`;

  if (current.last_payment_ref && current.last_payment_ref === ref) {
    return {
      members,
      result: {
        member: current,
        duplicateRef: true,
        previousExpiry: current.expiry_date,
      },
      activity: {
        id: `pay-${Date.now()}`,
        member_id: current.member_id,
        member_name: current.name,
        phone: current.phone,
        amount: input.amount,
        mode: input.mode,
        payment_ref: ref,
        paid_at: today,
        new_expiry: current.expiry_date,
      },
    };
  }

  const newExpiry = computeRenewalExpiry(current, today);
  const updatedMember: Member = {
    ...current,
    payment_status: "Paid",
    last_payment_date: today,
    expiry_date: newExpiry,
    last_payment_ref: ref,
  };

  const nextMembers = [...members];
  nextMembers[index] = updatedMember;

  return {
    members: nextMembers,
    result: {
      member: updatedMember,
      duplicateRef: false,
      previousExpiry: current.expiry_date,
    },
    activity: {
      id: `pay-${Date.now()}`,
      member_id: updatedMember.member_id,
      member_name: updatedMember.name,
      phone: updatedMember.phone,
      amount: Math.round(input.amount),
      mode: input.mode,
      payment_ref: ref,
      paid_at: today,
      new_expiry: newExpiry,
    },
  };
}

export function getInitialDemoState(): {
  members: Member[];
  payments: PaymentActivity[];
} {
  const members = createSeedMembers();
  return {
    members,
    payments: createSeedPayments(members),
  };
}

export async function fetchLiveApi<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & {
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}
