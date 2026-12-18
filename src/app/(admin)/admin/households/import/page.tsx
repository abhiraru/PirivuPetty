import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { StatusChip } from "@/components/ui/StatusChip";
import { btn } from "@/components/ui/btn";
import { db } from "@/lib/db";
import { undoImportAction } from "@/modules/imports/actions";
import { ImportWizard } from "./ImportWizard";

export default async function ImportPage() {
  const batches = await db.importBatch.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
  return (
    <div className="space-y-5">
      <Link href="/admin/households" className={btn("ghost", "sm", "-ml-3")}>
        <Icon name="back" />
        Back to households
      </Link>
      <PageHeader title="Import households, pledges & payments" subtitle="Upload an Excel or CSV sheet to create households and record pledges/payments in bulk." />

      <details className="card p-4 text-sm">
        <summary className="cursor-pointer font-bold">Excel column guide &amp; rules</summary>
        <div className="mt-3 space-y-1.5 text-muted">
          <p>
            Columns: <code className="rounded bg-subtle-2 px-1.5 py-0.5 text-xs text-fg">name, phone, address, area, amount, paid, payment method, reference, festival</code>.
            Phone, amount, paid, payment method and reference are optional.
          </p>
          <p>
            The area and the festival must already exist. <code className="rounded bg-subtle-2 px-1.5 py-0.5 text-xs text-fg">amount</code> is the pledge;{" "}
            <code className="rounded bg-subtle-2 px-1.5 py-0.5 text-xs text-fg">paid</code> is what has been received.
          </p>
          <p>
            When something is paid, <code className="rounded bg-subtle-2 px-1.5 py-0.5 text-xs text-fg">payment method</code> is Cash, Cheque or Online (put cheque number or transaction ID in{" "}
            <code className="rounded bg-subtle-2 px-1.5 py-0.5 text-xs text-fg">reference</code>).
          </p>
        </div>
      </details>

      <ImportWizard />

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h3 className="text-sm font-extrabold">Previous imports</h3>
        </div>
        {batches.length === 0 ? (
          <p className="p-5 text-sm text-muted">No imports yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {batches.map((b) => {
              const s = b.summary as { createdHouseholds?: number; createdCollections?: number; createdPledges?: number; createdPayments?: number } | null;
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">{b.fileName}</span>
                      {b.undoneAt ? <StatusChip status="Voided" label="Undone" /> : <StatusChip status="Confirmed" label="Imported" />}
                    </div>
                    <p className="text-xs text-muted">
                      {b.createdAt.toLocaleString("en-IN")} · {s?.createdHouseholds ?? 0} households, {s?.createdPledges ?? 0} pledges,{" "}
                      {s?.createdPayments ?? s?.createdCollections ?? 0} payments
                    </p>
                  </div>
                  {!b.undoneAt && (
                    <form action={undoImportAction}>
                      <input type="hidden" name="batchId" value={b.id} />
                      <button className="btn btn-secondary btn-sm">Undo batch</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
