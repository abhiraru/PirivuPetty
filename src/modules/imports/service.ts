import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { assertBalancesValid } from "@/modules/treasury/balances";
import { syncReceipt } from "@/modules/receipts/service";
import { householdKey, norm, paymentStatus, type CleanRow } from "./validate";

type Client = Prisma.TransactionClient | typeof db;

/** A row that cannot be imported. `skipped` means it is fine but already there, so nothing is done. */
export type Problem = { line: number; name: string; message: string; skipped: boolean };

type ReadyRow = { row: CleanRow; key: string; areaId: string; festivalId: string; collectorId: string | null; householdId: string | null };

export type ImportPlan = {
  readyRows: number;
  newHouseholds: number;
  existingHouseholds: number;
  pledges: number;
  pledgeTotal: number;
  promised: number;
  partial: number;
  paid: number;
  payments: number;
  paidTotal: number;
  problems: Problem[];
};

/**
 * Checks every row against what is already in the app: the area and the festival must exist, the festival must be open,
 * a row with money received needs exactly one collector on that area, and nothing already recorded is touched.
 */
async function checkRows(client: Client, rows: CleanRow[]): Promise<{ ready: ReadyRow[]; problems: Problem[] }> {
  const [areas, festivals, households, assignments, pledges, collections] = await Promise.all([
    client.area.findMany({ select: { id: true, name: true } }),
    client.festival.findMany({ select: { id: true, name: true, year: true, status: true } }),
    client.household.findMany({ select: { id: true, headName: true, address: true, areaId: true } }),
    client.areaAssignment.findMany({ where: { collector: { isActive: true, role: "COLLECTOR" } }, select: { festivalId: true, areaId: true, collectorId: true } }),
    client.pledge.findMany({ select: { festivalId: true, householdId: true } }),
    client.collection.findMany({ where: { status: "VALID" }, select: { festivalId: true, householdId: true } }),
  ]);
  const refs = rows.filter((r) => r.method === "ONLINE").map((r) => r.reference);
  const usedTxn = new Set(
    refs.length ? (await client.collection.findMany({ where: { txnId: { in: refs } }, select: { txnId: true } })).map((c) => c.txnId) : [],
  );

  const areaByName = new Map(areas.map((a) => [norm(a.name), a]));
  const hhByKey = new Map(households.map((h) => [householdKey(h.headName, h.address), h]));
  const areaNameById = new Map(areas.map((a) => [a.id, a.name]));
  const collectorsByArea = new Map<string, string[]>();
  for (const a of assignments) {
    const k = `${a.festivalId}|${a.areaId}`;
    collectorsByArea.set(k, [...(collectorsByArea.get(k) ?? []), a.collectorId]);
  }
  const hasPledge = new Set(pledges.map((p) => `${p.festivalId}|${p.householdId}`));
  const hasPayment = new Set(collections.map((c) => `${c.festivalId}|${c.householdId}`));
  const done = new Set<string>();

  const ready: ReadyRow[] = [];
  const problems: Problem[] = [];

  for (const r of rows) {
    const bad = (message: string, skipped = false) => problems.push({ line: r.line, name: r.name, message, skipped });

    const area = areaByName.get(norm(r.area));
    if (!area) { bad(`Area "${r.area}" does not exist. Create it first`); continue; }

    const f = norm(r.festival);
    const found = festivals.filter((x) => norm(x.name) === f || norm(x.name) === `festival ${f}` || String(x.year) === f);
    if (found.length === 0) { bad(`Festival "${r.festival}" does not exist. Create it first`); continue; }
    if (found.length > 1) { bad(`"${r.festival}" matches more than one festival. Use the full festival name`); continue; }
    const festival = found[0];
    if (festival.status === "CLOSED") { bad(`${festival.name} is closed`); continue; }

    const key = householdKey(r.name, r.address);
    const hh = hhByKey.get(key) ?? null;
    if (hh && hh.areaId !== area.id) { bad(`This household is in the area "${areaNameById.get(hh.areaId)}", not "${area.name}"`); continue; }

    if (r.amountPaise !== null) {
      const slot = `${key}|${festival.id}`;
      if (done.has(slot)) { bad("Same household and festival appears twice"); continue; }
      if (hh && (hasPledge.has(`${festival.id}|${hh.id}`) || hasPayment.has(`${festival.id}|${hh.id}`))) {
        bad(`Already has a pledge or payment for ${festival.name}. Left as it is`, true);
        continue;
      }
      done.add(slot);
    }

    let collectorId: string | null = null;
    if (r.paidPaise > 0) {
      const list = collectorsByArea.get(`${festival.id}|${area.id}`) ?? [];
      if (list.length !== 1) { bad(list.length === 0 ? `${area.name} has no collector for ${festival.name}. Assign one first` : `${area.name} has more than one collector for ${festival.name}`); continue; }
      collectorId = list[0];
      if (r.method === "ONLINE" && usedTxn.has(r.reference)) { bad(`Transaction ID "${r.reference}" is already recorded`); continue; }
    }
    ready.push({ row: r, key, areaId: area.id, festivalId: festival.id, collectorId, householdId: hh?.id ?? null });
  }
  return { ready, problems };
}

