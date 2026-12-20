// Issues receipts for households that are already fully paid but have none (run once when receipts go live).
// Usage: npx tsx scripts/backfill-receipts.ts [--confirm]            (without --confirm it only reports)
// Live:  bash scripts/with-env.sh npx tsx scripts/backfill-receipts.ts [--confirm]
import { PrismaClient } from "@prisma/client";
import { applyDbEnv } from "../src/lib/dbEnv";
import { isFullyPaid } from "../src/modules/receipts/rules";
import { syncReceipt } from "../src/modules/receipts/service";

applyDbEnv();
const db = new PrismaClient();
const confirm = process.argv.includes("--confirm");

async function main() {
  console.log(`Target database host: ${(process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "")}`);
  const festivals = await db.festival.findMany({ where: { status: { not: "CLOSED" } }, select: { id: true, name: true } });
  const todo: { festivalId: string; festival: string; householdId: string; name: string; amount: number }[] = [];
  for (const f of festivals) {
    const [pledges, paid, issued] = await Promise.all([
      db.pledge.findMany({ where: { festivalId: f.id, amount: { gt: 0 } }, select: { householdId: true, amount: true, household: { select: { headName: true } } } }),
      db.collection.groupBy({ by: ["householdId"], where: { festivalId: f.id, status: "VALID" }, _sum: { amount: true } }),
      db.receipt.findMany({ where: { festivalId: f.id, status: "ISSUED" }, select: { householdId: true } }),
    ]);
    const paidBy = new Map(paid.map((p) => [p.householdId, p._sum.amount ?? 0]));
    const has = new Set(issued.map((i) => i.householdId));
    for (const p of pledges) {
      const total = paidBy.get(p.householdId) ?? 0;
      if (!has.has(p.householdId) && isFullyPaid(p.amount, total)) todo.push({ festivalId: f.id, festival: f.name, householdId: p.householdId, name: p.household.headName, amount: total });
    }
  }
  console.log(`${todo.length} household(s) are fully paid and have no receipt.`);
  todo.slice(0, 20).forEach((t) => console.log(`  ${t.festival} · ${t.name} · ₹${t.amount / 100}`));
  if (todo.length > 20) console.log(`  ...and ${todo.length - 20} more`);
  if (!confirm) return console.log("Dry run only. Add --confirm to issue them.");
  let issued = 0;
  for (const t of todo) {
    const r = await db.$transaction((tx) => syncReceipt(tx, t.festivalId, t.householdId, null, "Backfill"), { timeout: 30_000 });
    if (r === "issued") issued++;
  }
  console.log(`Issued ${issued} receipt(s).`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
