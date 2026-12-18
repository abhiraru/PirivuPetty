import Link from "next/link";
import { db } from "@/lib/db";
import { REPORTS } from "@/modules/reports/build";
import { PageHeader } from "./PageHeader";
import { AutoSelect } from "./ui/AutoSelect";
import { Icon } from "./ui/Icon";

export async function resolveFestival(id?: string) {
  if (id) {
    const f = await db.festival.findUnique({ where: { id } });
    if (f) return f;
  }
  return (
    (await db.festival.findFirst({ where: { status: "ACTIVE" } })) ??
    (await db.festival.findFirst({ where: { isHistorical: false, status: { not: "DRAFT" } }, orderBy: { year: "desc" } })) ??
    (await db.festival.findFirst({ orderBy: { year: "desc" } }))
  );
}

export function FestivalPicker({ festivals, current }: { festivals: { id: string; name: string }[]; current: string }) {
  return (
    <form className="card flex flex-wrap items-center gap-3 p-4 text-sm print:hidden">
      <label className="text-xs font-semibold text-muted">Festival year</label>
      <AutoSelect name="festival" defaultValue={current} ariaLabel="Festival year" className="field w-auto min-w-[200px]">
        {festivals.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </AutoSelect>
      <noscript><button className="btn btn-secondary btn-sm">Show</button></noscript>
    </form>
  );
}

export async function ReportsIndex({ basePath, festivalId }: { basePath: string; festivalId?: string }) {
  const [festivals, festival] = await Promise.all([db.festival.findMany({ orderBy: { year: "desc" } }), resolveFestival(festivalId)]);
  if (!festival) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">There are no festivals yet.</p>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <PageHeader title="Reports" subtitle="Every report can be filtered, paged, printed, and exported to Excel." />
      <FestivalPicker festivals={festivals} current={festival.id} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {REPORTS.map((r) => (
          <li key={r.id}>
            <Link
              href={`${basePath}/reports/${r.id}?festival=${festival.id}`}
              className="card group flex h-full items-center justify-between gap-4 p-4 transition hover:border-link/40 hover:bg-subtle/70"
            >
              <div className="min-w-0">
                <p className="font-bold text-fg transition group-hover:text-link">{r.title}</p>
                <p className="mt-0.5 text-xs text-muted">{r.description}</p>
              </div>
              <Icon
                name="arrow"
                className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-link fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.9]"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
