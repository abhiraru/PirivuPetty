/** Rupees with Indian grouping (₹1,25,000). Paise are shown only when there are some. */
export function formatMoney(paise: number): string {
  const rupees = paise / 100;
  const whole = Number.isInteger(rupees);
  return "₹" + new Intl.NumberFormat("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(rupees);
}

/** `2026-12-05` (already an Indian calendar day) or a Date, as `5 Dec 2026`. */
export function formatReceiptDate(d: string | Date): string {
  const day = typeof d === "string" ? new Date(`${d}T12:00:00Z`) : d;
  return day.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: typeof d === "string" ? "UTC" : "Asia/Kolkata" });
}

/** Greedy word wrap using a width function, so it works with any font. A word wider than the line stays whole. */
export function wrapText(text: string, maxWidth: number, width: (s: string) => number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && width(next) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines;
}
