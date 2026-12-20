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

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function below1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  const r = n % 100;
  if (r) parts.push(r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? ` ${ONES[r % 10]}` : ""}`);
  return parts.join(" ");
}

/** Amount in words the Indian way (lakh, crore): 350000 paise -> "Three Thousand Five Hundred Rupees Only". */
export function amountInWords(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const ps = paise % 100;
  const units: [number, string][] = [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]];
  let n = rupees;
  const parts: string[] = [];
  for (const [size, name] of units) {
    const q = Math.floor(n / size);
    if (q) parts.push(`${below1000(q)} ${name}`);
    n %= size;
  }
  if (n) parts.push(below1000(n));
  const words = parts.join(" ") || "Zero";
  return `${words} Rupees${ps ? ` and ${below1000(ps)} Paise` : ""} Only`;
}
