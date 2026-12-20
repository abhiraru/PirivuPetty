/**
 * Runs against the real local database using the active festival, with throwaway users, area and households.
 * Skipped unless DB_TESTS=1:   DB_TESTS=1 npx vitest run src/modules/households/rules.db.test.ts
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/permissions";
import { recordCollection, savePledge } from "@/modules/collections/service";
import { deleteHousehold, updateHousehold } from "./service";

const RUN = !!process.env.DB_TESTS;
const TAG = `hh_test_${Date.now()}`;
let festivalId = "";
let myArea = "";
let otherArea = "";
let collector: SessionUser;
let admin: SessionUser;
const hhIds: string[] = [];
const userIds: string[] = [];

const mk = async (name: string, areaId: string) => {
  const h = await db.household.create({ data: { headName: `${TAG} ${name}`, phone: "", altPhone: "", address: `${TAG} addr ${name}`, areaId } });
  hhIds.push(h.id);
  return h.id;
};
const input = (h: string, amount: number) => ({
  householdId: h, amount, mode: "CASH" as const, collectedOn: new Date(),
  txnId: undefined, chequeNo: undefined, chequeBank: undefined, chequeDate: undefined, collectedBy: undefined,
});
const promise = (h: string, amount: number) => ({ householdId: h, amount, note: undefined });

describe.skipIf(!RUN)("household edit and full-payment rules (database)", () => {
  beforeAll(async () => {
    festivalId = (await db.festival.findFirstOrThrow({ where: { status: "ACTIVE" } })).id;
    myArea = (await db.area.create({ data: { name: `${TAG} mine` } })).id;
    otherArea = (await db.area.create({ data: { name: `${TAG} other` } })).id;
    const u = await db.user.create({ data: { name: TAG, username: TAG, passwordHash: "x", role: "COLLECTOR" } });
    userIds.push(u.id);
    await db.areaAssignment.create({ data: { festivalId, areaId: myArea, collectorId: u.id } });
    collector = { id: u.id, name: u.name, role: "COLLECTOR" } as SessionUser;
    const a = await db.user.findFirstOrThrow({ where: { role: "ADMIN" } });
    admin = { id: a.id, name: a.name, role: "ADMIN" } as SessionUser;
  });

  afterAll(async () => {
    const colls = await db.collection.findMany({ where: { householdId: { in: hhIds } }, select: { id: true } });
    const rcpts = await db.receipt.findMany({ where: { householdId: { in: hhIds } }, select: { id: true } });
    await db.auditLog.deleteMany({ where: { OR: [{ userId: { in: userIds } }, { entityId: { in: [...hhIds, ...colls.map((c) => c.id), ...rcpts.map((r) => r.id)] } }] } });
    await db.receipt.deleteMany({ where: { householdId: { in: hhIds } } });
    await db.collection.deleteMany({ where: { householdId: { in: hhIds } } });
    await db.pledge.deleteMany({ where: { householdId: { in: hhIds } } });
    await db.household.deleteMany({ where: { id: { in: hhIds } } });
    await db.areaAssignment.deleteMany({ where: { collectorId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
    await db.area.deleteMany({ where: { id: { in: [myArea, otherArea] } } });
  });

  it("a collector can fix the phone and address in their area, but the area never changes", async () => {
    const h = await mk("a", myArea);
    await updateHousehold(collector, h, { headName: `${TAG} a2`, phone: "9876543210", altPhone: "", address: "New address", areaId: otherArea });
    const after = await db.household.findUniqueOrThrow({ where: { id: h } });
    expect(after).toMatchObject({ headName: `${TAG} a2`, phone: "9876543210", altPhone: "", address: "New address", areaId: myArea });
  });

  it("a collector cannot edit a household in someone else's area", async () => {
    const h = await mk("b", otherArea);
    await expect(updateHousehold(collector, h, { headName: "x x", phone: "", altPhone: "", address: "y y", areaId: otherArea })).rejects.toThrow(/own area/);
  });

  it("an admin can move a household, and a duplicate name and address is refused", async () => {
    const h = await mk("c", myArea);
    await updateHousehold(admin, h, { headName: `${TAG} c`, phone: "", altPhone: "", address: `${TAG} addr c`, areaId: otherArea });
    expect((await db.household.findUniqueOrThrow({ where: { id: h } })).areaId).toBe(otherArea);
    const d = await mk("d", myArea);
    await expect(updateHousehold(admin, d, { headName: `${TAG} c`.toUpperCase(), phone: "", altPhone: "", address: `${TAG} addr c`, areaId: myArea })).rejects.toThrow(/already exists/);
  });

  it("refuses a payment once the promise is paid in full, and allows it after the promise is raised", async () => {
    const h = await mk("e", myArea);
    await savePledge(collector, promise(h, 100000));
    await recordCollection(collector, input(h, 100000));
    await expect(recordCollection(collector, input(h, 5000))).rejects.toThrow(/paid in full/);
    await savePledge(collector, promise(h, 150000));
    await recordCollection(collector, input(h, 50000));
    await expect(recordCollection(collector, input(h, 100))).rejects.toThrow(/paid in full/);
  });

  it("deletes a household with no payments (promise goes too), by its collector, and logs it", async () => {
    const h = await mk("f", myArea);
    await savePledge(collector, promise(h, 1000));
    await deleteHousehold(collector, h);
    expect(await db.household.findUnique({ where: { id: h } })).toBeNull();
    expect(await db.pledge.count({ where: { householdId: h } })).toBe(0);
    expect(await db.auditLog.count({ where: { entityId: h, action: "household.delete" } })).toBe(1);
  });

  it("refuses to delete in another area, or when there are payments", async () => {
    const other = await mk("g", otherArea);
    await expect(deleteHousehold(collector, other)).rejects.toThrow(/own area/);
    await deleteHousehold(admin, other);
    const paid = await mk("h", myArea);
    await savePledge(collector, promise(paid, 1000));
    await recordCollection(collector, input(paid, 500));
    await expect(deleteHousehold(admin, paid)).rejects.toThrow(/payments or receipts/);
    expect(await db.household.findUnique({ where: { id: paid } })).not.toBeNull();
  });
});
