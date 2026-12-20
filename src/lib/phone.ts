/**
 * Indian mobile numbers, stored as exactly 10 digits starting 6-9. Spaces, dashes, brackets, a leading +91, 91 or 0 are accepted
 * on the way in and removed. Blank is fine (the number is optional). Anything else is rejected.
 */
export function normalizeMobile(input: string | null | undefined): { ok: true; value: string } | { ok: false } {
  const raw = (input ?? "").trim();
  if (!raw) return { ok: true, value: "" };
  if (!/^[\d\s()+-]+$/.test(raw)) return { ok: false };
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? { ok: true, value: d } : { ok: false };
}

export const PHONE_MESSAGE = "Enter a 10-digit mobile number";
