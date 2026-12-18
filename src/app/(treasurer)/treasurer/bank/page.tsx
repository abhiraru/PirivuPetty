import { PageHeader } from "@/components/PageHeader";
import { BankForm } from "@/components/TreasuryForms";
import { Kpi } from "@/components/ui/Kpi";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { getActiveFestival } from "@/modules/festivals/queries";
import { getDashboard, listBankTransactions } from "@/modules/treasury/queries";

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
  const [txns, d] = await Promise.all([listBankTransactions(f.id), getDashboard(f.id)]);
  return (
    <div className="space-y-5">
      <PageHeader title="Bank & deposits" subtitle={`${f.name} · Move cash between cash-in-hand and the organization bank account`}>
        <Sheet
          triggerLabel="Record bank transfer"
          triggerIcon="bank"
          mode="drawer"
          title="Bank transaction"
          subtitle="Deposit cash into bank or record a cash withdrawal"
        >
          <BankForm />
        </Sheet>
      </PageHeader>

      <section className="grid grid-cols-2 gap-3 sm:max-w-lg">
        <Kpi label="Cash in hand" value={formatINR(d.balances.cashInHand)} />
        <Kpi label="In bank" value={formatINR(d.balances.bank)} />
      </section>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Bank transactions ({txns.length})</h2>
        </div>
        {txns.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No deposits or withdrawals yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {txns.map((t) => {
              const deposit = t.type === "DEPOSIT_CASH";
              return (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusChip
                        status={deposit ? "Confirmed" : "Pending"}
                        label={deposit ? "Deposit" : "Withdrawal"}
                        toneOverride={deposit ? "good" : "info"}
                      />
                      <span className="text-xs text-muted">{t.date.toLocaleDateString("en-IN")}</span>
                    </div>
                    {t.reference && <p className="mt-1 text-xs text-muted">Ref: {t.reference}</p>}
                  </div>
                  <span className="text-base font-extrabold tabular-nums">{formatINR(t.amount)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
