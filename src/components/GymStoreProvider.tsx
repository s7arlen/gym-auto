"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_SETTINGS,
  applyDemoPayment,
  createSeedLogs,
  deleteDemoMember,
  evaluateMemberCheckIn,
  fetchLiveApi,
  getInitialDemoState,
  resolveOperatorPermissions,
  updateDemoMember,
  upsertDemoMember,
} from "@/lib/gymClient";
import { buildWhatsAppLink, getTodayIST } from "@/lib/membership";
import type {
  ActivityCategory,
  ActivityLogEntry,
  AppSettings,
  CheckInEntry,
  Member,
  OperatorRole,
  PaymentActivity,
  RecordPaymentInput,
  RecordPaymentResult,
  RegisterMemberInput,
  RegisterMemberResult,
  UpdateMemberInput,
} from "@/types/gym";

const STORAGE_KEYS = {
  members: "zeus_fitness_members_v1",
  payments: "zeus_fitness_payments_v1",
  settings: "zeus_fitness_settings_v1",
  logs: "zeus_fitness_logs_v1",
  checkIns: "zeus_fitness_checkins_v1",
};

export interface WorkspaceBackup {
  version: 1;
  exportedAt: string;
  members: Member[];
  payments: PaymentActivity[];
  logs: ActivityLogEntry[];
  checkIns?: CheckInEntry[];
  settings: AppSettings;
}

interface GymStoreContextValue {
  members: Member[];
  payments: PaymentActivity[];
  activityLogs: ActivityLogEntry[];
  checkIns: CheckInEntry[];
  settings: AppSettings;
  operatorPermissions: { canDeleteMembers: boolean; canEditExpiry: boolean };
  hydrated: boolean;
  syncing: boolean;
  syncError: string | null;
  sessionEmail: string | null;
  n8nServerConfigured: boolean | null;
  registerMember: (input: RegisterMemberInput) => Promise<RegisterMemberResult>;
  updateMember: (input: UpdateMemberInput) => Promise<Member>;
  deleteMember: (memberId: string) => Promise<void>;
  importMembers: (
    imported: Member[]
  ) => Promise<{ added: number; updated: number }>;
  recordPayment: (input: RecordPaymentInput) => Promise<RecordPaymentResult>;
  checkInMember: (memberId: string) => CheckInEntry;
  sendReminder: (member: Member) => Promise<{ whatsappUrl: string }>;
  sendBulkReminders: (
    targets: Member[]
  ) => Promise<{ count: number; whatsappUrls: string[] }>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setAuthSession: (input: { email: string | null; role?: OperatorRole }) => void;
  resetDemoData: () => void;
  restoreBackup: (backup: WorkspaceBackup) => void;
  clearLogs: () => void;
  refreshLiveMembers: () => Promise<void>;
  checkN8nHealth: () => Promise<boolean>;
  clearSyncError: () => void;
}

const GymStoreContext = createContext<GymStoreContextValue | null>(null);

function mergeSettings(
  base: AppSettings,
  patch?: Partial<AppSettings>
): AppSettings {
  if (!patch) return base;
  return {
    ...base,
    ...patch,
    defaultFees: {
      ...base.defaultFees,
      ...(patch.defaultFees ?? {}),
    },
    n8nEndpoints: {
      ...base.n8nEndpoints,
      ...(patch.n8nEndpoints ?? {}),
    },
    gymProfile: {
      ...base.gymProfile,
      ...(patch.gymProfile ?? {}),
    },
    staffAccounts: Array.isArray(patch.staffAccounts)
      ? patch.staffAccounts
      : base.staffAccounts,
  };
}

