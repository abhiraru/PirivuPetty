import { CloseChecklist } from "@/components/CloseChecklist";
import { ClosingCheckForm } from "@/components/ClosingCheckForm";
import { PageHeader } from "@/components/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { getActiveFestival } from "@/modules/festivals/queries";
import { getBalances } from "@/modules/treasury/balances";

export default async function Page() {
  await requireRole("TREASURER");
  const f = await getActiveFestival();
  if (!f) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">No festival is active right now.</p>
      </div>
    );
  }
  const b = await getBalances(db, f.id);
  const cashMatch = f.countedCash !== null && f.countedCash === b.cashInHand;
  const bankMatch = f.countedBank !== null && f.countedBank === b.bank;

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="Year-end reconciliation" subtitle={`${f.name} · Verify physical cash & bank statement before the admin closes the year`} />

      <section className="card space-y-4 p-5">
        <div>
          <h2 className="text-base font-extrabold">Closing check</h2>
          <p className="text-xs text-muted">Count the physical cash in hand and read the closing balance on the bank statement.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-subtle p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-muted">Cash in hand (App ledger)</p>
              {f.countedCash !== null && (
                <StatusChip
                  status={cashMatch ? "Confirmed" : "Rejected"}
                  label={cashMatch ? "Matched" : `Diff ${formatINR(Math.abs(f.countedCash - b.cashInHand))}`}
                />
              )}
            </div>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{formatINR(b.cashInHand)}</p>
          </div>
          <div className="rounded-2xl bg-subtle p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-muted">Bank balance (App ledger)</p>
              {f.countedBank !== null && (
                <StatusChip
                  status={bankMatch ? "Confirmed" : "Rejected"}
                  label={bankMatch ? "Matched" : `Diff ${formatINR(Math.abs(f.countedBank - b.bank))}`}
                />
              )}
            </div>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{formatINR(b.bank)}</p>
          </div>
        </div>

        <ClosingCheckForm initial={{ cash: f.countedCash, bank: f.countedBank, note: f.reconNote }} />

        <p className="text-xs text-muted">
          If numbers differ, record missing bank interest under Other income or bank charges under Expenses, then recount.
        </p>
      </section>

      <CloseChecklist festival={f} canClose={false} />
    </div>
  );
}
