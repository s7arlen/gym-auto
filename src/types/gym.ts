export type MembershipPlan = "Monthly" | "Quarterly" | "Half-yearly" | "Yearly";

export type PaymentStatus = "Paid" | "Pending";

export type PaymentMode = "Cash" | "UPI" | "Razorpay";

export type MemberLifecycleStatus = "active" | "expiring_soon" | "expired";

export type DataMode = "demo" | "live";

export type OperatorRole = "owner" | "front_desk";

/**
 * Mirrors the Google Sheet `MEMBERS` tab schema in `GYM MANAGER DATABASE`
 * so frontend state and Phase 2 n8n webhook payloads stay 1:1 compatible.
 */
export interface Member {
  member_id: string;
  name: string;
  phone: string;
  plan: MembershipPlan;
  plan_months: number;
  fee: number;
  start_date: string;
  expiry_date: string;
  payment_status: PaymentStatus;
  last_payment_date: string;
  last_reminder_date: string;
  last_payment_ref: string;
  whatsapp_opt_in: boolean;
  frozen?: boolean;
  notes?: string;
  last_checkin_date?: string;
}

export interface RegisterMemberInput {
  name: string;
  phone: string;
  plan: MembershipPlan;
  fee: number;
  start_date: string;
  whatsapp_opt_in: boolean;
}

export interface UpdateMemberInput {
  member_id: string;
  name?: string;
  phone?: string;
  plan?: MembershipPlan;
  fee?: number;
  start_date?: string;
  expiry_date?: string;
  whatsapp_opt_in?: boolean;
  frozen?: boolean;
  notes?: string;
}

export interface RegisterMemberResult {
  member: Member;
  isUpdate: boolean;
}

export interface RecordPaymentInput {
  phone?: string;
  member_id?: string;
  amount: number;
  mode: PaymentMode;
  payment_ref?: string;
}

export interface RecordPaymentResult {
  member: Member;
  duplicateRef: boolean;
  previousExpiry: string;
}

export interface DailyReportSummary {
  date: string;
  total: number;
  activeCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  pendingCount: number;
  collectedAmount: number;
  pendingAmount: number;
  expiredMembers: Member[];
  pendingMembers: Member[];
  text: string;
}

export interface PaymentActivity {
  id: string;
  member_id: string;
  member_name: string;
  phone: string;
  amount: number;
  mode: PaymentMode;
  payment_ref: string;
  paid_at: string;
  new_expiry: string;
}

export type CheckInStatus = "allowed" | "warning" | "blocked";

export interface CheckInEntry {
  id: string;
  member_id: string;
  member_name: string;
  phone: string;
  checked_in_at: string;
  date: string;
  status_at_checkin: CheckInStatus;
  note: string;
}

export type ActivityCategory = "payment" | "reminder" | "member" | "system";

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorRole: OperatorRole;
  category: ActivityCategory;
  title: string;
  detail: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: OperatorRole;
  active: boolean;
  canDeleteMembers: boolean;
  canEditExpiry: boolean;
}

export interface GymProfile {
  name: string;
  phone: string;
  address: string;
  upiId: string;
}

export interface N8nEndpointsConfig {
  registerPath: string;
  membersPath: string;
  paymentPath: string;
  remindPath: string;
}

export interface AppSettings {
  mode: DataMode;
  role: OperatorRole;
  reminderWindowDays: number;
  remindPaidOnly: boolean;
  defaultFees: Record<MembershipPlan, number>;
  n8nEndpoints: N8nEndpointsConfig;
  gymProfile: GymProfile;
  whatsappTemplate: string;
  staffAccounts: StaffMember[];
}
