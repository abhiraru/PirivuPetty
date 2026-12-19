import { AuditLogView, type AuditSearchParams } from "@/components/AuditLogView";
import { requireRole } from "@/lib/auth";

export default async function PresidentAuditPage({ searchParams }: { searchParams: Promise<AuditSearchParams> }) {
  await requireRole("PRESIDENT");
  return <AuditLogView basePath="/president/audit" searchParams={await searchParams} />;
}
