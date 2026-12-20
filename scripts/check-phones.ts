// Read-only: lists saved phone numbers that do not fit the 10-digit mobile rule.
// Usage: npx tsx scripts/check-phones.ts        Live: bash scripts/with-env.sh npx tsx scripts/check-phones.ts
import { PrismaClient } from "@prisma/client";
import { applyDbEnv } from "../src/lib/dbEnv";
import { normalizeMobile } from "../src/lib/phone";

applyDbEnv();
const db = new PrismaClient();

async function main() {
  console.log(`Target database host: ${(process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "")}`);
  const hs = await db.household.findMany({ select: { headName: true, phone: true, altPhone: true, area: { select: { name: true } } }, orderBy: [{ area: { name: "asc" } }, { headName: "asc" }] });
  let bad = 0;
  for (const h of hs)
    for (const [label, v] of [["phone", h.phone], ["altPhone", h.altPhone]] as const) {
      const r = normalizeMobile(v);
      if (!r.ok || (r.value && r.value !== v)) {
        bad++;
        console.log(`${h.area.name} | ${h.headName} | ${label}: "${v}" ${r.ok ? `-> would become ${r.value}` : "-> not a valid mobile number"}`);
      }
    }
  console.log(`${hs.length} households checked, ${bad} numbers need attention.`);
}
main().finally(() => db.$disconnect());
