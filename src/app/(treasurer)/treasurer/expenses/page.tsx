import { PageHeader } from "@/components/PageHeader";
import { CategoryForm, ExpenseForm, VoidExpenseForm } from "@/components/TreasuryForms";
import { Icon } from "@/components/ui/Icon";
import { Kpi } from "@/components/ui/Kpi";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { getActiveFestival } from "@/modules/festivals/queries";
import { listCategories, listExpenses } from "@/modules/treasury/queries";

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
  const [categories, expenses] = await Promise.all([listCategories(), listExpenses(f.id)]);
  const valid = expenses.filter((e) => e.status === "VALID");
  const total = valid.reduce((s, e) => s + e.amount, 0);
  const cashTotal = valid.filter((e) => e.paidFrom === "CASH").reduce((s, e) => s + e.amount, 0);
  const bankTotal = valid.filter((e) => e.paidFrom === "BANK").reduce((s, e) => s + e.amount, 0);
  const withBills = valid.filter((e) => Boolean(e.attachmentUrl)).length;

  return (
    <div className="space-y-5">
      <PageHeader title="Expenses & bills" subtitle={`${f.name} · ${valid.length} valid expense${valid.length === 1 ? "" : "s"}`}>
        <Sheet
          triggerLabel="Add expense"
          triggerIcon="plus"
          mode="drawer"
          title="Add expense"
          subtitle="Record a bill paid from cash in hand or bank"
        >
          <ExpenseForm categories={categories} />
        </Sheet>
      </PageHeader>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total spent" value={formatINR(total)} />
        <Kpi label="Paid from cash" value={formatINR(cashTotal)} />
        <Kpi label="Paid from bank" value={formatINR(bankTotal)} />
        <Kpi label="Bills attached" value={`${withBills} / ${valid.length}`} hint="Uploaded receipts" />
      </section>

      <details className="card p-4">
        <summary className="cursor-pointer text-sm font-bold">Manage expense categories ({categories.length})</summary>
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <span key={c.id} className="rounded-full bg-subtle-2 px-3 py-1 text-xs font-semibold text-fg">{c.name}</span>
            ))}
          </div>
          <CategoryForm />
        </div>
      </details>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Expense ledger</h2>
        </div>
        {expenses.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No expenses recorded yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {expenses.map((e) => {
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
                    {voided ? (
                      <span className="text-xs font-medium text-bad">Voided: {e.voidReason}</span>
                    ) : (
                      <VoidExpenseForm id={e.id} />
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