/** Works out what an import would do without writing anything. */
export async function planImport(rows: CleanRow[]): Promise<ImportPlan> {
  const { ready, problems } = await checkRows(db, rows);
  const plan: ImportPlan = { readyRows: ready.length, newHouseholds: 0, existingHouseholds: 0, pledges: 0, pledgeTotal: 0, promised: 0, partial: 0, paid: 0, payments: 0, paidTotal: 0, problems };
  const keys = new Map<string, boolean>();
  for (const x of ready) {
    keys.set(x.key, x.householdId !== null);
    if (x.row.amountPaise === null) continue;
    plan.pledges++;
    plan.pledgeTotal += x.row.amountPaise;
    const s = paymentStatus(x.row.amountPaise, x.row.paidPaise);
    if (s === "PROMISED") plan.promised++;
    else {
      if (s === "PARTIAL") plan.partial++;
      else plan.paid++;
      plan.payments++;
      plan.paidTotal += x.row.paidPaise;
    }
  }
  for (const existing of keys.values()) {
    if (existing) plan.existingHouseholds++;
    else plan.newHouseholds++;
  }
  return plan;
}

export async function commitImport(actorId: string, fileName: string, rows: CleanRow[]) {
  return db.$transaction(
    async (tx) => {
      const { ready, problems } = await checkRows(tx, rows);
      if (ready.length === 0) throw new Error(problems[0] ? `Nothing to import. ${problems[0].message}` : "Nothing to import.");

      const batch = await tx.importBatch.create({ data: { fileName, createdBy: actorId } });
      const hhByKey = new Map<string, string>();
      let createdHouseholds = 0;
      let createdPledges = 0;
      let createdPayments = 0;

      for (const x of ready) {
        const r = x.row;
        let householdId = x.householdId ?? hhByKey.get(x.key);
        if (!householdId) {
          householdId = (await tx.household.create({ data: { headName: r.name, address: r.address, phone: r.phone || null, areaId: x.areaId, importBatchId: batch.id } })).id;
          createdHouseholds++;
        } else if (r.phone && x.householdId) {
          await tx.household.updateMany({ where: { id: householdId, phone: null }, data: { phone: r.phone } });
        }
        hhByKey.set(x.key, householdId);

        if (r.amountPaise === null) continue;
        await tx.pledge.create({ data: { festivalId: x.festivalId, householdId, amount: r.amountPaise, createdById: actorId, importBatchId: batch.id } });
        createdPledges++;

        if (r.paidPaise > 0) {
          await tx.collection.create({
            data: {
              festivalId: x.festivalId,
              householdId,
              collectorId: x.collectorId,
              recordedById: actorId,
              amount: r.paidPaise,
              mode: r.method!,
              collectedOn: new Date(),
              txnId: r.method === "ONLINE" ? r.reference : null,
              chequeNo: r.method === "CHEQUE" ? r.reference : null,
              chequeStatus: r.method === "CHEQUE" ? "RECEIVED" : null,
              imported: true,
              importBatchId: batch.id,
            },
          });
          createdPayments++;
          // A row that pays the promise in full gets its receipt straight away.
          await syncReceipt(tx, x.festivalId, householdId, actorId, "Imported payment");
        }
      }

      const skipped = problems.filter((p) => p.skipped).length;
      const summary = { createdHouseholds, createdPledges, createdPayments, skipped, notImported: problems.length - skipped };
      await tx.importBatch.update({ where: { id: batch.id }, data: { summary } });
      await writeAudit({ userId: actorId, action: "import.commit", entity: "ImportBatch", entityId: batch.id, after: { fileName, ...summary } }, tx);
      return { batchId: batch.id, ...summary };
    },
    { timeout: 60000 },
  );
}

/** Removes everything a batch created. Refuses if any of it has since been used by live data. */
export async function undoImport(actorId: string, batchId: string) {
  await db.$transaction(async (tx) => {
    const batch = await tx.importBatch.findUniqueOrThrow({ where: { id: batchId } });
    if (batch.undoneAt) throw new Error("This import was already undone.");

    const usedHouseholds = await tx.household.count({
      where: {
        importBatchId: batchId,
        OR: [{ pledges: { some: { importBatchId: null } } }, { collections: { some: { importBatchId: null } } }],
      },
    });
    if (usedHouseholds > 0) throw new Error("Some imported households already have pledges or payments, so this import can't be undone.");
    const usedFestivals = await tx.festival.count({
      where: { importBatchId: batchId, OR: [{ collections: { some: { importBatchId: null } } }, { pledges: { some: { importBatchId: null } } }] },
    });
    if (usedFestivals > 0) throw new Error("A festival created by this import is now in use, so it can't be undone.");

    const festivalIds = (await tx.collection.findMany({ where: { importBatchId: batchId }, select: { festivalId: true }, distinct: ["festivalId"] })).map((c) => c.festivalId);
    // Households this import created are about to be deleted, so their receipts go with them. For households that
    // already existed, the receipt is re-checked once the imported money is gone.
    const touched = await tx.collection.findMany({
      where: { importBatchId: batchId, household: { importBatchId: null } },
      select: { festivalId: true, householdId: true },
      distinct: ["festivalId", "householdId"],
    });
    await tx.receipt.deleteMany({ where: { household: { importBatchId: batchId } } });
    await tx.collection.deleteMany({ where: { importBatchId: batchId } });
    await tx.pledge.deleteMany({ where: { importBatchId: batchId } });
    for (const t of touched) await syncReceipt(tx, t.festivalId, t.householdId, actorId, "Import undone");
    await tx.household.deleteMany({ where: { importBatchId: batchId } });
    await tx.festival.deleteMany({ where: { importBatchId: batchId } });
    await tx.area.deleteMany({ where: { importBatchId: batchId, households: { none: {} }, assignments: { none: {} } } });
    // Removing money that a collector already handed over would leave the books wrong; this stops it and rolls everything back.
    for (const id of festivalIds) await assertBalancesValid(tx, id);
    await tx.importBatch.update({ where: { id: batchId }, data: { undoneAt: new Date() } });
    await writeAudit({ userId: actorId, action: "import.undo", entity: "ImportBatch", entityId: batchId }, tx);
  });
}
