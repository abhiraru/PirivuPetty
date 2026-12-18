import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Pager } from "@/components/Pager";
import { AutoSelect } from "@/components/ui/AutoSelect";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { StatusChip } from "@/components/ui/StatusChip";
import { btn } from "@/components/ui/btn";
import { formatINR } from "@/lib/money";
import { PAGE_SIZES, parsePage, parseSize } from "@/lib/pagination";
import { listAreasWithCounts } from "@/modules/areas/queries";
import { toggleHouseholdAction } from "@/modules/households/actions";
import { searchHouseholds, type GaveFilter } from "@/modules/households/queries";

type SP = Record<string, string | undefined>;

export default async function HouseholdsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const size = parseSize(sp.size);
  const gave: GaveFilter = sp.gave === "gave" || sp.gave === "none" ? sp.gave : undefined;
  const [{ rows, window: w, lastYear }, areas] = await Promise.all([
    searchHouseholds({ q: sp.q, areaId: sp.area, gave, page: parsePage(sp.page), size }),
    listAreasWithCounts(),
  ]);
  const keep: SP = {};
  for (const [k, v] of Object.entries(sp)) if (v && k !== "page") keep[k] = v;
  const filtered = !!(sp.q || sp.area || gave);

  return (
    <div className="space-y-4">
      <PageHeader title="Households" subtitle={`${w.total} household${w.total === 1 ? "" : "s"}${filtered ? " match" : ""}`}>
        <Link href="/admin/households/import" className={btn("secondary")}><Icon name="upload" />Import Excel</Link>
        <Link href="/admin/households/new" className={btn("primary")}><Icon name="plus" />Add household</Link>
      </PageHeader>

      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_auto_auto]" aria-label="Household filters">
        <label className="text-xs font-semibold text-muted">
          Search
          <input name="q" defaultValue={sp.q} placeholder="Name, address or phone" className="field mt-1" />
        </label>
        <label className="text-xs font-semibold text-muted">
          Area
          <AutoSelect name="area" defaultValue={sp.area ?? ""}>
            <option value="">All areas</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </AutoSelect>
        </label>
        {lastYear !== null && (
          <div className="text-xs font-semibold text-muted">
            Gave in {lastYear}
            <div className="mt-1">
              <Segmented
                name="gave"
                label={`Gave in ${lastYear}`}
                value={sp.gave ?? ""}
                options={[
                  { value: "", label: "Any" },
                  { value: "gave", label: "Gave" },
                  { value: "none", label: "Did not give" },
                ]}
              />
            </div>
          </div>
        )}
        <div className="text-xs font-semibold text-muted">
          Rows per page
          <div className="mt-1">
            <Segmented name="size" label="Rows per page" value={String(size)} options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))} />
          </div>
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
          <button className="btn btn-primary btn-sm">Search</button>
          {filtered && <Link href="/admin/households" className={btn("secondary", "sm")}>Reset filters</Link>}
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="card p-6 text-center text-sm text-muted">
          {filtered ? "No households match these filters." : "No households yet."}
        </div>
      ) : (
        <>
          {/* Mobile Card View: tap household header to open details */}
          <ul className="space-y-3 md:hidden">
            {rows.map((h) => (
              <li key={h.id} className="card space-y-3 p-4">
                <Link href={`/admin/households/${h.id}`} className="group flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-fg transition group-hover:text-link">{h.headName}</p>
                    <p className="text-xs text-muted">{h.area.name} · {h.address}{h.phone ? ` · ${h.phone}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!h.isActive && <StatusChip status="Inactive" />}
                    <Icon name="arrow" className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-link fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.8]" />
                  </div>
                </Link>

                <div className="flex items-center justify-between gap-2 border-t pt-2.5 text-xs">
                  {lastYear !== null ? (
                    <div className="flex items-center gap-2">
                      <span className="text-muted">{lastYear}:</span>
                      {h.lastYearAmount ? (
                        <StatusChip status="Paid in full" label={formatINR(h.lastYearAmount)} />
                      ) : (
                        <StatusChip status="No promise yet" label="Did not give" />
                      )}
                    </div>
                  ) : (
                    <span />
                  )}
                  <form action={toggleHouseholdAction}>
                    <input type="hidden" name="id" value={h.id} />
                    <input type="hidden" name="active" value={String(!h.isActive)} />
                    <button className="btn btn-secondary btn-sm">{h.isActive ? "Deactivate" : "Activate"}</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>

          {/* Laptop Table View: household name is directly clickable */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-subtle text-xs font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Household</th>
                  <th className="px-4 py-3">Area</th>
                  {lastYear !== null && <th className="px-4 py-3 text-right">{lastYear}</th>}
                  <th className="px-4 py-3">Earlier history</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((h) => (
                  <tr key={h.id} className="group transition hover:bg-subtle/70">
                    <td className="px-4 py-3">
                      <Link href={`/admin/households/${h.id}`} className="block">
                        <span className="inline-flex items-center gap-1 font-bold text-fg transition group-hover:text-link">
                          {h.headName}
                          <Icon name="arrow" className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2]" />
                        </span>
                        <p className="text-xs text-muted">{h.address}{h.phone ? ` · ${h.phone}` : ""}</p>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium">{h.area.name}</td>
                    {lastYear !== null && (
                      <td className="px-4 py-3 text-right tabular-nums">
                        {h.lastYearAmount ? (
                          <span className="font-bold text-good">{formatINR(h.lastYearAmount)}</span>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 text-xs text-muted tabular-nums">
                      {h.earlier.length > 0 ? h.earlier.map((y) => `${y.year} ${formatINR(y.amount)}`).join(" · ") : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={h.isActive ? "Active" : "Inactive"} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={toggleHouseholdAction} className="inline-block">
                        <input type="hidden" name="id" value={h.id} />
                        <input type="hidden" name="active" value={String(!h.isActive)} />
                        <button className="btn btn-secondary btn-sm">{h.isActive ? "Deactivate" : "Activate"}</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pager pathname="/admin/households" params={keep} page={w.page} pages={w.pages} total={w.total} from={w.from} to={w.to} />
        </>
      )}
    </div>
  );
}
