import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { FestivalPicker, resolveFestival } from "@/components/ReportView";
import { Icon } from "@/components/ui/Icon";
import { Kpi } from "@/components/ui/Kpi";
import { StatusChip } from "@/components/ui/StatusChip";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { listCategories, listExpenses } from "@/modules/treasury/queries";

export default async function PresidentExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ festival?: string; category?: string }>;
}) {
  await requireRole("PRESIDENT");
  const sp = await searchParams;
  const [festivals, festival, categories] = await Promise.all([
    db.festival.findMany({ orderBy: { year: "desc" } }),
    resolveFestival(sp.festival),
    listCategories(),
  ]);

  if (!festival) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">No festival data yet.</p>
      </div>
    );
  }

  const allExpenses = await listExpenses(festival.id);
  const validAll = allExpenses.filter((e) => e.status === "VALID");
  const total = validAll.reduce((s, e) => s + e.amount, 0);
  const cashTotal = validAll.filter((e) => e.paidFrom === "CASH").reduce((s, e) => s + e.amount, 0);
  const bankTotal = validAll.filter((e) => e.paidFrom === "BANK").reduce((s, e) => s + e.amount, 0);
  const withBills = validAll.filter((e) => Boolean(e.attachmentUrl)).length;

  const filtered = sp.category ? allExpenses.filter((e) => e.categoryId === sp.category) : allExpenses;

  const catHref = (catId?: string) => {
    const q = new URLSearchParams();
    q.set("festival", festival.id);
    if (catId) q.set("category", catId);
    return `/president/expenses?${q.toString()}`;
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Expenses & bills" subtitle={`${festival.name} · Read-only spending ledger and uploaded receipts`} />

      {festivals.length > 1 && <FestivalPicker festivals={festivals} current={festival.id} />}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total spent" value={formatINR(total)} />
        <Kpi label="Paid from cash" value={formatINR(cashTotal)} />
        <Kpi label="Paid from bank" value={formatINR(bankTotal)} />
        <Kpi label="Bills attached" value={`${withBills} / ${validAll.length}`} hint="Uploaded receipts" />
      </section>

      {categories.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5" role="navigation" aria-label="Filter expenses by category">
          <Link
            href={catHref(undefined)}
            className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              !sp.category ? "bg-primary text-primary-fg" : "border bg-card text-muted hover:bg-subtle-2 hover:text-fg"
            }`}
          >
            All categories
          </Link>
          {categories.map((c) => {
            const on = sp.category === c.id;
            return (
              <Link
                key={c.id}
                href={catHref(c.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  on ? "bg-primary text-primary-fg" : "border bg-card text-muted hover:bg-subtle-2 hover:text-fg"
                }`}
              >
                {c.name}
              </Link>
            );
          })}
        </div>
      )}

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Expense ledger ({filtered.length})</h2>
        </div>
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No expenses to show.</p>
        ) : (
          <ul className="divide-y text-sm">
            {filtered.map((e) => {
              const voided = e.status === "VOIDED";
              return (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-bold ${voided ? "text-muted line-through" : "text-fg"}`}>{e.description}</span>
                      <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 text-[11px] font-bold text-muted">{e.category.name}</span>
                      <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                        From {e.paidFrom === "BANK" ? "Bank" : "Cash"}
                      </span>
                      {voided && <StatusChip status="Voided" />}
                    </div>
                    <p className="text-xs text-muted">
                      {e.paidOn.toLocaleDateString("en-IN")}
                      {e.vendor && ` · ${e.vendor}`}
                      {e.billReference && ` · Bill #${e.billReference}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className={`text-base font-extrabold tabular-nums ${voided ? "text-muted line-through" : "text-fg"}`}>
                      {formatINR(e.amount)}
                    </span>
                    {e.attachmentUrl && (
                      <a href={`/api/bills/${e.id}`} target="_blank" rel="noreferrer" className={btn("secondary", "sm")}>
                        <Icon name="file" />View bill
                      </a>
                    )}
                    {voided && <span className="text-xs font-medium text-bad">Voided: {e.voidReason}</span>}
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
