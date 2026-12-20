import { describe, expect, it } from "vitest";
import { formatReceiptNumber, isFullyPaid, isPublicLinkAvailable, newToken, receiptAction } from "./rules";

describe("isFullyPaid", () => {
  it("is true when valid payments reach the pledge", () => {
    expect(isFullyPaid(50000, 50000)).toBe(true);
  });
  it("is true when they paid more than promised", () => {
    expect(isFullyPaid(50000, 60000)).toBe(true);
  });
  it("is false when something is still owed", () => {
    expect(isFullyPaid(50000, 49999)).toBe(false);
    expect(isFullyPaid(50000, 0)).toBe(false);
  });
  it("is false with no promise or a zero promise, whatever was paid", () => {
    expect(isFullyPaid(null, 10000)).toBe(false);
    expect(isFullyPaid(undefined, 10000)).toBe(false);
    expect(isFullyPaid(0, 0)).toBe(false);
    expect(isFullyPaid(0, 500)).toBe(false);
  });
});

describe("formatReceiptNumber", () => {
  it("pads the running number to four digits", () => {
    expect(formatReceiptNumber(2026, 1)).toBe("PP-2026-0001");
    expect(formatReceiptNumber(2026, 42)).toBe("PP-2026-0042");
  });
  it("keeps growing past four digits", () => {
    expect(formatReceiptNumber(2026, 12345)).toBe("PP-2026-12345");
  });
});

describe("receiptAction", () => {
  it("issues when fully paid and nothing is issued", () => {
    expect(receiptAction({ hasIssued: false, fullyPaid: true, amountChanged: false })).toBe("issue");
  });
  it("cancels when an issued receipt is no longer fully paid", () => {
    expect(receiptAction({ hasIssued: true, fullyPaid: false, amountChanged: true })).toBe("cancel");
  });
  it("refreshes in place when still fully paid but the total paid changed", () => {
    expect(receiptAction({ hasIssued: true, fullyPaid: true, amountChanged: true })).toBe("refresh");
  });
  it("leaves things alone otherwise", () => {
    expect(receiptAction({ hasIssued: true, fullyPaid: true, amountChanged: false })).toBe("keep");
    expect(receiptAction({ hasIssued: false, fullyPaid: false, amountChanged: false })).toBe("keep");
  });
});

describe("isPublicLinkAvailable", () => {
  it("works for an issued receipt while the festival is open", () => {
    expect(isPublicLinkAvailable("ACTIVE", "ISSUED")).toBe(true);
    expect(isPublicLinkAvailable("DRAFT", "ISSUED")).toBe(true);
  });
  it("stops once the festival is closed", () => {
    expect(isPublicLinkAvailable("CLOSED", "ISSUED")).toBe(false);
  });
  it("never works for a cancelled receipt", () => {
    expect(isPublicLinkAvailable("ACTIVE", "CANCELLED")).toBe(false);
  });
  it("works again if a closed festival is reopened", () => {
    expect(isPublicLinkAvailable("CLOSED", "ISSUED")).toBe(false);
    expect(isPublicLinkAvailable("ACTIVE", "ISSUED")).toBe(true);
  });
});

describe("newToken", () => {
  it("is long, URL safe and different every time", () => {
    const a = newToken();
    const b = newToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{22,}$/);
    expect(a).not.toBe(b);
  });
});
