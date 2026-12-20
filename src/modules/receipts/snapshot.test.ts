import { describe, expect, it } from "vitest";
import { buildSnapshot } from "./snapshot";

const base = {
  festival: { name: "Festival 2026-27", year: 2026 },
  household: { headName: "SOMASUNDARAN", address: "NIRANJANAM", areaName: "Dhakshinamoorthy Nagar", phone: "9446000000" },
  pledgePaise: 150000,
};
const pay = (o: Record<string, unknown>) => ({ id: "p", amount: 50000, mode: "CASH", collectedOn: new Date("2026-12-10T10:00:00Z"), txnId: null, chequeNo: null, collectorName: "Nidhin", ...o }) as never;

describe("buildSnapshot", () => {
  it("totals the payments and lists them oldest first", () => {
    const s = buildSnapshot({ ...base, payments: [pay({ id: "b", amount: 100000, collectedOn: new Date("2026-12-12T10:00:00Z") }), pay({ id: "a" })] });
    expect(s.totalPaise).toBe(150000);
    expect(s.payments.map((p) => p.amountPaise)).toEqual([50000, 100000]);
    expect(s.payments[0].date).toBe("2026-12-10");
  });
  it("shows the reference for cheque and online payments only", () => {
    const s = buildSnapshot({
      ...base,
      payments: [
        pay({ id: "1", mode: "CHEQUE", chequeNo: "000123", collectedOn: new Date("2026-12-01T10:00:00Z") }),
        pay({ id: "2", mode: "ONLINE", txnId: "TXN9", collectedOn: new Date("2026-12-02T10:00:00Z") }),
        pay({ id: "3", collectedOn: new Date("2026-12-03T10:00:00Z") }),
      ],
    });
    expect(s.payments.map((p) => p.reference)).toEqual(["Cheque 000123", "TXN9", null]);
  });
  it("uses the Indian calendar day for the date", () => {
    // 20:00 UTC on the 10th is already the 11th in India.
    const s = buildSnapshot({ ...base, payments: [pay({ collectedOn: new Date("2026-12-10T20:00:00Z") })] });
    expect(s.payments[0].date).toBe("2026-12-11");
  });
  it("never includes the phone number", () => {
    const s = buildSnapshot({ ...base, payments: [pay({})] });
    expect(JSON.stringify(s)).not.toContain("9446000000");
  });
  it("carries the wording and the festival so it never changes later", () => {
    const s = buildSnapshot({ ...base, payments: [pay({})] });
    expect(s.festivalName).toBe("Festival 2026-27");
    expect(s.committee).toMatch(/PIRIVUPETTY/);
    expect(s.pledgePaise).toBe(150000);
  });
});
