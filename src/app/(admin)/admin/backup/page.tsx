import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function BackupPage() {
  await requireRole("ADMIN");
  const last = await db.auditLog.findFirst({ where: { action: "backup.export" }, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } });
  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader title="Backup & export" subtitle="Download a complete Excel archive for committee safekeeping." />

      <section className="card space-y-3 p-5">
        <h2 className="text-base font-extrabold">Download all data</h2>
        <p className="text-sm text-muted">
          One Excel workbook with every household, promise, payment, handover, bank entry, expense, and audit record. Passwords are excluded.
        </p>
        <p className="rounded-xl bg-subtle px-3.5 py-2.5 text-xs font-semibold text-muted">
          {last ? `Last downloaded ${last.createdAt.toLocaleString("en-IN")} by ${last.user?.name ?? "someone"}.` : "Never downloaded yet."}
        </p>
        <div className="pt-1">
          <a href="/api/backup/export" className={btn("primary")}>
            <Icon name="download" />Download backup (Excel)
          </a>
        </div>
      </section>

      <section className="card space-y-2 p-5">
        <h2 className="text-sm font-extrabold">What this archive does not cover</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>It is a safekeeping copy and reference workbook; full database restoration uses the backup scripts in DEPLOYMENT.md.</li>
          <li>Uploaded expense bill photos/PDFs are stored separately and are not embedded in the spreadsheet.</li>
        </ul>
      </section>
    </div>
  );
}
