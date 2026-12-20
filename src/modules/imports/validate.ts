import { normalizeMobile } from "@/lib/phone";
import { rupeesToPaise } from "@/lib/money";
import type { RawRow } from "./parse";

export type PayMethod = "CASH" | "CHEQUE" | "ONLINE";
export type PayStatus = "PROMISED" | "PARTIAL" | "PAID";

export type CleanRow = {
  line: number;
  name: string;
  phone: string;
  address: string;
  area: string;
  festival: string;
  /** The pledge. Null means the row only adds the household. */
  amountPaise: number | null;
  /** What has been received so far. 0 means promised only. */
  paidPaise: number;
  method: PayMethod | null;
  reference: string;
};

export type RowResult = { line: number; row: RawRow; clean?: CleanRow; error?: string };

export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export const householdKey = (name: string, address: string) => `${norm(name)}|${norm(address)}`;

/** Promised: nothing paid. Partial: some paid. Paid: paid equals the pledge. */
export function paymentStatus(pledgePaise: number, paidPaise: number): PayStatus {
  if (paidPaise <= 0) return "PROMISED";
  return paidPaise >= pledgePaise ? "PAID" : "PARTIAL";
}

const METHODS: Record<string, PayMethod> = { cash: "CASH", cheque: "CHEQUE", check: "CHEQUE", online: "ONLINE" };

function money(text: string): number | null {
  const n = Number(text.replace(/[,₹\s]|rs\.?/gi, ""));
  return Number.isFinite(n) && n >= 0 ? rupeesToPaise(n) : null;
}

export function validateRows(rows: RawRow[]): RowResult[] {
  const seen = new Set<string>();
  const seenTxn = new Set<string>();
  return rows.map((row) => {
    const fail = (error: string): RowResult => ({ line: row.line, row, error });
    if (row.name.length < 2) return fail("Name is missing");
    if (row.address.length < 2) return fail("Address is missing");
    if (!row.area) return fail("Area is missing");
    if (!row.festival) return fail("Festival is missing");

    let amountPaise: number | null = null;
    if (row.amount) {
      amountPaise = money(row.amount);
      if (amountPaise === null) return fail(`Amount "${row.amount}" is not a valid number`);
    }

    let paidPaise = 0;
    if (row.paid) {
      const p = money(row.paid);
      if (p === null) return fail(`Paid "${row.paid}" is not a valid number`);
      paidPaise = p;
    }
    if (paidPaise > 0 && amountPaise === null) return fail("Paid needs an amount (the pledge) on the same row");
    if (amountPaise !== null && paidPaise > amountPaise) return fail("Paid is more than the amount");

    let method: PayMethod | null = null;
    const reference = row.reference.trim();
    if (paidPaise > 0) {
      method = METHODS[norm(row.method)] ?? null;
      if (!method) return fail(row.method ? `Payment method "${row.method}" must be Cash, Cheque or Online` : "Payment method is missing (Cash, Cheque or Online)");
      if (method === "CHEQUE" && !reference) return fail("Enter the cheque number in the reference column");
      if (method === "ONLINE" && !reference) return fail("Enter the transaction ID in the reference column");
      if (method === "ONLINE") {
        const t = norm(reference);
        if (seenTxn.has(t)) return fail("This transaction ID appears twice in the file");
        seenTxn.add(t);
      }
    } else if (row.method) {
      return fail("Payment method is given but nothing is paid. Clear it or add the paid amount");
    }

    if (amountPaise !== null) {
      const dupKey = `${householdKey(row.name, row.address)}|${norm(row.festival)}`;
      if (seen.has(dupKey)) return fail("Same household and festival appears twice in the file");
      seen.add(dupKey);
    }

    const mobile = normalizeMobile(row.phone);
    if (!mobile.ok) return fail(`Phone "${row.phone}" is not a 10-digit mobile number`);
    const phone = mobile.value;

    return {
      line: row.line,
      row,
      clean: { line: row.line, name: row.name, phone, address: row.address, area: row.area, festival: row.festival, amountPaise, paidPaise, method, reference: method === "CASH" ? "" : reference },
    };
  });
}
