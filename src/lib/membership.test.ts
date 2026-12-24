import { describe, expect, it } from "vitest";
import {
  addMonths,
  buildDailyReport,
  buildMemberRecord,
  buildWhatsAppLink,
  buildWhatsAppReminderMessage,
  computeRenewalExpiry,
  filterMembersForReminder,
  formatDisplayDate,
  getDaysLeft,
  normalizeIndianPhone,
} from "@/lib/membership";
import type { Member } from "@/types/gym";

describe("membership business rules", () => {
  it("normalizes 10-digit and 12-digit Indian phone numbers", () => {
    expect(normalizeIndianPhone("9876543210")).toBe("919876543210");
    expect(normalizeIndianPhone("+91 98765-43210")).toBe("919876543210");
    expect(() => normalizeIndianPhone("12345")).toThrow();
    expect(() => normalizeIndianPhone("1234567890")).toThrow();
  });

  it("handles month-end clamping cleanly in addMonths", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2026-10-31", 1)).toBe("2026-11-30");
    expect(addMonths("2026-11-01", 3)).toBe("2027-02-01");
  });

  it("preserves expiry_date on first payment and extends renewals from max(expiry, today)", () => {
    const firstTimeMember: Member = {
      member_id: "GYM-001",
      name: "Aarav Sharma",
      phone: "919000000001",
      plan: "Monthly",
      plan_months: 1,
      fee: 1200,
      start_date: "2026-12-01",
      expiry_date: "2027-01-01",
      payment_status: "Pending",
      last_payment_date: "",
      last_reminder_date: "",
      last_payment_ref: "",
      whatsapp_opt_in: true,
    };

    expect(computeRenewalExpiry(firstTimeMember, "2026-12-19")).toBe("2027-01-01");

    const activeRenewal: Member = {
      ...firstTimeMember,
      payment_status: "Paid",
      last_payment_date: "2026-12-01",
      expiry_date: "2026-12-22",
    };
    expect(computeRenewalExpiry(activeRenewal, "2026-12-19")).toBe("2027-01-22");

    const expiredRenewal: Member = {
      ...activeRenewal,
      expiry_date: "2026-11-15",
    };
    expect(computeRenewalExpiry(expiredRenewal, "2026-12-19")).toBe("2027-01-19");
  });

  it("builds member records and prevents duplicate ids on upsert", () => {
    const created = buildMemberRecord({
      name: "Priya Nair",
      phone: "9876543210",
      plan: "Quarterly",
      fee: 3000,
      start_date: "2026-01-31",
      whatsapp_opt_in: true,
    });
    expect(created.phone).toBe("919876543210");
    expect(created.plan_months).toBe(3);
    expect(created.expiry_date).toBe("2026-04-30");
    expect(created.payment_status).toBe("Pending");

    const updated = buildMemberRecord(
      {
        name: "Priya Nair Updated",
        phone: "+91 98765 43210",
        plan: "Yearly",
        fee: 10000,
        start_date: "2026-02-01",
        whatsapp_opt_in: false,
      },
      created
    );
    expect(updated.member_id).toBe(created.member_id);
    expect(updated.expiry_date).toBe("2027-02-01");
  });

  it("filters reminders by window and deduplicates same-day sends", () => {
    const today = "2026-12-19";
    const members: Member[] = [
      {
        member_id: "GYM-1",
        name: "Due in 3d",
        phone: "919000000001",
        plan: "Monthly",
        plan_months: 1,
        fee: 1200,
        start_date: "2026-11-22",
        expiry_date: "2026-12-22",
        payment_status: "Paid",
        last_payment_date: "2026-11-22",
        last_reminder_date: "",
        last_payment_ref: "ref-1",
        whatsapp_opt_in: true,
      },
      {
        member_id: "GYM-2",
        name: "Already Reminded Today",
        phone: "919000000002",
        plan: "Monthly",
        plan_months: 1,
        fee: 1200,
        start_date: "2026-11-19",
        expiry_date: "2026-12-19",
        payment_status: "Paid",
        last_payment_date: "2026-11-19",
        last_reminder_date: "2026-12-19",
        last_payment_ref: "ref-2",
        whatsapp_opt_in: true,
      },
      {
        member_id: "GYM-3",
        name: "Too Far",
        phone: "919000000003",
        plan: "Monthly",
        plan_months: 1,
        fee: 1200,
        start_date: "2026-12-01",
        expiry_date: "2027-01-01",
        payment_status: "Paid",
        last_payment_date: "2026-12-01",
        last_reminder_date: "",
        last_payment_ref: "ref-3",
        whatsapp_opt_in: true,
      },
    ];

    const eligible = filterMembersForReminder(members, { today, windowDays: 3 });
    expect(eligible.map((m) => m.member_id)).toEqual(["GYM-1"]);
    expect(getDaysLeft("2026-12-22", today)).toBe(3);
    expect(buildWhatsAppLink(eligible[0], today)).toContain("https://wa.me/919000000001?text=");
  });

  it("computes daily owner report counts matching sheet rules", () => {
    const today = "2026-12-19";
    const members: Member[] = [
      {
        member_id: "GYM-1",
        name: "Active Paid",
        phone: "919000000001",
        plan: "Monthly",
        plan_months: 1,
        fee: 1200,
        start_date: "2026-12-01",
        expiry_date: "2027-01-01",
        payment_status: "Paid",
        last_payment_date: "2026-12-01",
        last_reminder_date: "",
        last_payment_ref: "ref-1",
        whatsapp_opt_in: true,
      },
      {
        member_id: "GYM-2",
        name: "Expired Pending",
        phone: "919000000002",
        plan: "Quarterly",
        plan_months: 3,
        fee: 3000,
        start_date: "2026-09-01",
        expiry_date: "2026-12-01",
        payment_status: "Pending",
        last_payment_date: "",
        last_reminder_date: "",
        last_payment_ref: "",
        whatsapp_opt_in: true,
      },
    ];

    const report = buildDailyReport(members, today, 3);
    expect(report.total).toBe(2);
    expect(report.activeCount).toBe(1);
    expect(report.expiredCount).toBe(1);
    expect(report.pendingCount).toBe(1);
    expect(report.collectedAmount).toBe(1200);
    expect(report.pendingAmount).toBe(3000);
    expect(report.text).toContain("Expired Pending");
  });

  it("formats ISO dates cleanly for UI display", () => {
    expect(formatDisplayDate("2026-12-22")).toBe("22 Dec");
    expect(formatDisplayDate("2026-01-05", { includeYear: true })).toBe(
      "5 Jan 2026"
    );
    expect(formatDisplayDate("")).toBe("—");
  });

  it("renders custom WhatsApp templates with gym name and member placeholders", () => {
    const member = buildMemberRecord({
      name: "Kiran Rao",
      phone: "9876543210",
      plan: "Monthly",
      fee: 1500,
      start_date: "2026-12-01",
      whatsapp_opt_in: true,
    });
    const msg = buildWhatsAppReminderMessage(member, "2026-12-30", {
      gymName: "Titan Iron",
      template: "Hi {name} from {gym_name}: {plan} {timing} - ₹{fee}",
    });
    expect(msg).toContain("Hi Kiran Rao from Titan Iron: Monthly expires in 2 days");
    expect(msg).toContain("₹1500");
  });
});
