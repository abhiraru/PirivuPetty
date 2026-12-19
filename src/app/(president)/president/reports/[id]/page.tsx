import { ReportScreen } from "@/components/ReportScreen";
import { requireRole } from "@/lib/auth";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireRole("PRESIDENT");
  const { id } = await params;
  return <ReportScreen basePath="/president" id={id} searchParams={await searchParams} />;
}
