/**
 * Runs against the real local database, with its own throwaway festival, area and households.
 * Skipped unless DB_TESTS=1:   DB_TESTS=1 npx vitest run src/modules/receipts/service.db.test.ts
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { syncReceipt } from "./service";

const RUN = !!process.env.DB_TESTS;
const TAG = `rcpt_test_${Date.now()}`;
let festivalId = "";
let areaId = "";
let userId = "";
const hhIds: string[] = [];

const makeHousehold = async (name: string, pledge: number | null) => {
  const h = await db.household.create({ data: { headName: `${TAG} ${name}`, address: "TEST", areaId } });
  hhIds.push(h.id);
  if (pledge !== null) await db.pledge.create({ data: { festivalId, householdId: h.id, amount: pledge } });
  return h.id;
};
const pay = (householdId: string, amount: number, extra: Record<string, unknown> = {}) =>
  db.collection.create({ data: { festivalId, householdId, amount, mode: "CASH", collectedOn: new Date(), ...extra } });
const sync = (householdId: string, why?: string) => db.$transaction((tx) => syncReceipt(tx, festivalId, householdId, userId, why));
const live = (householdId: string) => db.receipt.findMany({ where: { householdId, status: "ISSUED" } });

describe.skipIf(!RUN)("syncReceipt (database)", () => {
  beforeAll(async () => {
    const admin = await db.user.findFirstOrThrow({ where: { role: "ADMIN" } });
    userId = admin.id;
    festivalId = (await db.festival.create({ data: { name: `${TAG} festival`, year: 3000 + Math.floor(Math.random() * 90000), status: "DRAFT" } })).id;
    areaId = (await db.area.create({ data: { name: `${TAG} area` } })).id;
  });

  afterAll(async () => {
    await db.receipt.deleteMany({ where: { festivalId } });
    await db.collection.deleteMany({ where: { festivalId } });
    await db.pledge.deleteMany({ where: { festivalId } });
    await db.auditLog.deleteMany({ where: { entityId: { in: (await db.receipt.findMany({ where: { festivalId }, select: { id: true } })).map((r) => r.id) } } });
    await db.household.deleteMany({ where: { id: { in: hhIds } } });
    await db.area.delete({ where: { id: areaId } });
    await db.festival.delete({ where: { id: festivalId } });
  });

  it("issues one receipt when the promise is paid in full, and not for a part payment", async () => {
    const h = await makeHousehold("full", 100000);
    await pay(h, 40000);
    expect(await sync(h)).toBe("unchanged");
    expect(await live(h)).toHaveLength(0);
    await pay(h, 60000);
    expect(await sync(h)).toBe("issued");
    const [r] = await live(h);
    expect(r.amount).toBe(100000);
    expect(r.number).toMatch(/^PP-\d+-0001$/);
    expect(r.token.length).toBeGreaterThanOrEqual(22);
    const snap = r.snapshot as { payments: unknown[]; totalPaise: number; household: { name: string } };
    expect(snap.payments).toHaveLength(2);
    expect(snap.totalPaise).toBe(100000);
    expect(await sync(h)).toBe("unchanged"); // asking again does not double-issue
    expect(await live(h)).toHaveLength(1);
  });

  it("numbers receipts one after another with no gaps", async () => {
    const a = await makeHousehold("n2", 1000);
    const b = await makeHousehold("n3", 1000);
    await pay(a, 1000);
    await pay(b, 1000);
    await sync(a);
    await sync(b);
    const seqs = (await db.receipt.findMany({ where: { festivalId }, orderBy: { seq: "asc" } })).map((r) => r.seq);
    expect(seqs).toEqual(Array.from({ length: seqs.length }, (_, i) => i + 1));
  });

  it("cancels when a payment is voided, and issues a new numbered receipt when paid again", async () => {
    const h = await makeHousehold("void", 50000);
    const p = await pay(h, 50000);
    await sync(h);
    const first = (await live(h))[0];
    await db.collection.update({ where: { id: p.id }, data: { status: "VOIDED", voidReason: "mistake" } });
    expect(await sync(h, "Payment voided: mistake")).toBe("cancelled");
    expect(await live(h)).toHaveLength(0);
    const old = await db.receipt.findUniqueOrThrow({ where: { id: first.id } });
    expect(old.status).toBe("CANCELLED");
    expect(old.cancelReason).toMatch(/mistake/);
    await pay(h, 50000);
    expect(await sync(h)).toBe("issued");
    const again = (await live(h))[0];
    expect(again.seq).toBeGreaterThan(first.seq);
    expect(again.token).not.toBe(first.token);
  });

  it("cancels when the promise is raised above what was paid", async () => {
    const h = await makeHousehold("raise", 20000);
    await pay(h, 20000);
    await sync(h);
    await db.pledge.update({ where: { festivalId_householdId: { festivalId, householdId: h } }, data: { amount: 30000 } });
    expect(await sync(h, "Promise changed")).toBe("cancelled");
    expect(await live(h)).toHaveLength(0);
  });

  it("refreshes in place, keeping number and link, when someone pays extra", async () => {
    const h = await makeHousehold("extra", 10000);
    await pay(h, 10000);
    await sync(h);
    const before = (await live(h))[0];
    await pay(h, 2500);
    expect(await sync(h)).toBe("refreshed");
    const after = (await live(h))[0];
    expect(after.id).toBe(before.id);
    expect(after.number).toBe(before.number);
    expect(after.token).toBe(before.token);
    expect(after.amount).toBe(12500);
  });

  it("never issues without a promise, or with a promise of zero", async () => {
    const none = await makeHousehold("nopledge", null);
    await pay(none, 5000);
    expect(await sync(none)).toBe("unchanged");
    const zero = await makeHousehold("zero", 0);
    expect(await sync(zero)).toBe("unchanged");
  });

  it("ignores voided payments when working out the total", async () => {
    const h = await makeHousehold("ignorevoid", 10000);
    await pay(h, 10000, { status: "VOIDED", voidReason: "x" });
    expect(await sync(h)).toBe("unchanged");
  });

  it("two payments recorded at the same moment give exactly one receipt and no error", async () => {
    const h = await makeHousehold("race", 10000);
    const one = db.$transaction(async (tx) => {
      await tx.collection.create({ data: { festivalId, householdId: h, amount: 5000, mode: "CASH", collectedOn: new Date() } });
      await new Promise((r) => setTimeout(r, 150));
      return syncReceipt(tx, festivalId, h, userId);
    });
    const two = db.$transaction(async (tx) => {
      await tx.collection.create({ data: { festivalId, householdId: h, amount: 5000, mode: "CASH", collectedOn: new Date() } });
      await new Promise((r) => setTimeout(r, 150));
      return syncReceipt(tx, festivalId, h, userId);
    });
    const results = await Promise.all([one, two]);
    expect(results.filter((r) => r === "issued")).toHaveLength(1);
    const live1 = await live(h);
    expect(live1).toHaveLength(1);
    expect(live1[0].amount).toBe(10000);
  });
});
