import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  deleteDemoMember,
  evaluateMemberCheckIn,
  getInitialDemoState,
  resolveOperatorPermissions,
  updateDemoMember,
} from "@/lib/gymClient";
import {
  signSessionToken,
  verifyCredentials,
  verifySessionToken,
} from "@/lib/auth";

describe("gymClient edit/delete and auth helpers", () => {
  it("updates member details, freeze state, and notes cleanly", () => {
    const { members } = getInitialDemoState();
    const target = members[0];
    const { members: nextMembers, member: updated } = updateDemoMember(members, {
      member_id: target.member_id,
      name: "Updated Name",
      plan: "Quarterly",
      fee: 3200,
      frozen: true,
      notes: "Knee recovery pause",
      whatsapp_opt_in: false,
    });

    expect(updated.name).toBe("Updated Name");
    expect(updated.plan).toBe("Quarterly");
    expect(updated.plan_months).toBe(3);
    expect(updated.fee).toBe(3200);
    expect(updated.frozen).toBe(true);
    expect(updated.notes).toBe("Knee recovery pause");
    expect(updated.whatsapp_opt_in).toBe(false);
    expect(nextMembers.length).toBe(members.length);
  });

  it("rejects duplicate phone numbers during member edit", () => {
    const { members } = getInitialDemoState();
    expect(() =>
      updateDemoMember(members, {
        member_id: members[0].member_id,
        phone: members[1].phone,
      })
    ).toThrow(/already uses this WhatsApp number/);
  });

  it("deletes a member cleanly", () => {
    const { members } = getInitialDemoState();
    const next = deleteDemoMember(members, members[0].member_id);
    expect(next.length).toBe(members.length - 1);
    expect(next.some((m) => m.member_id === members[0].member_id)).toBe(false);
  });

  it("verifies credentials and signs/verifies HMAC session tokens", async () => {
    expect(
      verifyCredentials({
        email: "owner@zeusfitness.in",
        password: "zeus1234",
        role: "owner",
      })
    ).toBe(true);
    expect(
      verifyCredentials({
        email: "owner@zeusfitness.in",
        password: "wrong",
        role: "owner",
      })
    ).toBe(false);

    const token = await signSessionToken({
      email: "owner@zeusfitness.in",
      role: "owner",
    });
    const verified = await verifySessionToken(token);
    expect(verified?.email).toBe("owner@zeusfitness.in");
    expect(verified?.role).toBe("owner");
    expect(await verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("resolves front desk permissions and evaluates check-in states", () => {
    const deskPerms = resolveOperatorPermissions(
      { ...DEFAULT_SETTINGS, role: "front_desk" },
      "desk@zeusfitness.in"
    );
    expect(deskPerms.canDeleteMembers).toBe(false);
    expect(deskPerms.canEditExpiry).toBe(false);

    const ownerPerms = resolveOperatorPermissions(
      { ...DEFAULT_SETTINGS, role: "owner" },
      "owner@zeusfitness.in"
    );
    expect(ownerPerms.canDeleteMembers).toBe(true);
    expect(ownerPerms.canEditExpiry).toBe(true);

    const { members } = getInitialDemoState();
    const paused = { ...members[0], frozen: true };
    expect(evaluateMemberCheckIn(paused, "2026-12-25").status).toBe("blocked");

    const activePaid = {
      ...members[0],
      frozen: false,
      payment_status: "Paid" as const,
      expiry_date: "2027-01-20",
    };
    expect(evaluateMemberCheckIn(activePaid, "2026-12-25").status).toBe("allowed");
  });
});
