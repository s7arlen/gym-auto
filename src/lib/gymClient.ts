import { createSeedMembers } from "@/data/seedMembers";
import {
  DEFAULT_PLAN_FEES,
  buildMemberRecord,
  computeRenewalExpiry,
  getTodayIST,
  normalizeIndianPhone,
} from "@/lib/membership";
import type {
  AppSettings,
  Member,
  PaymentActivity,
  RecordPaymentInput,
  RecordPaymentResult,
  RegisterMemberInput,
  RegisterMemberResult,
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
};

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
