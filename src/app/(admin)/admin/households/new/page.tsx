import Link from "next/link";
import { listAreasWithCounts } from "@/modules/areas/queries";
import { HouseholdForm } from "../HouseholdForm";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { btn } from "@/components/ui/btn";

export default async function NewHouseholdPage() {
  const areas = await listAreasWithCounts();
  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/admin/households" className={btn("ghost", "sm", "-ml-3")}>
        <Icon name="back" />
        Back to households
      </Link>
      <PageHeader title="Add household" subtitle="Create a permanent household record across festival years" />
      {areas.length === 0 ? (
        <div className="card p-6">
          <h2 className="text-base font-bold">Add an area first</h2>
          <p className="mt-1 text-sm text-muted">Create at least one area before registering households.</p>
          <Link href="/admin/areas" className={btn("primary", "sm", "mt-3")}>Go to areas</Link>
        </div>
      ) : (
        <HouseholdForm areas={areas} listHref="/admin/households" />
      )}
    </div>
  );
}
