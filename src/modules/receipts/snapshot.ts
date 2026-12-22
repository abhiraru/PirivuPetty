import { RECEIPT_TEXT } from "./config";

export type PayMode = "CASH" | "CHEQUE" | "ONLINE";

/** Everything a receipt shows, frozen at the moment it is issued, so later edits to the household never change it. */
export type ReceiptSnapshot = {
  committee: string;
  title: string;
  thanks: string;
  footer: string;
  festivalName: string;
  festivalYear: number;
  household: { name: string; address: string; area: string };
  pledgePaise: number;
  /** The optional note written with the promise. Missing on receipts issued before notes were printed. */
  note?: string | null;
  totalPaise: number;
  payments: { date: string; mode: PayMode; amountPaise: number; reference: string | null; receivedBy: string | null }[];
};

type PaymentIn = { id: string; amount: number; mode: PayMode; collectedOn: Date; txnId: string | null; chequeNo: string | null; collectorName: string | null };

/** The calendar day in India, whatever the server's own timezone is. */
const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function buildSnapshot(i: {
  festival: { name: string; year: number };
  household: { headName: string; address: string; areaName: string };
  pledgePaise: number;
  note?: string | null;
  payments: PaymentIn[];
}): ReceiptSnapshot {
  const sorted = [...i.payments].sort((a, b) => a.collectedOn.getTime() - b.collectedOn.getTime() || a.id.localeCompare(b.id));
  return {
    ...RECEIPT_TEXT,
    festivalName: i.festival.name,
    festivalYear: i.festival.year,
    household: { name: i.household.headName, address: i.household.address, area: i.household.areaName },
    pledgePaise: i.pledgePaise,
    note: i.note?.trim() || null,
    totalPaise: sorted.reduce((s, p) => s + p.amount, 0),
    payments: sorted.map((p) => ({
      date: istDay(p.collectedOn),
      mode: p.mode,
      amountPaise: p.amount,
      reference: p.mode === "CHEQUE" && p.chequeNo ? `Cheque ${p.chequeNo}` : p.mode === "ONLINE" ? p.txnId : null,
      receivedBy: p.collectorName,
    })),
  };
}
