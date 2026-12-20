import { ReportScreen } from "@/components/ReportScreen";
import { requireRole } from "@/lib/auth";
import { getActiveFestival } from "@/modules/festivals/queries";

/** A collector's own statement: what they took (by method, with transaction IDs) and who has not paid in their area. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireRole("COLLECTOR");
  const festival = await getActiveFestival();
  return (
    <ReportScreen
      basePath="/collector"
      id="collectors"
      title="My statement"
      searchParams={{ ...(await searchParams), festival: festival?.id }}
      scope={{ collectorId: user.id }}
      hideFilters={["collector", "area"]}
      pathname="/collector/payments"
      backHref="/collector"
    />
  );
}
