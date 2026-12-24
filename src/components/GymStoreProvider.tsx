"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  DEFAULT_SETTINGS,
  applyDemoPayment,
  deleteDemoMember,
  fetchLiveApi,
  getInitialDemoState,
  updateDemoMember,
  upsertDemoMember,
} from "@/lib/gymClient";
import { buildWhatsAppLink, getTodayIST } from "@/lib/membership";
import type {
  AppSettings,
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
};

interface GymStoreContextValue {
  members: Member[];
  payments: PaymentActivity[];
  settings: AppSettings;
  hydrated: boolean;
  syncing: boolean;
  syncError: string | null;
  sessionEmail: string | null;
  n8nServerConfigured: boolean | null;
  registerMember: (input: RegisterMemberInput) => Promise<RegisterMemberResult>;
  updateMember: (input: UpdateMemberInput) => Promise<Member>;
  deleteMember: (memberId: string) => Promise<void>;
  recordPayment: (input: RecordPaymentInput) => Promise<RecordPaymentResult>;
  sendReminder: (member: Member) => Promise<{ whatsappUrl: string }>;
  sendBulkReminders: (
    targets: Member[]
  ) => Promise<{ count: number; whatsappUrls: string[] }>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetDemoData: () => void;
  refreshLiveMembers: () => Promise<void>;
  checkN8nHealth: () => Promise<boolean>;
  clearSyncError: () => void;
}

const GymStoreContext = createContext<GymStoreContextValue | null>(null);

export function GymStoreProvider({ children }: { children: React.ReactNode }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<PaymentActivity[]>([]);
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
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsed,
          defaultFees: {
            ...DEFAULT_SETTINGS.defaultFees,
            ...(parsed.defaultFees ?? {}),
          },
          n8nEndpoints: {
            ...DEFAULT_SETTINGS.n8nEndpoints,
            ...(parsed.n8nEndpoints ?? {}),
          },
        });
      }

      const savedMembers = localStorage.getItem(STORAGE_KEYS.members);
      const savedPayments = localStorage.getItem(STORAGE_KEYS.payments);
      if (savedMembers) {
        const parsedMembers = JSON.parse(savedMembers) as Member[];
        setMembers(parsedMembers);
        setPayments(
          savedPayments ? (JSON.parse(savedPayments) as PaymentActivity[]) : []
        );
      } else {
        const initial = getInitialDemoState();
        setMembers(initial.members);
        setPayments(initial.payments);
        localStorage.setItem(
          STORAGE_KEYS.members,
          JSON.stringify(initial.members)
        );
        localStorage.setItem(
          STORAGE_KEYS.payments,
          JSON.stringify(initial.payments)
        );
      }
    } catch {
      const initial = getInitialDemoState();
      setMembers(initial.members);
      setPayments(initial.payments);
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

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        ...patch,
        defaultFees: {
          ...prev.defaultFees,
          ...(patch.defaultFees ?? {}),
        },
        n8nEndpoints: {
          ...prev.n8nEndpoints,
          ...(patch.n8nEndpoints ?? {}),
        },
      };
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      return next;
    });
  }, []);

  // Sync authenticated session role/email on mount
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

  // Auto-hydrate live members whenever hydrated & mode is "live"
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
        await refreshLiveMembers().catch(() => undefined);
        return liveRes;
      }

      const { members: nextMembers, result } = upsertDemoMember(members, input);
      persistMembersAndPayments(nextMembers);
      return result;
    },
    [
      members,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.mode,
      settings.n8nEndpoints.registerPath,
    ]
  );

  const updateMember = useCallback(
    async (input: UpdateMemberInput): Promise<Member> => {
      const { members: nextMembers, member: updated } = updateDemoMember(
        members,
        input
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
        return updated;
      }

      persistMembersAndPayments(nextMembers);
      return updated;
    },
    [
      members,
      persistMembersAndPayments,
      settings.mode,
      settings.n8nEndpoints.registerPath,
    ]
  );

  const deleteMember = useCallback(
    async (memberId: string): Promise<void> => {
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
        return;
      }
      persistMembersAndPayments(nextMembers);
    },
    [
      members,
      persistMembersAndPayments,
      settings.mode,
      settings.n8nEndpoints.registerPath,
    ]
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
          setPayments((prev) => [activity, ...prev].slice(0, 25));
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
        : [activity, ...payments].slice(0, 25);
      persistMembersAndPayments(nextMembers, nextPayments);
      return result;
    },
    [
      members,
      payments,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.mode,
      settings.n8nEndpoints.paymentPath,
    ]
  );

  const sendReminder = useCallback(
    async (member: Member): Promise<{ whatsappUrl: string }> => {
      const today = getTodayIST();
      const whatsappUrl = buildWhatsAppLink(member, today);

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
        return { whatsappUrl };
      }

      const nextMembers = members.map((m) =>
        m.member_id === member.member_id
          ? { ...m, last_reminder_date: today }
          : m
      );
      persistMembersAndPayments(nextMembers);
      return { whatsappUrl };
    },
    [
      members,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.mode,
      settings.n8nEndpoints.remindPath,
    ]
  );

  const sendBulkReminders = useCallback(
    async (
      targets: Member[]
    ): Promise<{ count: number; whatsappUrls: string[] }> => {
      const today = getTodayIST();
      const whatsappUrls = targets
        .map((m) => buildWhatsAppLink(m, today))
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
        return { count: targets.length, whatsappUrls };
      }

      const ids = new Set(targets.map((m) => m.member_id));
      const nextMembers = members.map((m) =>
        ids.has(m.member_id) ? { ...m, last_reminder_date: today } : m
      );
      persistMembersAndPayments(nextMembers);
      return { count: targets.length, whatsappUrls };
    },
    [
      members,
      persistMembersAndPayments,
      refreshLiveMembers,
      settings.mode,
      settings.n8nEndpoints.remindPath,
    ]
  );

  const resetDemoData = useCallback(() => {
    const initial = getInitialDemoState();
    persistMembersAndPayments(initial.members, initial.payments);
  }, [persistMembersAndPayments]);

  return (
    <GymStoreContext.Provider
      value={{
        members,
        payments,
        settings,
        hydrated,
        syncing,
        syncError,
        sessionEmail,
        n8nServerConfigured,
        registerMember,
        updateMember,
        deleteMember,
        recordPayment,
        sendReminder,
        sendBulkReminders,
        updateSettings,
        resetDemoData,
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
