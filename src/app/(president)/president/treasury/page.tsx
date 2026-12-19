import { CloseChecklist } from "@/components/CloseChecklist";
import { PageHeader } from "@/components/PageHeader";
import { FestivalPicker, resolveFestival } from "@/components/ReportView";
import { Avatar } from "@/components/ui/Avatar";
import { Kpi } from "@/components/ui/Kpi";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { listIncome } from "@/modules/income/queries";
import { SOURCE_LABEL } from "@/modules/income/schema";
import { listBankTransactions, listCheques, pendingHandovers, recentHandovers } from "@/modules/treasury/queries";

export default async function PresidentTreasuryPage({ searchParams }: { searchParams: Promise<{ festival?: string }> }) {
  await requireRole("PRESIDENT");
  const sp = await searchParams;
  const [festivals, festival] = await Promise.all([
    db.festival.findMany({ orderBy: { year: "desc" } }),
    resolveFestival(sp.festival),
  ]);

  if (!festival) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">No festival data yet.</p>
      </div>
    );
  }

  const [pending, handovers, cheques, bankTxns, otherIncome] = await Promise.all([
    pendingHandovers(festival.id),
    recentHandovers(festival.id),
    listCheques(festival.id),
    listBankTransactions(festival.id),
    listIncome(festival.id),
  ]);

  const openCheques = cheques.filter((c) => c.status === "VALID" && (c.chequeStatus === "RECEIVED" || c.chequeStatus === "DEPOSITED"));
  const validIncome = otherIncome.filter((r) => r.status === "VALID");
  const incomeTotal = validIncome.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Treasury activity" subtitle={`${festival.name} · Read-only handovers, cheques, banking, other income, and year-end status`} />

      {festivals.length > 1 && <FestivalPicker festivals={festivals} current={festival.id} />}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Pending handovers" value={String(pending.length)} tone={pending.length > 0 ? "warn" : undefined} hint="Awaiting treasurer" />
        <Kpi label="Open cheques" value={String(openCheques.length)} hint={`${cheques.length} total cheques`} />
        <Kpi label="Bank transfers" value={String(bankTxns.length)} hint="Deposits & withdrawals" />
        <Kpi label="Other income" value={formatINR(incomeTotal)} hint={`${validIncome.length} valid entries`} />
      </section>

      {/* Handovers & Cheques */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-3.5">
            <h2 className="text-sm font-extrabold">Collector handovers ({handovers.length})</h2>
            {pending.length > 0 && <StatusChip status="Pending" label={`${pending.length} waiting`} />}
          </div>
          {handovers.length === 0 ? (
            <p className="p-5 text-sm text-muted">No handovers recorded yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {handovers.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={h.collector.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-bold">{h.collector.name}</p>
                      <p className="text-xs text-muted">
                        {h.handedOn.toLocaleDateString("en-IN")}
                        {h.note ? ` · ${h.note}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold tabular-nums">{formatINR(h.amount)}</span>
                    <StatusChip status={h.status} label={h.status.charAt(0) + h.status.slice(1).toLowerCase()} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-extrabold">Cheques ({cheques.length})</h2>
          </div>
          {cheques.length === 0 ? (
            <p className="p-5 text-sm text-muted">No cheques recorded yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {cheques.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="font-bold">{c.household.headName}</p>
                    <p className="text-xs text-muted">
                      Cheque #{c.chequeNo}{c.chequeBank ? ` (${c.chequeBank})` : ""}
                      {c.voidReason && c.chequeStatus === "BOUNCED" ? ` · ${c.voidReason}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold tabular-nums">{formatINR(c.amount)}</span>
                    {c.chequeStatus && (
                      <StatusChip status={c.chequeStatus} label={c.chequeStatus.charAt(0) + c.chequeStatus.slice(1).toLowerCase()} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Bank Transactions & Other Income */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-extrabold">Bank deposits &amp; withdrawals ({bankTxns.length})</h2>
          </div>
          {bankTxns.length === 0 ? (
            <p className="p-5 text-sm text-muted">No bank transactions yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {bankTxns.map((t) => {
                const deposit = t.type === "DEPOSIT_CASH";
                return (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusChip status={deposit ? "Confirmed" : "Pending"} label={deposit ? "Deposit" : "Withdrawal"} toneOverride={deposit ? "good" : "info"} />
                        <span className="text-xs text-muted">{t.date.toLocaleDateString("en-IN")}</span>
                      </div>
                      {t.reference && <p className="mt-1 text-xs text-muted">Ref: {t.reference}</p>}
                    </div>
                    <span className="font-extrabold tabular-nums">{formatINR(t.amount)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-extrabold">Other income ({otherIncome.length})</h2>
          </div>
          {otherIncome.length === 0 ? (
            <p className="p-5 text-sm text-muted">No other income recorded yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {otherIncome.map((r) => {
                const voided = r.status === "VOIDED";
                return (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`font-bold ${voided ? "text-muted line-through" : "text-fg"}`}>
                          {SOURCE_LABEL[r.source]}{r.description ? ` · ${r.description}` : ""}
                        </span>
                        <span className="rounded-full bg-subtle-2 px-2 py-0.5 text-[11px] font-bold text-muted">
                          {r.receivedIn === "BANK" ? "Bank" : "Cash"}
                        </span>
                        {voided && <StatusChip status="Voided" />}
                      </div>
                      <p className="text-xs text-muted">
                        {r.receivedOn.toLocaleDateString("en-IN")}{r.reference ? ` · Ref: ${r.reference}` : ""}
                      </p>
                    </div>
                    <span className={`font-extrabold tabular-nums ${voided ? "text-muted line-through" : "text-fg"}`}>
                      {formatINR(r.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <CloseChecklist festival={festival} canClose={false} />
    </div>
  );
}
