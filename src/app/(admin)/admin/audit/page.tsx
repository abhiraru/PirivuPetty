import { AuditLogView, type AuditSearchParams } from "@/components/AuditLogView";
import { requireRole } from "@/lib/auth";

export default async function AuditPage({ searchParams }: { searchParams: Promise<AuditSearchParams> }) {
  await requireRole("ADMIN");
  return <AuditLogView basePath="/admin/audit" searchParams={await searchParams} />;
}
