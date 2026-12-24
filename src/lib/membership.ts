import type {
  DailyReportSummary,
  Member,
  MemberLifecycleStatus,
  MembershipPlan,
  RegisterMemberInput,
} from "@/types/gym";

export const PLAN_MONTHS: Record<MembershipPlan, number> = {
  Monthly: 1,
  Quarterly: 3,
  "Half-yearly": 6,
  Yearly: 12,
};

export const DEFAULT_PLAN_FEES: Record<MembershipPlan, number> = {
  Monthly: 1200,
  Quarterly: 3000,
  "Half-yearly": 5500,
  Yearly: 10000,
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

/**
 * Returns today's date in Asia/Kolkata (IST) formatted as YYYY-MM-DD.
 */
export function getTodayIST(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

/**
 * Parses a strict YYYY-MM-DD string into a UTC epoch timestamp (midnight UTC).
 * Throws if the format or calendar date is invalid (e.g. 2026-02-30).
 */
export function parseIsoDateToUtcMs(isoDate: string): number {
  if (!ISO_DATE_RE.test(isoDate)) {
    throw new Error(`Invalid date format: "${isoDate}". Expected YYYY-MM-DD.`);
  }
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    Number.isNaN(utc) ||
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    throw new Error(`Calendar date does not exist: "${isoDate}".`);
  }
  return utc;
}

/**
 * Formats UTC milliseconds into YYYY-MM-DD.
 */
export function formatUtcMsToIso(utcMs: number): string {
  const dt = new Date(utcMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an ISO YYYY-MM-DD date for human-readable UI display (e.g. "22 Dec" or "22 Dec 2026").
 * Falls back to the raw string if empty or invalid.
 */
export function formatDisplayDate(
  isoDate: string,
  options: { includeYear?: boolean } = {}
): string {
  if (!isoDate || !ISO_DATE_RE.test(isoDate)) return isoDate || "—";
  const [y, m, d] = isoDate.split("-").map(Number);
  const monthLabel = MONTH_SHORT[m - 1];
  if (!monthLabel) return isoDate;
  return options.includeYear ? `${d} ${monthLabel} ${y}` : `${d} ${monthLabel}`;
}

/**
 * Adds calendar months safely, clamping month-end days
 * (e.g. 2026-01-31 + 1 month -> 2026-02-28).
 */
export function addMonths(isoDate: string, months: number): string {
  parseIsoDateToUtcMs(isoDate);
  const [y, m, d] = isoDate.split("-").map(Number);
  const total = m - 1 + months;
  const targetYear = y + Math.floor(total / 12);
  const targetMonth = ((total % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);

  return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(
    clampedDay
  ).padStart(2, "0")}`;
}

/**
 * Shifts a YYYY-MM-DD date by a signed number of days.
 */
export function addDays(isoDate: string, days: number): string {
  const utc = parseIsoDateToUtcMs(isoDate);
  return formatUtcMsToIso(utc + days * MS_PER_DAY);
}

/**
 * Normalizes a 10-digit or 12-digit Indian mobile number into `91XXXXXXXXXX`.
 */
export function normalizeIndianPhone(rawPhone: string): string {
  let digits = String(rawPhone || "").replace(/\D/g, "");
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length !== 12 || !digits.startsWith("91") || !/^[6-9]\d{9}$/.test(digits.slice(2))) {
    throw new Error("Enter a valid 10-digit Indian WhatsApp number.");
  }
  return digits;
}

/**
 * Formats `919876543210` for clean display as `+91 98765 43210`.
 */
export function formatPhoneDisplay(phone: string): string {
  const clean = String(phone || "").replace(/\D/g, "");
  if (clean.length === 12 && clean.startsWith("91")) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
  }
  return phone;
}

/**
 * Computes signed days remaining until `expiryDate` relative to `today` (IST).
 * Positive = days left, 0 = expires today, negative = days past expiry.
 */
export function getDaysLeft(expiryDate: string, today: string = getTodayIST()): number {
  const expMs = parseIsoDateToUtcMs(expiryDate);
  const todayMs = parseIsoDateToUtcMs(today);
  return Math.round((expMs - todayMs) / MS_PER_DAY);
}

/**
 * Classifies a member into `active`, `expiring_soon`, or `expired`.
 */
export function getMemberLifecycleStatus(
  expiryDate: string,
  today: string = getTodayIST(),
  reminderWindowDays = 3
): MemberLifecycleStatus {
  const daysLeft = getDaysLeft(expiryDate, today);
  if (daysLeft < 0) return "expired";
  if (daysLeft <= reminderWindowDays) return "expiring_soon";
  return "active";
}

/**
 * Builds a normalized Member object from registration form input.
 */
export function buildMemberRecord(
  input: RegisterMemberInput,
  existingMember?: Member
): Member {
  const name = input.name.trim();
  if (!name) {
    throw new Error("Member name is required.");
  }
  const phone = normalizeIndianPhone(input.phone);
  const months = PLAN_MONTHS[input.plan];
  if (!months) {
    throw new Error("Invalid membership plan selected.");
  }
  if (!Number.isFinite(input.fee) || input.fee <= 0) {
    throw new Error("Fee must be greater than zero.");
  }
  parseIsoDateToUtcMs(input.start_date);

  return {
    member_id:
      existingMember?.member_id ||
      `GYM-${String(Date.now()).slice(-6)}`,
    name,
    phone,
    plan: input.plan,
    plan_months: months,
    fee: Math.round(input.fee),
    start_date: input.start_date,
    expiry_date: addMonths(input.start_date, months),
    payment_status: existingMember?.payment_status ?? "Pending",
    last_payment_date: existingMember?.last_payment_date ?? "",
    last_reminder_date: existingMember?.last_reminder_date ?? "",
    last_payment_ref: existingMember?.last_payment_ref ?? "",
    whatsapp_opt_in: input.whatsapp_opt_in,
  };
}

/**
 * Computes the next expiry_date upon recording a payment.
 * - First payment (`!member.last_payment_date`): preserves initial `expiry_date`
 *   already calculated from `start_date` during registration.
 * - Renewal: extends from `max(member.expiry_date, today)` by `plan_months`.
 */
export function computeRenewalExpiry(
  member: Member,
  today: string = getTodayIST()
): string {
  const isFirstPayment = !member.last_payment_date;
  if (isFirstPayment) {
    return member.expiry_date;
  }
  const baseDate = member.expiry_date > today ? member.expiry_date : today;
  return addMonths(baseDate, member.plan_months);
}

/**
 * Returns members eligible for a WhatsApp expiry reminder on `today`,
 * preventing duplicate same-day sends via `last_reminder_date`.
 */
export function filterMembersForReminder(
  members: Member[],
  options: {
    today?: string;
    windowDays?: number;
    paidOnly?: boolean;
    requireOptIn?: boolean;
  } = {}
): Member[] {
  const today = options.today ?? getTodayIST();
  const windowDays = options.windowDays ?? 3;
  const paidOnly = options.paidOnly ?? false;
  const requireOptIn = options.requireOptIn ?? false;

  return members.filter((m) => {
    if (!m.expiry_date || !m.phone) return false;
    if (m.last_reminder_date === today) return false;
    if (paidOnly && m.payment_status !== "Paid") return false;
    if (requireOptIn && !m.whatsapp_opt_in) return false;

    const daysLeft = getDaysLeft(m.expiry_date, today);
    return daysLeft >= 0 && daysLeft <= windowDays;
  });
}

export const DEFAULT_WHATSAPP_TEMPLATE =
  "Namaste {name}, your {gym_name} {plan} membership (ID: {member_id}) {timing}. Renewal fee: ₹{fee}. Visit the front desk or reply to renew. Thank you!";

/**
 * Builds the pre-filled WhatsApp click-to-chat reminder message and URL.
 */
export function buildWhatsAppReminderMessage(
  member: Member,
  today: string = getTodayIST(),
  options?: { template?: string; gymName?: string }
): string {
  const daysLeft = getDaysLeft(member.expiry_date, today);
  const timing =
    daysLeft === 0
      ? "expires today"
      : daysLeft > 0
      ? `expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${member.expiry_date})`
      : `expired on ${member.expiry_date}`;

  const template = options?.template?.trim() || DEFAULT_WHATSAPP_TEMPLATE;
  const gymName = options?.gymName?.trim() || "Zeus Fitness";

  return template
    .replace(/\{name\}/g, member.name)
    .replace(/\{gym_name\}/g, gymName)
    .replace(/\{plan\}/g, member.plan)
    .replace(/\{member_id\}/g, member.member_id)
    .replace(/\{timing\}/g, timing)
    .replace(/\{fee\}/g, String(member.fee))
    .replace(/\{expiry_date\}/g, member.expiry_date);
}

export function buildWhatsAppLink(
  member: Member,
  today: string = getTodayIST(),
  options?: { template?: string; gymName?: string }
): string {
  const cleanPhone = String(member.phone || "").replace(/\D/g, "");
  if (!cleanPhone) return "";
  const message = buildWhatsAppReminderMessage(member, today, options);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Aggregates Daily Owner Report counts & formatted summary text matching Workflow 4.
 */
export function buildDailyReport(
  members: Member[],
  today: string = getTodayIST(),
  reminderWindowDays = 3
): DailyReportSummary {
  const valid = members.filter((m) => Boolean(m.member_id));
  const activeMembers = valid.filter((m) => m.expiry_date >= today);
  const expiringSoonMembers = valid.filter((m) => {
    const left = getDaysLeft(m.expiry_date, today);
    return left >= 0 && left <= reminderWindowDays;
  });
  const expiredMembers = valid.filter(
    (m) => Boolean(m.expiry_date) && m.expiry_date < today
  );
  const pendingMembers = valid.filter((m) => m.payment_status === "Pending");

  const collectedAmount = valid
    .filter((m) => m.payment_status === "Paid")
    .reduce((sum, m) => sum + (Number(m.fee) || 0), 0);
  const pendingAmount = pendingMembers.reduce(
    (sum, m) => sum + (Number(m.fee) || 0),
    0
  );

  const formatNames = (list: Member[]) =>
    list.length > 0 ? list.map((m) => m.name).join(", ") : "None";

  const text = [
    `Zeus Fitness Daily Report (${today})`,
    `Active members: ${activeMembers.length}`,
    `Expiring within ${reminderWindowDays}d: ${expiringSoonMembers.length}`,
    `Expired memberships: ${expiredMembers.length} (${formatNames(expiredMembers)})`,
    `Pending payments: ${pendingMembers.length} (${formatNames(pendingMembers)})`,
  ].join("\n");

  return {
    date: today,
    total: valid.length,
    activeCount: activeMembers.length,
    expiringSoonCount: expiringSoonMembers.length,
    expiredCount: expiredMembers.length,
    pendingCount: pendingMembers.length,
    collectedAmount,
    pendingAmount,
    expiredMembers,
    pendingMembers,
    text,
  };
}
