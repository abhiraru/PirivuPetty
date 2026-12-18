import Link from "next/link";
import { notFound } from "next/navigation";
import { listAreasWithCounts } from "@/modules/areas/queries";
import { HouseholdWork } from "@/components/HouseholdWork";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { getHousehold } from "@/modules/households/queries";
import { HouseholdForm } from "../HouseholdForm";

export default async function EditHouseholdPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const [h, areas] = await Promise.all([getHousehold(id), listAreasWithCounts()]);
  if (!h) notFound();
  return (
    <div className="space-y-5">
      <Link href="/admin/households" className={btn("ghost", "sm", "-ml-3")}>
        <Icon name="back" />
        Back to households
      </Link>
      <PageHeader title={h.headName} subtitle={`${h.area.name} · ${h.address}${h.phone ? ` · ${h.phone}` : ""}`} />
      <details className="card p-4">
        <summary className="cursor-pointer text-sm font-bold">Edit household details</summary>
        <div className="mt-4">
          <HouseholdForm areas={areas} values={h} listHref="/admin/households" />
        </div>
      </details>
      <HouseholdWork user={user} householdId={id} />
    </div>
  );
}
