import { describe, expect, it } from "vitest";
import { normalizeMobile } from "./phone";

const v = (s: string | null | undefined) => normalizeMobile(s);
describe("normalizeMobile", () => {
  it("accepts blank", () => {
    expect(v("")).toEqual({ ok: true, value: "" });
    expect(v("   ")).toEqual({ ok: true, value: "" });
    expect(v(undefined)).toEqual({ ok: true, value: "" });
  });
  it("cleans formatting and the country code or leading zero", () => {
    for (const s of ["98765 43210", "98765-43210", "+91 98765 43210", "919876543210", "09876543210", "(98765) 43210"]) expect(v(s)).toEqual({ ok: true, value: "9876543210" });
  });
  it("rejects wrong length, letters and numbers not starting 6-9", () => {
    for (const s of ["12", "987654321", "98765432101", "abc", "98765x3210", "5876543210", "0481 234567", "+1 415 555 0100"]) expect(v(s).ok).toBe(false);
  });
});
