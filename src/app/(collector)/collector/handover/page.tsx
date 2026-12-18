import { PageHeader } from "@/components/PageHeader";
import { RequestHandoverForm } from "@/components/TreasuryForms";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { collectorSummary } from "@/modules/collections/queries";
import { getActiveFestival } from "@/modules/festivals/queries";
import { getBalances } from "@/modules/treasury/balances";
import { recentHandovers } from "@/modules/treasury/queries";

export default async function Page() {
  const user = await requireRole("COLLECTOR");
  const f = await getActiveFestival();
  if (!f) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">No festival is active right now.</p>
      </div>
    );
  }
  const [s, b, history] = await Promise.all([collectorSummary(f.id, user.id), getBalances(db, f.id), recentHandovers(f.id, user.id)]);
  const available = b.available[user.id] ?? 0;

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="Cash & handover" subtitle={`${f.name} · Track your cash holding and settle with the treasurer`} />

      <section className="grid grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-xs font-semibold text-muted">Cash collected</p>
          <p className="mt-1 text-xl font-extrabold tabular-nums">{formatINR(s.cash)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-muted">Handed over</p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-good">{formatINR(s.handedOver)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-muted">Still with you</p>
          <p className={`mt-1 text-xl font-extrabold tabular-nums ${s.holding > 0 ? "text-warn" : "text-good"}`}>
            {formatINR(s.holding)}
          </p>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <div>
          <h2 className="text-base font-extrabold">Give cash to the treasurer</h2>
          <p className="text-xs text-muted">Hand the physical cash to the treasurer first, then submit this request. It settles once confirmed.</p>
        </div>
        <RequestHandoverForm max={Math.max(available, 0)} />
      </section>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Handover history</h2>
        </div>
        {history.length === 0 ? (
          <p className="p-5 text-sm text-muted">No handovers requested yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="font-extrabold tabular-nums">{formatINR(h.amount)}</p>
                  <p className="text-xs text-muted">
                    {h.handedOn.toLocaleDateString("en-IN")}
                    {h.note ? ` · ${h.note}` : ""}
                  </p>
                </div>
                <StatusChip status={h.status} label={h.status.charAt(0) + h.status.slice(1).toLowerCase()} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