export function GymStoreProvider({ children }: { children: React.ReactNode }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<PaymentActivity[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [n8nServerConfigured, setN8nServerConfigured] = useState<boolean | null>(
    null
  );

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEYS.settings);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<AppSettings>;
        setSettings(mergeSettings(DEFAULT_SETTINGS, parsed));
      }

      const savedMembers = localStorage.getItem(STORAGE_KEYS.members);
      const savedPayments = localStorage.getItem(STORAGE_KEYS.payments);
      const savedLogs = localStorage.getItem(STORAGE_KEYS.logs);
      const savedCheckIns = localStorage.getItem(STORAGE_KEYS.checkIns);

      if (savedMembers) {
        const parsedMembers = JSON.parse(savedMembers) as Member[];
        setMembers(parsedMembers);
        setPayments(
          savedPayments ? (JSON.parse(savedPayments) as PaymentActivity[]) : []
        );
        setActivityLogs(
          savedLogs
            ? (JSON.parse(savedLogs) as ActivityLogEntry[])
            : createSeedLogs(parsedMembers)
        );
        setCheckIns(
          savedCheckIns ? (JSON.parse(savedCheckIns) as CheckInEntry[]) : []
        );
      } else {
        const initial = getInitialDemoState();
        const seedLogs = createSeedLogs(initial.members);
        setMembers(initial.members);
        setPayments(initial.payments);
        setActivityLogs(seedLogs);
        setCheckIns([]);
        localStorage.setItem(
          STORAGE_KEYS.members,
          JSON.stringify(initial.members)
        );
        localStorage.setItem(
          STORAGE_KEYS.payments,
          JSON.stringify(initial.payments)
        );
        localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(seedLogs));
      }
    } catch {
      const initial = getInitialDemoState();
      setMembers(initial.members);
      setPayments(initial.payments);
      setActivityLogs(createSeedLogs(initial.members));
      setCheckIns([]);
    } finally {
      setHydrated(true);
    }
  }, []);

  const persistMembersAndPayments = useCallback(
    (nextMembers: Member[], nextPayments?: PaymentActivity[]) => {
      setMembers(nextMembers);
      localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(nextMembers));
      if (nextPayments) {
        setPayments(nextPayments);
        localStorage.setItem(
          STORAGE_KEYS.payments,
          JSON.stringify(nextPayments)
        );
      }
    },
    []
  );

  const appendLog = useCallback(
    (entry: {
      category: ActivityCategory;
      title: string;
      detail: string;
    }) => {
      const logItem: ActivityLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorEmail:
          sessionEmail ||
          (settings.role === "owner"
            ? "owner@zeusfitness.in"
            : "desk@zeusfitness.in"),
        actorRole: settings.role,
        category: entry.category,
        title: entry.title,
        detail: entry.detail,
      };
      setActivityLogs((prev) => {
        const next = [logItem, ...prev].slice(0, 100);
        try {
          localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [sessionEmail, settings.role]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = mergeSettings(prev, patch);
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      return next;
    });
  }, []);

  const setAuthSession = useCallback(
    (input: { email: string | null; role?: OperatorRole }) => {
      setSessionEmail(input.email);
      if (input.role) {
        updateSettings({ role: input.role });
      }
    },
    [updateSettings]
  );

  const operatorPermissions = useMemo(
    () => resolveOperatorPermissions(settings, sessionEmail),
    [settings, sessionEmail]
  );

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            email?: string;
            role?: OperatorRole;
          } | null
        ) => {
          if (!active || !data?.authenticated) return;
          if (data.email) setSessionEmail(data.email);
          if (data.role) {
            updateSettings({ role: data.role });
          }
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [updateSettings]);

  const checkN8nHealth = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetchLiveApi<{ configured: boolean }>("/api/gym/health");
      setN8nServerConfigured(res.configured);
      return res.configured;
    } catch {
      setN8nServerConfigured(false);
      return false;
    }
  }, []);

  useEffect(() => {
    void checkN8nHealth();
  }, [checkN8nHealth]);

  const refreshLiveMembers = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const path = encodeURIComponent(settings.n8nEndpoints.membersPath);
      const data = await fetchLiveApi<
        { members?: Member[]; payments?: PaymentActivity[] } | Member[]
      >(`/api/gym/members?path=${path}`);
      const list = Array.isArray(data) ? data : data.members ?? [];
      setMembers(list);
      if (!Array.isArray(data) && Array.isArray(data.payments)) {
        setPayments(data.payments);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to sync live members from n8n.";
      setSyncError(message);
      throw err;
    } finally {
      setSyncing(false);
    }
  }, [settings.n8nEndpoints.membersPath]);

  useEffect(() => {
    if (!hydrated) return;
    if (settings.mode === "live") {
      void refreshLiveMembers().catch(() => undefined);
    } else {
      setSyncError(null);
    }
  }, [hydrated, settings.mode, refreshLiveMembers]);

  const clearSyncError = useCallback(() => {
    setSyncError(null);
  }, []);

  const registerMember = useCallback(
    async (input: RegisterMemberInput): Promise<RegisterMemberResult> => {
      if (settings.mode === "live") {
        const liveRes = await fetchLiveApi<RegisterMemberResult>(
          "/api/gym/register",
          {
            method: "POST",
            body: JSON.stringify({
              ...input,
              webhookPath: settings.n8nEndpoints.registerPath,
            }),
          }
        );
        appendLog({
          category: "member",
          title: `${liveRes.isUpdate ? "Updated" : "Registered"} · ${input.name}`,
          detail: `${input.plan} · ₹${input.fee}`,
        });
        await refreshLiveMembers().catch(() => undefined);
        return liveRes;
      }

      const { members: nextMembers, result } = upsertDemoMember(members, input);
      persistMembersAndPayments(nextMembers);
      appendLog({
        category: "member",
        title: `${result.isUpdate ? "Updated" : "Registered"} · ${result.member.name}`,
        detail: `${result.member.plan} · ₹${result.member.fee.toLocaleString("en-IN")}`,
      });
      return result;
    },
    [
      appendLog,
      members,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.mode,
      settings.n8nEndpoints.registerPath,
    ]
  );

  const updateMember = useCallback(
    async (input: UpdateMemberInput): Promise<Member> => {
      const sanitizedInput =
        !operatorPermissions.canEditExpiry && input.expiry_date !== undefined
          ? { ...input, expiry_date: undefined }
          : input;

      const { members: nextMembers, member: updated } = updateDemoMember(
        members,
        sanitizedInput
      );

      if (settings.mode === "live") {
        await fetchLiveApi("/api/gym/register", {
          method: "POST",
          body: JSON.stringify({
            ...updated,
            action: "update",
            webhookPath: settings.n8nEndpoints.registerPath,
          }),
        });
        setMembers(nextMembers);
      } else {
        persistMembersAndPayments(nextMembers);
      }

      appendLog({
        category: "member",
        title:
          input.frozen !== undefined
            ? `${input.frozen ? "Paused" : "Resumed"} · ${updated.name}`
            : `Edited · ${updated.name}`,
        detail: `${updated.plan} · Exp ${updated.expiry_date}`,
      });
      return updated;
    },
    [
      appendLog,
      members,
      operatorPermissions.canEditExpiry,
      persistMembersAndPayments,
      settings.mode,
      settings.n8nEndpoints.registerPath,
    ]
  );

  const deleteMember = useCallback(
    async (memberId: string): Promise<void> => {
      if (!operatorPermissions.canDeleteMembers) {
        throw new Error("You do not have permission to delete members.");
      }
      const target = members.find((m) => m.member_id === memberId);
      const nextMembers = deleteDemoMember(members, memberId);
      if (settings.mode === "live") {
        await fetchLiveApi("/api/gym/register", {
          method: "POST",
          body: JSON.stringify({
            member_id: memberId,
            action: "delete",
            webhookPath: settings.n8nEndpoints.registerPath,
          }),
        });
        setMembers(nextMembers);
      } else {
        persistMembersAndPayments(nextMembers);
      }

      appendLog({
        category: "member",
        title: `Removed · ${target?.name || memberId}`,
        detail: `ID ${memberId}`,
      });
    },
    [
      appendLog,
      members,
      operatorPermissions.canDeleteMembers,
      persistMembersAndPayments,
      settings.mode,
      settings.n8nEndpoints.registerPath,
    ]
  );

  const importMembers = useCallback(
    async (
      imported: Member[]
    ): Promise<{ added: number; updated: number }> => {
      let added = 0;
      let updated = 0;
      const byPhone = new Map<string, Member>();
      for (const m of members) {
        byPhone.set(m.phone, m);
      }

      for (const row of imported) {
        const existing = byPhone.get(row.phone);
        if (existing) {
          updated += 1;
          byPhone.set(row.phone, {
            ...existing,
            ...row,
            member_id: existing.member_id,
          });
        } else {
          added += 1;
          byPhone.set(row.phone, row);
        }
      }

      const nextMembers = Array.from(byPhone.values());
      persistMembersAndPayments(nextMembers);
      appendLog({
        category: "system",
        title: `CSV Import · ${added + updated} members`,
        detail: `${added} added, ${updated} updated`,
      });
      return { added, updated };
    },
    [appendLog, members, persistMembersAndPayments]
  );

  const recordPayment = useCallback(
    async (input: RecordPaymentInput): Promise<RecordPaymentResult> => {
      if (settings.mode === "live") {
        const liveRes = await fetchLiveApi<RecordPaymentResult>(
          "/api/gym/payments",
          {
            method: "POST",
            body: JSON.stringify({
              ...input,
              webhookPath: settings.n8nEndpoints.paymentPath,
            }),
          }
        );
        if (liveRes?.member && !liveRes.duplicateRef) {
          const today = getTodayIST();
          const activity: PaymentActivity = {
            id: `pay-${Date.now()}`,
            member_id: liveRes.member.member_id,
            member_name: liveRes.member.name,
            phone: liveRes.member.phone,
            amount: Math.round(input.amount),
            mode: input.mode,
            payment_ref:
              input.payment_ref?.trim() ||
              liveRes.member.last_payment_ref ||
              `live-${Date.now()}`,
            paid_at: today,
            new_expiry: liveRes.member.expiry_date,
          };
          setPayments((prev) => [activity, ...prev].slice(0, 50));
          appendLog({
            category: "payment",
            title: `Payment · ${liveRes.member.name}`,
            detail: `₹${Math.round(input.amount).toLocaleString("en-IN")} via ${input.mode}`,
          });
        }
        await refreshLiveMembers().catch(() => undefined);
        return liveRes;
      }

      const { members: nextMembers, result, activity } = applyDemoPayment(
        members,
        input
      );
      const nextPayments = result.duplicateRef
        ? payments
        : [activity, ...payments].slice(0, 50);
      persistMembersAndPayments(nextMembers, nextPayments);

      if (!result.duplicateRef) {
        appendLog({
          category: "payment",
          title: `Payment · ${result.member.name}`,
          detail: `₹${activity.amount.toLocaleString("en-IN")} via ${activity.mode}`,
        });
      }
      return result;
    },
    [
      appendLog,
      members,
      payments,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.mode,
      settings.n8nEndpoints.paymentPath,
    ]
  );

  const checkInMember = useCallback(
    (memberId: string): CheckInEntry => {
      const target = members.find(
        (m) => m.member_id.toLowerCase() === memberId.trim().toLowerCase()
      );
      if (!target) {
        throw new Error("Member not found for check-in.");
      }
      const today = getTodayIST();
      const evaluation = evaluateMemberCheckIn(
        target,
        today,
        settings.reminderWindowDays
      );
      const entry: CheckInEntry = {
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        member_id: target.member_id,
        member_name: target.name,
        phone: target.phone,
        checked_in_at: new Date().toISOString(),
        date: today,
        status_at_checkin: evaluation.status,
        note: evaluation.note,
      };

      const nextCheckIns = [entry, ...checkIns].slice(0, 100);
      setCheckIns(nextCheckIns);
      localStorage.setItem(STORAGE_KEYS.checkIns, JSON.stringify(nextCheckIns));

      const nextMembers = members.map((m) =>
        m.member_id === target.member_id
          ? { ...m, last_checkin_date: today }
          : m
      );
      persistMembersAndPayments(nextMembers);

      appendLog({
        category: "member",
        title: `Check-in · ${target.name}`,
        detail: `${evaluation.status.toUpperCase()} — ${evaluation.note}`,
      });
      return entry;
    },
    [
      appendLog,
      checkIns,
      members,
      persistMembersAndPayments,
      settings.reminderWindowDays,
    ]
  );

  const sendReminder = useCallback(
    async (member: Member): Promise<{ whatsappUrl: string }> => {
      const today = getTodayIST();
      const whatsappUrl = buildWhatsAppLink(member, today, {
        template: settings.whatsappTemplate,
        gymName: settings.gymProfile.name,
      });

      if (settings.mode === "live") {
        await fetchLiveApi("/api/gym/remind", {
          method: "POST",
          body: JSON.stringify({
            member_id: member.member_id,
            phone: member.phone,
            name: member.name,
            expiry_date: member.expiry_date,
            webhookPath: settings.n8nEndpoints.remindPath,
          }),
        });
        await refreshLiveMembers().catch(() => undefined);
      } else {
        const nextMembers = members.map((m) =>
          m.member_id === member.member_id
            ? { ...m, last_reminder_date: today }
            : m
        );
        persistMembersAndPayments(nextMembers);
      }

      appendLog({
        category: "reminder",
        title: `WhatsApp reminder · ${member.name}`,
        detail: `${member.plan} · Exp ${member.expiry_date}`,
      });
      return { whatsappUrl };
    },
    [
      appendLog,
      members,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.gymProfile.name,
      settings.mode,
      settings.n8nEndpoints.remindPath,
      settings.whatsappTemplate,
    ]
  );

  const sendBulkReminders = useCallback(
    async (
      targets: Member[]
    ): Promise<{ count: number; whatsappUrls: string[] }> => {
      const today = getTodayIST();
      const whatsappUrls = targets
        .map((m) =>
          buildWhatsAppLink(m, today, {
            template: settings.whatsappTemplate,
            gymName: settings.gymProfile.name,
          })
        )
        .filter(Boolean);

      if (settings.mode === "live") {
        for (const m of targets) {
          await fetchLiveApi("/api/gym/remind", {
            method: "POST",
            body: JSON.stringify({
              member_id: m.member_id,
              phone: m.phone,
              name: m.name,
              expiry_date: m.expiry_date,
              webhookPath: settings.n8nEndpoints.remindPath,
            }),
          });
        }
        await refreshLiveMembers().catch(() => undefined);
      } else {
        const ids = new Set(targets.map((m) => m.member_id));
        const nextMembers = members.map((m) =>
          ids.has(m.member_id) ? { ...m, last_reminder_date: today } : m
        );
        persistMembersAndPayments(nextMembers);
      }

      appendLog({
        category: "reminder",
        title: `Bulk reminders · ${targets.length} members`,
        detail: targets.map((m) => m.name).slice(0, 4).join(", "),
      });
      return { count: targets.length, whatsappUrls };
    },
    [
      appendLog,
      members,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.gymProfile.name,
      settings.mode,
      settings.n8nEndpoints.remindPath,
      settings.whatsappTemplate,
    ]
  );

  const resetDemoData = useCallback(() => {
    const initial = getInitialDemoState();
    const seedLogs = createSeedLogs(initial.members);
    persistMembersAndPayments(initial.members, initial.payments);
    setActivityLogs(seedLogs);
    setCheckIns([]);
    localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(seedLogs));
    localStorage.setItem(STORAGE_KEYS.checkIns, JSON.stringify([]));
  }, [persistMembersAndPayments]);

  const restoreBackup = useCallback(
    (backup: WorkspaceBackup) => {
      persistMembersAndPayments(backup.members, backup.payments);
      setActivityLogs(backup.logs);
      localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(backup.logs));
      const restoredCheckIns = Array.isArray(backup.checkIns)
        ? backup.checkIns
        : [];
      setCheckIns(restoredCheckIns);
      localStorage.setItem(
        STORAGE_KEYS.checkIns,
        JSON.stringify(restoredCheckIns)
      );
      updateSettings(backup.settings);
      appendLog({
        category: "system",
        title: "Workspace restored from backup",
        detail: `${backup.members.length} members, ${backup.payments.length} payments`,
      });
    },
    [appendLog, persistMembersAndPayments, updateSettings]
  );

  const clearLogs = useCallback(() => {
    setActivityLogs([]);
    localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify([]));
  }, []);

  return (
    <GymStoreContext.Provider
      value={{
        members,
        payments,
        activityLogs,
        checkIns,
        settings,
        operatorPermissions,
        hydrated,
        syncing,
        syncError,
        sessionEmail,
        n8nServerConfigured,
        registerMember,
        updateMember,
        deleteMember,
        importMembers,
        recordPayment,
        checkInMember,
        sendReminder,
        sendBulkReminders,
        updateSettings,
        setAuthSession,
        resetDemoData,
        restoreBackup,
        clearLogs,
        refreshLiveMembers,
        checkN8nHealth,
        clearSyncError,
      }}
    >
      {children}
    </GymStoreContext.Provider>
  );
}

export function useGymStore(): GymStoreContextValue {
  const ctx = useContext(GymStoreContext);
  if (!ctx) {
    throw new Error("useGymStore must be used within GymStoreProvider");
  }
  return ctx;
}
