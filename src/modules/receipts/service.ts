import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { formatReceiptNumber, isFullyPaid, newToken, receiptAction } from "./rules";
import { buildSnapshot, type ReceiptSnapshot } from "./snapshot";

type Tx = Prisma.TransactionClient;
export type SyncResult = "issued" | "cancelled" | "refreshed" | "unchanged";

/**
 * Brings a household's receipt in line with what it has paid. Call inside the same transaction that changed
 * a payment or a promise. Fully paid and no receipt: issue one. No longer fully paid: cancel it. Still fully
 * paid but the total changed: refresh it in place, keeping its number and link.
 */
export async function syncReceipt(tx: Tx, festivalId: string, householdId: string, actorId: string | null, why = "Payment or promise changed"): Promise<SyncResult> {
  // One household at a time: two payments recorded at the same moment must not both try to issue a receipt.
  // FOR NO KEY UPDATE, not FOR UPDATE: inserting a payment already holds a light "key share" lock on the household
  // (the foreign key), and FOR UPDATE would clash with the other payment's one and deadlock. This level does not.
  await tx.$queryRaw`SELECT id FROM "Household" WHERE id = ${householdId} FOR NO KEY UPDATE`;

  const [festival, household, pledge, payments, issued] = await Promise.all([
    tx.festival.findUniqueOrThrow({ where: { id: festivalId }, select: { name: true, year: true } }),
    tx.household.findUnique({ where: { id: householdId }, select: { headName: true, address: true, area: { select: { name: true } } } }),
    tx.pledge.findUnique({ where: { festivalId_householdId: { festivalId, householdId } }, select: { amount: true, note: true } }),
    tx.collection.findMany({
      where: { festivalId, householdId, status: "VALID" },
      select: { id: true, amount: true, mode: true, collectedOn: true, txnId: true, chequeNo: true, collector: { select: { name: true } } },
    }),
    tx.receipt.findFirst({ where: { festivalId, householdId, status: "ISSUED" } }),
  ]);
  if (!household) return "unchanged";

  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const fully = isFullyPaid(pledge?.amount, paid);
  const action = receiptAction({ hasIssued: !!issued, fullyPaid: fully, amountChanged: !!issued && issued.amount !== paid });

  const snapshot = () =>
    buildSnapshot({
      festival,
      household: { headName: household.headName, address: household.address, areaName: household.area.name },
      pledgePaise: pledge?.amount ?? 0,
      note: pledge?.note,
      payments: payments.map((p) => ({ id: p.id, amount: p.amount, mode: p.mode, collectedOn: p.collectedOn, txnId: p.txnId, chequeNo: p.chequeNo, collectorName: p.collector?.name ?? null })),
    });

  if (action === "issue") {
    const { receiptSeq } = await tx.festival.update({ where: { id: festivalId }, data: { receiptSeq: { increment: 1 } }, select: { receiptSeq: true } });
    const r = await tx.receipt.create({
      data: { festivalId, householdId, seq: receiptSeq, number: formatReceiptNumber(festival.year, receiptSeq), amount: paid, token: newToken(), snapshot: snapshot() as unknown as Prisma.InputJsonValue, issuedById: actorId },
    });
    await writeAudit({ userId: actorId, action: "receipt.issue", entity: "Receipt", entityId: r.id, after: { number: r.number, amount: r.amount } }, tx);
    return "issued";
  }
  if (action === "cancel" && issued) {
    await tx.receipt.update({ where: { id: issued.id }, data: { status: "CANCELLED", cancelReason: why, cancelledAt: new Date() } });
    await writeAudit({ userId: actorId, action: "receipt.cancel", entity: "Receipt", entityId: issued.id, before: { number: issued.number, amount: issued.amount }, after: { reason: why } }, tx);
    return "cancelled";
  }
  if (action === "refresh" && issued) {
    await tx.receipt.update({ where: { id: issued.id }, data: { amount: paid, snapshot: snapshot() as unknown as Prisma.InputJsonValue } });
    await writeAudit({ userId: actorId, action: "receipt.refresh", entity: "Receipt", entityId: issued.id, before: { amount: issued.amount }, after: { amount: paid } }, tx);
    return "refreshed";
  }
  return "unchanged";
}

export type ReceiptView = {
  id: string;
  number: string;
  amount: number;
  status: "ISSUED" | "CANCELLED";
  cancelReason: string | null;
  issuedAt: Date;
  token: string;
  festivalId: string;
  festivalStatus: "DRAFT" | "ACTIVE" | "CLOSED";
  snapshot: ReceiptSnapshot;
};

const toView = (r: Prisma.ReceiptGetPayload<{ include: { festival: { select: { status: true } } } }>): ReceiptView => ({
  id: r.id, number: r.number, amount: r.amount, status: r.status, cancelReason: r.cancelReason, issuedAt: r.issuedAt, token: r.token,
  festivalId: r.festivalId, festivalStatus: r.festival.status, snapshot: r.snapshot as unknown as ReceiptSnapshot,
});

/** For the public link. Returns the receipt whatever its state; the caller decides with `isPublicLinkAvailable`. */
export async function getReceiptByToken(token: string): Promise<ReceiptView | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const r = await db.receipt.findUnique({ where: { token }, include: { festival: { select: { status: true } } } });
  return r ? toView(r) : null;
}

export async function getReceiptById(id: string): Promise<ReceiptView | null> {
  const r = await db.receipt.findUnique({ where: { id }, include: { festival: { select: { status: true } } } });
  return r ? toView(r) : null;
}

/** The household's live receipt for a festival, or its most recent cancelled one so staff can see why it went. */
export async function getHouseholdReceipt(householdId: string, festivalId: string): Promise<ReceiptView | null> {
  const r =
    (await db.receipt.findFirst({ where: { householdId, festivalId, status: "ISSUED" }, include: { festival: { select: { status: true } } } })) ??
    (await db.receipt.findFirst({ where: { householdId, festivalId }, orderBy: { cancelledAt: "desc" }, include: { festival: { select: { status: true } } } }));
  return r ? toView(r) : null;
}
