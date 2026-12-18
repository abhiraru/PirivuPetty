import Link from "next/link";
import { formatINR } from "@/lib/money";
import { listCheques, pendingHandovers } from "@/modules/treasury/queries";
import { ChequeButtons, ResolveHandoverForm } from "./TreasuryForms";
import { Avatar } from "./ui/Avatar";
import { Icon } from "./ui/Icon";
import { StatusChip } from "./ui/StatusChip";
import { btn } from "./ui/btn";

/** The treasurer's daily action inbox: handovers to confirm and cheques to clear. */
export async function TreasurerTasks({ festivalId }: { festivalId: string }) {
  const [handovers, allCheques] = await Promise.all([pendingHandovers(festivalId), listCheques(festivalId)]);
  const cheques = allCheques.filter((c) => c.status === "VALID" && (c.chequeStatus === "RECEIVED" || c.chequeStatus === "DEPOSITED"));

  return (
    <section aria-label="Needs your action" className="grid gap-4 lg:grid-cols-2">
      <div className="card overflow-hidden" aria-labelledby="wait-h">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div>
            <h2 id="wait-h" className="text-sm font-extrabold">Waiting handovers</h2>
            <p className="text-xs text-muted">Cash collectors say they handed over</p>
          </div>
          {handovers.length > 0 ? <StatusChip status="Pending" label={`${handovers.length} waiting`} /> : <StatusChip status="Confirmed" label="Clear" />}
        </div>
        {handovers.length === 0 ? (
          <p className="p-5 text-center text-sm text-muted">No handovers waiting right now.</p>
        ) : (
          <ul className="divide-y">
            {handovers.map((h) => (
              <li key={h.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={h.collector.name} />
                    <div className="min-w-0">
                      <p className="truncate font-bold">{h.collector.name}</p>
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
      </div>

      <div className="card overflow-hidden" aria-labelledby="chq-h">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div>
            <h2 id="chq-h" className="text-sm font-extrabold">Cheques to clear</h2>
            <p className="text-xs text-muted">Counted in the bank once cleared</p>
          </div>
          <Link href="/treasurer/cheques" className={btn("ghost", "sm")}>
            All cheques<Icon name="arrow" />
          </Link>
        </div>
        {cheques.length === 0 ? (
          <p className="p-5 text-center text-sm text-muted">No open cheques.</p>
        ) : (
          <ul className="divide-y">
            {cheques.slice(0, 6).map((c) => (
              <li key={c.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold">Cheque {c.chequeNo}{c.chequeBank ? ` (${c.chequeBank})` : ""}</p>
                      {c.chequeStatus && (
                        <StatusChip status={c.chequeStatus} label={c.chequeStatus.charAt(0) + c.chequeStatus.slice(1).toLowerCase()} />
                      )}
                    </div>
                    <p className="text-xs text-muted">{c.household.headName}</p>
                  </div>
                  <span className="text-base font-extrabold tabular-nums">{formatINR(c.amount)}</span>
                </div>
                {c.chequeStatus && <ChequeButtons id={c.id} status={c.chequeStatus} />}
              </li>
            ))}
          </ul>
        )}
        {cheques.length > 6 && (
          <p className="border-t bg-subtle px-5 py-2.5 text-xs text-muted">{cheques.length - 6} more on the Cheques page.</p>
        )}
      </div>
    </section>
  );
}
