import { describe, expect, it } from "vitest";
import { paymentStatus, validateRows } from "./validate";

const row = (o: Partial<Record<"line" | "name" | "phone" | "address" | "area" | "amount" | "paid" | "method" | "reference" | "festival", string | number>> = {}) => ({
  line: 2, name: "Ravi Kumar", phone: "", address: "12 Temple St", area: "North", amount: "500", paid: "", method: "", reference: "", festival: "Festival 2026-27", ...o,
}) as Parameters<typeof validateRows>[0][number];

const one = (o = {}) => validateRows([row(o)])[0];

describe("paymentStatus", () => {
  it("is promised when nothing is paid", () => {
    expect(paymentStatus(50000, 0)).toBe("PROMISED");
  });
  it("is partial when some is paid", () => {
    expect(paymentStatus(50000, 20000)).toBe("PARTIAL");
  });
  it("is paid when paid equals the pledge", () => {
    expect(paymentStatus(50000, 50000)).toBe("PAID");
  });
});

describe("validateRows", () => {
  it("accepts a promised row and converts to paise", () => {
    const r = one();
    expect(r.error).toBeUndefined();
    expect(r.clean).toMatchObject({ amountPaise: 50000, paidPaise: 0, method: null, festival: "Festival 2026-27" });
  });

  it("requires name, address, area and festival", () => {
    expect(one({ name: "" }).error).toMatch(/Name/);
    expect(one({ address: "" }).error).toMatch(/Address/);
    expect(one({ area: "" }).error).toMatch(/Area/);
    expect(one({ festival: "" }).error).toMatch(/Festival/);
  });

  it("allows a household with no amount", () => {
    const r = one({ amount: "" });
    expect(r.error).toBeUndefined();
    expect(r.clean?.amountPaise).toBeNull();
    expect(r.clean?.paidPaise).toBe(0);
  });

  it("rejects bad amounts and bad paid values", () => {
    expect(one({ amount: "abc" }).error).toMatch(/Amount/);
    expect(one({ amount: "-5" }).error).toMatch(/Amount/);
    expect(one({ paid: "abc", method: "cash" }).error).toMatch(/Paid/);
    expect(one({ paid: "-1", method: "cash" }).error).toMatch(/Paid/);
  });

  it("treats paid 0 as promised", () => {
    const r = one({ paid: "0" });
    expect(r.error).toBeUndefined();
    expect(r.clean?.paidPaise).toBe(0);
  });

  it("accepts a partial and a full payment with a method", () => {
    expect(one({ paid: "200", method: "Cash" }).clean).toMatchObject({ paidPaise: 20000, method: "CASH" });
    expect(one({ paid: "500", method: "cash" }).clean).toMatchObject({ paidPaise: 50000, method: "CASH" });
  });

  it("rejects paid more than the pledge, or paid with no pledge", () => {
    expect(one({ paid: "600", method: "cash" }).error).toMatch(/more than/i);
    expect(one({ amount: "", paid: "100", method: "cash" }).error).toMatch(/amount/i);
  });

  it("needs a payment method when something is paid, and only then", () => {
    expect(one({ paid: "200" }).error).toMatch(/method/i);
    expect(one({ paid: "200", method: "barter" }).error).toMatch(/method/i);
    expect(one({ paid: "", method: "cash" }).error).toMatch(/method/i);
    expect(one({ paid: "0", method: "cash" }).error).toMatch(/method/i);
  });

  it("accepts method spellings", () => {
    expect(one({ paid: "100", method: "CHEQUE", reference: "000123" }).clean?.method).toBe("CHEQUE");
    expect(one({ paid: "100", method: " online ", reference: "T1" }).clean?.method).toBe("ONLINE");
  });

  it("needs a reference for cheque and online, not for cash", () => {
    expect(one({ paid: "100", method: "cheque" }).error).toMatch(/cheque number/i);
    expect(one({ paid: "100", method: "online" }).error).toMatch(/transaction/i);
    expect(one({ paid: "100", method: "cash" }).error).toBeUndefined();
  });

  it("rejects the same household twice for the same festival, but allows a different festival", () => {
    const dup = validateRows([row(), row({ line: 3, name: "ravi  kumar" })]);
    expect(dup[1].error).toMatch(/twice/);
    const other = validateRows([row(), row({ line: 3, festival: "Festival 2025" })]);
    expect(other[1].error).toBeUndefined();
  });

  it("rejects the same transaction ID twice in the file", () => {
    const rows = validateRows([
      row({ paid: "100", method: "online", reference: "TX9" }),
      row({ line: 3, name: "Meena", address: "4 Lake Rd", paid: "100", method: "online", reference: "tx9" }),
    ]);
    expect(rows[0].error).toBeUndefined();
    expect(rows[1].error).toMatch(/twice/i);
  });

  it("checks phone numbers", () => {
    expect(one({ phone: "12" }).error).toMatch(/Phone/);
    expect(one({ phone: "98765 43210" }).clean?.phone).toBe("9876543210");
  });
});
