import { describe, expect, it } from "vitest";
import { whatsappNumber } from "./WhatsAppButton";

describe("whatsappNumber", () => {
  it("adds 91 to a 10-digit number and cleans spaces and signs", () => {
    expect(whatsappNumber("98765 43210")).toBe("919876543210");
    expect(whatsappNumber("+91 98765-43210")).toBe("919876543210");
  });
  it("keeps a number that already has a country code, drops a leading 0, and handles none", () => {
    expect(whatsappNumber("919876543210")).toBe("919876543210");
    expect(whatsappNumber("09876543210")).toBe("9876543210");
    expect(whatsappNumber(null)).toBe("");
  });
});
