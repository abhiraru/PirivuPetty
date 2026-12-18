import Link from "next/link";
import { CloseChecklist } from "@/components/CloseChecklist";
import { ReopenForm } from "@/components/CloseForms";
import { PageHeader } from "@/components/PageHeader";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { btn } from "@/components/ui/btn";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { listFestivals } from "@/modules/festivals/queries";
import { previousClosing, suggestedOpening } from "@/modules/festivals/service";
import { ActivateButton, CreateFestivalForm, OpeningForm } from "./FestivalForms";

export default async function FestivalsPage() {
  const [festivals, suggested] = await Promise.all([listFestivals(), suggestedOpening()]);
  const active = festivals.find((f) => f.status === "ACTIVE");
  const activation = active
    ? await db.auditLog.findFirst({ where: { action: "festival.activate", entityId: active.id }, orderBy: { createdAt: "desc" } })
    : null;
  const copied = (activation?.after ?? null) as { assignmentsCopied?: number; from?: string | null } | null;
  const drafts = festivals.filter((f) => f.status === "DRAFT" && !f.isHistorical);
  const previousByDraft = new Map(await Promise.all(drafts.map(async (f) => [f.id, await previousClosing(f.year)] as const)));
  const latestClosed = festivals.find((f) => f.status === "CLOSED" && !f.isHistorical);

  return (
    <div className="space-y-5">
      <PageHeader title="Festivals" subtitle="Create yearly festival cycles, activate the current year, and manage year-end close.">
        <Sheet
          triggerLabel="Create festival"
          triggerIcon="plus"
          mode="drawer"
          title="Create festival"
          subtitle="Start a new festival year with carried-forward opening balances"
        >
          <CreateFestivalForm suggested={suggested} />
        </Sheet>
      </PageHeader>

      {active && copied?.assignmentsCopied ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warn-bg p-4 text-sm text-warn">
          <span className="font-medium">
            {copied.assignmentsCopied} collector area assignment{copied.assignmentsCopied === 1 ? " was" : "s were"} copied from {copied.from} when{" "}
            {active.name} was activated. Verify assignments are up to date.
          </span>
          <Link href="/admin/areas" className={btn("secondary", "sm")}>Review areas</Link>
        </div>
      ) : null}

      {active && <CloseChecklist festival={active} canClose />}

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">All festivals ({festivals.length})</h2>
        </div>
        {festivals.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No festivals yet.</p>
        ) : (
          <ul className="divide-y">
            {festivals.map((f) => {
              const statusLabel = f.isHistorical ? "Imported history" : f.status.charAt(0) + f.status.slice(1).toLowerCase();
              return (
                <li key={f.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold">{f.name}</span>
                        <span className="text-xs font-semibold text-muted">({f.year})</span>
                        <StatusChip status={statusLabel} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {!f.isHistorical && `Opening cash ${formatINR(f.openingCash)} · bank ${formatINR(f.openingBank)}`}
                        {f.closingCash !== null && ` · Closed with cash ${formatINR(f.closingCash)}, bank ${formatINR(f.closingBank ?? 0)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {f.status === "DRAFT" && !f.isHistorical && <ActivateButton id={f.id} />}
                      {f.id === latestClosed?.id && !active && <ReopenForm id={f.id} />}
                    </div>
                  </div>
                  {f.status === "DRAFT" && !f.isHistorical && (
                    <OpeningForm id={f.id} cash={f.openingCash} bank={f.openingBank} previous={previousByDraft.get(f.id) ?? null} />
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
