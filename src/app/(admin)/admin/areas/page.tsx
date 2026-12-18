import { PageHeader } from "@/components/PageHeader";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { assignCollectorAction } from "@/modules/areas/actions";
import { assignmentsForFestival, listAreasWithCounts, listCollectors } from "@/modules/areas/queries";
import { getActiveFestival, listFestivals } from "@/modules/festivals/queries";
import { AreaForm } from "./AreaForm";

export default async function AreasPage() {
  const active = await getActiveFestival();
  const festival = active ?? (await listFestivals()).find((f) => f.status === "DRAFT" && !f.isHistorical);
  const [areas, collectors, assignments] = await Promise.all([
    listAreasWithCounts(),
    listCollectors(),
    festival ? assignmentsForFestival(festival.id) : Promise.resolve([]),
  ]);
  const collectorOf = new Map(assignments.map((a) => [a.areaId, a.collectorId]));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Areas & collectors"
        subtitle={festival ? `Collector assignments for ${festival.name}` : "Create a festival to assign collectors to areas."}
      >
        <Sheet
          triggerLabel="Add area"
          triggerIcon="plus"
          mode="drawer"
          title="Add area"
          subtitle="Create a geographic zone or street block"
        >
          <AreaForm />
        </Sheet>
      </PageHeader>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">Areas ({areas.length})</h2>
        </div>
        {areas.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No areas yet.</p>
        ) : (
          <ul className="divide-y">
            {areas.map((a) => {
              const assignedId = collectorOf.get(a.id) ?? "";
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold">{a.name}</p>
                      <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 text-[11px] font-bold text-muted tabular-nums">
                        {a._count.households} household{a._count.households === 1 ? "" : "s"}
                      </span>
                      {festival && !assignedId && <StatusChip status="Pending" label="Unassigned" />}
                    </div>
                  </div>
                  {festival && (
                    <form action={assignCollectorAction} className="flex w-full items-center gap-2 sm:w-auto">
                      <input type="hidden" name="festivalId" value={festival.id} />
                      <input type="hidden" name="areaId" value={a.id} />
                      <select name="collectorId" defaultValue={assignedId} aria-label={`Collector for ${a.name}`} className="field flex-1 sm:w-48">
                        <option value="">Unassigned</option>
                        {collectors.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <button className="btn btn-secondary btn-sm">Save</button>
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
