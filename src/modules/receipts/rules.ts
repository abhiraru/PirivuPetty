import { randomBytes } from "node:crypto";

export type FestivalStatusLike = "DRAFT" | "ACTIVE" | "CLOSED";
export type ReceiptStatusLike = "ISSUED" | "CANCELLED";

/** Fully paid means the valid payments reach a promise that is more than zero. Money is in paise. */
export function isFullyPaid(pledgePaise: number | null | undefined, validPaidPaise: number): boolean {
  return !!pledgePaise && pledgePaise > 0 && validPaidPaise >= pledgePaise;
}

/** `PP-2026-0001`: the festival year and a running number that never repeats within that festival. */
export function formatReceiptNumber(year: number, seq: number): string {
  return `PP-${year}-${String(seq).padStart(4, "0")}`;
}

/** What to do for a household after a money change. */
export function receiptAction(s: { hasIssued: boolean; fullyPaid: boolean; amountChanged: boolean }): "issue" | "cancel" | "refresh" | "keep" {
  if (s.fullyPaid && !s.hasIssued) return "issue";
  if (!s.fullyPaid && s.hasIssued) return "cancel";
  if (s.fullyPaid && s.hasIssued && s.amountChanged) return "refresh";
  return "keep";
}

/** The private link works for an issued receipt until the festival is closed. Reopening the festival brings it back. */
export function isPublicLinkAvailable(festival: FestivalStatusLike, receipt: ReceiptStatusLike): boolean {
  return receipt === "ISSUED" && festival !== "CLOSED";
}

/** 128 random bits, URL safe. Never derived from an id. */
export function newToken(): string {
  return randomBytes(16).toString("base64url");
}
