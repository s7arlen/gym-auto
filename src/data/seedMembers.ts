import { addDays, addMonths, getTodayIST } from "@/lib/membership";
import type { Member } from "@/types/gym";

/**
 * Generates realistic demo members anchored to the current IST date so
 * Expiring Today, Expiring in 3 Days, Expired, Active, and Pending states
 * are always populated for interactive testing and owner demos.
 */
export function createSeedMembers(today: string = getTodayIST()): Member[] {
  const expToday = today;
  const startForExpToday = addMonths(expToday, -1);

  const expIn2Days = addDays(today, 2);
  const startForExpIn2Days = addMonths(expIn2Days, -3);

  const expIn3Days = addDays(today, 3);
  const startForExpIn3Days = addMonths(expIn3Days, -1);

  const expIn18Days = addDays(today, 18);
  const startForExpIn18Days = addMonths(expIn18Days, -1);

  const expIn85Days = addDays(today, 85);
  const startForExpIn85Days = addMonths(expIn85Days, -3);

  const expIn210Days = addDays(today, 210);
  const startForExpIn210Days = addMonths(expIn210Days, -12);

  const expired4DaysAgo = addDays(today, -4);
  const startForExpired4 = addMonths(expired4DaysAgo, -1);

  const expired11DaysAgo = addDays(today, -11);
  const startForExpired11 = addMonths(expired11DaysAgo, -3);

  return [
    {
      member_id: "GYM-101001",
      name: "Rohit Sharma",
      phone: "919000000001",
      plan: "Monthly",
      plan_months: 1,
      fee: 1200,
      start_date: startForExpIn3Days,
      expiry_date: expIn3Days,
      payment_status: "Paid",
      last_payment_date: startForExpIn3Days,
      last_reminder_date: "",
      last_payment_ref: "plink_demo_001",
      whatsapp_opt_in: true,
    },
    {
      member_id: "GYM-101002",
      name: "Ananya Verma",
      phone: "919000000002",
      plan: "Quarterly",
      plan_months: 3,
      fee: 3000,
      start_date: startForExpIn2Days,
      expiry_date: expIn2Days,
      payment_status: "Paid",
      last_payment_date: startForExpIn2Days,
      last_reminder_date: "",
      last_payment_ref: "manual-demo-002",
      whatsapp_opt_in: true,
    },
    {
      member_id: "GYM-101003",
      name: "Vikram Desai",
      phone: "919000000003",
      plan: "Monthly",
      plan_months: 1,
      fee: 1200,
      start_date: startForExpToday,
      expiry_date: expToday,
      payment_status: "Pending",
      last_payment_date: "",
      last_reminder_date: "",
      last_payment_ref: "",
      whatsapp_opt_in: true,
    },
    {
      member_id: "GYM-101004",
      name: "Neha Kulkarni",
      phone: "919000000004",
      plan: "Monthly",
      plan_months: 1,
      fee: 1200,
      start_date: startForExpired4,
      expiry_date: expired4DaysAgo,
      payment_status: "Pending",
      last_payment_date: "",
      last_reminder_date: addDays(today, -4),
      last_payment_ref: "",
      whatsapp_opt_in: true,
    },
    {
      member_id: "GYM-101005",
      name: "Kabir Menon",
      phone: "919000000005",
      plan: "Yearly",
      plan_months: 12,
      fee: 10000,
      start_date: startForExpIn210Days,
      expiry_date: expIn210Days,
      payment_status: "Paid",
      last_payment_date: startForExpIn210Days,
      last_reminder_date: "",
      last_payment_ref: "plink_demo_005",
      whatsapp_opt_in: true,
    },
    {
      member_id: "GYM-101006",
      name: "Siddharth Rao",
      phone: "919000000006",
      plan: "Half-yearly",
      plan_months: 6,
      fee: 5500,
      start_date: startForExpIn85Days,
      expiry_date: addMonths(startForExpIn85Days, 6),
      payment_status: "Paid",
      last_payment_date: startForExpIn85Days,
      last_reminder_date: "",
      last_payment_ref: "manual-demo-006",
      whatsapp_opt_in: false,
    },
    {
      member_id: "GYM-101007",
      name: "Meera Joshi",
      phone: "919000000007",
      plan: "Monthly",
      plan_months: 1,
      fee: 1200,
      start_date: startForExpIn18Days,
      expiry_date: expIn18Days,
      payment_status: "Pending",
      last_payment_date: "",
      last_reminder_date: "",
      last_payment_ref: "",
      whatsapp_opt_in: true,
    },
    {
      member_id: "GYM-101008",
      name: "Arjun Shetty",
      phone: "919000000008",
      plan: "Quarterly",
      plan_months: 3,
      fee: 3000,
      start_date: startForExpired11,
      expiry_date: expired11DaysAgo,
      payment_status: "Paid",
      last_payment_date: startForExpired11,
      last_reminder_date: addDays(today, -11),
      last_payment_ref: "plink_demo_008",
      whatsapp_opt_in: true,
    },
  ];
}
