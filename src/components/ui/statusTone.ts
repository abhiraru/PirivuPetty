import type { IconName } from "./Icon";

export type StatusTone = "good" | "warn" | "bad" | "info" | "neutral";

/** Maps domain status strings (households, handovers, cheques, festivals, voided records) to a semantic tone and icon. */
export function statusTone(status: string): { tone: StatusTone; icon: IconName; label: string } {
  const raw = status.trim();
  const s = raw.toLowerCase();

  if (["paid in full", "confirmed", "cleared", "active", "paid, no promise", "matches"].includes(s)) {
    return { tone: "good", icon: "check", label: raw };
  }
  if (["partly paid", "pending", "received", "still owes", "waiting"].includes(s)) {
    return { tone: "warn", icon: "clock", label: raw };
  }
  if (["deposited", "draft", "imported history"].includes(s)) {
    return { tone: "info", icon: "arrow", label: raw };
  }
  if (["not paid", "rejected", "bounced", "voided", "inactive", "disabled"].includes(s)) {
    return { tone: "bad", icon: "alert", label: raw };
  }
  return { tone: "neutral", icon: "file", label: raw };
}
