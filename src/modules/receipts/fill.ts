import { amountInWords, formatMoney } from "./format";
import type { PayMode, ReceiptSnapshot } from "./snapshot";

/** The words written onto the printed form, worked out once so the PDF and the web page show the same thing. */
export function receiptFill(r: { number: string; issuedAt: Date; snapshot: ReceiptSnapshot }) {
  const s = r.snapshot;
  const modes = new Set<PayMode>(s.payments.map((p) => p.mode));
  const refs = [...new Set(s.payments.map((p) => p.reference).filter((x): x is string => !!x))];
  const n = s.payments.length;
  return {
    number: r.number,
    date: r.issuedAt.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Kolkata" }),
    from: s.household.name,
    address: [s.household.address, s.household.area].filter((x) => x && x !== "-").join(", "),
    words: amountInWords(s.totalPaise),
    modes,
    reference: refs.join(", "),
    remarks: n > 1 ? `Paid in ${n} instalments` : "Paid in full",
    amount: `${formatMoney(s.totalPaise).replace("₹", "")}/-`,
    donation: `${s.festivalName} · ${s.household.area}`,
  };
}
