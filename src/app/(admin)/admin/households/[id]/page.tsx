import Link from "next/link";
import { notFound } from "next/navigation";
import { HouseholdWork } from "@/components/HouseholdWork";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { getHousehold } from "@/modules/households/queries";

export default async function EditHouseholdPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const h = await getHousehold(id);
  if (!h) notFound();
  return (
    <div className="space-y-5">
      <Link href="/admin/households" className={btn("ghost", "sm", "-ml-3")}>
        <Icon name="back" />
        Back to households
      </Link>
      <PageHeader title={h.headName} subtitle={`${h.area.name} · ${h.address}${h.phone ? ` · ${h.phone}` : ""}`} />
      <HouseholdWork user={user} householdId={id} />
    </div>
  );
}
