import { PageHeader } from "@/components/PageHeader";
import { ChequeButtons } from "@/components/TreasuryForms";
import { Kpi } from "@/components/ui/Kpi";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { getActiveFestival } from "@/modules/festivals/queries";
import { listCheques } from "@/modules/treasury/queries";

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
  const cheques = await listCheques(f.id);
  const countOf = (st: string) => cheques.filter((c) => c.chequeStatus === st).length;

  return (
    <div className="space-y-5">
      <PageHeader title="Cheques" subtitle={`${f.name} · A cheque counts towards bank balance once cleared; bounced cheques reverse the collection.`} />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Received" value={String(countOf("RECEIVED"))} hint="Needs deposit" />
        <Kpi label="Deposited" value={String(countOf("DEPOSITED"))} hint="Awaiting clearance" />
        <Kpi label="Cleared" value={String(countOf("CLEARED"))} hint="In bank balance" />
        <Kpi label="Bounced" value={String(countOf("BOUNCED"))} tone={countOf("BOUNCED") > 0 ? "bad" : undefined} />
      </section>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">All cheques ({cheques.length})</h2>
        </div>
        {cheques.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No cheques recorded yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {cheques.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{c.household.headName}</span>
                    {c.chequeStatus && (
                      <StatusChip status={c.chequeStatus} label={c.chequeStatus.charAt(0) + c.chequeStatus.slice(1).toLowerCase()} />
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    Cheque #{c.chequeNo}{c.chequeBank ? ` (${c.chequeBank})` : ""}
                    {c.voidReason && c.chequeStatus === "BOUNCED" ? ` · Reason: ${c.voidReason}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-base font-extrabold tabular-nums">{formatINR(c.amount)}</span>
                  {c.status === "VALID" && c.chequeStatus && <ChequeButtons id={c.id} status={c.chequeStatus} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
