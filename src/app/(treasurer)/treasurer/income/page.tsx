import { PageHeader } from "@/components/PageHeader";
import { Kpi } from "@/components/ui/Kpi";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { getActiveFestival } from "@/modules/festivals/queries";
import { listIncome } from "@/modules/income/queries";
import { SOURCE_LABEL } from "@/modules/income/schema";
import { IncomeForm, VoidIncomeForm } from "./IncomeForms";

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
  const rows = await listIncome(f.id);
  const valid = rows.filter((r) => r.status === "VALID");
  const total = valid.reduce((s, r) => s + r.amount, 0);
  const bankTotal = valid.filter((r) => r.receivedIn === "BANK").reduce((s, r) => s + r.amount, 0);
  const cashTotal = valid.filter((r) => r.receivedIn === "CASH").reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Other income" subtitle={`${f.name} · Non-household income such as bank interest or sponsorship`}>
        <Sheet
          triggerLabel="Add other income"
          triggerIcon="plus"
          mode="drawer"
          title="Add other income"
          subtitle="Record bank interest, sponsorships, or other receipts"
        >
          <IncomeForm />
        </Sheet>
      </PageHeader>

      <section className="grid grid-cols-3 gap-3 sm:max-w-2xl">
        <Kpi label="Total other income" value={formatINR(total)} />
        <Kpi label="Received in bank" value={formatINR(bankTotal)} />
        <Kpi label="Received in cash" value={formatINR(cashTotal)} />
      </section>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Income ledger ({rows.length})</h2>
        </div>
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {rows.map((r) => {
              const voided = r.status === "VOIDED";
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-bold ${voided ? "text-muted line-through" : "text-fg"}`}>
                        {SOURCE_LABEL[r.source]}{r.description ? ` · ${r.description}` : ""}
                      </span>
                      <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 text-[11px] font-bold text-muted">
                        {r.receivedIn === "BANK" ? "Bank" : "Cash"}
                      </span>
                      {voided && <StatusChip status="Voided" />}
                    </div>
                    <p className="text-xs text-muted">
                      {r.receivedOn.toLocaleDateString("en-IN")}
                      {r.reference ? ` · Ref: ${r.reference}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`text-base font-extrabold tabular-nums ${voided ? "text-muted line-through" : "text-fg"}`}>
                      {formatINR(r.amount)}
                    </span>
                    {voided ? (
                      <span className="text-xs font-medium text-bad">Voided: {r.voidReason}</span>
                    ) : (
                      <VoidIncomeForm id={r.id} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
