// Replaces ALL data (except the admin user) with the real 2026 collection book. See docs/plan.md.
// Usage: npx tsx scripts/load-real-data.ts [--confirm]     (without --confirm it only reports)
// Live:  bash scripts/with-env.sh npx tsx scripts/load-real-data.ts [--confirm]
import bcrypt from "bcryptjs";
import ExcelJS from "exceljs";
import { PrismaClient } from "@prisma/client";
import { applyDbEnv } from "../src/lib/dbEnv";
import { rupeesToPaise } from "../src/lib/money";

applyDbEnv();

const FILE = "/Users/abishekmh/Downloads/DAKSHINAMURTHY BOOK NO 3.xlsx";
const AREA_NAME = "Dhakshinamoorthy Nagar";
const YEAR = 2026;
const COLLECTOR = { name: "Nidhin", username: "nidhin", password: "password" };

const db = new PrismaClient();
const confirm = process.argv.includes("--confirm");

type Row = { name: string; phone: string; address: string; paise: number | null };

const cell = (v: unknown) => (v == null ? "" : String(v).trim().replace(/\s+/g, " "));

async function readRows(): Promise<Row[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(FILE);
  const ws = wb.worksheets[0];
  const rows: Row[] = [];
  ws.eachRow((r, i) => {
    if (i === 1) return;
    const name = cell(r.getCell(1).value);
    if (!name) return; // blank row
    const amt = cell(r.getCell(5).value);
    rows.push({
      name,
      phone: cell(r.getCell(2).value).replace(/[^\d+]/g, ""),
      address: cell(r.getCell(3).value) || "-",
      paise: amt ? rupeesToPaise(Number(amt)) : null,
    });
  });
  return rows;
}

async function main() {
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "");
  console.log(`Target database host: ${host}`);
  const rows = await readRows();
  const pledges = rows.filter((r) => r.paise !== null);
  const total = pledges.reduce((s, r) => s + (r.paise ?? 0), 0);
  console.log(`Excel: ${rows.length} households, ${pledges.length} pledges, total ${total / 100} rupees`);

  const admin = await db.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("No admin user found. Refusing to wipe.");
  const keep = { users: await db.user.count({ where: { role: "ADMIN" } }) };
  console.log(`Currently: ${await db.user.count()} users, ${await db.household.count()} households, ${await db.collection.count()} collections, ${await db.festival.count()} festivals. Keeping ${keep.users} admin user(s).`);
  if (!confirm) return console.log("Dry run only. Add --confirm to wipe and load.");

  const passwordHash = await bcrypt.hash(COLLECTOR.password, 10);
  await db.$transaction(async (tx) => {
    await tx.auditLog.deleteMany();
    await tx.handover.deleteMany();
    await tx.bankTransaction.deleteMany();
    await tx.expense.deleteMany();
    await tx.otherIncome.deleteMany();
    await tx.receipt.deleteMany();
    await tx.collection.deleteMany();
    await tx.pledge.deleteMany();
    await tx.areaAssignment.deleteMany();
    await tx.household.deleteMany();
    await tx.area.deleteMany();
    await tx.festival.deleteMany();
    await tx.importBatch.deleteMany();
    await tx.user.deleteMany({ where: { role: { not: "ADMIN" } } });

    const festival = await tx.festival.create({ data: { name: "Festival 2026-27", year: YEAR, status: "ACTIVE", openingCash: 0, openingBank: 0 } });
    const area = await tx.area.create({ data: { name: AREA_NAME } });
    const collector = await tx.user.create({ data: { name: COLLECTOR.name, username: COLLECTOR.username, passwordHash, role: "COLLECTOR" } });
    await tx.areaAssignment.create({ data: { festivalId: festival.id, areaId: area.id, collectorId: collector.id } });
    for (const r of rows) {
      const h = await tx.household.create({ data: { headName: r.name, phone: r.phone || null, address: r.address, areaId: area.id } });
      if (r.paise !== null) await tx.pledge.create({ data: { festivalId: festival.id, householdId: h.id, amount: r.paise } });
    }

    const got = {
      households: await tx.household.count(),
      pledges: await tx.pledge.count(),
      total: (await tx.pledge.aggregate({ _sum: { amount: true } }))._sum.amount ?? 0,
      areas: await tx.area.count(),
      users: await tx.user.count(),
      festivals: await tx.festival.count(),
      collections: await tx.collection.count(),
    };
    console.log("After load:", got);
    const ok = got.households === rows.length && got.pledges === pledges.length && got.total === total && got.areas === 1 && got.users === keep.users + 1 && got.festivals === 1 && got.collections === 0;
    if (!ok) throw new Error("Verification failed; rolling back.");
  }, { timeout: 60000 });
  console.log("Done.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
