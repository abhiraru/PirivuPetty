import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import type { SessionUser } from "@/lib/permissions";
import { assignedAreaIds, canWorkOnArea } from "@/modules/collections/access";
import type { z } from "zod";
import type { householdSchema } from "./schema";

type Input = z.infer<typeof householdSchema>;

const clean = (i: Input) => ({
  headName: i.headName,
  phone: i.phone || null,
  altPhone: i.altPhone || null,
  address: i.address,
  areaId: i.areaId,
  notes: i.notes || null,
});

/** Admin may add anywhere; a collector only into an area assigned to them in the active festival. */
export async function createHousehold(user: SessionUser, input: Input) {
  if (user.role !== "ADMIN" && user.role !== "COLLECTOR") throw new Error("Only admins and collectors can add households.");
  if (user.role === "COLLECTOR") {
    const festival = await db.festival.findFirst({ where: { status: "ACTIVE" } });
    if (!festival) throw new Error("There is no active festival.");
    if (!canWorkOnArea(user, input.areaId, await assignedAreaIds(festival.id, user.id))) throw new Error("You can only add households in your own area.");
  }
  const dup = await db.household.findFirst({
    where: { headName: { equals: input.headName, mode: "insensitive" }, address: { equals: input.address, mode: "insensitive" } },
  });
  if (dup) throw new Error("A household with this name and address already exists.");
  const actorId = user.id;
  return db.$transaction(async (tx) => {
    const h = await tx.household.create({ data: clean(input) });
    await writeAudit({ userId: actorId, action: "household.create", entity: "Household", entityId: h.id, after: clean(input) }, tx);
    return h;
  });
}

/**
 * Admin may change anything. A collector may correct details (name, phone, address, notes) of a household in an area
 * assigned to them, but never move it to another area: any area they send is ignored.
 */
export async function updateHousehold(user: SessionUser, id: string, input: Input) {
  if (user.role !== "ADMIN" && user.role !== "COLLECTOR") throw new Error("Only admins and collectors can edit households.");
  await db.$transaction(async (tx) => {
    const before = await tx.household.findUniqueOrThrow({ where: { id } });
    if (user.role === "COLLECTOR") {
      const festival = await tx.festival.findFirst({ where: { status: "ACTIVE" } });
      if (!festival) throw new Error("There is no active festival.");
      if (!canWorkOnArea(user, before.areaId, await assignedAreaIds(festival.id, user.id))) throw new Error("You can only edit households in your own area.");
      input = { ...input, areaId: before.areaId };
    }
    const dup = await tx.household.findFirst({
      where: { id: { not: id }, headName: { equals: input.headName, mode: "insensitive" }, address: { equals: input.address, mode: "insensitive" } },
    });
    if (dup) throw new Error("Another household with this name and address already exists.");
    await tx.household.update({ where: { id }, data: clean(input) });
    await writeAudit(
      { userId: user.id, action: "household.update", entity: "Household", entityId: id, before: clean(before as unknown as Input), after: clean(input) },
      tx,
    );
  });
}

/**
 * Removes a household that has no money history: no payments in any festival (voided ones count) and no receipts.
 * Its promises go with it. Admin may delete any; a collector only in an area assigned to them. The audit log keeps a copy.
 */
export async function deleteHousehold(user: SessionUser, id: string) {
  if (user.role !== "ADMIN" && user.role !== "COLLECTOR") throw new Error("Only admins and collectors can delete households.");
  await db.$transaction(async (tx) => {
    const h = await tx.household.findUnique({ where: { id }, include: { pledges: true } });
    if (!h) throw new Error("Household not found.");
    if (user.role === "COLLECTOR") {
      const festival = await tx.festival.findFirst({ where: { status: "ACTIVE" } });
      if (!festival) throw new Error("There is no active festival.");
      if (!canWorkOnArea(user, h.areaId, await assignedAreaIds(festival.id, user.id))) throw new Error("You can only delete households in your own area.");
    }
    const [payments, receipts] = await Promise.all([tx.collection.count({ where: { householdId: id } }), tx.receipt.count({ where: { householdId: id } })]);
    if (payments > 0 || receipts > 0) throw new Error("This household has payments or receipts, so it cannot be deleted. An admin can disable it instead.");
    await tx.pledge.deleteMany({ where: { householdId: id } });
    await tx.household.delete({ where: { id } });
    const { pledges, ...rest } = h;
    await writeAudit(
      { userId: user.id, action: "household.delete", entity: "Household", entityId: id, before: { ...rest, promises: pledges.map((p) => ({ festivalId: p.festivalId, amount: p.amount })) } },
      tx,
    );
  });
}

export async function setHouseholdActive(actorId: string, id: string, isActive: boolean) {
  await db.$transaction(async (tx) => {
    await tx.household.update({ where: { id }, data: { isActive } });
    await writeAudit({ userId: actorId, action: isActive ? "household.enable" : "household.disable", entity: "Household", entityId: id }, tx);
  });
}
