import {
  DEFAULT_PLAN_FEES,
  PLAN_MONTHS,
  addMonths,
  getTodayIST,
  normalizeIndianPhone,
  parseIsoDateToUtcMs,
} from "@/lib/membership";
import type { Member, MembershipPlan, PaymentStatus } from "@/types/gym";

export interface CsvImportError {
  row: number;
  message: string;
}

export interface CsvImportPreview {
  validMembers: Member[];
  errors: CsvImportError[];
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizePlan(raw: string): MembershipPlan | null {
  const val = raw.trim().toLowerCase();
  if (val === "monthly" || val === "1" || val === "1m") return "Monthly";
  if (val === "quarterly" || val === "3" || val === "3m") return "Quarterly";
  if (
    val === "half-yearly" ||
    val === "half yearly" ||
    val === "6" ||
    val === "6m"
  ) {
    return "Half-yearly";
  }
  if (val === "yearly" || val === "annual" || val === "12" || val === "12m") {
    return "Yearly";
  }
  return null;
}

export function parseMembersCsv(
  csvText: string,
  defaultFees: Record<MembershipPlan, number> = DEFAULT_PLAN_FEES,
  today: string = getTodayIST()
): CsvImportPreview {
  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return {
      validMembers: [],
      errors: [{ row: 1, message: "CSV is empty." }],
    };
  }

  const headerCells = parseCsvLine(rawLines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9_]/g, "")
  );
  const hasHeader =
    headerCells.includes("name") || headerCells.includes("phone");

  const idx = {
    name: hasHeader ? headerCells.indexOf("name") : 0,
    phone: hasHeader ? headerCells.indexOf("phone") : 1,
    plan: hasHeader ? headerCells.indexOf("plan") : 2,
    fee: hasHeader ? headerCells.indexOf("fee") : 3,
    startDate: hasHeader
      ? headerCells.findIndex((h) => h === "start_date" || h === "startdate")
      : 4,
    paymentStatus: hasHeader
      ? headerCells.findIndex(
          (h) => h === "payment_status" || h === "paymentstatus" || h === "status"
        )
      : 5,
    optIn: hasHeader
      ? headerCells.findIndex(
          (h) => h === "whatsapp_opt_in" || h === "optin" || h === "whatsapp"
        )
      : 6,
  };

  const dataLines = hasHeader ? rawLines.slice(1) : rawLines;
  const validMembers: Member[] = [];
  const errors: CsvImportError[] = [];
  const seenPhones = new Set<string>();

  dataLines.forEach((line, index) => {
    const rowNum = hasHeader ? index + 2 : index + 1;
    const cells = parseCsvLine(line);

    const name = (idx.name >= 0 ? cells[idx.name] : "")?.trim() || "";
    const rawPhone = (idx.phone >= 0 ? cells[idx.phone] : "")?.trim() || "";
    const rawPlan =
      (idx.plan >= 0 ? cells[idx.plan] : "")?.trim() || "Monthly";
    const rawFee = (idx.fee >= 0 ? cells[idx.fee] : "")?.trim() || "";
    const rawStart =
      (idx.startDate >= 0 ? cells[idx.startDate] : "")?.trim() || today;
    const rawStatus =
      (idx.paymentStatus >= 0 ? cells[idx.paymentStatus] : "")?.trim() ||
      "Pending";
    const rawOptIn =
      (idx.optIn >= 0 ? cells[idx.optIn] : "")?.trim().toLowerCase() || "yes";

    if (!name) {
      errors.push({ row: rowNum, message: "Missing member name." });
      return;
    }

    let phone: string;
    try {
      phone = normalizeIndianPhone(rawPhone);
    } catch (err) {
      errors.push({
        row: rowNum,
        message: err instanceof Error ? err.message : "Invalid phone number.",
      });
      return;
    }

    if (seenPhones.has(phone)) {
      errors.push({
        row: rowNum,
        message: `Duplicate phone ${phone} in CSV.`,
      });
      return;
    }
    seenPhones.add(phone);

    const plan = normalizePlan(rawPlan);
    if (!plan) {
      errors.push({
        row: rowNum,
        message: `Unknown plan "${rawPlan}". Use Monthly, Quarterly, Half-yearly, or Yearly.`,
      });
      return;
    }

    const parsedFee = rawFee ? Number(rawFee) : defaultFees[plan];
    if (!Number.isFinite(parsedFee) || parsedFee <= 0) {
      errors.push({ row: rowNum, message: `Invalid fee "${rawFee}".` });
      return;
    }

    try {
      parseIsoDateToUtcMs(rawStart);
    } catch {
      errors.push({
        row: rowNum,
        message: `Invalid start_date "${rawStart}". Expected YYYY-MM-DD.`,
      });
      return;
    }

    const paymentStatus: PaymentStatus =
      rawStatus.toLowerCase() === "paid" ? "Paid" : "Pending";
    const whatsappOptIn = !["no", "false", "0", "off"].includes(rawOptIn);
    const months = PLAN_MONTHS[plan];

    validMembers.push({
      member_id: `GYM-${String(Date.now() + index).slice(-6)}`,
      name,
      phone,
      plan,
      plan_months: months,
      fee: Math.round(parsedFee),
      start_date: rawStart,
      expiry_date: addMonths(rawStart, months),
      payment_status: paymentStatus,
      last_payment_date: paymentStatus === "Paid" ? rawStart : "",
      last_reminder_date: "",
      last_payment_ref: paymentStatus === "Paid" ? `csv-${rowNum}` : "",
      whatsapp_opt_in: whatsappOptIn,
    });
  });

  return { validMembers, errors };
}
