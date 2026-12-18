import { PageHeader } from "@/components/PageHeader";
import { ReceivedForm, ResolveHandoverForm } from "@/components/TreasuryForms";
import { Avatar } from "@/components/ui/Avatar";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { listCollectors } from "@/modules/areas/queries";
import { getActiveFestival } from "@/modules/festivals/queries";
import { getDashboard, pendingHandovers, recentHandovers } from "@/modules/treasury/queries";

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
  const [pending, recent, collectors, d] = await Promise.all([pendingHandovers(f.id), recentHandovers(f.id), listCollectors(), getDashboard(f.id)]);
  return (
    <div className="space-y-5">
      <PageHeader title="Handovers from collectors" subtitle={`${f.name} · Cash still with collectors: ${formatINR(d.balances.totalWithCollectors)}`}>
        <Sheet
          triggerLabel="Record cash received"
          triggerIcon="plus"
          mode="drawer"
          openOnHash="#record-cash"
          title="Record cash received"
          subtitle="Log cash received directly from a collector"
        >
          <ReceivedForm collectors={collectors} />
        </Sheet>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-3.5">
            <h2 className="text-sm font-extrabold">Waiting for confirmation</h2>
            {pending.length > 0 && <StatusChip status="Pending" label={`${pending.length} pending`} />}
          </div>
          {pending.length === 0 ? (
            <p className="p-5 text-sm text-muted">No pending handovers.</p>
          ) : (
            <ul className="divide-y">
              {pending.map((h) => (
                <li key={h.id} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={h.collector.name} />
                      <div>
                        <p className="font-bold">{h.collector.name}</p>
                        <p className="text-xs text-muted">{h.handedOn.toLocaleDateString("en-IN")}{h.note ? ` · ${h.note}` : ""}</p>
                      </div>
                    </div>
                    <span className="text-base font-extrabold tabular-nums">{formatINR(h.amount)}</span>
                  </div>
                  <ResolveHandoverForm id={h.id} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-extrabold">Cash still with collectors</h2>
          </div>
          {d.holdings.length === 0 ? (
            <p className="p-5 text-sm text-muted">All collectors are settled.</p>
          ) : (
            <ul className="divide-y text-sm">
              {d.holdings.map((h) => (
                <li key={h.collectorId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={h.name} size="sm" />
                    <span className="font-semibold">{h.name}</span>
                  </div>
                  <span className="font-extrabold tabular-nums">{formatINR(h.holding)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section id="record-cash" className="card scroll-mt-24 overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Recent handover history</h2>
        </div>
        {recent.length === 0 ? (
          <p className="p-5 text-sm text-muted">No handover history yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {recent.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="font-bold">{h.collector.name} · <span className="tabular-nums">{formatINR(h.amount)}</span></p>
                  <p className="text-xs text-muted">{h.handedOn.toLocaleDateString("en-IN")}{h.note ? ` · ${h.note}` : ""}</p>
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
