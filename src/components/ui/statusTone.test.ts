import { describe, expect, it } from "vitest";
import { statusTone } from "./statusTone";

describe("statusTone", () => {
  it("maps positive household and treasury statuses to good", () => {
    expect(statusTone("Paid in full").tone).toBe("good");
    expect(statusTone("Confirmed").tone).toBe("good");
    expect(statusTone("Cleared").tone).toBe("good");
    expect(statusTone("ACTIVE").tone).toBe("good");
  });

  it("maps pending and partial statuses to warn", () => {
    expect(statusTone("Partly paid").tone).toBe("warn");
    expect(statusTone("Pending").tone).toBe("warn");
    expect(statusTone("Received").tone).toBe("warn");
  });

  it("maps in-flight and draft statuses to info", () => {
    expect(statusTone("Deposited").tone).toBe("info");
    expect(statusTone("Draft").tone).toBe("info");
  });

  it("maps negative and voided statuses to bad", () => {
    expect(statusTone("Not paid").tone).toBe("bad");
    expect(statusTone("Bounced").tone).toBe("bad");
    expect(statusTone("Rejected").tone).toBe("bad");
    expect(statusTone("Voided").tone).toBe("bad");
  });

  it("falls back to neutral for unpromised or unknown statuses", () => {
    expect(statusTone("No promise yet").tone).toBe("neutral");
    expect(statusTone("Closed").tone).toBe("neutral");
  });
});
