import { ReportScreen } from "@/components/ReportScreen";
import { requireRole } from "@/lib/auth";
import { assignedAreaIds } from "@/modules/collections/access";
import { getActiveFestival } from "@/modules/festivals/queries";

/** A collector's own payments: only households in their assigned areas, with method, transaction ID and cheque filters. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireRole("COLLECTOR");
  const festival = await getActiveFestival();
  const areaIds = festival ? await assignedAreaIds(festival.id, user.id) : [];
  return (
    <ReportScreen
      basePath="/collector"
      id="payments"
      searchParams={{ ...(await searchParams), festival: festival?.id }}
      scope={{ areaIds }}
      pathname="/collector/payments"
      backHref="/collector"
    />
  );
}
