import { ReportsIndex } from "@/components/ReportView";
import { requireRole } from "@/lib/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ festival?: string }> }) {
  await requireRole("PRESIDENT");
  const { festival } = await searchParams;
  return <ReportsIndex basePath="/president" festivalId={festival} />;
}
