import Link from "next/link";
import { notFound } from "next/navigation";
import { Kpi } from "@/components/ui/Kpi";
import { Segmented } from "@/components/ui/Segmented";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { PAGE_SIZES } from "@/lib/pagination";
import { buildReport } from "@/modules/reports/build";
import { viewSlug, type Cell, type Col } from "@/modules/reports/types";
import { applyView, filterOptions, hasAmountFilter, hasDateFilter, parseView } from "@/modules/reports/view";
import { PageHeader } from "./PageHeader";
import { Pager } from "./Pager";
import { PrintButton } from "./PrintButton";
import { resolveFestival } from "./ReportView";
import { Icon } from "./ui/Icon";
import { btn } from "./ui/btn";

type SP = Record<string, string | undefined>;

function show(c: Col, v: Cell) {
  if (v === null || v === undefined || v === "") return "";
  if (c.kind === "money" && typeof v === "number") return formatINR(v);
  return String(v);
}

/** One report with festival picker, search, dropdown and date filters, page size, per-table paging, and an Excel link that carries the same filters. */
export async function ReportScreen({
  basePath,
  id,
  searchParams,
  scope,
  pathname: pathOverride,
  backHref,
  title,
  hideFilters = [],
}: {
  basePath: string;
  id: string;
  searchParams: SP;
  /** Limits the report to these areas (a collector's own). Scoped reports have no Excel download. */
  scope?: { collectorId: string };
  pathname?: string;
  backHref?: string;
  /** Replaces the report's own title. */
  title?: string;
  /** Filter columns not to offer (a collector never picks their own name or area). */
  hideFilters?: string[];
}) {
  const festival = await resolveFestival(searchParams.festival);
  if (!festival) notFound();
  const [report, festivals] = await Promise.all([buildReport(id, festival.id, scope), db.festival.findMany({ orderBy: { year: "desc" } })]);
  if (!report) notFound();

  const view = parseView(searchParams);
  // One view at a time (Summary, Payments, ...), each with only its own filters, totals and pager.
  const slugs = report.tables.map(viewSlug);
  const current = Math.max(0, slugs.indexOf(searchParams.view ?? ""));
  const active_table = report.tables[current];
  const options = filterOptions([active_table]).filter((o) => !hideFilters.includes(o.key));
  const dates = hasDateFilter([active_table]);
  const amounts = hasAmountFilter([active_table]);
  const amountLabel = active_table.cols.find((c) => c.amountFilter)?.label ?? "Amount";
  const t = applyView(report.tables, view, true)[current];
  const cols = t.cols.filter((c) => !hideFilters.includes(c.key));
  const pathname = pathOverride ?? `${basePath}/reports/${id}`;

  const keep: SP = {};
  for (const [k, v] of Object.entries(searchParams)) if (v && !/^p\d+$/.test(k)) keep[k] = v;
  keep.festival = festival.id;
  keep.view = slugs[current];
  const exportHref = `/api/reports/${id}/export?${new URLSearchParams(Object.entries(keep).filter(([k]) => k !== "size") as [string, string][]).toString()}`;
  const active = Object.keys(searchParams).some((k) => (k === "q" || k.startsWith("f_") || k === "from" || k === "to" || k === "amt") && searchParams[k]);
  const searchable = active_table.cols.some((c) => c.kind === "text" || !c.kind) && active_table.rows.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href={backHref ?? `${basePath}/reports?festival=${festival.id}`} className={btn("ghost", "sm", "-ml-3")}>
          <Icon name="back" />{backHref ? "Back" : "All reports"}
        </Link>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          {!scope && (
            <a href={exportHref} className={btn("primary", "sm")}>
              <Icon name="download" />Download Excel{active ? " (filtered)" : ""}
            </a>
          )}
        </div>
      </div>

      <PageHeader title={title ?? report.title} subtitle={`${report.festivalName}${active ? " · filters applied" : ""}`} />

      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden" aria-label="Report filters">
        <input type="hidden" name="view" value={slugs[current]} />
        {!scope && (
          <label className="text-xs font-semibold text-muted">
            Festival
            <select name="festival" defaultValue={festival.id} className="field mt-1">
              {festivals.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        )}
        {searchable && (
          <label className="text-xs font-semibold text-muted">
            Search
            <input name="q" defaultValue={view.q} placeholder="Name, area, status..." className="field mt-1" />
          </label>
        )}
        {options.map((o) => (
          <label key={o.key} className="text-xs font-semibold text-muted">
            {o.label}
            <select name={`f_${o.key}`} defaultValue={view.filters[o.key] ?? ""} className="field mt-1">
              <option value="">All</option>
              {o.values.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        ))}
        {dates && (
          <>
            <label className="text-xs font-semibold text-muted">
              From date
              <input type="date" name="from" defaultValue={view.from} className="field mt-1" />
            </label>
            <label className="text-xs font-semibold text-muted">
              To date
              <input type="date" name="to" defaultValue={view.to} className="field mt-1" />
            </label>
          </>
        )}
        {amounts && (
          <div className="text-xs font-semibold text-muted">
            {amountLabel} (₹)
            <div className="mt-1 flex gap-2">
              <select name="amt_op" defaultValue={view.amtOp ?? "gt"} aria-label={`${amountLabel} comparison`} className="field w-36 shrink-0">
                <option value="lt">Less than</option>
                <option value="eq">Equal to</option>
                <option value="gt">Greater than</option>
              </select>
              <input name="amt" inputMode="decimal" defaultValue={view.amt !== undefined ? String(view.amt / 100) : ""} placeholder="e.g. 500" aria-label={`${amountLabel} in rupees`} className="field min-w-0" />
            </div>
          </div>
        )}
        <div className="text-xs font-semibold text-muted">
          Rows per page
          <div className="mt-1">
            <Segmented name="size" label="Rows per page" value={String(view.size)} options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))} />
          </div>
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <button className="btn btn-primary">Apply</button>
          <Link href={`${pathname}?festival=${festival.id}&view=${slugs[current]}`} className={btn("secondary", "sm")}>Reset</Link>
        </div>
      </form>

      {report.kpis && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {report.kpis.map((k) => (
            <Kpi key={k.label} label={k.label} value={k.money && typeof k.value === "number" ? formatINR(k.value) : String(k.value)} hint={k.hint} />
          ))}
        </div>
      )}

      {report.tables.length > 1 && (
        <nav aria-label="Report views" className="flex gap-1 overflow-x-auto border-b print:hidden">
          {report.tables.map((tb, i) => {
            const on = i === current;
            const q = new URLSearchParams({ festival: festival.id, view: slugs[i] });
            if (searchParams.size) q.set("size", searchParams.size);
            return (
              <Link
                key={slugs[i]}
                href={`${pathname}?${q.toString()}`}
                aria-current={on ? "page" : undefined}
                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-bold ${on ? "border-primary text-primary" : "border-transparent text-muted hover:text-fg"}`}
              >
                {tb.tab ?? tb.title}
              </Link>
            );
          })}
        </nav>
      )}

      <section className="space-y-2">
        <div>
          <h3 className="text-base font-extrabold">{t.title}</h3>
          {t.note && <p className="text-xs text-muted">{t.note}</p>}
        </div>
        {t.total === 0 ? (
          <div className="card p-5 text-sm text-muted">{active ? "Nothing matches these filters." : "Nothing to show."}</div>
        ) : (
          <>
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-subtle text-xs font-bold uppercase tracking-wider text-muted">
                  <tr>
                    {cols.map((c) => (
                      <th key={c.key} className={`px-4 py-3 ${c.kind === "money" || c.kind === "int" ? "text-right" : ""}`}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {t.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-subtle/60">
                      {cols.map((c) => (
                        <td key={c.key} className={`px-4 py-2.5 ${c.kind === "money" || c.kind === "int" ? "text-right tabular-nums" : ""}`}>
                          {show(c, r[c.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {t.totalRow && (
                    <tr className="border-t bg-subtle font-extrabold">
                      {cols.map((c, i) => (
                        <td key={c.key} className={`px-4 py-3 ${c.kind === "money" || c.kind === "int" ? "text-right tabular-nums" : ""}`}>
                          {i === 0 ? (active ? "Total (filtered)" : "Total") : show(c, t.totalRow![c.key] ?? null)}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pager pathname={pathname} params={keep} pageKey={`p${t.index}`} page={t.page} pages={t.pages} total={t.total} from={t.from} to={t.to} />
          </>
        )}
      </section>
    </div>
  );
}
