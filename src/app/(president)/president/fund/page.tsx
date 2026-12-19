import { FundDashboard } from "@/components/FundDashboard";
import { PageHeader } from "@/components/PageHeader";
import { requireRole } from "@/lib/auth";

export default async function Page() {
  await requireRole("PRESIDENT");
  return <FundDashboard header={<PageHeader title="Fund summary" subtitle="Read-only live view of cash in hand, bank balance, and collector holdings." />} />;
}
