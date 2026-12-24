import { describe, expect, it } from "vitest";
import { parseMembersCsv } from "@/lib/importCsv";

describe("parseMembersCsv", () => {
  it("parses valid member rows and flags malformed rows", () => {
    const csv = [
      "name,phone,plan,fee,start_date,payment_status,whatsapp_opt_in",
      "Rohan Deshmukh,9876543210,Monthly,1200,2026-12-20,Paid,yes",
      "Priya Nair,919822334455,Quarterly,,2026-12-15,Pending,no",
      "Bad Phone,12345,Monthly,1200,2026-12-20,Paid,yes",
      "Rohan Duplicate,9876543210,Monthly,1200,2026-12-20,Paid,yes",
    ].join("\n");

    const result = parseMembersCsv(csv);
    expect(result.validMembers.length).toBe(2);
    expect(result.errors.length).toBe(2);

    expect(result.validMembers[0].phone).toBe("919876543210");
    expect(result.validMembers[0].payment_status).toBe("Paid");
    expect(result.validMembers[0].expiry_date).toBe("2027-01-20");

    expect(result.validMembers[1].fee).toBe(3000);
    expect(result.validMembers[1].whatsapp_opt_in).toBe(false);
    expect(result.validMembers[1].expiry_date).toBe("2027-03-15");
  });
});
