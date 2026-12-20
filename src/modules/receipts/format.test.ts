import { describe, expect, it } from "vitest";
import { formatMoney, formatReceiptDate, wrapText } from "./format";

describe("formatMoney", () => {
  it("uses the rupee sign and Indian digit grouping", () => {
    expect(formatMoney(150000)).toBe("₹1,500");
    expect(formatMoney(12500000)).toBe("₹1,25,000");
  });
  it("shows paise only when there are some", () => {
    expect(formatMoney(150050)).toBe("₹1,500.50");
    expect(formatMoney(0)).toBe("₹0");
  });
});

describe("formatReceiptDate", () => {
  it("shows day, short month and year", () => {
    expect(formatReceiptDate("2026-12-05")).toBe("5 Dec 2026");
  });
  it("formats an issue time in the Indian calendar day", () => {
    expect(formatReceiptDate(new Date("2026-12-10T20:00:00Z"))).toBe("11 Dec 2026");
  });
});

describe("wrapText", () => {
  const w = (s: string) => s.length * 10; // every character is 10 wide
  it("breaks on spaces to fit the width", () => {
    expect(wrapText("one two three four", 100, w)).toEqual(["one two", "three four"]);
  });
  it("keeps a single long word on its own line instead of looping", () => {
    expect(wrapText("supercalifragilistic ok", 50, w)).toEqual(["supercalifragilistic", "ok"]);
  });
  it("returns one empty line for empty text", () => {
    expect(wrapText("", 100, w)).toEqual([""]);
  });
});

import { amountInWords } from "./format";
describe("amountInWords", () => {
  it("writes Indian-style words", () => {
    expect(amountInWords(350000)).toBe("Three Thousand Five Hundred Rupees Only");
    expect(amountInWords(10000000)).toBe("One Lakh Rupees Only");
    expect(amountInWords(12345600)).toBe("One Lakh Twenty Three Thousand Four Hundred Fifty Six Rupees Only");
    expect(amountInWords(50)).toBe("Zero Rupees and Fifty Paise Only");
    expect(amountInWords(10000)).toBe("One Hundred Rupees Only");
  });
});
