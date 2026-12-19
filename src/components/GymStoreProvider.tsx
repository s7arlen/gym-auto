"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  applyDemoPayment,
  fetchLiveApi,
  getInitialDemoState,
  upsertDemoMember,
} from "@/lib/gymClient";
import { buildWhatsAppLink, getTodayIST } from "@/lib/membership";
import type {
  AppSettings,
  Member,
  PaymentActivity,
  RecordPaymentInput,
  RecordPaymentResult,
  RegisterMemberInput,
  RegisterMemberResult,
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
  n8nServerConfigured: boolean | null;
  registerMember: (input: RegisterMemberInput) => Promise<RegisterMemberResult>;
  recordPayment: (input: RecordPaymentInput) => Promise<RecordPaymentResult>;
  sendReminder: (member: Member) => Promise<{ whatsappUrl: string }>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetDemoData: () => void;
  refreshLiveMembers: () => Promise<void>;
  checkN8nHealth: () => Promise<boolean>;
}

const GymStoreContext = createContext<GymStoreContextValue | null>(null);

export function GymStoreProvider({ children }: { children: React.ReactNode }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<PaymentActivity[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [n8nServerConfigured, setN8nServerConfigured] = useState<boolean | null>(null);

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
        localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(initial.members));
        localStorage.setItem(STORAGE_KEYS.payments, JSON.stringify(initial.payments));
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
        localStorage.setItem(STORAGE_KEYS.payments, JSON.stringify(nextPayments));
      }
    },
    []
  );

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
    const path = encodeURIComponent(settings.n8nEndpoints.membersPath);
    const data = await fetchLiveApi<{ members?: Member[] } | Member[]>(
      `/api/gym/members?path=${path}`
    );
    const list = Array.isArray(data) ? data : data.members ?? [];
    setMembers(list);
  }, [settings.n8nEndpoints.membersPath]);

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
        n8nServerConfigured,
        registerMember,
        recordPayment,
        sendReminder,
        updateSettings,
        resetDemoData,
        refreshLiveMembers,
        checkN8nHealth,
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
