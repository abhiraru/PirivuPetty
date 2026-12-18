import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listAreasWithCounts } from "@/modules/areas/queries";
import { assignedAreaIds } from "@/modules/collections/access";
import { getActiveFestival } from "@/modules/festivals/queries";
import { HouseholdForm } from "@/app/(admin)/admin/households/HouseholdForm";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { btn } from "@/components/ui/btn";

export default async function NewHouseholdPage() {
  const user = await requireRole("COLLECTOR");
  const festival = await getActiveFestival();
  const ids = festival ? await assignedAreaIds(festival.id, user.id) : [];
  const areas = (await listAreasWithCounts()).filter((a) => ids.includes(a.id));
  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/collector/households" className={btn("ghost", "sm", "-ml-3")}>
        <Icon name="back" />
        Back to households
      </Link>
      <PageHeader
        title="Add household"
        subtitle={festival ? `Adding to your assigned area in ${festival.name}` : "Register a new household in your area"}
      />
      {areas.length === 0 ? (
        <div className="card p-6">
          <h2 className="text-base font-bold">No area assigned yet</h2>
          <p className="mt-1 text-sm text-muted">You need at least one assigned area in the active festival before adding households.</p>
        </div>
      ) : (
        <HouseholdForm areas={areas} listHref="/collector/households" />
      )}
    </div>
  );
}
