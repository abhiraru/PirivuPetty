import { WorkListPage } from "@/components/WorkListPage";
import { requireRole } from "@/lib/auth";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireRole("PRESIDENT");
  return (
    <WorkListPage
      user={user}
      basePath="/president"
      listPath="/president/households"
      params={await searchParams}
      readOnly
    />
  );
}
